import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus, emitEvent } from "@/lib/logistics/db";
import { assertCanView, assertManagesEnd, loadManifest } from "@/lib/logistics/access";

const body = z.object({
  kind: z.literal("DAMAGED"), // missing / extra are opened automatically at receipt
  garmentId: z.string(),
  note: z.string().min(3),
});

export const GET = route(async (_req, actor, { params }) => {
  const m = await loadManifest(params.id, actor.organizationId);
  assertCanView(actor, m);
  return NextResponse.json({ discrepancies: m.discrepancies });
});

/** Receiver reports a damaged garment after receipt, before the manifest is closed. */
export const POST = route(async (req, actor, { params }) => {
  const input = body.parse(await req.json());
  const m = await loadManifest(params.id, actor.organizationId);
  assertManagesEnd(actor, m.toLocationId);
  if (m.status !== "RECEIVED" && m.status !== "DISCREPANCY") {
    throw new HttpError(409, `Damage can be reported once the manifest is received (status ${m.status})`);
  }
  if (!m.items.some((i) => i.garmentId === input.garmentId)) throw new HttpError(404, "Garment is not on this manifest");

  const d = await db.$transaction(async (tx) => {
    const created = await tx.discrepancy.create({
      data: { manifestId: m.id, garmentId: input.garmentId, kind: input.kind, note: input.note, createdBy: actor.userId },
    });
    if (m.status === "RECEIVED") await casManifestStatus(tx, m.id, ["RECEIVED"], { status: "DISCREPANCY" });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.toLocationId, action: "CREATE", entity: "Discrepancy", entityId: created.id, after: created, ip: req.headers.get("x-forwarded-for") }, tx);
    return created;
  });
  emitEvent("manifest.discrepancy_opened", { manifestId: m.id, number: m.number, damaged: input.garmentId });
  return NextResponse.json({ discrepancy: d }, { status: 201 });
});
