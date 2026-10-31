import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/affiliates
 * Retrieves B2B affiliate referral partners, linked corporate accounts,
 * commission ledger, statutory TDS deductions, and summary metrics.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const url = new URL(req.url);
  const typeFilter = url.searchParams.get("type");
  const statusFilter = url.searchParams.get("status");

  // Fetch partners with relations
  const partners = await db.affiliatePartner.findMany({
    where: {
      organizationId: orgId,
      ...(typeFilter ? { partnerType: typeFilter as any } : {}),
      ...(statusFilter === "active" ? { isActive: true } : statusFilter === "inactive" ? { isActive: false } : {}),
    },
    include: {
      referredClients: {
        select: {
          id: true,
          name: true,
          companyName: true,
          mobile: true,
          gstin: true,
          createdAt: true,
          orders: {
            select: {
              id: true,
              totalPaise: true,
              paidPaise: true,
            },
          },
        },
      },
      commissions: {
        select: {
          id: true,
          grossAmountPaise: true,
          tdsDeductedPaise: true,
          netPayablePaise: true,
          status: true,
          paidAt: true,
          payoutMethod: true,
          paymentReference: true,
          createdAt: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Recent commissions ledger (across all partners)
  const recentCommissions = await db.affiliateCommission.findMany({
    where: { organizationId: orgId },
    include: {
      partner: {
        select: { id: true, name: true, code: true, partnerType: true, upiId: true, bankName: true, accountNumber: true, ifscCode: true },
      },
      customer: {
        select: { id: true, name: true, companyName: true, mobile: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  // Available B2B Corporate Customers that can be linked
  const b2bCustomers = await db.customer.findMany({
    where: {
      organizationId: orgId,
      deletedAt: null,
      isB2B: true,
    },
    select: {
      id: true,
      name: true,
      companyName: true,
      mobile: true,
      gstin: true,
      affiliatePartnerId: true,
      affiliatePartner: { select: { id: true, name: true, code: true } },
    },
    orderBy: { name: "asc" },
  });

  // Compute aggregated summaries
  let totalGrossPaise = 0;
  let totalTdsPaise = 0;
  let totalNetPaidPaise = 0;
  let totalNetPendingPaise = 0;
  let totalReferredClients = 0;

  const partnerSummaries = partners.map((p) => {
    let partnerGross = 0;
    let partnerTds = 0;
    let partnerPaid = 0;
    let partnerPending = 0;
    let totalClientRevenuePaise = 0;

    for (const c of p.commissions) {
      partnerGross += c.grossAmountPaise;
      partnerTds += c.tdsDeductedPaise;
      if (c.status === "PAID") {
        partnerPaid += c.netPayablePaise;
      } else if (c.status === "PENDING" || c.status === "APPROVED") {
        partnerPending += c.netPayablePaise;
      }
    }

    for (const client of p.referredClients) {
      for (const order of client.orders) {
        totalClientRevenuePaise += order.paidPaise;
      }
    }

    totalGrossPaise += partnerGross;
    totalTdsPaise += partnerTds;
    totalNetPaidPaise += partnerPaid;
    totalNetPendingPaise += partnerPending;
    totalReferredClients += p.referredClients.length;

    return {
      ...p,
      metrics: {
        clientCount: p.referredClients.length,
        totalClientRevenuePaise,
        grossCommissionPaise: partnerGross,
        tdsDeductedPaise: partnerTds,
        netPaidPaise: partnerPaid,
        netPendingPaise: partnerPending,
      },
    };
  });

  return NextResponse.json({
    partners: partnerSummaries,
    recentCommissions,
    b2bCustomers,
    metrics: {
      totalPartners: partners.length,
      activePartners: partners.filter((p) => p.isActive).length,
      totalReferredClients,
      totalGrossPaise,
      totalTdsPaise,
      totalNetPaidPaise,
      totalNetPendingPaise,
    },
  });
});

/**
 * POST /api/admin/affiliates
 * Actions:
 *  - create_partner: Register new B2B referral affiliate
 *  - update_partner: Update partner details or toggle active status
 *  - bind_customer: Link a corporate customer to an affiliate partner
 *  - accrue_commission: Accrue commission on realized B2B business
 *  - process_payout: Approve and disburse pending commissions with TDS tracking
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.create");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, payload } = body;

  if (!action) {
    return NextResponse.json({ error: "Missing required parameter: action" }, { status: 400 });
  }

  // 1. CREATE PARTNER
  if (action === "create_partner") {
    const {
      code,
      name,
      contactPerson,
      mobile,
      email,
      partnerType = "HOTEL_CONCIERGE",
      commissionModel = "TRAILING_REV_SHARE",
      commissionRate = 5.0,
      trailingMonths = 12,
      panNumber,
      gstin,
      bankName,
      accountNumber,
      ifscCode,
      upiId,
      preferCredits = false,
    } = payload || {};

    if (!name || !code || !mobile) {
      return NextResponse.json({ error: "Partner name, referral code, and mobile number are required" }, { status: 400 });
    }

    const cleanCode = code.toUpperCase().trim().replace(/[^A-Z0-9_-]/g, "");

    // Check duplicate code
    const existing = await db.affiliatePartner.findFirst({
      where: { organizationId: orgId, code: cleanCode },
    });
    if (existing) {
      return NextResponse.json({ error: `Referral code ${cleanCode} is already in use.` }, { status: 409 });
    }

    const partner = await db.affiliatePartner.create({
      data: {
        organizationId: orgId,
        code: cleanCode,
        name: name.trim(),
        contactPerson: (contactPerson || name).trim(),
        mobile: mobile.trim(),
        email: email?.trim() || null,
        partnerType,
        commissionModel,
        commissionRate: Number(commissionRate),
        trailingMonths: trailingMonths ? Number(trailingMonths) : 12,
        panNumber: panNumber?.toUpperCase().trim() || null,
        gstin: gstin?.toUpperCase().trim() || null,
        bankName: bankName?.trim() || null,
        accountNumber: accountNumber?.trim() || null,
        ifscCode: ifscCode?.toUpperCase().trim() || null,
        upiId: upiId?.trim() || null,
        preferCredits: !!preferCredits,
        isActive: true,
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "affiliate.created",
      entity: "AffiliatePartner",
      entityId: partner.id,
      after: { name: partner.name, code: partner.code, partnerType: partner.partnerType },
    });

    return NextResponse.json({ partner });
  }

  // 2. UPDATE PARTNER
  if (action === "update_partner") {
    const { id, ...updates } = payload || {};
    if (!id) return NextResponse.json({ error: "Missing partner id" }, { status: 400 });

    const partner = await db.affiliatePartner.update({
      where: { id },
      data: {
        ...(updates.name ? { name: updates.name.trim() } : {}),
        ...(updates.contactPerson ? { contactPerson: updates.contactPerson.trim() } : {}),
        ...(updates.mobile ? { mobile: updates.mobile.trim() } : {}),
        ...(updates.email !== undefined ? { email: updates.email?.trim() || null } : {}),
        ...(updates.partnerType ? { partnerType: updates.partnerType } : {}),
        ...(updates.commissionModel ? { commissionModel: updates.commissionModel } : {}),
        ...(updates.commissionRate !== undefined ? { commissionRate: Number(updates.commissionRate) } : {}),
        ...(updates.trailingMonths !== undefined ? { trailingMonths: Number(updates.trailingMonths) } : {}),
        ...(updates.panNumber !== undefined ? { panNumber: updates.panNumber?.toUpperCase().trim() || null } : {}),
        ...(updates.gstin !== undefined ? { gstin: updates.gstin?.toUpperCase().trim() || null } : {}),
        ...(updates.bankName !== undefined ? { bankName: updates.bankName?.trim() || null } : {}),
        ...(updates.accountNumber !== undefined ? { accountNumber: updates.accountNumber?.trim() || null } : {}),
        ...(updates.ifscCode !== undefined ? { ifscCode: updates.ifscCode?.toUpperCase().trim() || null } : {}),
        ...(updates.upiId !== undefined ? { upiId: updates.upiId?.trim() || null } : {}),
        ...(updates.preferCredits !== undefined ? { preferCredits: !!updates.preferCredits } : {}),
        ...(updates.isActive !== undefined ? { isActive: !!updates.isActive } : {}),
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "affiliate.updated",
      entity: "AffiliatePartner",
      entityId: partner.id,
      after: updates,
    });

    return NextResponse.json({ partner });
  }

  // 3. BIND CUSTOMER TO PARTNER
  if (action === "bind_customer") {
    const { customerId, partnerId } = payload || {};
    if (!customerId) return NextResponse.json({ error: "Customer ID is required" }, { status: 400 });

    const customer = await db.customer.findUnique({
      where: { id: customerId },
    });
    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    const updated = await db.customer.update({
      where: { id: customerId },
      data: {
        affiliatePartnerId: partnerId || null,
        isB2B: true, // Ensure marked as B2B account
      },
      include: { affiliatePartner: { select: { id: true, name: true, code: true } } },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "affiliate.customer_bound",
      entity: "Customer",
      entityId: customer.id,
      after: { customerName: customer.name, partnerId },
    });

    return NextResponse.json({ customer: updated });
  }

  // 4. ACCRUE COMMISSION (ON REALIZED INVOICE / ORDER)
  if (action === "accrue_commission") {
    const { partnerId, customerId, amountPaise, invoiceId, orderId, itemCount, notes } = payload || {};
    if (!partnerId || !customerId || !amountPaise) {
      return NextResponse.json({ error: "Partner ID, Customer ID, and realized amount are required" }, { status: 400 });
    }

    const partner = await db.affiliatePartner.findUnique({ where: { id: partnerId } });
    if (!partner) return NextResponse.json({ error: "Partner not found" }, { status: 404 });

    let grossAmountPaise = 0;
    if (partner.commissionModel === "TRAILING_REV_SHARE") {
      grossAmountPaise = Math.round(amountPaise * (partner.commissionRate / 100));
    } else if (partner.commissionModel === "FIXED_BOUNTY") {
      grossAmountPaise = Math.round(partner.commissionRate * 100);
    } else if (partner.commissionModel === "UNIT_VOLUME_KICKBACK") {
      const units = itemCount || 1;
      grossAmountPaise = Math.round(units * partner.commissionRate * 100);
    }

    // Statutory Indian TDS (Section 194H: 5% on commission)
    const tdsDeductedPaise = Math.round(grossAmountPaise * 0.05);
    const netPayablePaise = grossAmountPaise - tdsDeductedPaise;

    const commission = await db.affiliateCommission.create({
      data: {
        organizationId: orgId,
        partnerId,
        customerId,
        invoiceId: invoiceId || null,
        orderId: orderId || null,
        grossAmountPaise,
        tdsDeductedPaise,
        netPayablePaise,
        status: "PENDING",
        notes: notes || `Accrued commission for realized B2B business (Gross: ₹${(grossAmountPaise / 100).toFixed(2)}, TDS 5%: ₹${(tdsDeductedPaise / 100).toFixed(2)})`,
      },
    });

    return NextResponse.json({ commission });
  }

  // 5. PROCESS PAYOUT
  if (action === "process_payout") {
    const { commissionIds, payoutMethod = "NEFT", paymentReference, notes } = payload || {};
    if (!commissionIds || !Array.isArray(commissionIds) || commissionIds.length === 0) {
      return NextResponse.json({ error: "Select at least one commission to disburse" }, { status: 400 });
    }

    const updatedCount = await db.affiliateCommission.updateMany({
      where: {
        organizationId: orgId,
        id: { in: commissionIds },
        status: { in: ["PENDING", "APPROVED"] },
      },
      data: {
        status: "PAID",
        paidAt: new Date(),
        payoutMethod,
        paymentReference: paymentReference?.trim() || `PAYOUT-${Date.now()}`,
        notes: notes || `Disbursed via ${payoutMethod} (Ref: ${paymentReference || "Direct"})`,
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "affiliate.payout_processed",
      entity: "AffiliateCommission",
      entityId: commissionIds[0],
      after: { commissionIds, count: updatedCount.count, payoutMethod, paymentReference },
    });

    return NextResponse.json({ message: `Successfully disbursed ${updatedCount.count} commissions via ${payoutMethod}` });
  }

  return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
});
