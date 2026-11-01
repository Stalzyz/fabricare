import { db } from "../db";
import type { NotificationEvent } from "./types";
import { sendWhatsAppNotification } from "./adapters/whatsapp";
import { sendGraftyWhatsAppNotification } from "./adapters/grafty";
import { sendEmailNotification } from "./adapters/email";

/**
 * Main notification dispatcher.
 * Logs queued notifications to NotificationLog, dispatches via WhatsApp (Grafty / Meta) and Email,
 * and updates delivery state asynchronously without blocking caller response.
 */
export async function dispatchNotification(event: NotificationEvent): Promise<{
  whatsapp?: { success: boolean; msgId?: string };
  email?: { success: boolean; msgId?: string };
}> {
  const result: {
    whatsapp?: { success: boolean; msgId?: string };
    email?: { success: boolean; msgId?: string };
  } = {};

  const orderId = "orderId" in event.data ? (event.data as any).orderId : null;
  const organizationId = event.data.organizationId;
  const mobile =
    "customerMobile" in event.data
      ? event.data.customerMobile
      : "driverMobile" in event.data
      ? event.data.driverMobile
      : "managerMobile" in event.data
      ? event.data.managerMobile
      : null;

  const email =
    "customerEmail" in event.data
      ? event.data.customerEmail
      : "factoryEmail" in event.data
      ? event.data.factoryEmail
      : "financeEmail" in event.data
      ? event.data.financeEmail
      : null;

  // 1. Dispatch WhatsApp (Defaults to Grafty for Grekam/Fabricare automation)
  if (mobile) {
    try {
      const log = await db.notificationLog.create({
        data: {
          organizationId,
          orderId,
          channel: "WHATSAPP",
          recipient: mobile,
          templateKey: event.name,
          status: "QUEUED",
          payload: event.data as any,
        },
      });

      const provider = process.env.WHATSAPP_PROVIDER?.toLowerCase() || "grafty";
      const res =
        provider === "meta"
          ? await sendWhatsAppNotification(mobile, event)
          : await sendGraftyWhatsAppNotification(mobile, event);
      if (res.success) {
        await db.notificationLog.update({
          where: { id: log.id },
          data: {
            status: "SENT",
            providerMsgId: res.providerMsgId,
            sentAt: new Date(),
          },
        });
        result.whatsapp = { success: true, msgId: res.providerMsgId };
      } else {
        await db.notificationLog.update({
          where: { id: log.id },
          data: {
            status: "FAILED",
            errorMessage: res.error,
          },
        });
        result.whatsapp = { success: false };
      }
    } catch (e: any) {
      console.error("[Notification WhatsApp Error]", e);
    }
  }

  // 2. Dispatch Email (if customer provided an email address)
  if (email && email.includes("@")) {
    try {
      const log = await db.notificationLog.create({
        data: {
          organizationId,
          orderId,
          channel: "EMAIL",
          recipient: email,
          templateKey: event.name,
          status: "QUEUED",
          payload: event.data as any,
        },
      });

      const res = await sendEmailNotification(email, event);
      if (res.success) {
        await db.notificationLog.update({
          where: { id: log.id },
          data: {
            status: "SENT",
            providerMsgId: res.providerMsgId,
            sentAt: new Date(),
          },
        });
        result.email = { success: true, msgId: res.providerMsgId };
      } else {
        await db.notificationLog.update({
          where: { id: log.id },
          data: {
            status: "FAILED",
            errorMessage: res.error,
          },
        });
        result.email = { success: false };
      }
    } catch (e: any) {
      console.error("[Notification Email Error]", e);
    }
  }

  return result;
}
