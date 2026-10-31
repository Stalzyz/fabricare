import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus } from "@/lib/logistics/db";
import { assertManagesEnd, loadManifest } from "@/lib/logistics/access";
import { canClose } from "@/lib/logistics/pure";

/** Closing is blocked while any discrepancy is open. */
export const POST = route(async (req, actor, { params }) => {
  const m = await loadManifest(params.id, actor.organizationId);
  assertManagesEnd(actor, m.toLocationId);

  await db.$transaction(async (tx) => {
    const open = await tx.discrepancy.count({ where: { manifestId: m.id, status: "OPEN" } });
    const check = canClose(m.status as any, open);
    if (!check.ok) throw new HttpError(409, check.reason!, { openDiscrepancies: open });
    await casManifestStatus(tx, m.id, ["RECEIVED"], { status: "CLOSED", closedAt: new Date() });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.toLocationId, action: "UPDATE", entity: "Manifest", entityId: m.id, before: { status: "RECEIVED" }, after: { status: "CLOSED" }, ip: req.headers.get("x-forwarded-for") }, tx);
  });
  return NextResponse.json({ status: "CLOSED" });
});
