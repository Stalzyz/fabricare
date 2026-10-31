import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { ForbiddenError } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus, moveGarments, recomputeOrderStatuses } from "@/lib/logistics/db";
import { isAssignedDriver, loadManifest } from "@/lib/logistics/access";
import { departState, transitState } from "@/lib/logistics/pure";
import { hashOtp, newOtp, proofRecord, proofSchema, verifyProof } from "@/lib/logistics/proof";

/** The assigned driver takes custody (OTP from the sender, signature, or manifest scan). */
export const POST = route(async (req, actor, { params }) => {
  const proof = proofSchema.parse(await req.json());
  const m = await loadManifest(params.id, actor.organizationId);
  if (!isAssignedDriver(actor, m)) throw new ForbiddenError("Only the assigned driver can take custody");
  if (m.status !== "PACKED") throw new HttpError(409, `Manifest is ${m.status}, not PACKED`);
  if (!verifyProof(proof, m.senderOtpHash, m.number)) throw new HttpError(401, "Handover proof rejected");

  const receiverOtp = newOtp();
  const garmentIds = m.items.map((i) => i.garmentId);

  await db.$transaction(async (tx) => {
    await casManifestStatus(tx, m.id, ["PACKED"], {
      status: "IN_TRANSIT",
      departedAt: new Date(),
      senderProof: proofRecord(proof, actor.userId),
      receiverOtpHash: hashOtp(receiverOtp),
    });
    // Custody leaves the sending location and is "in the vehicle" (no location).
    await moveGarments(tx, {
      garmentIds,
      from: [departState(m.type)],
      to: transitState(m.type),
      locationId: null,
      userId: actor.userId,
      manifestId: m.id,
      note: `Taken by driver on ${m.number}`,
    });
    await recomputeOrderStatuses(tx, m.items.map((i) => i.garment.orderId), actor.userId, m.fromLocationId, `In transit on ${m.number}`);
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.fromLocationId, action: "UPDATE", entity: "Manifest", entityId: m.id, before: { status: "PACKED" }, after: { status: "IN_TRANSIT", proof: proof.method }, ip: req.headers.get("x-forwarded-for") }, tx);
  });
  // Shown on the driver's phone; the receiver enters it on arrival.
  return NextResponse.json({ status: "IN_TRANSIT", receiverOtp });
});
