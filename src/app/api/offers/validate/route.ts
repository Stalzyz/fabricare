import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { calculateOfferDiscount, validateOfferRules } from "@/lib/offers/engine";

const validateSchema = z.object({
  code: z.string().min(1).transform((c) => c.toUpperCase().trim()),
  locationId: z.string().min(1),
  subtotalPaise: z.number().int().positive(),
  customerId: z.string().optional(),
});

/**
 * POST /api/offers/validate
 * Validates a promo code against location, minimum order value, usage limits, and customer eligibility.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = validateSchema.parse(body);

    const location = await db.location.findUnique({
      where: { id: input.locationId },
      select: { organizationId: true, isActive: true },
    });

    if (!location || !location.isActive) {
      return NextResponse.json({ valid: false, error: "Invalid store location" }, { status: 400 });
    }

    const offer = await db.offer.findUnique({
      where: {
        organizationId_code: {
          organizationId: location.organizationId,
          code: input.code,
        },
      },
    });

    if (!offer || offer.deletedAt) {
      return NextResponse.json({ valid: false, error: "Invalid promo code" }, { status: 404 });
    }

    // Check usage counts
    const globalUsageCount = await db.offerUsage.count({
      where: { offerId: offer.id },
    });

    let customerUsageCount = 0;
    if (input.customerId) {
      customerUsageCount = await db.offerUsage.count({
        where: {
          offerId: offer.id,
          customerId: input.customerId,
        },
      });
    }

    const ruleValidation = validateOfferRules(offer, {
      locationId: input.locationId,
      subtotalPaise: input.subtotalPaise,
      currentGlobalUsages: globalUsageCount,
      customerUsages: customerUsageCount,
    });

    if (!ruleValidation.valid) {
      return NextResponse.json({
        valid: false,
        error: ruleValidation.error || "Promo code not applicable",
      }, { status: 422 });
    }

    const calculation = calculateOfferDiscount(offer, input.subtotalPaise);

    if (!calculation.eligible) {
      return NextResponse.json({
        valid: false,
        error: calculation.reason || "Order does not qualify for this offer",
      }, { status: 422 });
    }

    return NextResponse.json({
      valid: true,
      offer: {
        id: offer.id,
        code: offer.code,
        title: offer.title,
        description: offer.description,
        type: offer.type,
        value: offer.value,
        maxDiscountPaise: offer.maxDiscountPaise,
      },
      subtotalPaise: input.subtotalPaise,
      discountPaise: calculation.discountPaise,
      finalTotalPaise: Math.max(0, input.subtotalPaise - calculation.discountPaise),
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ valid: false, error: "Invalid input", issues: error.issues }, { status: 400 });
    }
    console.error("[Offer Validation Error]", error);
    return NextResponse.json({ valid: false, error: "Failed to validate offer" }, { status: 500 });
  }
}
