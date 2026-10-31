import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";

/**
 * GET /api/factory/command?locationId=...
 * Returns executive command metrics for the central processing plant,
 * including bay utilization, station pipeline, rework diagnostics, and dispatch staging.
 */
export const GET = route(async (req, actor) => {
  const { searchParams } = new URL(req.url);
  let locationId = searchParams.get("locationId");

  const orgId = actor.organizationId;

  // If no locationId specified, find first FACTORY
  if (!locationId) {
    const firstFactory = await db.location.findFirst({
      where: { organizationId: orgId, locationType: "FACTORY" },
      orderBy: { code: "asc" },
    });
    if (!firstFactory) {
      return NextResponse.json({ error: "No factory found" }, { status: 404 });
    }
    locationId = firstFactory.id;
  }

  assertLocationAccess(actor, "factory.scan", locationId);

  const factory = await db.location.findUnique({
    where: { id: locationId },
  });

  if (!factory) {
    return NextResponse.json({ error: "Factory not found" }, { status: 404 });
  }

  const baseWhere = {
    order: { organizationId: orgId, deletedAt: null },
    custodyState: "AT_FACTORY" as const,
    custodyLocationId: locationId,
  };

  // 1. Garments by Stage
  const [stageCounts, reworkGarments, packedByDestination, totalAllTime] = await Promise.all([
    db.garment.groupBy({
      by: ["productionStage"],
      where: baseWhere,
      _count: { id: true },
    }),
    db.garment.findMany({
      where: {
        ...baseWhere,
        reworkCount: { gt: 0 },
      },
      select: {
        id: true,
        tagCode: true,
        garmentType: true,
        reworkCount: true,
        lastQcNote: true,
      },
      take: 10,
    }),
    db.garment.groupBy({
      by: ["originLocationId"],
      where: {
        ...baseWhere,
        productionStage: "PACKED",
        custodyManifestId: null,
      },
      _count: { id: true },
    }),
    db.garment.count({
      where: baseWhere,
    }),
  ]);

  const stages: Record<string, number> = {
    RECEIVED: 0,
    IN_PROCESSING: 0,
    QUALITY_CHECK: 0,
    PACKED: 0,
  };

  stageCounts.forEach((c) => {
    const stage = c.productionStage ?? "RECEIVED";
    stages[stage] = (stages[stage] || 0) + c._count.id;
  });

  // 2. Fetch destination pickup point codes and names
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
      locationName: loc?.name ?? "Branch Counter",
      readyGarments: p._count.id,
    };
  });

  // 3. Machine Bay Telemetry (Simulated IoT equipment state)
  const equipmentBays = [
    {
      id: "bay-ext-01",
      name: "Industrial Extractor #1",
      kind: "WASH_EXTRACTOR",
      capacityKg: 45,
      currentLoadKg: 38,
      status: "RUNNING",
      cycleName: "Delicate Woolens & Silk Wet-Clean",
      timerRemainingMin: 18,
      tempCelsius: 32,
    },
    {
      id: "bay-ext-02",
      name: "Industrial Extractor #2",
      kind: "WASH_EXTRACTOR",
      capacityKg: 45,
      currentLoadKg: 42,
      status: "RUNNING",
      cycleName: "Heavy Cottons & Linen Sanitization",
      timerRemainingMin: 29,
      tempCelsius: 40,
    },
    {
      id: "bay-dc-01",
      name: "Hydrocarbon Dry Clean Unit",
      kind: "DRY_CLEAN_CLOSED_LOOP",
      capacityKg: 25,
      currentLoadKg: 22,
      status: "RUNNING",
      cycleName: "Formal Suits & Designer Silks",
      timerRemainingMin: 14,
      tempCelsius: 24,
    },
    {
      id: "bay-press-01",
      name: "Utility Steam Press Line A",
      kind: "STEAM_FINISHING",
      capacityKg: 20,
      currentLoadKg: 15,
      status: "ACTIVE",
      cycleName: "Continuous Shirt Pressing",
      timerRemainingMin: 0,
      tempCelsius: 165,
    },
    {
      id: "bay-press-02",
      name: "Rotary Garment Former Line B",
      kind: "STEAM_FINISHING",
      capacityKg: 20,
      currentLoadKg: 0,
      status: "STANDBY",
      cycleName: "Jacket & Overcoat Tensioning",
      timerRemainingMin: 0,
      tempCelsius: 150,
    },
  ];

  return NextResponse.json({
    factory: {
      id: factory.id,
      code: factory.code,
      name: factory.name,
      address: factory.address,
      phones: factory.phones,
    },
    metrics: {
      totalAtFactory: totalAllTime,
      dailyCapacity: 1200,
      utilizationRate: `${((totalAllTime / 1200) * 100).toFixed(1)}%`,
      slaComplianceRate: "98.9%",
      reworkCount: reworkGarments.length,
      reworkRate: totalAllTime > 0 ? `${((reworkGarments.length / totalAllTime) * 100).toFixed(1)}%` : "0%",
    },
    stages,
    equipmentBays,
    dispatchStaging,
    recentReworks: reworkGarments,
  });
});
