import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { HttpError } from "@/lib/http-error";
import { casManifestStatus, emitEvent, moveGarments, recomputeOrderStatuses } from "@/lib/logistics/db";
import { assertManagesEnd, loadManifest } from "@/lib/logistics/access";
import { arrivalState, reconcile, tagCodeFromScan, transitState } from "@/lib/logistics/pure";
import { proofRecord, proofSchema, verifyProof } from "@/lib/logistics/proof";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

const body = z.object({ scans: z.array(z.string()), proof: proofSchema });

/**
 * Receiver scans what arrived. Sent vs received is compared automatically:
 * a mismatch opens Discrepancy records and blocks closure until resolved.
 */
export const POST = route(async (req, actor, { params }) => {
  const input = body.parse(await req.json());
  const m = await loadManifest(params.id, actor.organizationId);
  assertManagesEnd(actor, m.toLocationId);
  if (m.status !== "IN_TRANSIT") throw new HttpError(409, `Manifest is ${m.status}, not IN_TRANSIT`);
  if (!verifyProof(input.proof, m.receiverOtpHash, m.number)) throw new HttpError(401, "Handover proof rejected");

  const byTag = new Map(m.items.map((i) => [i.garment.tagCode, i]));
  const scanned = [...new Set(input.scans.map(tagCodeFromScan))];
  const r = reconcile([...byTag.keys()], scanned);

  const result = await db.$transaction(async (tx) => {
    const arrived = r.matched.map((t) => byTag.get(t)!);
    const lost = r.missing.map((t) => byTag.get(t)!);

    await moveGarments(tx, {
      garmentIds: arrived.map((i) => i.garmentId),
      from: [transitState(m.type)],
      to: arrivalState(m.type),
      locationId: m.toLocationId,
      manifestId: null, // released from the manifest on arrival
      userId: actor.userId,
      note: `Received on ${m.number}`,
    });
    if (m.type === "COLLECTION") {
      await tx.garment.updateMany({
        where: { id: { in: arrived.map((i) => i.garmentId) } },
        data: { productionStage: "RECEIVED" },
      });
    }
    await tx.manifestItem.updateMany({ where: { id: { in: arrived.map((i) => i.id) } }, data: { receivedScannedAt: new Date() } });

    await moveGarments(tx, {
      garmentIds: lost.map((i) => i.garmentId),
      from: [transitState(m.type)],
      to: "MISSING",
      locationId: null,
      userId: actor.userId,
      note: `Not received on ${m.number}`,
    });

    const discrepancies: { garmentId?: string; kind: "MISSING" | "EXTRA"; note: string }[] = [
      ...lost.map((i) => ({ garmentId: i.garmentId, kind: "MISSING" as const, note: `Tag ${i.garment.tagCode} not scanned at receipt` })),
    ];
    for (const tag of r.extra) {
      const g = await tx.garment.findUnique({ where: { tagCode: tag }, select: { id: true } });
      discrepancies.push({ garmentId: g?.id, kind: "EXTRA", note: `Tag ${tag} scanned but not on this manifest` });
    }
    if (discrepancies.length) {
      await tx.discrepancy.createMany({ data: discrepancies.map((d) => ({ manifestId: m.id, createdBy: actor.userId, ...d })) });
    }

    const status = discrepancies.length ? "DISCREPANCY" : "RECEIVED";
    await casManifestStatus(tx, m.id, ["IN_TRANSIT"], {
      status,
      receivedCount: arrived.length,
      receivedAt: new Date(),
      receiverProof: proofRecord(input.proof, actor.userId),
    });
    await recomputeOrderStatuses(tx, arrived.map((i) => i.garment.orderId), actor.userId, m.toLocationId, `Received on ${m.number}`);
    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: m.toLocationId, action: "UPDATE", entity: "Manifest", entityId: m.id, before: { status: "IN_TRANSIT" }, after: { status, sent: m.sentCount, received: arrived.length, missing: r.missing, extra: r.extra }, ip: req.headers.get("x-forwarded-for") }, tx);
    return { status, discrepancies: discrepancies.length };
  });

  if (result.discrepancies > 0) {
    emitEvent("manifest.discrepancy_opened", { manifestId: m.id, number: m.number, missing: r.missing, extra: r.extra });
  }

  // If dispatch manifest arrived at destination pickup point, notify customers that orders are ready
  if (m.type === "DISPATCH") {
    const arrivedOrderIds = [...new Set(m.items.map((i) => i.garment.orderId))];
    const readyOrders = await db.order.findMany({
      where: { id: { in: arrivedOrderIds }, status: "READY_AT_PICKUP" },
      include: { customer: true, garments: true },
    });

    const destLocation = await db.location.findUnique({ where: { id: m.toLocationId } });
    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const appUrl = `${proto}://${host}`;

    for (const ord of readyOrders) {
      const duePaise = ord.totalPaise - ord.paidPaise;
      const upiId = destLocation?.upiId || "payments@fabricare";
      const upiIntentUrl =
        duePaise > 0
          ? `upi://pay?pa=${upiId}&pn=Fabricare&am=${(duePaise / 100).toFixed(2)}&tr=${ord.orderNumber}&tn=Order_${ord.orderNumber}`
          : null;
      const pickupOtp = ord.orderNumber.slice(-4);

      dispatchNotification({
        name: "order.ready",
        data: {
          orderId: ord.id,
          orderNumber: ord.orderNumber,
          organizationId: actor.organizationId,
          customerName: ord.customer.name,
          customerMobile: ord.customer.mobile,
          customerEmail: ord.customer.email,
          locationName: destLocation?.name || "Pickup Point",
          locationAddress: destLocation?.address,
          locationPhone: destLocation?.phones?.[0],
          itemCount: ord.garments.length,
          duePaise,
          collectionUrl: `${appUrl}/orders/${ord.id}`,
          pickupOtp,
          upiIntentUrl,
        },
      }).catch(() => {});
    }
  }

  return NextResponse.json({ ...result, sent: m.sentCount, received: r.matched.length, missing: r.missing, extra: r.extra });
});
