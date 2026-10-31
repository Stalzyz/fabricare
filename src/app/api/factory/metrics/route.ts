import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";

export const GET = route(async (req, actor) => {
  const sp = new URL(req.url).searchParams;
  const locationId = sp.get("locationId");
  if (!locationId) {
    return NextResponse.json({ error: "locationId is required" }, { status: 400 });
  }

  assertLocationAccess(actor, "factory.scan", locationId);

  const baseWhere = {
    order: { organizationId: actor.organizationId, deletedAt: null },
    custodyState: "AT_FACTORY" as const,
    custodyLocationId: locationId,
  };

  const [stageCounts, reworkGarments, packedByDestination] = await Promise.all([
    db.garment.groupBy({
      by: ["productionStage"],
      where: baseWhere,
      _count: { id: true },
    }),
    db.garment.count({
      where: {
        ...baseWhere,
        reworkCount: { gt: 0 },
      },
    }),
    db.garment.groupBy({
      by: ["originLocationId"],
      where: {
        ...baseWhere,
        productionStage: "PACKED",
        custodyManifestId: null, // not yet claimed by an open dispatch manifest
      },
      _count: { id: true },
    }),
  ]);

  const stages: Record<string, number> = {
    RECEIVED: 0,
    IN_PROCESSING: 0,
    QUALITY_CHECK: 0,
    PACKED: 0,
  };

  let totalAtFactory = 0;
  stageCounts.forEach((c) => {
    const stage = c.productionStage ?? "RECEIVED";
    stages[stage] = (stages[stage] || 0) + c._count.id;
    totalAtFactory += c._count.id;
  });

  // Fetch destination pickup points names
  const destLocIds = packedByDestination.map((p) => p.originLocationId);
  const pickupPoints = await db.location.findMany({
    where: { id: { in: destLocIds } },
    select: { id: true, code: true, name: true },
  });

  const dispatchStaging = packedByDestination.map((p) => {
    const loc = pickupPoints.find((l) => l.id === p.originLocationId);
    return {
      locationId: p.originLocationId,
      locationCode: loc?.code ?? p.originLocationId,
      locationName: loc?.name ?? "Unknown",
      readyGarments: p._count.id,
    };
  });

  return NextResponse.json({
    totalAtFactory,
    stages,
    reworkCount: reworkGarments,
    reworkRate: totalAtFactory > 0 ? ((reworkGarments / totalAtFactory) * 100).toFixed(1) + "%" : "0%",
    dispatchStaging,
  });
});
