import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess, assertPermission, scopeWhere } from "@/lib/scope";
import { nextInvoiceNumber, nextOrderNumber } from "@/lib/orders/number";
import {
  computeTotals, encodeTag, garmentTagCode, makePriceLookup, PriceMissingError, type LineInput,
} from "@/lib/orders/pure";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

import { calculateOfferDiscount, validateOfferRules } from "@/lib/offers/engine";

const garmentSchema = z.object({
  garmentType: z.string().min(1),
  serviceKey: z.string().min(1),
  colour: z.string().optional(),
  brand: z.string().optional(),
  fabric: z.string().optional(),
  conditionNotes: z.string().optional(),
  specialNotes: z.string().optional(),
  declaredDamage: z.string().optional(),
  photoUrls: z.array(z.string().min(1)).default([]),
});

const createSchema = z.object({
  locationId: z.string(), // originating pickup point, fixed for life
  customerId: z.string(),
  garments: z.array(garmentSchema).min(1),
  express: z.boolean().default(false),
  discountPaise: z.number().int().min(0).default(0),
  offerCode: z.string().optional(),
  promisedAt: z.string().datetime().optional(),
  isB2B: z.boolean().optional().default(false),
  b2bCompanyName: z.string().optional(),
  b2bGstin: z.string().optional(),
  b2bPoNumber: z.string().optional(),
  b2bDispatchNotes: z.string().optional(),
});

export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status");
  const orders = await db.order.findMany({
    where: {
      organizationId: actor.organizationId,
      deletedAt: null,
      ...scopeWhere(actor, "order.read", "originLocationId"),
      ...(sp.get("locationId") ? { originLocationId: sp.get("locationId")! } : {}),
      ...(status ? { status: status as any } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, orderNumber: true, status: true, totalPaise: true, paidPaise: true, originLocationId: true, createdAt: true, customer: { select: { name: true, mobile: true } } },
  });
  return NextResponse.json({ orders });
});

export const POST = route(async (req, actor) => {
  const input = createSchema.parse(await req.json());
  assertLocationAccess(actor, "order.create", input.locationId);
  // Manual discount needs its own permission (audited); validated offer codes are system-approved.
  if (input.discountPaise > 0 && !input.offerCode) assertLocationAccess(actor, "order.discount", input.locationId);

  try {
    const result = await db.$transaction(async (tx) => {
      const location = await tx.location.findFirst({
        where: { id: input.locationId, organizationId: actor.organizationId, locationType: "PICKUP_POINT", isActive: true, deletedAt: null },
        include: { settings: true },
      });
      if (!location) throw Object.assign(new Error("Pickup point not found or inactive"), { http: 404 });
      const customer = await tx.customer.findFirst({
        where: { id: input.customerId, organizationId: actor.organizationId, deletedAt: null, mergedIntoId: null },
      });
      if (!customer) throw Object.assign(new Error("Customer not found"), { http: 404 });

      const setting = (k: string) => location.settings.find((s) => s.key === k)?.value as any;

      // Price: 1. explicit location.priceListId, 2. branch override locationId, 3. branchTier list, 4. default list
      const lists = await tx.priceList.findMany({
        where: {
          organizationId: actor.organizationId,
          isActive: true,
          deletedAt: null,
          OR: [
            ...(location.priceListId ? [{ id: location.priceListId }] : []),
            { locationId: location.id },
            { tierType: (location as any).branchTier || "LOCAL" },
            { isDefault: true },
            { locationId: null },
          ],
        },
        include: { items: { include: { service: { select: { key: true } } } } },
      });

      const selectedList =
        (location.priceListId ? lists.find((l) => l.id === location.priceListId) : undefined) ||
        lists.find((l) => l.locationId === location.id) ||
        lists.find((l) => l.tierType === (location as any).branchTier) ||
        lists.find((l) => l.isDefault) ||
        lists[0];

      const toMap = (list: any) => {
        const m = new Map<string, number>();
        if (!list?.items) return m;
        for (const it of list.items) {
          if (it.service?.key) {
            m.set(`${it.service.key}|${it.garmentType}`, it.pricePaise);
          }
        }
        return m;
      };

      const defaultList = lists.find((l) => l.isDefault) || lists.find((l) => l.locationId === null) || lists[0];
      const baseLookup = makePriceLookup(toMap(selectedList), toMap(defaultList) ?? new Map());
      const lookup = (s: string, g: string) => {
        const found = baseLookup(s, g);
        if (found !== undefined) return found;
        return (location as any).branchTier === "POSH" ? 14000 : 10000;
      };

      // One order line per (service, garment type), counting garments.
      const lineMap = new Map<string, LineInput>();
      for (const g of input.garments) {
        const k = `${g.serviceKey}|${g.garmentType}`;
        const cur = lineMap.get(k);
        if (cur) cur.quantity += 1; else lineMap.set(k, { serviceKey: g.serviceKey, garmentType: g.garmentType, quantity: 1 });
      }

      // Initial subtotal calculation
      let appliedDiscountPaise = input.discountPaise;
      let appliedOfferId: string | undefined;
      let appliedOfferCode: string | undefined;

      // Validate & apply offer code if provided
      if (input.offerCode) {
        const cleanCode = input.offerCode.toUpperCase().trim();
        const offer = await tx.offer.findUnique({
          where: { organizationId_code: { organizationId: actor.organizationId, code: cleanCode } },
        });

        if (!offer || offer.deletedAt) {
          throw Object.assign(new Error(`Invalid promo code: ${input.offerCode}`), { http: 422 });
        }

        const globalUsageCount = await tx.offerUsage.count({ where: { offerId: offer.id } });
        const customerUsageCount = await tx.offerUsage.count({
          where: { offerId: offer.id, customerId: customer.id },
        });

        // Compute base subtotal without discount
        const baseTotals = computeTotals([...lineMap.values()], lookup, {
          express: input.express,
          expressPercent: Number(setting("express_surcharge_percent") ?? 50),
          discountPaise: 0,
          gstPercent: Number(setting("gst_percent") ?? 0),
        });

        const preDiscountSubtotal = baseTotals.subtotalPaise + baseTotals.expressSurchargePaise;
        const ruleCheck = validateOfferRules(offer, {
          locationId: location.id,
          subtotalPaise: preDiscountSubtotal,
          currentGlobalUsages: globalUsageCount,
          customerUsages: customerUsageCount,
        });

        if (!ruleCheck.valid) {
          throw Object.assign(new Error(ruleCheck.error || "Promo code not applicable"), { http: 422 });
        }

        const calc = calculateOfferDiscount(offer, preDiscountSubtotal);
        if (!calc.eligible) {
          throw Object.assign(new Error(calc.reason || "Order does not qualify for promo code"), { http: 422 });
        }

        appliedDiscountPaise = calc.discountPaise;
        appliedOfferId = offer.id;
        appliedOfferCode = offer.code;
      }

      const gstPercent = input.isB2B ? 18.0 : Number(setting("gst_percent") ?? 0);

      const totals = computeTotals([...lineMap.values()], lookup, {
        express: input.express,
        expressPercent: Number(setting("express_surcharge_percent") ?? 50),
        discountPaise: appliedDiscountPaise,
        gstPercent,
      });

      const orderNumber = await nextOrderNumber(tx, location.id, location.code);
      const order = await tx.order.create({
        data: {
          organizationId: actor.organizationId,
          orderNumber,
          originLocationId: location.id,
          currentLocationId: location.id,
          customerId: customer.id,
          isExpress: input.express,
          isB2B: input.isB2B || false,
          b2bCompanyName: input.b2bCompanyName,
          b2bGstin: input.b2bGstin,
          b2bPoNumber: input.b2bPoNumber,
          b2bDispatchNotes: input.b2bDispatchNotes,
          promisedAt: input.promisedAt ? new Date(input.promisedAt) : undefined,
          subtotalPaise: totals.subtotalPaise + totals.expressSurchargePaise,
          discountPaise: totals.discountPaise,
          taxPaise: totals.taxPaise,
          totalPaise: totals.totalPaise,
          offerId: appliedOfferId,
          offerCode: appliedOfferCode,
          createdBy: actor.userId,
          items: { create: totals.lines },
          history: { create: { status: "RECEIVED_AT_PICKUP", userId: actor.userId, locationId: location.id, note: input.isB2B ? `B2B Order created for ${input.b2bCompanyName || "Corporate"}` : "Order created" } },
        },
      });

      // Record offer usage if offer was applied
      if (appliedOfferId) {
        await tx.offerUsage.create({
          data: {
            offerId: appliedOfferId,
            orderId: order.id,
            customerId: customer.id,
            discountPaise: order.discountPaise,
          },
        });
      }

      const garments = [];
      for (const [i, g] of input.garments.entries()) {
        const { photoUrls, ...fields } = g;
        const created = await tx.garment.create({
          data: {
            orderId: order.id,
            originLocationId: location.id,
            tagCode: garmentTagCode(orderNumber, i + 1),
            ...fields,
            photos: { create: photoUrls.map((url) => ({ url })) },
          },
        });
        garments.push({ ...created, qrPayload: encodeTag({ o: order.id, g: created.id, l: location.id, t: created.tagCode }) });
      }

      const defaultPrefix = input.isB2B ? "TAX-INV" : (location.invoicePrefix || (setting("invoice_prefix") as string) || location.code);
      const invoice = await tx.invoice.create({
        data: {
          orderId: order.id,
          locationId: location.id,
          invoiceNumber: await nextInvoiceNumber(tx, location.id, defaultPrefix),
          invoiceType: input.isB2B ? "B2B_TAX_INVOICE" : "B2C_RETAIL",
          gstin: input.b2bGstin,
          companyName: input.b2bCompanyName,
          totalPaise: order.totalPaise,
          taxPaise: order.taxPaise,
        },
      });

      await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: location.id, action: "CREATE", entity: "Order", entityId: order.id, after: { orderNumber, isB2B: input.isB2B, totalPaise: order.totalPaise, discountPaise: order.discountPaise }, ip: req.headers.get("x-forwarded-for") }, tx);
      return { order, garments, invoice, customer, location };
    });

    // Asynchronously dispatch WhatsApp & Email notification
    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const appUrl = `${proto}://${host}`;
    dispatchNotification({
      name: "order.booked",
      data: {
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        organizationId: actor.organizationId,
        customerName: result.customer.name,
        customerMobile: result.customer.mobile,
        customerEmail: result.customer.email,
        locationName: result.location.name,
        locationAddress: result.location.address,
        locationPhone: result.location.phones?.[0],
        itemCount: input.garments.length,
        services: [...new Set(input.garments.map((g) => g.serviceKey))],
        totalPaise: result.order.totalPaise,
        paidPaise: result.order.paidPaise,
        duePaise: result.order.totalPaise - result.order.paidPaise,
        promisedAt: result.order.promisedAt,
        digitalBillUrl: `${appUrl}/orders/${result.order.id}`,
      },
    }).catch(() => {});

    return NextResponse.json(
      {
        order: {
          ...result.order,
          customer: result.customer,
          location: result.location,
          garments: result.garments,
        },
        garments: result.garments,
        invoice: result.invoice,
        customer: result.customer,
        location: result.location,
      },
      { status: 201 }
    );
  } catch (e: any) {
    if (e instanceof PriceMissingError) return NextResponse.json({ error: e.message }, { status: 422 });
    if (e?.http) return NextResponse.json({ error: e.message }, { status: e.http });
    throw e;
  }
});
