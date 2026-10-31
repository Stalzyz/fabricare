import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { normalizeMobile } from "@/lib/mobile";
import { assertPermission } from "@/lib/scope";
import { findPossibleDuplicates } from "@/lib/customers-pure";

const createSchema = z.object({
  name: z.string().min(2),
  mobile: z.string(),
  alternateMobile: z.string().optional(),
  email: z.string().email().optional(),
  isB2B: z.boolean().default(false),
  companyName: z.string().optional(),
  gstin: z.string().optional(),
  companyAddress: z.string().optional(),
  creditDays: z.number().default(30),
  confirmDuplicate: z.boolean().default(false), // staff acknowledged the fuzzy-match warning
});

// Counter staff see profile and dues, never internal notes from other locations.
const PUBLIC_FIELDS = {
  id: true,
  code: true,
  name: true,
  mobile: true,
  alternateMobile: true,
  email: true,
  isB2B: true,
  companyName: true,
  gstin: true,
  companyAddress: true,
  creditDays: true,
  createdAt: true,
} as const;

export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  const b2bOnly = new URL(req.url).searchParams.get("b2b") === "true";

  const customerFields = {
    ...PUBLIC_FIELDS,
    loyaltyTier: true,
    walletBalancePaise: true,
    starchPreference: true,
    isHypoallergenic: true,
    _count: { select: { orders: true } },
  };

  const baseWhere: any = {
    organizationId: actor.organizationId,
    deletedAt: null,
    mergedIntoId: null,
    ...(b2bOnly ? { isB2B: true } : {}),
  };

  if (!q) {
    const customers = await db.customer.findMany({
      where: baseWhere,
      select: customerFields,
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ customers });
  }

  const mobile = normalizeMobile(q);
  const customers = await db.customer.findMany({
    where: {
      ...baseWhere,
      OR: [
        ...(mobile ? [{ mobile }] : []),
        { name: { contains: q, mode: "insensitive" as const } },
        { code: { equals: q, mode: "insensitive" as const } },
        { companyName: { contains: q, mode: "insensitive" as const } },
        { gstin: { contains: q, mode: "insensitive" as const } },
      ],
    },
    select: customerFields,
    take: 50,
  });
  return NextResponse.json({ customers });
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.create");
  const input = createSchema.parse(await req.json());
  const mobile = normalizeMobile(input.mobile);
  if (!mobile) return NextResponse.json({ error: "Invalid mobile number" }, { status: 400 });
  const alternate = input.alternateMobile ? normalizeMobile(input.alternateMobile) : null;

  // Same mobile at any location resolves to the existing customer.
  const existing = await db.customer.findUnique({
    where: { organizationId_mobile: { organizationId: actor.organizationId, mobile } },
    select: PUBLIC_FIELDS,
  });
  if (existing) {
    if (input.isB2B || input.companyName) {
      const updated = await db.customer.update({
        where: { id: existing.id },
        data: {
          isB2B: true,
          companyName: input.companyName?.trim() || existing.companyName,
          gstin: input.gstin?.trim() ? input.gstin.trim().toUpperCase() : existing.gstin,
          companyAddress: input.companyAddress?.trim() || existing.companyAddress,
          creditDays: input.creditDays || existing.creditDays || 30,
          name: input.name?.trim() || existing.name,
          email: input.email?.trim() || existing.email,
        },
        select: PUBLIC_FIELDS,
      });
      await audit({ organizationId: actor.organizationId, userId: actor.userId, action: "UPDATE", entity: "Customer", entityId: updated.id, after: updated, ip: req.headers.get("x-forwarded-for") });
      return NextResponse.json({ customer: updated, existing: true, updated: true });
    }
    return NextResponse.json({ customer: existing, existing: true });
  }

  if (!input.confirmDuplicate && !input.isB2B) {
    const pool = await db.customer.findMany({
      where: { organizationId: actor.organizationId, deletedAt: null, mergedIntoId: null },
      select: { id: true, name: true, mobile: true, alternateMobile: true },
    });
    const dupes = findPossibleDuplicates({ name: input.name, mobile, alternateMobile: alternate }, pool);
    if (dupes.length > 0) {
      return NextResponse.json({ error: "Possible duplicate customer exists", warning: "Possible duplicate customers", possibleDuplicates: dupes }, { status: 409 });
    }
  }

  const customer = await db.$transaction(async (tx) => {
    const c = await tx.customer.create({
      data: {
        organizationId: actor.organizationId,
        name: input.name,
        mobile,
        alternateMobile: alternate,
        email: input.email,
        isB2B: Boolean(input.isB2B),
        companyName: input.companyName?.trim() || null,
        gstin: input.gstin?.trim() ? input.gstin.trim().toUpperCase() : null,
        companyAddress: input.companyAddress?.trim() || null,
        creditDays: input.creditDays || 30,
        createdBy: actor.userId,
      },
      select: PUBLIC_FIELDS,
    });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, action: "CREATE", entity: "Customer", entityId: c.id, after: c, ip: req.headers.get("x-forwarded-for") }, tx);
    return c;
  });
  return NextResponse.json({ customer, existing: false }, { status: 201 });
});
