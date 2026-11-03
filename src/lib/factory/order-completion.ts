import { db } from "@/lib/db";
import { sendEmailNotification } from "@/lib/notifications/adapters/email";

export interface OrderCompletionResult {
  orderId: string;
  orderNumber: string;
  isCompleted: boolean;
  totalGarments: number;
  packedGarments: number;
  storeName?: string;
  storeCode?: string;
  storeEmail?: string;
  emailDispatched?: boolean;
}

/**
 * Checks if all garments in an order are PACKED (finished).
 * If all are finished:
 * 1. Updates order status to PACKED (Delivery Staging)
 * 2. Resolves pickup store email
 * 3. Sends notification email to the pickup store
 * 4. Logs to NotificationLog and OrderStatusHistory
 */
export async function checkAndHandleOrderCompletion(
  orderId: string,
  actor: { userId: string; organizationId: string; name?: string },
  txInstance: any = db
): Promise<OrderCompletionResult> {
  const order = await txInstance.order.findUnique({
    where: { id: orderId },
    include: {
      customer: { select: { id: true, name: true, mobile: true, email: true } },
      garments: {
        select: {
          id: true,
          tagCode: true,
          garmentType: true,
          serviceKey: true,
          colour: true,
          productionStage: true,
        },
      },
    },
  });

  if (!order) {
    return { orderId, orderNumber: "", isCompleted: false, totalGarments: 0, packedGarments: 0 };
  }

  const totalGarments = order.garments.length;
  const packedGarments = order.garments.filter((g: any) => g.productionStage === "PACKED").length;
  const allPacked = totalGarments > 0 && packedGarments === totalGarments;

  if (!allPacked) {
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      isCompleted: false,
      totalGarments,
      packedGarments,
    };
  }

  // All garments in the order are finished (PACKED)!
  // Transition order to PACKED (Ready for Delivery Dispatch) if not already
  if (order.status !== "PACKED") {
    await txInstance.order.update({
      where: { id: order.id },
      data: { status: "PACKED" },
    });
  }

  // Resolve Store Location & Notification Email
  const store = order.originLocationId
    ? await txInstance.location.findUnique({
        where: { id: order.originLocationId },
        include: {
          settings: true,
          userLinks: {
            include: { user: { select: { email: true, name: true } } },
          },
        },
      })
    : null;

  const storeSettingEmail = store?.settings?.find(
    (s: any) => s.key === "store_email" || s.key === "notification_email"
  )?.value as string | undefined;

  const storeStaffEmail = store?.userLinks?.find((ul: any) => ul.user?.email)?.user?.email;

  // Organization config fallback email
  const orgConfig = await txInstance.organizationConfig.findFirst({
    where: { organizationId: actor.organizationId },
    select: { email: true, smtpSenderEmail: true, smtpCcAllEmails: true },
  });

  const storeEmail =
    storeSettingEmail ||
    storeStaffEmail ||
    orgConfig?.smtpSenderEmail ||
    orgConfig?.email ||
    (store?.code ? `store.${store.code.toLowerCase()}@fabricare.in` : "store@fabricare.in");

  const formattedDate = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  // Prepare and dispatch store notification event
  const storeEvent = {
    name: "store.order_ready_for_delivery" as const,
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      organizationId: actor.organizationId,
      customerName: order.customer?.name || "Valued Customer",
      customerMobile: order.customer?.mobile || "",
      storeName: store?.name || "Pickup Point",
      storeCode: store?.code || "STORE",
      storeEmail,
      storeAddress: store?.address || null,
      storePhone: store?.phones?.[0] || null,
      garmentCount: totalGarments,
      garments: order.garments.map((g: any) => ({
        tagCode: g.tagCode,
        garmentType: g.garmentType,
        serviceKey: g.serviceKey,
        colour: g.colour,
      })),
      finishedAt: formattedDate,
    },
  };

  // Dispatch email notification
  let emailDispatched = false;
  try {
    const dispatchRes = await sendEmailNotification(storeEmail, storeEvent);
    emailDispatched = dispatchRes.success;

    // Log to NotificationLog table
    await txInstance.notificationLog.create({
      data: {
        organizationId: actor.organizationId,
        orderId: order.id,
        channel: "EMAIL",
        recipient: storeEmail,
        status: dispatchRes.success ? "SENT" : "FAILED",
        error: dispatchRes.error || null,
        payload: {
          event: "store.order_ready_for_delivery",
          orderNumber: order.orderNumber,
          storeCode: store?.code,
          storeName: store?.name,
          garmentCount: totalGarments,
        },
      },
    });

    // Record in Order Status History
    await txInstance.orderStatusHistory.create({
      data: {
        orderId: order.id,
        status: "PACKED",
        userId: actor.userId,
        locationId: order.originLocationId,
        note: `All ${totalGarments} garments finished. Moved to delivery staging. Notice emailed to ${store?.name || "Store"} (${storeEmail})`,
      },
    });
  } catch (err: any) {
    console.error("[Order Completion Store Email Error]", err);
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    isCompleted: true,
    totalGarments,
    packedGarments,
    storeName: store?.name,
    storeCode: store?.code,
    storeEmail,
    emailDispatched,
  };
}

