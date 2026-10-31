import type { Prisma } from "@prisma/client";
import {
  canMoveGarment, orderStatusForGarments, type CustodyState, type ManifestType,
} from "./pure";

type Tx = Prisma.TransactionClient;

import { HttpError } from "../http-error";
export { HttpError };

/**
 * Atomic custody change. The UPDATE is guarded by the expected current state,
 * so if anything moved a garment concurrently the whole transaction fails with
 * 409 and nothing is half-applied. Every move writes a GarmentMovement row.
 */
export async function moveGarments(
  tx: Tx,
  o: {
    garmentIds: string[];
    from: CustodyState[];
    to: CustodyState;
    locationId: string | null;
    manifestId?: string | null; // undefined = leave unchanged
    userId: string;
    note?: string;
  }
) {
  if (o.garmentIds.length === 0) return;
  if (!o.from.every((f) => canMoveGarment(f, o.to))) {
    throw new HttpError(500, `Illegal custody transition to ${o.to}`);
  }
  const before = await tx.garment.findMany({
    where: { id: { in: o.garmentIds } },
    select: { id: true, custodyState: true, custodyLocationId: true },
  });
  const res = await tx.garment.updateMany({
    where: { id: { in: o.garmentIds }, custodyState: { in: o.from } },
    data: {
      custodyState: o.to,
      custodyLocationId: o.locationId,
      ...(o.manifestId !== undefined ? { custodyManifestId: o.manifestId } : {}),
    },
  });
  if (res.count !== o.garmentIds.length || before.length !== o.garmentIds.length) {
    throw new HttpError(409, "Garment custody changed concurrently; retry");
  }
  await tx.garmentMovement.createMany({
    data: before.map((g) => ({
      garmentId: g.id,
      fromState: g.custodyState,
      toState: o.to,
      fromLocationId: g.custodyLocationId,
      toLocationId: o.locationId,
      manifestId: o.manifestId ?? null,
      userId: o.userId,
      note: o.note,
    })),
  });
}

/** Updates each affected order's status from its garments' custody, with history. */
export async function recomputeOrderStatuses(
  tx: Tx,
  orderIds: string[],
  userId: string,
  locationId: string,
  note: string
) {
  for (const orderId of [...new Set(orderIds)]) {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { id: true, status: true, garments: { select: { custodyState: true } } },
    });
    const next = orderStatusForGarments(order.garments.map((g) => g.custodyState as CustodyState), order.status);
    if (!next) continue;
    await tx.order.update({ where: { id: orderId }, data: { status: next as any } });
    await tx.orderStatusHistory.create({
      data: { orderId, status: next as any, userId, locationId, note },
    });
  }
}

export async function nextManifestNumber(
  tx: Tx,
  locationId: string,
  locationCode: string,
  type: ManifestType,
  now = new Date()
): Promise<string> {
  const period = `${String(now.getUTCFullYear()).slice(-2)}${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  const rows = await tx.$queryRaw<{ lastSeq: number }[]>`
    INSERT INTO "ManifestCounter" ("locationId", "period", "kind", "lastSeq")
    VALUES (${locationId}, ${period}, ${type}::"ManifestType", 1)
    ON CONFLICT ("locationId", "period", "kind")
    DO UPDATE SET "lastSeq" = "ManifestCounter"."lastSeq" + 1
    RETURNING "lastSeq"`;
  const prefix = type === "COLLECTION" ? "CM" : "DM";
  return `${prefix}-${locationCode}-${period}-${String(rows[0].lastSeq).padStart(4, "0")}`;
}

/** Compare-and-set a manifest status; fails with 409 if someone else moved it. */
export async function casManifestStatus(
  tx: Tx,
  manifestId: string,
  from: string[],
  data: (Prisma.ManifestUpdateManyMutationInput | Prisma.ManifestUncheckedUpdateManyInput) & { status: any }
) {
  const res = await tx.manifest.updateMany({ where: { id: manifestId, status: { in: from as any[] } }, data });
  if (res.count !== 1) throw new HttpError(409, "Manifest status changed concurrently; reload and retry");
}

/** Hook for Phase 5 (notifications / automations). Logs for now. */
export function emitEvent(name: string, payload: Record<string, unknown>) {
  console.log(`[event] ${name}`, JSON.stringify(payload));
}
