import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

const createOfferSchema = z.object({
  code: z.string().min(2).max(30).transform((c) => c.toUpperCase().trim()),
  title: z.string().min(2),
  description: z.string().optional(),
  type: z.enum(["PERCENTAGE", "FLAT_DISCOUNT", "FREE_SERVICE"]).default("PERCENTAGE"),
  value: z.number().int().positive(),
  minOrderPaise: z.number().int().min(0).default(0),
  maxDiscountPaise: z.number().int().positive().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  usageLimit: z.number().int().positive().optional(),
  perCustomerLimit: z.number().int().positive().default(1),
  locationIds: z.array(z.string()).default([]),
});

/**
 * GET /api/offers
 * List offers for the organization.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get("active") === "true";

  const offers = await db.offer.findMany({
    where: {
      organizationId: actor.organizationId,
      deletedAt: null,
      ...(activeOnly ? { isActive: true } : {}),
    },
    include: {
      _count: {
        select: { usages: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    offers: offers.map((o) => ({
      ...o,
      usageCount: o._count.usages,
    })),
  });
});

/**
 * POST /api/offers
 * Create a new offer / promo code.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "pricing.manage");
  const input = createOfferSchema.parse(await req.json());

  // Check if code already exists
  const existing = await db.offer.findUnique({
    where: {
      organizationId_code: {
        organizationId: actor.organizationId,
        code: input.code,
      },
    },
  });

  if (existing && !existing.deletedAt) {
    return NextResponse.json(
      { error: `Offer code '${input.code}' already exists.` },
      { status: 409 }
    );
  }

  const offer = await db.offer.create({
    data: {
      organizationId: actor.organizationId,
      code: input.code,
      title: input.title,
      description: input.description,
      type: input.type,
      value: input.value,
      minOrderPaise: input.minOrderPaise,
      maxDiscountPaise: input.maxDiscountPaise,
      startDate: input.startDate ? new Date(input.startDate) : new Date(),
      endDate: input.endDate ? new Date(input.endDate) : undefined,
      usageLimit: input.usageLimit,
      perCustomerLimit: input.perCustomerLimit,
      locationIds: input.locationIds,
    },
  });

  await audit({
    organizationId: actor.organizationId,
    userId: actor.userId,
    action: "CREATE",
    entity: "Offer",
    entityId: offer.id,
    after: { code: offer.code, type: offer.type, value: offer.value },
    ip: req.headers.get("x-forwarded-for"),
  });

  return NextResponse.json({ offer }, { status: 201 });
});
