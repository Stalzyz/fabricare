import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertPermission, grantsFor } from "@/lib/scope";

const schema = z.object({
  name: z.string().min(2),
  phone: z.string().optional(),
  userId: z.string().optional(), // the user account the driver logs in with
});

export const GET = route(async (_req, actor) => {
  if (grantsFor(actor, "manifest.manage").length === 0) assertPermission(actor, "staff.manage");
  const drivers = await db.driver.findMany({
    where: { organizationId: actor.organizationId, deletedAt: null, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, phone: true },
  });
  return NextResponse.json({ drivers });
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "staff.manage");
  const input = schema.parse(await req.json());
  const driver = await db.$transaction(async (tx) => {
    const d = await tx.driver.create({ data: { organizationId: actor.organizationId, ...input } });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, action: "CREATE", entity: "Driver", entityId: d.id, after: d, ip: req.headers.get("x-forwarded-for") }, tx);
    return d;
  });
  return NextResponse.json({ driver }, { status: 201 });
});
