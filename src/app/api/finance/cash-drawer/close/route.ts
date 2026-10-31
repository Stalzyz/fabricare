import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";
import { audit } from "@/lib/audit";
import {
  computeDenominationTotal,
  computeCashVariance,
  type DenominationsInput,
} from "@/lib/finance/cash-drawer";

const closeSessionSchema = z.object({
  locationId: z.string().min(1),
  denominations: z.record(z.string(), z.number().int().min(0)),
  notes: z.string().optional(),
});

/**
 * POST /api/finance/cash-drawer/close
 * Close the current cash drawer session, tally denominations, compute variance, and lock register.
 */
export const POST = route(async (req, actor) => {
  const input = closeSessionSchema.parse(await req.json());
  assertLocationAccess(actor, "order.create", input.locationId);

  const activeSession = await db.cashDrawerSession.findFirst({
    where: {
      locationId: input.locationId,
      status: "OPEN",
    },
    orderBy: { openedAt: "desc" },
  });

  if (!activeSession) {
    return NextResponse.json(
      { error: "No open cash drawer session found to close." },
      { status: 404 }
    );
  }

  // Tally cash payments collected during session
  const cashPayments = await db.payment.aggregate({
    _sum: { amountPaise: true },
    where: {
      paymentLocationId: input.locationId,
      method: "CASH",
      createdAt: { gte: activeSession.openedAt },
    },
  });

  const collectedCashPaise = cashPayments._sum?.amountPaise ?? 0;
  const actualCashPaise = computeDenominationTotal(input.denominations as DenominationsInput);

  const varianceResult = computeCashVariance(
    activeSession.openingFloatPaise,
    collectedCashPaise,
    actualCashPaise
  );

  const closedSession = await db.cashDrawerSession.update({
    where: { id: activeSession.id },
    data: {
      status: "CLOSED",
      closedById: actor.userId,
      closedAt: new Date(),
      expectedCashPaise: collectedCashPaise,
      actualCashPaise,
      variancePaise: varianceResult.variancePaise,
      denominations: input.denominations as any,
      notes: input.notes,
    },
  });

  await audit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    locationId: input.locationId,
    action: "UPDATE",
    entity: "CashDrawerSession",
    entityId: closedSession.id,
    after: {
      status: "CLOSED",
      openingFloatPaise: activeSession.openingFloatPaise,
      collectedCashPaise,
      actualCashPaise,
      variancePaise: varianceResult.variancePaise,
      varianceType: varianceResult.type,
    },
    ip: req.headers.get("x-forwarded-for"),
  });

  return NextResponse.json({
    success: true,
    session: closedSession,
    reconciliation: {
      openingFloatPaise: activeSession.openingFloatPaise,
      collectedCashPaise,
      expectedInDrawerPaise: varianceResult.expectedInDrawerPaise,
      actualCashPaise,
      variancePaise: varianceResult.variancePaise,
      varianceType: varianceResult.type,
      isBalanced: varianceResult.isBalanced,
    },
  });
});
