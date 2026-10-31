import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertPermission } from "@/lib/scope";

export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");
  const orgId = actor.organizationId;
  const sp = new URL(req.url).searchParams;
  const docType = sp.get("type"); // "proposals" | "proformas" | null (both)

  const [proposals, proformas, b2bCustomers, locations] = await Promise.all([
    docType === "proformas"
      ? []
      : db.b2BProposal.findMany({
          where: { organizationId: orgId },
          include: { customer: { select: { id: true, name: true, mobile: true, companyName: true, gstin: true } } },
          orderBy: { createdAt: "desc" },
        }),
    docType === "proposals"
      ? []
      : db.b2BProformaInvoice.findMany({
          where: { organizationId: orgId },
          include: { customer: { select: { id: true, name: true, mobile: true, companyName: true, gstin: true } } },
          orderBy: { createdAt: "desc" },
        }),
    db.customer.findMany({
      where: { organizationId: orgId, isB2B: true, deletedAt: null },
      select: {
        id: true,
        name: true,
        mobile: true,
        email: true,
        companyName: true,
        gstin: true,
        companyAddress: true,
        creditDays: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    db.location.findMany({
      where: { organizationId: orgId, locationType: "PICKUP_POINT", isActive: true, deletedAt: null },
      select: { id: true, code: true, name: true, branchTier: true, brandName: true },
      orderBy: { code: "asc" },
    }),
  ]);

  return NextResponse.json({
    proposals,
    proformas,
    b2bCustomers,
    locations,
  });
});

const proposalSchema = z.object({
  action: z.literal("create_proposal"),
  customerId: z.string(),
  companyName: z.string().min(2),
  contactPerson: z.string().optional(),
  contactMobile: z.string().optional(),
  contactEmail: z.string().optional(),
  billingCycle: z.string().default("NET_30"),
  estimatedMonthlyPcs: z.number().int().default(100),
  estimatedMonthlyPaise: z.number().int().default(0),
  rateSchedule: z.array(
    z.object({
      serviceKey: z.string(),
      garmentType: z.string(),
      negotiatedRatePaise: z.number().int(),
      standardRatePaise: z.number().int().optional(),
      discountPercent: z.number().optional(),
    })
  ),
  slaHours: z.number().int().default(48),
  pickupFrequency: z.string().default("3x Per Week"),
  specialTerms: z.string().optional(),
  validDays: z.number().int().default(30),
});

const proformaSchema = z.object({
  action: z.literal("create_proforma"),
  customerId: z.string(),
  companyName: z.string().min(2),
  gstin: z.string().optional(),
  companyAddress: z.string().optional(),
  contactPerson: z.string().optional(),
  contactMobile: z.string().optional(),
  locationId: z.string().optional(),
  lineItems: z.array(
    z.object({
      description: z.string(),
      sacCode: z.string().default("998714"),
      quantity: z.number().int().min(1),
      unitRatePaise: z.number().int().min(1),
      taxablePaise: z.number().int(),
      cgstPaise: z.number().int(),
      sgstPaise: z.number().int(),
      totalPaise: z.number().int(),
    })
  ),
  taxablePaise: z.number().int(),
  cgstPaise: z.number().int(),
  sgstPaise: z.number().int(),
  grandTotalPaise: z.number().int(),
  paymentTerms: z.string().default("100% Advance before processing"),
  validDays: z.number().int().default(15),
  notes: z.string().optional(),
});

const convertSchema = z.object({
  action: z.literal("convert_to_order"),
  proformaId: z.string(),
  locationId: z.string(),
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.create");
  const orgId = actor.organizationId;
  const body = await req.json();

  if (body.action === "create_proposal") {
    const input = proposalSchema.parse(body);
    const count = await db.b2BProposal.count({ where: { organizationId: orgId } });
    const proposalNumber = `PROP-202610-${String(count + 1).padStart(4, "0")}`;

    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + input.validDays);

    const proposal = await db.b2BProposal.create({
      data: {
        organizationId: orgId,
        proposalNumber,
        customerId: input.customerId,
        companyName: input.companyName,
        contactPerson: input.contactPerson,
        contactMobile: input.contactMobile,
        contactEmail: input.contactEmail,
        validUntil,
        billingCycle: input.billingCycle,
        estimatedMonthlyPcs: input.estimatedMonthlyPcs,
        estimatedMonthlyPaise: input.estimatedMonthlyPaise,
        rateSchedule: input.rateSchedule,
        slaHours: input.slaHours,
        pickupFrequency: input.pickupFrequency,
        specialTerms: input.specialTerms,
        status: "DRAFT",
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "CREATE",
      entity: "B2BProposal",
      entityId: proposal.id,
      after: { proposalNumber, companyName: input.companyName },
    });

    return NextResponse.json({ success: true, proposal }, { status: 201 });
  }

  if (body.action === "create_proforma") {
    const input = proformaSchema.parse(body);
    const count = await db.b2BProformaInvoice.count({ where: { organizationId: orgId } });
    const loc = input.locationId
      ? await db.location.findUnique({ where: { id: input.locationId }, select: { code: true } })
      : null;
    const locCode = loc?.code || "HQ";
    const piNumber = `PI-202610-${locCode}-${String(count + 1).padStart(4, "0")}`;

    const validUntil = new Date();
    validUntil.setDate(validUntil.getDate() + input.validDays);

    // Fetch org bank details for Proforma
    const config = await db.organizationConfig.findUnique({ where: { organizationId: orgId } });
    const bankDetails = config
      ? {
          bankName: config.bankName || "HDFC Bank",
          accountNumber: config.accountNumber || "50200012345678",
          ifscCode: config.ifscCode || "HDFC0001234",
          upiId: config.upiId || "fabricare@hdfcbank",
        }
      : null;

    const proforma = await db.b2BProformaInvoice.create({
      data: {
        organizationId: orgId,
        piNumber,
        customerId: input.customerId,
        companyName: input.companyName,
        gstin: input.gstin?.toUpperCase() || null,
        companyAddress: input.companyAddress || null,
        contactPerson: input.contactPerson || null,
        contactMobile: input.contactMobile || null,
        locationId: input.locationId || null,
        lineItems: input.lineItems,
        taxablePaise: input.taxablePaise,
        cgstPaise: input.cgstPaise,
        sgstPaise: input.sgstPaise,
        igstPaise: 0,
        grandTotalPaise: input.grandTotalPaise,
        validUntil,
        paymentTerms: input.paymentTerms,
        bankDetails: bankDetails ?? undefined,
        status: "ISSUED",
        notes: input.notes,
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "CREATE",
      entity: "B2BProformaInvoice",
      entityId: proforma.id,
      after: { piNumber, companyName: input.companyName, grandTotalPaise: input.grandTotalPaise },
    });

    return NextResponse.json({ success: true, proforma }, { status: 201 });
  }

  if (body.action === "convert_to_order") {
    const input = convertSchema.parse(body);
    const proforma = await db.b2BProformaInvoice.findUnique({
      where: { id: input.proformaId },
    });
    if (!proforma) return NextResponse.json({ error: "Proforma Invoice not found" }, { status: 404 });
    if (proforma.status === "CONVERTED_TO_ORDER") {
      return NextResponse.json({ error: "Proforma Invoice already converted to an order" }, { status: 400 });
    }

    // Synthesize garments from lineItems
    const rawItems = (proforma.lineItems as any[]) || [];
    const garments = rawItems.flatMap((item: any) => {
      const count = Number(item.quantity) || 1;
      return Array.from({ length: count }, () => ({
        garmentType: item.garmentType || "LINEN",
        serviceKey: item.serviceKey || "DRY_CLEAN",
        photoUrls: [],
      }));
    });

    // Create the order via POST /api/orders internal route logic
    const location = await db.location.findFirst({
      where: { id: input.locationId, organizationId: orgId, isActive: true },
    });
    if (!location) return NextResponse.json({ error: "Invalid location" }, { status: 400 });

    const orderCount = await db.order.count({ where: { originLocationId: location.id } });
    const yy = String(new Date().getFullYear()).slice(-2);
    const mm = String(new Date().getMonth() + 1).padStart(2, "0");
    const orderNumber = `${location.code}-${yy}${mm}-${String(orderCount + 1).padStart(4, "0")}`;

    const order = await db.order.create({
      data: {
        organizationId: orgId,
        originLocationId: location.id,
        currentLocationId: location.id,
        customerId: proforma.customerId,
        orderNumber,
        status: "RECEIVED_AT_PICKUP",
        isB2B: true,
        b2bCompanyName: proforma.companyName,
        b2bGstin: proforma.gstin,
        totalPaise: proforma.grandTotalPaise,
        paidPaise: 0,
        subtotalPaise: proforma.taxablePaise,
        taxPaise: proforma.cgstPaise + proforma.sgstPaise,
        garments: {
          create: garments.map((g, i) => ({
            tagCode: `${orderNumber}-G${String(i + 1).padStart(2, "0")}`,
            originLocationId: location.id,
            garmentType: g.garmentType,
            serviceKey: g.serviceKey,
            custodyState: "AT_PICKUP",
            productionStage: "RECEIVED",
          })),
        },
        items: {
          create: rawItems.map((item) => ({
            garmentType: item.garmentType || item.description || "LINEN",
            serviceKey: item.serviceKey || "DRY_CLEAN",
            quantity: Number(item.quantity) || 1,
            unitPaise: Number(item.unitRatePaise) || 10000,
            totalPaise: Number(item.totalPaise) || 10000,
          })),
        },
      },
    });

    // Mark Proforma as converted
    await db.b2BProformaInvoice.update({
      where: { id: proforma.id },
      data: {
        status: "CONVERTED_TO_ORDER",
        convertedOrderId: order.id,
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "CONVERT_PROFORMA_TO_ORDER",
      entity: "B2BProformaInvoice",
      entityId: proforma.id,
      after: { orderNumber: order.orderNumber, orderId: order.id },
    });

    return NextResponse.json({ success: true, order, proformaId: proforma.id });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
});
