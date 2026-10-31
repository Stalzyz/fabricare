import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { canAccessLocation, ForbiddenError } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus, moveGarments, recomputeOrderStatuses } from "@/lib/logistics/db";
import { loadManifest } from "@/lib/logistics/access";
import { allowedResolutions, arrivalState, resolutionNeedsNote } from "@/lib/logistics/pure";

const body = z.object({ resolution: z.enum(["FOUND", "WRITTEN_OFF", "ACCEPTED"]), note: z.string().optional() });

export const POST = route(async (req, actor, { params }) => {
  const input = body.parse(await req.json());
  const m = await loadManifest(params.id, actor.organizationId);
  const allowed =
    canAccessLocation(actor, "discrepancy.resolve", m.fromLocationId) ||
    canAccessLocation(actor, "discrepancy.resolve", m.toLocationId);
  if (!allowed) throw new ForbiddenError("Missing discrepancy.resolve");

  const d = m.discrepancies.find((x) => x.id === params.did);
  if (!d) throw new HttpError(404, "Discrepancy not found");
  if (d.status === "RESOLVED") throw new HttpError(409, "Already resolved");
  if (!allowedResolutions(d.kind).includes(input.resolution)) {
    throw new HttpError(422, `${d.kind} can be resolved as: ${allowedResolutions(d.kind).join(", ")}`);
  }
  if (resolutionNeedsNote(input.resolution) && (input.note ?? "").trim().length < 3) {
    throw new HttpError(422, "A note is required for this resolution");
  }

  const out = await db.$transaction(async (tx) => {
    if (d.kind === "MISSING" && input.resolution === "FOUND" && d.garmentId) {
      await moveGarments(tx, {
        garmentIds: [d.garmentId],
        from: ["MISSING"],
        to: arrivalState(m.type),
        locationId: m.toLocationId,
        manifestId: null,
        userId: actor.userId,
        note: `Found; resolved on ${m.number}`,
      });
      const item = m.items.find((i) => i.garmentId === d.garmentId);
      if (item) await tx.manifestItem.update({ where: { id: item.id }, data: { receivedScannedAt: new Date() } });
      await tx.manifest.update({ where: { id: m.id }, data: { receivedCount: { increment: 1 } } });
      if (item) await recomputeOrderStatuses(tx, [item.garment.orderId], actor.userId, m.toLocationId, `Found on ${m.number}`);
    }

    await tx.discrepancy.update({
      where: { id: d.id },
      data: { status: "RESOLVED", resolution: input.resolution, resolutionNote: input.note, resolvedBy: actor.userId, resolvedAt: new Date() },
    });

    const open = await tx.discrepancy.count({ where: { manifestId: m.id, status: "OPEN" } });
    if (open === 0 && m.status === "DISCREPANCY") await casManifestStatus(tx, m.id, ["DISCREPANCY"], { status: "RECEIVED" });

    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.toLocationId, action: "UPDATE", entity: "Discrepancy", entityId: d.id, before: { status: "OPEN" }, after: { status: "RESOLVED", resolution: input.resolution, note: input.note }, ip: req.headers.get("x-forwarded-for") }, tx);
    return { openRemaining: open };
  });
  return NextResponse.json({ resolved: true, ...out });
});
