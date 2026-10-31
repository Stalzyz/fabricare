import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { getDeactivationBlockers } from "@/lib/deactivation";
import { registerDeactivationChecks } from "@/lib/deactivation-checks";

registerDeactivationChecks();

const body = z.object({ active: z.boolean() }); // false = deactivate, true = reactivate

/** GET returns the checklist so the UI can show it before the attempt. */
export const GET = route(async (_req, actor, { params }) => {
  assertLocationAccess(actor, "location.deactivate", params.id);
  return NextResponse.json({ blockers: await getDeactivationBlockers(params.id) });
});

export const POST = route(async (req, actor, { params }) => {
  assertLocationAccess(actor, "location.deactivate", params.id);
  const { active } = body.parse(await req.json());

  if (!active) {
    const blockers = await getDeactivationBlockers(params.id);
    if (blockers.length > 0) {
      return NextResponse.json(
        { error: "Location has unresolved items", blockers },
        { status: 409 }
      );
    }
  }

  const location = await db.$transaction(async (tx) => {
    const before = await tx.location.findFirstOrThrow({
      where: { id: params.id, organizationId: actor.organizationId },
    });
    // History is kept: only the flag changes, nothing is deleted.
    const after = await tx.location.update({
      where: { id: params.id },
      data: { isActive: active, deactivatedAt: active ? null : new Date() },
    });
    await audit(
      { organizationId: actor.organizationId, userId: actor.userId, locationId: params.id, action: "UPDATE", entity: "Location", entityId: params.id, before: { isActive: before.isActive }, after: { isActive: after.isActive }, ip: req.headers.get("x-forwarded-for") },
      tx
    );
    return after;
  });
  return NextResponse.json({ location });
});
