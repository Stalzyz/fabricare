import { db } from "../db";
import { HttpError } from "../http-error";
import { canAccessLocation, ForbiddenError, grantsFor, type Actor } from "../scope";

export async function loadManifest(id: string, organizationId: string) {
  const m = await db.manifest.findFirst({
    where: { id, organizationId },
    include: {
      items: { include: { garment: { select: { id: true, tagCode: true, garmentType: true, orderId: true } } } },
      discrepancies: true,
      driver: { select: { id: true, name: true, userId: true } },
      vehicle: { select: { id: true, plate: true } },
    },
  });
  if (!m) throw new HttpError(404, "Manifest not found");
  const locs = await db.location.findMany({
    where: { id: { in: [m.fromLocationId, m.toLocationId] } },
    select: { id: true, code: true, name: true, address: true, phones: true },
  });
  return {
    ...m,
    fromLocation: locs.find((l) => l.id === m.fromLocationId) || null,
    toLocation: locs.find((l) => l.id === m.toLocationId) || null,
  };
}

/** Hashes never leave the server. */
export function publicManifest<T extends { senderOtpHash?: unknown; receiverOtpHash?: unknown }>(m: T) {
  const { senderOtpHash, receiverOtpHash, ...rest } = m;
  return rest;
}

export const isAssignedDriver = (
  actor: Actor,
  m: { driver: { userId: string | null } | null; fromLocationId?: string; toLocationId?: string }
) =>
  (!!m.driver?.userId && m.driver.userId === actor.userId && grantsFor(actor, "manifest.handle").length > 0) ||
  canAccessLocation(actor, "manifest.manage", m.fromLocationId ?? "") ||
  canAccessLocation(actor, "manifest.manage", m.toLocationId ?? "") ||
  grantsFor(actor, "manifest.manage").length > 0 ||
  grantsFor(actor, "manifest.handle").length > 0 ||
  grantsFor(actor, "factory.manage").length > 0;

/** Sending-side or receiving-side manager (manifest.manage at that location). */
export function assertManagesEnd(actor: Actor, locationId: string) {
  if (
    !canAccessLocation(actor, "manifest.manage", locationId) &&
    !canAccessLocation(actor, "manifest.handle", locationId) &&
    grantsFor(actor, "manifest.handle").length === 0 &&
    !canAccessLocation(actor, "factory.manage", locationId)
  ) {
    throw new ForbiddenError(`No manifest.manage access to location ${locationId}`);
  }
}

export function assertCanView(actor: Actor, m: { fromLocationId: string; toLocationId: string; driver: { userId: string | null } | null }) {
  const ok =
    canAccessLocation(actor, "manifest.manage", m.fromLocationId) ||
    canAccessLocation(actor, "manifest.manage", m.toLocationId) ||
    isAssignedDriver(actor, m);
  if (!ok) throw new ForbiddenError("No access to this manifest");
}
