import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";

/**
 * GET /api/admin/master-controls
 * Master control data: Dynamic pricing modifiers, Customer 360 wallet/passbooks,
 * Quality claims & reworks, and Cash drawer blind reconciliations.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const [modifiers, customers, claims, cashDrawers, locations] = await Promise.all([
    // 1. Dynamic Pricing Modifiers
    db.pricingModifier.findMany({
      where: { organizationId: actor.organizationId },
      orderBy: [{ modifierType: "asc" }, { name: "asc" }],
    }),

    // 2. Customers with Wardrobe DNA & Wallet Balances
    db.customer.findMany({
      where: { organizationId: actor.organizationId, deletedAt: null },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        loyaltyTier: true,
        walletBalancePaise: true,
        starchPreference: true,
        packagingPreference: true,
        isHypoallergenic: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),

    // 3. Quality & Damage Claims
    db.garmentClaim.findMany({
      where: { organizationId: actor.organizationId },
      include: {
        customer: { select: { name: true, mobile: true } },
        garment: { select: { tagCode: true, garmentType: true, serviceKey: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),

    // 4. Cash Drawer Sessions & Discrepancies
    db.cashDrawerSession.findMany({
      where: { organizationId: actor.organizationId },
      include: {
        location: { select: { name: true, code: true } },
      },
      orderBy: { openedAt: "desc" },
      take: 20,
    }),

    // 5. Locations
    db.location.findMany({
      where: { organizationId: actor.organizationId, deletedAt: null },
      select: { id: true, name: true, code: true, locationType: true },
    }),
  ]);

  return NextResponse.json({
    modifiers,
    customers,
    claims,
    cashDrawers,
    locations,
  });
});

/**
 * POST /api/admin/master-controls
 * Actions:
 * - update_modifier
 * - wallet_credit
 * - resolve_claim
 * - blind_reconcile_drawer
 */
export const POST = route(async (req, actor) => {
  const body = await req.json();
  const { action } = body;

  if (action === "update_modifier") {
    assertPermission(actor, "order.discount");
    const { id, percentageMultiplier, fixedPaise, isActive } = body;
    const updated = await db.pricingModifier.update({
      where: { id },
      data: {
        percentageMultiplier: percentageMultiplier !== undefined ? Number(percentageMultiplier) : undefined,
        fixedPaise: fixedPaise !== undefined ? Number(fixedPaise) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      },
    });
    return NextResponse.json({ success: true, modifier: updated });
  }

  if (action === "wallet_credit") {
    assertPermission(actor, "order.discount");
    const { customerId, amountPaise, description } = body;
    const cust = await db.customer.findUniqueOrThrow({ where: { id: customerId } });

    const newBalance = cust.walletBalancePaise + Number(amountPaise);
    const [updatedCust, tx] = await db.$transaction([
      db.customer.update({
        where: { id: customerId },
        data: { walletBalancePaise: newBalance },
      }),
      db.customerWalletTransaction.create({
        data: {
          organizationId: actor.organizationId,
          customerId,
          amountPaise: Number(amountPaise),
          balanceAfterPaise: newBalance,
          description: description || "Manual Wallet Credit / Goodwill Passbook Adjust",
          reference: `CREDIT-${Date.now().toString().slice(-6)}`,
        },
      }),
    ]);
    return NextResponse.json({ success: true, customer: updatedCust, transaction: tx });
  }

  if (action === "resolve_claim") {
    assertPermission(actor, "order.discount");
    const { claimId, status, compensationAmountPaise, settlementType, notes } = body;

    const claim = await db.garmentClaim.update({
      where: { id: claimId },
      data: {
        status,
        compensationAmountPaise: Number(compensationAmountPaise || 0),
        settlementType,
        notes,
        approvedBy: actor.name || "Operations Manager",
        approvedAt: new Date(),
      },
    });

    // If settlement is wallet credit, also credit the customer's wallet
    if (status === "APPROVED" && settlementType === "WALLET_CREDIT" && compensationAmountPaise > 0) {
      const cust = await db.customer.findUniqueOrThrow({ where: { id: claim.customerId } });
      const newBal = cust.walletBalancePaise + Number(compensationAmountPaise);
      await db.$transaction([
        db.customer.update({
          where: { id: claim.customerId },
          data: { walletBalancePaise: newBal },
        }),
        db.customerWalletTransaction.create({
          data: {
            organizationId: actor.organizationId,
            customerId: claim.customerId,
            amountPaise: Number(compensationAmountPaise),
            balanceAfterPaise: newBal,
            description: `Quality Claim Settlement Voucher (Claim #${claim.id.slice(-6)})`,
            reference: `CLAIM-SETTLE-${claim.id.slice(-6)}`,
          },
        }),
      ]);
    }

    return NextResponse.json({ success: true, claim });
  }

  if (action === "blind_reconcile_drawer") {
    assertPermission(actor, "order.discount");
    const { sessionId, actualCashPaise, notes } = body;

    const session = await db.cashDrawerSession.findUniqueOrThrow({ where: { id: sessionId } });
    const actual = Number(actualCashPaise);
    const expectedTotal = session.openingFloatPaise + session.expectedCashPaise;
    const variance = actual - expectedTotal;

    const reconciled = await db.cashDrawerSession.update({
      where: { id: sessionId },
      data: {
        actualCashPaise: actual,
        variancePaise: variance,
        status: "RECONCILED",
        reconciledAt: new Date(),
        reconciledById: actor.userId,
        notes: notes || (variance === 0 ? "Shift closed: Perfect tally zero discrepancy." : `Variance detected: ₹${variance / 100}`),
      },
    });

    return NextResponse.json({ success: true, session: reconciled, variancePaise: variance });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
});
