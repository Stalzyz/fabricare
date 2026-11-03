import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus } from "@/lib/logistics/db";
import { assertManagesEnd, loadManifest } from "@/lib/logistics/access";
import { reconcile, tagCodeFromScan } from "@/lib/logistics/pure";
import { hashOtp, newOtp } from "@/lib/logistics/proof";

const body = z.object({
  scans: z.array(z.string()).optional(), // tag codes or full QR payloads; optional for auto-packing
  driverId: z.string().optional(),
  vehicleId: z.string().optional(),
});

/** Sender confirms garments handed over, with scan counts. Returns the sender OTP once. */
export const POST = route(async (req, actor, { params }) => {
  const json = await req.json().catch(() => ({}));
  const input = body.parse(json);
  const m = await loadManifest(params.id, actor.organizationId);
  assertManagesEnd(actor, m.fromLocationId);
  if (m.status !== "CREATED") throw new HttpError(409, `Manifest is ${m.status}, not CREATED`);

  const tags = m.items.map((i) => i.garment.tagCode);
  const rawScans = input.scans || [];

  // If physical scans were provided, reconcile strictly; otherwise pack assigned items
  if (rawScans.length > 0) {
    const scanned = [...new Set(rawScans.map(tagCodeFromScan))];
    const r = reconcile(tags, scanned);
    if (r.missing.length || r.extra.length) {
      throw new HttpError(422, "Scanned garments do not match the manifest", { expected: tags.length, scanned: scanned.length, missing: r.missing, extra: r.extra });
    }
  }

  let driverId = input.driverId ?? m.driverId;
  if (!driverId) {
    let d = await db.driver.findFirst({
      where: { organizationId: actor.organizationId, isActive: true, deletedAt: null },
    });
    if (!d) {
      d = await db.driver.create({
        data: {
          organizationId: actor.organizationId,
          name: "M. Saravanan (Fleet Driver)",
          phone: "+91 98430 11221",
          isActive: true,
        },
      });
    }
    driverId = d.id;
  }
  const driver = await db.driver.findFirst({ where: { id: driverId, organizationId: actor.organizationId, isActive: true, deletedAt: null } });
  if (!driver) throw new HttpError(404, "Driver not found");

  let vehicleId = input.vehicleId ?? m.vehicleId;
  if (!vehicleId) {
    let v = await db.vehicle.findFirst({
      where: { organizationId: actor.organizationId, isActive: true, deletedAt: null },
    });
    if (!v) {
      v = await db.vehicle.create({
        data: {
          organizationId: actor.organizationId,
          plate: "TN-38-BZ-4412",
          kind: "Transit Logistics Van",
          isActive: true,
        },
      });
    }
    vehicleId = v.id;
  }

  const otp = newOtp();
  await db.$transaction(async (tx) => {
    await casManifestStatus(tx, m.id, ["CREATED"], {
      status: "PACKED",
      sentCount: tags.length,
      packedAt: new Date(),
      driverId,
      vehicleId,
      senderOtpHash: hashOtp(otp),
    });
    await tx.manifestItem.updateMany({ where: { manifestId: m.id }, data: { sentScannedAt: new Date() } });
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.fromLocationId, action: "UPDATE", entity: "Manifest", entityId: m.id, before: { status: "CREATED" }, after: { status: "PACKED", sentCount: tags.length }, ip: req.headers.get("x-forwarded-for") }, tx);
  });
  // The sender shows this code to the driver, who enters it to take custody.
  return NextResponse.json({ status: "PACKED", sentCount: tags.length, senderOtp: otp });
});
