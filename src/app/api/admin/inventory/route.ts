import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/inventory
 * Retrieves chemical solvents, spotting reagents, packaging items, and hardware stock.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;

  const items = await db.consumableInventory.findMany({
    where: { organizationId: orgId },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  // Calculate inventory valuation and alert count
  let totalValuationPaise = 0;
  const lowStockAlerts: any[] = [];

  for (const item of items) {
    totalValuationPaise += Math.round(item.currentStock * item.costPerUnitPaise);
    if (item.currentStock <= item.minimumThreshold) {
      lowStockAlerts.push({
        id: item.id,
        name: item.name,
        category: item.category,
        currentStock: item.currentStock,
        minimumThreshold: item.minimumThreshold,
        unit: item.unit,
        deficit: item.minimumThreshold - item.currentStock,
      });
    }
  }

  return NextResponse.json({
    items,
    summary: {
      totalItemsCount: items.length,
      totalValuationPaise,
      lowStockAlertsCount: lowStockAlerts.length,
      lowStockAlerts,
    },
  });
});

/**
 * POST /api/admin/inventory
 * Stock adjustments, batch consumption logging, and threshold configurations.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, payload } = body;

  switch (action) {
    case "adjust_stock": {
      const { id, adjustmentDelta, reason } = payload;
      const item = await db.consumableInventory.findUnique({ where: { id } });
      if (!item) return NextResponse.json({ error: "Item not found" }, { status: 404 });

      const newStock = Math.max(0, item.currentStock + Number(adjustmentDelta));
      const updated = await db.consumableInventory.update({
        where: { id },
        data: {
          currentStock: newStock,
          lastRestockedAt: Number(adjustmentDelta) > 0 ? new Date() : item.lastRestockedAt,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "ADJUST_INVENTORY_STOCK",
        entity: "ConsumableInventory",
        entityId: id,
        before: { stock: item.currentStock },
        after: { stock: newStock, delta: adjustmentDelta, reason },
      });

      return NextResponse.json({ success: true, item: updated });
    }

    case "save_item": {
      const { id, name, category, currentStock, unit, minimumThreshold, costPerUnitPaise, consumptionRate, batchNumber } = payload;
      let item;
      if (id) {
        item = await db.consumableInventory.update({
          where: { id },
          data: {
            name,
            category,
            currentStock: Number(currentStock),
            unit,
            minimumThreshold: Number(minimumThreshold),
            costPerUnitPaise: Number(costPerUnitPaise),
            consumptionRate,
            batchNumber,
          },
        });
      } else {
        item = await db.consumableInventory.create({
          data: {
            organizationId: orgId,
            name,
            category: category || "CHEMICAL",
            currentStock: Number(currentStock) || 0,
            unit: unit || "Units",
            minimumThreshold: Number(minimumThreshold) || 5,
            costPerUnitPaise: Number(costPerUnitPaise) || 0,
            consumptionRate,
            batchNumber,
          },
        });
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: id ? "UPDATE_INVENTORY_ITEM" : "CREATE_INVENTORY_ITEM",
        entity: "ConsumableInventory",
        entityId: item.id,
        after: item,
      });

      return NextResponse.json({ success: true, item });
    }

    default:
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  }
});
