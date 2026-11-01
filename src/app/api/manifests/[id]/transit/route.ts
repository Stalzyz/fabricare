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
import { dispatchNotification } from "@/lib/notifications/dispatcher";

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

  // Asynchronously dispatch M4: Logistics Transit Manifest & OTP (Driver WhatsApp + Factory Email)
  const driverUser = m.driver?.userId
    ? await db.user.findUnique({ where: { id: m.driver.userId }, select: { mobile: true, email: true } })
    : null;
  const driverMobile = driverUser?.mobile || "";

  if (driverMobile) {
    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const appUrl = `${proto}://${host}`;

    dispatchNotification({
      name: "manifest.dispatched",
      data: {
        manifestId: m.id,
        manifestNumber: m.number,
        organizationId: actor.organizationId,
        sourceLocationName: m.fromLocation?.name || "Pickup Point",
        destinationLocationName: m.toLocation?.name || "Central Plant",
        driverName: m.driver?.name || "Logistics Driver",
        driverMobile,
        vehicleNumber: m.vehicle?.plate,
        receiverOtp,
        hamperCount: Math.max(1, Math.ceil(garmentIds.length / 25)),
        garmentCount: garmentIds.length,
        dispatchTime: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        factoryEmail: "factory@fabricare.app",
        manifestUrl: `${appUrl}/admin/manifests/${m.id}`,
      },
    }).catch((err) => console.error("[Manifest Notification Error]", err));
  }

  // Shown on the driver's phone; the receiver enters it on arrival.
  return NextResponse.json({ status: "IN_TRANSIT", receiverOtp });
});
