import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { accessibleLocationIds } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { nextManifestNumber } from "@/lib/logistics/db";
import { assertManagesEnd, publicManifest } from "@/lib/logistics/access";
import { validateManifestGarments } from "@/lib/logistics/pure";

const createSchema = z.object({
  type: z.enum(["COLLECTION", "DISPATCH"]),
  fromLocationId: z.string(),
  toLocationId: z.string(),
  garmentIds: z.array(z.string()).min(1),
  driverId: z.string().optional(),
  vehicleId: z.string().optional(),
});

export const GET = route(async (req, actor) => {
  const scope = accessibleLocationIds(actor, "manifest.manage");
  const driver = await db.driver.findFirst({ where: { userId: actor.userId, organizationId: actor.organizationId, deletedAt: null } });
  const status = new URL(req.url).searchParams.get("status");
  const manifests = await db.manifest.findMany({
    where: {
      organizationId: actor.organizationId,
      ...(status ? { status: status as any } : {}),
      // An empty OR matches nothing: no access unless a manager scope or a driver link exists.
      OR: [
        ...(scope === "ALL" ? [{}] : [{ fromLocationId: { in: scope } }, { toLocationId: { in: scope } }]),
        ...(driver ? [{ driverId: driver.id }, { driverId: null }] : []),
        { createdBy: actor.userId },
      ],
    },
    include: {
      driver: { select: { id: true, name: true, phone: true } },
      vehicle: { select: { id: true, plate: true, kind: true } },
      items: {
        include: {
          garment: {
            select: { id: true, tagCode: true, garmentType: true, serviceKey: true, productionStage: true },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  const locIds = [...new Set(manifests.flatMap((m) => [m.fromLocationId, m.toLocationId]))];
  const locations = await db.location.findMany({
    where: { id: { in: locIds } },
    select: { id: true, code: true, name: true, address: true, phones: true },
  });
  const locMap = new Map(locations.map((l) => [l.id, l]));

  const enriched = manifests.map((m) => ({
    ...publicManifest(m),
    fromLocation: locMap.get(m.fromLocationId) || null,
    toLocation: locMap.get(m.toLocationId) || null,
  }));

  return NextResponse.json({ manifests: enriched });
});

export const POST = route(async (req, actor) => {
  const input = createSchema.parse(await req.json());
  assertManagesEnd(actor, input.fromLocationId); // the sending side creates it

  const manifest = await db.$transaction(async (tx) => {
    const locs = await tx.location.findMany({
      where: { id: { in: [input.fromLocationId, input.toLocationId] }, organizationId: actor.organizationId, isActive: true, deletedAt: null },
    });
    const from = locs.find((l) => l.id === input.fromLocationId);
    const to = locs.find((l) => l.id === input.toLocationId);
    if (!from || !to) throw new HttpError(404, "Location not found or inactive");

    const ids = [...new Set(input.garmentIds)];
    const garments = await tx.garment.findMany({
      where: { id: { in: ids }, order: { organizationId: actor.organizationId, deletedAt: null } },
      select: { id: true, originLocationId: true, custodyState: true, custodyLocationId: true, productionStage: true },
    });
    if (garments.length !== ids.length) throw new HttpError(404, "One or more garments not found");

    const problems = validateManifestGarments(
      input.type,
      { id: from.id, kind: from.locationType },
      { id: to.id, kind: to.locationType },
      garments as any
    );
    if (problems.length) throw new HttpError(422, "Manifest is not valid", { problems });

    if (input.driverId) {
      const d = await tx.driver.findFirst({ where: { id: input.driverId, organizationId: actor.organizationId, isActive: true, deletedAt: null } });
      if (!d) throw new HttpError(404, "Driver not found");
    }
    if (input.vehicleId) {
      const v = await tx.vehicle.findFirst({ where: { id: input.vehicleId, organizationId: actor.organizationId, isActive: true, deletedAt: null } });
      if (!v) throw new HttpError(404, "Vehicle not found");
    }

    const number = await nextManifestNumber(tx, from.id, from.code, input.type);
    const m = await tx.manifest.create({
      data: {
        organizationId: actor.organizationId,
        number,
        type: input.type,
        fromLocationId: from.id,
        toLocationId: to.id,
        driverId: input.driverId,
        vehicleId: input.vehicleId,
        expectedCount: ids.length,
        createdBy: actor.userId,
        items: { create: ids.map((garmentId) => ({ garmentId })) },
      },
    });

    // Claim the garments atomically: a garment can sit on only one open manifest.
    const claimed = await tx.garment.updateMany({
      where: { id: { in: ids }, custodyManifestId: null },
      data: { custodyManifestId: m.id },
    });
    if (claimed.count !== ids.length) throw new HttpError(409, "Some garments are already on another open manifest");

    await audit({ organizationId: actor.organizationId, userId: actor.userId, locationId: from.id, action: "CREATE", entity: "Manifest", entityId: m.id, after: { number, type: m.type, expectedCount: m.expectedCount, toLocationId: to.id }, ip: req.headers.get("x-forwarded-for") }, tx);
    return m;
  });
  return NextResponse.json({ manifest: publicManifest(manifest) }, { status: 201 });
});
