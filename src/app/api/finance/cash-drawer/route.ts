import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";
import { audit } from "@/lib/audit";

const openSessionSchema = z.object({
  locationId: z.string().min(1),
  openingFloatPaise: z.number().int().min(0),
  notes: z.string().optional(),
});

/**
 * GET /api/finance/cash-drawer?locationId=...
 * Returns the currently active cash drawer session and real-time cash collections for the shift.
 */
export const GET = route(async (req, actor) => {
  const { searchParams } = new URL(req.url);
  const locationId = searchParams.get("locationId");

  if (!locationId) {
    return NextResponse.json({ error: "locationId is required" }, { status: 400 });
  }

  assertLocationAccess(actor, "order.read", locationId);

  // Find active OPEN session
  const activeSession = await db.cashDrawerSession.findFirst({
    where: {
      locationId,
      status: "OPEN",
    },
    orderBy: { openedAt: "desc" },
  });

  if (!activeSession) {
    return NextResponse.json({
      hasActiveSession: false,
      activeSession: null,
    });
  }

  // Tally cash payments collected during this active session
  const cashPayments = await db.payment.aggregate({
    _sum: { amountPaise: true },
    where: {
      paymentLocationId: locationId,
      method: "CASH",
      createdAt: { gte: activeSession.openedAt },
    },
  });

  // Tally digital payments (UPI, Card, Wallet) collected during this session
  const digitalPayments = await db.payment.groupBy({
    by: ["method"],
    _sum: { amountPaise: true },
    where: {
      paymentLocationId: locationId,
      method: { not: "CASH" },
      createdAt: { gte: activeSession.openedAt },
    },
  });

  const collectedCashPaise = cashPayments._sum?.amountPaise ?? 0;
  const expectedInDrawerPaise = activeSession.openingFloatPaise + collectedCashPaise;

  return NextResponse.json({
    hasActiveSession: true,
    activeSession: {
      id: activeSession.id,
      locationId: activeSession.locationId,
      openedAt: activeSession.openedAt,
      openedById: activeSession.openedById,
      openingFloatPaise: activeSession.openingFloatPaise,
      notes: activeSession.notes,
    },
    liveTally: {
      collectedCashPaise,
      expectedInDrawerPaise,
      digitalBreakdown: digitalPayments.map((d) => ({
        method: d.method,
        totalPaise: d._sum?.amountPaise ?? 0,
      })),
    },
  });
});

/**
 * POST /api/finance/cash-drawer
 * Open a new shift cash drawer session with starting float.
 */
export const POST = route(async (req, actor) => {
  const input = openSessionSchema.parse(await req.json());
  assertLocationAccess(actor, "order.create", input.locationId);

  // Check if an OPEN session already exists
  const existing = await db.cashDrawerSession.findFirst({
    where: {
      locationId: input.locationId,
      status: "OPEN",
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "A cash drawer session is already open for this store. Close it before opening a new shift." },
      { status: 409 }
    );
  }

  const session = await db.cashDrawerSession.create({
    data: {
      organizationId: actor.organizationId,
      locationId: input.locationId,
      openedById: actor.userId,
      openingFloatPaise: input.openingFloatPaise,
      status: "OPEN",
      notes: input.notes,
    },
  });

  await audit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    locationId: input.locationId,
    action: "CREATE",
    entity: "CashDrawerSession",
    entityId: session.id,
    after: { openingFloatPaise: session.openingFloatPaise },
    ip: req.headers.get("x-forwarded-for"),
  });

  return NextResponse.json({ session }, { status: 201 });
});
