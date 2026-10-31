import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertPermission, grantsFor } from "@/lib/scope";

const schema = z.object({ plate: z.string().min(4).transform((s) => s.toUpperCase().replace(/\s+/g, "")), kind: z.string().optional() });

export const GET = route(async (_req, actor) => {
  if (grantsFor(actor, "manifest.manage").length === 0) assertPermission(actor, "staff.manage");
  const vehicles = await db.vehicle.findMany({
    where: { organizationId: actor.organizationId, deletedAt: null, isActive: true },
    orderBy: { plate: "asc" },
    select: { id: true, plate: true, kind: true },
  });
  return NextResponse.json({ vehicles });
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "staff.manage");
  const input = schema.parse(await req.json());
  const vehicle = await db.$transaction(async (tx) => {
    const v = await tx.vehicle.create({ data: { organizationId: actor.organizationId, ...input } });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, action: "CREATE", entity: "Vehicle", entityId: v.id, after: v, ip: req.headers.get("x-forwarded-for") }, tx);
    return v;
  });
  return NextResponse.json({ vehicle }, { status: 201 });
});
