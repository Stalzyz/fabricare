import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/factory/assembly
 * Retrieves active assembly rack slots and garments in consolidation.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;

  // 1. Fetch all locations for lookup
  const locations = await db.location.findMany({
    where: { organizationId: orgId },
    select: { id: true, code: true, name: true },
  });
  const locMap = new Map(locations.map((l) => [l.id, l]));

  // 2. Fetch orders with garments that are currently at the factory
  const activeOrders = await db.order.findMany({
    where: {
      organizationId: orgId,
      status: { in: ["AT_FACTORY", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"] },
      deletedAt: null,
    },
    include: {
      customer: { select: { name: true, mobile: true } },
      garments: {
        select: {
          id: true,
          tagCode: true,
          garmentType: true,
          serviceKey: true,
          colour: true,
          brand: true,
          productionStage: true,
          assemblySlot: true,
          isAssembled: true,
          assembledAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  // Calculate order-level consolidation metrics
  const assemblyList = activeOrders.map((o) => {
    const totalCount = o.garments.length;
    const assembledCount = o.garments.filter((g) => g.isAssembled).length;
    const isComplete = totalCount > 0 && assembledCount === totalCount;
    const slot = o.garments.find((g) => g.assemblySlot)?.assemblySlot || null;
    const loc = locMap.get(o.originLocationId) || { code: "PP-01", name: "Pickup Point" };

    return {
      orderId: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.name,
      customerMobile: o.customer.mobile,
      locationCode: loc.code,
      locationName: loc.name,
      status: o.status,
      slot,
      totalCount,
      assembledCount,
      missingCount: totalCount - assembledCount,
      isComplete,
      garments: o.garments,
    };
  });

  return NextResponse.json({
    assemblyList,
    stats: {
      totalActiveOrders: assemblyList.length,
      readyToPackCount: assemblyList.filter((a) => a.isComplete && a.status !== "PACKED").length,
      inConsolidationCount: assemblyList.filter((a) => !a.isComplete).length,
    },
  });
});

/**
 * POST /api/factory/assembly
 * Scans item into assembly slot, verifies complete order gathering, and seals master pack.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, payload } = body;

  switch (action) {
    case "scan_garment": {
      const { tagCode, targetSlot } = payload;
      if (!tagCode) return NextResponse.json({ error: "Missing tag code" }, { status: 400 });

      const clean = tagCode.trim().toUpperCase();
      let garment = await db.garment.findFirst({
        where: {
          tagCode: clean,
          order: { organizationId: orgId },
        },
        include: {
          order: {
            include: {
              customer: true,
              garments: true,
            },
          },
        },
      });

      if (!garment) {
        // Fallback: check if the scanned code is an order number
        garment = await db.garment.findFirst({
          where: {
            order: {
              organizationId: orgId,
              orderNumber: { equals: clean, mode: "insensitive" },
            },
          },
          include: {
            order: {
              include: {
                customer: true,
                garments: true,
              },
            },
          },
          orderBy: { isAssembled: "asc" },
        });
      }

      if (!garment || !garment.order) {
        return NextResponse.json({ error: `Garment tag or Order '${tagCode}' not found in active plant queue.` }, { status: 404 });
      }

      const order = garment.order;

      // Determine or assign slot
      const existingSlot = order.garments.find((g) => g.assemblySlot)?.assemblySlot;
      const assignedSlot = targetSlot || existingSlot || `SLOT-${order.orderNumber.slice(-3)}`;

      // Update garment as assembled
      const updatedGarment = await db.garment.update({
        where: { id: garment.id },
        data: {
          isAssembled: true,
          assembledAt: new Date(),
          assemblySlot: assignedSlot,
        },
      });

      // Update all sister garments of this order with the same slot if not assigned
      await db.garment.updateMany({
        where: { orderId: garment.orderId, assemblySlot: null },
        data: { assemblySlot: assignedSlot },
      });

      // Check full order completion
      const allGarments = await db.garment.findMany({ where: { orderId: garment.orderId } });
      const totalCount = allGarments.length;
      const assembledCount = allGarments.filter((g) => g.isAssembled).length;
      const isComplete = totalCount === assembledCount;

      const masterSealCode = isComplete ? `SEAL-${order.orderNumber}-OK` : null;

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "ASSEMBLE_GARMENT_SCAN",
        entity: "Garment",
        entityId: garment.id,
        after: {
          tagCode: garment.tagCode,
          slot: assignedSlot,
          orderNumber: order.orderNumber,
          isComplete,
          assembledCount,
          totalCount,
        },
      });

      return NextResponse.json({
        success: true,
        garment: updatedGarment,
        orderNumber: order.orderNumber,
        customerName: order.customer.name,
        assignedSlot,
        totalCount,
        assembledCount,
        isComplete,
        masterSealCode,
      });
    }

    case "pack_and_seal_order": {
      const { orderId } = payload;
      if (!orderId) return NextResponse.json({ error: "Missing orderId" }, { status: 400 });

      // Mark all garments as PACKED
      await db.garment.updateMany({
        where: { orderId },
        data: { productionStage: "PACKED" },
      });

      // Update order status
      const updatedOrder = await db.order.update({
        where: { id: orderId },
        data: { status: "PACKED" },
        include: { customer: true },
      });

      // Add to OrderStatusHistory
      await db.orderStatusHistory.create({
        data: {
          orderId,
          status: "PACKED",
          userId: actor.userId,
          locationId: updatedOrder.originLocationId,
          note: "Consolidated & sealed in Factory Assembly Bay with Master Hanger Tag",
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "SEAL_PACKED_ORDER",
        entity: "Order",
        entityId: orderId,
        after: { orderNumber: updatedOrder.orderNumber, status: "PACKED" },
      });

      return NextResponse.json({ success: true, order: updatedOrder });
    }

    default:
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  }
});
