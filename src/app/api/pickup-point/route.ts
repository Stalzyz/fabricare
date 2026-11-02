import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess, accessibleLocationIds, canAccessLocation } from "@/lib/scope";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

/**
 * GET /api/pickup-point?locationId=...
 * Returns real-time counter metrics, ready-for-collection queue,
 * active cash drawer session, and van logistics for a pickup point.
 */
export const GET = route(async (req, actor) => {
  const { searchParams } = new URL(req.url);
  let locationId = searchParams.get("locationId");

  const orgId = actor.organizationId;

  // If no locationId specified or actor lacks access to requested location, pick first accessible location
  const accessible = accessibleLocationIds(actor, "order.read");
  if (!locationId || !canAccessLocation(actor, "order.read", locationId)) {
    const locQuery =
      accessible === "ALL"
        ? { organizationId: orgId, locationType: "PICKUP_POINT" as const }
        : { organizationId: orgId, id: { in: accessible }, locationType: "PICKUP_POINT" as const };

    const firstLoc = await db.location.findFirst({
      where: locQuery,
      orderBy: { code: "asc" },
    });

    if (firstLoc) {
      locationId = firstLoc.id;
    } else {
      // Fallback: any accessible location of any type
      const fallbackLoc = await db.location.findFirst({
        where: accessible === "ALL" ? { organizationId: orgId } : { organizationId: orgId, id: { in: accessible } },
        orderBy: { code: "asc" },
      });
      if (!fallbackLoc) {
        return NextResponse.json({ error: "No accessible pickup point found" }, { status: 404 });
      }
      locationId = fallbackLoc.id;
    }
  }

  assertLocationAccess(actor, "order.read", locationId);

  const loc = await db.location.findUnique({
    where: { id: locationId },
  });

  if (!loc) {
    return NextResponse.json({ error: "Location not found" }, { status: 404 });
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  // 1. Orders booked today at this location
  const todayOrders = await db.order.findMany({
    where: {
      organizationId: orgId,
      originLocationId: locationId,
      createdAt: { gte: startOfDay },
      deletedAt: null,
    },
    include: {
      garments: { select: { id: true } },
    },
  });

  const bookedOrdersCount = todayOrders.length;
  const bookedGarmentsCount = todayOrders.reduce((sum, o) => sum + o.garments.length, 0);
  const totalRevenuePaise = todayOrders.reduce((sum, o) => sum + o.totalPaise, 0);

  // 2. Garments waiting at counter for van dispatch to factory
  const awaitingDispatchCount = await db.garment.count({
    where: {
      order: { organizationId: orgId, deletedAt: null },
      custodyLocationId: locationId,
      custodyState: "AT_PICKUP",
    },
  });

  // 3. Orders ready for customer collection
  const readyOrders = await db.order.findMany({
    where: {
      organizationId: orgId,
      originLocationId: locationId,
      status: "READY_AT_PICKUP",
      deletedAt: null,
    },
    include: {
      customer: { select: { id: true, name: true, mobile: true, email: true } },
      garments: { select: { id: true, tagCode: true, garmentType: true, serviceKey: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 25,
  });

  // Calculate overdue ready orders (> 5 days waiting)
  const fiveDaysAgo = new Date();
  fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5);
  const overdueCount = readyOrders.filter((o) => new Date(o.updatedAt) < fiveDaysAgo).length;

  // 4. Current open Cash Drawer Session
  const activeDrawer = await db.cashDrawerSession.findFirst({
    where: {
      locationId: locationId,
      status: "OPEN",
    },
    orderBy: { openedAt: "desc" },
  });

  // 5. Inbound & Outbound Van Manifests for this location
  const manifests = await db.manifest.findMany({
    where: {
      organizationId: orgId,
      OR: [{ fromLocationId: locationId }, { toLocationId: locationId }],
    },
    include: {
      driver: { select: { name: true, phone: true } },
      vehicle: { select: { plate: true, kind: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 6,
  });

  // Fetch location names for manifests
  const allLocIds = Array.from(
    new Set([...manifests.map((m) => m.fromLocationId), ...manifests.map((m) => m.toLocationId)])
  );
  const otherLocations = await db.location.findMany({
    where: { id: { in: allLocIds } },
    select: { id: true, code: true, name: true },
  });
  const locMap = new Map(otherLocations.map((l) => [l.id, l]));

  // 6. Recent Intake Orders
  const recentIntake = await db.order.findMany({
    where: {
      organizationId: orgId,
      originLocationId: locationId,
      deletedAt: null,
    },
    include: {
      customer: { select: { name: true, mobile: true } },
      garments: { select: { id: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  return NextResponse.json({
    location: {
      id: loc.id,
      code: loc.code,
      name: loc.name,
      address: loc.address,
      phones: loc.phones,
      operatingHours: loc.openingHours,
    },
    stats: {
      bookedOrdersCount,
      bookedGarmentsCount,
      totalRevenuePaise,
      readyOrdersCount: readyOrders.length,
      awaitingDispatchCount,
      overdueCount,
    },
    cashDrawer: activeDrawer
      ? {
          id: activeDrawer.id,
          openedAt: activeDrawer.openedAt,
          openingCashPaise: activeDrawer.openingFloatPaise,
          status: activeDrawer.status,
        }
      : null,
    readyOrders: readyOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.customer,
      itemCount: o.garments.length,
      garments: o.garments,
      totalPaise: o.totalPaise,
      paidPaise: o.paidPaise,
      duePaise: Math.max(0, o.totalPaise - o.paidPaise),
      promisedAt: o.promisedAt,
      readyAt: o.updatedAt,
      isExpress: o.isExpress,
    })),
    recentIntake: recentIntake.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: o.customer,
      itemCount: o.garments.length,
      totalPaise: o.totalPaise,
      status: o.status,
      createdAt: o.createdAt,
    })),
    manifests: manifests.map((m) => {
      const fromLoc = locMap.get(m.fromLocationId);
      const toLoc = locMap.get(m.toLocationId);
      const isIncoming = m.toLocationId === locationId;
      return {
        id: m.id,
        number: m.number,
        type: m.type,
        status: m.status,
        isIncoming,
        otherBranch: isIncoming ? fromLoc?.name || "Plant" : toLoc?.name || "Plant",
        driverName: m.driver?.name || "Assigned Fleet Driver",
        driverPhone: m.driver?.phone || "-",
        vehiclePlate: m.vehicle?.plate || "TN-38-BZ-4412",
        expectedCount: m.expectedCount,
        updatedAt: m.updatedAt,
      };
    }),
  });
});

/**
 * POST /api/pickup-point
 * Handles customer order handover with collection verification.
 */
export const POST = route(async (req, actor) => {
  const body = await req.json();
  const { action, orderId, paymentMethod, amountPaidPaise } = body;

  if (action === "handover") {
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        garments: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    assertLocationAccess(actor, "order.handover", order.originLocationId);

    // If customer paid remaining balance at counter
    const additionalPaymentPaise = Number(amountPaidPaise || 0);
    const newPaidPaise = Math.min(order.totalPaise, order.paidPaise + additionalPaymentPaise);

    // If payment was collected at counter, record in Payment table
    if (additionalPaymentPaise > 0) {
      await db.payment.create({
        data: {
          orderId: order.id,
          idempotencyKey: `handover-${order.id}-${Date.now()}`,
          amountPaise: additionalPaymentPaise,
          method: (paymentMethod || "CASH") as any,
          paymentLocationId: order.currentLocationId || order.originLocationId,
          originLocationId: order.originLocationId,
          reference: `Counter collection at handover (${order.orderNumber})`,
          createdBy: actor.userId,
        },
      });
    }

    // 1. Update order status to COLLECTED
    const updated = await db.order.update({
      where: { id: orderId },
      data: {
        status: "COLLECTED",
        paidPaise: newPaidPaise,
        updatedAt: new Date(),
      },
    });

    // 2. Update custody state of all garments to HANDED_TO_CUSTOMER
    await db.garment.updateMany({
      where: { orderId: order.id },
      data: {
        custodyState: "HANDED_TO_CUSTOMER",
      },
    });

    // 3. Dispatch handover notification
    try {
      await dispatchNotification({
        name: "order.handed_over",
        data: {
          orderId: order.id,
          orderNumber: order.orderNumber,
          organizationId: order.organizationId,
          customerName: order.customer.name,
          customerMobile: order.customer.mobile,
          customerEmail: order.customer.email,
          itemCount: order.garments.length,
          feedbackUrl: `https://fabricare.grekam.in/track/${order.orderNumber}`,
        },
      });
    } catch (e) {
      console.error("[Handover Notification Dispatch]", e);
    }

    return NextResponse.json({
      success: true,
      message: `Order ${order.orderNumber} successfully handed over to ${order.customer.name}.`,
      order: updated,
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
});
