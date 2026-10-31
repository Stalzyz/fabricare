import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

const clearSettlementSchema = z.object({
  fromLocationId: z.string().min(1),
  toLocationId: z.string().min(1),
  notes: z.string().optional(),
});

/**
 * GET /api/finance/settlements
 * Returns pairwise inter-branch settlement balances and pending ledger entries.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "pricing.manage");

  const locations = await db.location.findMany({
    where: { organizationId: actor.organizationId, deletedAt: null },
    select: { id: true, code: true, name: true, locationType: true },
  });
  const locationMap = new Map(locations.map((l) => [l.id, l]));

  // Pending unsettled entries
  const pendingEntries = await db.settlementEntry.findMany({
    where: {
      settledAt: null,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // Calculate pairwise net matrix
  // Key: "locA->locB" -> amountPaise
  const pairwiseOwed = new Map<string, number>();

  for (const entry of pendingEntries) {
    const key = `${entry.fromLocationId}->${entry.toLocationId}`;
    pairwiseOwed.set(key, (pairwiseOwed.get(key) || 0) + entry.amountPaise);
  }

  // Generate resolved balance pairs
  const matrix: Array<{
    debtorLocation: { id: string; code: string; name: string };
    creditorLocation: { id: string; code: string; name: string };
    grossOwedPaise: number;
    pendingCount: number;
  }> = [];

  for (const [pairKey, amountPaise] of pairwiseOwed.entries()) {
    const [fromId, toId] = pairKey.split("->");
    const debtor = locationMap.get(fromId);
    const creditor = locationMap.get(toId);
    if (!debtor || !creditor) continue;

    const count = pendingEntries.filter(
      (e) => e.fromLocationId === fromId && e.toLocationId === toId
    ).length;

    matrix.push({
      debtorLocation: { id: debtor.id, code: debtor.code, name: debtor.name },
      creditorLocation: { id: creditor.id, code: creditor.code, name: creditor.name },
      grossOwedPaise: amountPaise,
      pendingCount: count,
    });
  }

  // Also fetch recently settled summary
  const recentlySettled = await db.settlementEntry.findMany({
    where: { settledAt: { not: null } },
    orderBy: { settledAt: "desc" },
    take: 20,
  });

  return NextResponse.json({
    settlementMatrix: matrix,
    pendingEntriesCount: pendingEntries.length,
    totalPendingPaise: pendingEntries.reduce((acc, e) => acc + e.amountPaise, 0),
    recentlySettled: recentlySettled.map((s) => ({
      ...s,
      fromLocation: locationMap.get(s.fromLocationId)?.name || s.fromLocationId,
      toLocation: locationMap.get(s.toLocationId)?.name || s.toLocationId,
    })),
  });
});

/**
 * POST /api/finance/settlements
 * Clears pending settlement entries between two branch locations.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "pricing.manage");
  const input = clearSettlementSchema.parse(await req.json());

  const result = await db.settlementEntry.updateMany({
    where: {
      fromLocationId: input.fromLocationId,
      toLocationId: input.toLocationId,
      settledAt: null,
    },
    data: {
      settledAt: new Date(),
    },
  });

  await audit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "UPDATE",
    entity: "SettlementEntry",
    after: {
      fromLocationId: input.fromLocationId,
      toLocationId: input.toLocationId,
      clearedEntriesCount: result.count,
      notes: input.notes,
    },
    ip: req.headers.get("x-forwarded-for"),
  });

  return NextResponse.json({
    success: true,
    clearedCount: result.count,
    clearedAt: new Date(),
  });
});
