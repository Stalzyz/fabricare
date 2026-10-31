import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";

const patchSchema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  phones: z.array(z.string()).optional(),
  pincodes: z.array(z.string().regex(/^\d{6}$/)).optional(),
  openingHours: z.record(z.string()).optional(),
  holidays: z.array(z.string()).optional(),
  colorCode: z.string().optional(),
  invoicePrefix: z.string().optional(),
  invoiceNextNumber: z.number().optional(),
  receiptHeader: z.string().optional(),
  receiptFooter: z.string().optional(),
  upiId: z.string().optional(),
  settings: z.record(z.unknown()).optional(),
});

export const GET = route(async (_req, actor, { params }) => {
  assertLocationAccess(actor, "location.read", params.id);
  const location = await db.location.findFirst({
    where: { id: params.id, organizationId: actor.organizationId, deletedAt: null },
    include: { settings: true },
  });
  if (!location) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ location });
});

export const PATCH = route(async (req, actor, { params }) => {
  assertLocationAccess(actor, "location.update", params.id);
  const { settings, ...fields } = patchSchema.parse(await req.json());

  const updated = await db.$transaction(async (tx) => {
    const before = await tx.location.findFirstOrThrow({
      where: { id: params.id, organizationId: actor.organizationId, deletedAt: null },
    });
    const after = await tx.location.update({ where: { id: params.id }, data: fields });
    for (const [key, value] of Object.entries(settings ?? {})) {
      await tx.locationSetting.upsert({
        where: { locationId_key: { locationId: params.id, key } },
        create: { locationId: params.id, key, value: value as any, updatedBy: actor.userId },
        update: { value: value as any, updatedBy: actor.userId },
      });
    }
    await audit(
      { organizationId: actor.organizationId, userId: actor.userId, locationId: params.id, action: "UPDATE", entity: "Location", entityId: params.id, before, after: { ...after, settings }, ip: req.headers.get("x-forwarded-for") },
      tx
    );
    return after;
  });
  return NextResponse.json({ location: updated });
});
