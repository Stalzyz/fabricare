import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertLocationAccess } from "@/lib/scope";
import type { ProductionStage } from "@/lib/factory/pure";

export const GET = route(async (req, actor) => {
  const sp = new URL(req.url).searchParams;
  const locationId = sp.get("locationId");
  if (!locationId) {
    return NextResponse.json({ error: "locationId is required" }, { status: 400 });
  }

  assertLocationAccess(actor, "factory.scan", locationId);

  const stage = sp.get("stage") as ProductionStage | null;
  const q = sp.get("q")?.trim();

  const baseWhere = {
    order: { organizationId: actor.organizationId, deletedAt: null },
    custodyState: "AT_FACTORY" as const,
    custodyLocationId: locationId,
  };

  const where = {
    ...baseWhere,
    ...(stage ? { productionStage: stage } : {}),
    ...(q
      ? {
          OR: [
            { tagCode: { contains: q, mode: "insensitive" as const } },
            { order: { orderNumber: { contains: q, mode: "insensitive" as const } } },
            { garmentType: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [garments, counts] = await Promise.all([
    db.garment.findMany({
      where,
      orderBy: { createdAt: "asc" },
      take: 100,
      select: {
        id: true,
        tagCode: true,
        garmentType: true,
        serviceKey: true,
        colour: true,
        brand: true,
        declaredDamage: true,
        productionStage: true,
        reworkCount: true,
        lastQcNote: true,
        createdAt: true,
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            isExpress: true,
            customer: { select: { name: true, mobile: true } },
          },
        },
      },
    }),
    db.garment.groupBy({
      by: ["productionStage"],
      where: baseWhere,
      _count: { id: true },
    }),
  ]);

  const stageCounts: Record<string, number> = {
    RECEIVED: 0,
    IN_PROCESSING: 0,
    QUALITY_CHECK: 0,
    PACKED: 0,
  };

  counts.forEach((c) => {
    if (c.productionStage) {
      stageCounts[c.productionStage] = c._count.id;
    } else {
      stageCounts.RECEIVED = (stageCounts.RECEIVED || 0) + c._count.id;
    }
  });

  return NextResponse.json({ garments, stageCounts });
});
