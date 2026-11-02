import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess, accessibleLocationIds, canAccessLocation } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { tagCodeFromScan } from "@/lib/logistics/pure";
import { orderStatusFromStages, validateStageTransition, type ProductionStage } from "@/lib/factory/pure";

export const GET = route(async (req, actor) => {
  const sp = new URL(req.url).searchParams;
  let locationId = sp.get("locationId");
  const stage = sp.get("stage") as ProductionStage | null;
  const q = sp.get("q")?.trim();

  // Auto-resolve location if omitted or not accessible
  const accessible = accessibleLocationIds(actor, "factory.scan");
  const readAccessible = accessibleLocationIds(actor, "order.read");
  if (!locationId || (!canAccessLocation(actor, "factory.scan", locationId) && !canAccessLocation(actor, "order.read", locationId))) {
    const isAll = accessible === "ALL" || readAccessible === "ALL";
    const allowedIds = [
      ...(Array.isArray(accessible) ? accessible : []),
      ...(Array.isArray(readAccessible) ? readAccessible : []),
    ];

    const locQuery = isAll
      ? { organizationId: actor.organizationId, locationType: "FACTORY" as const }
      : {
          organizationId: actor.organizationId,
          ...(allowedIds.length > 0 ? { id: { in: allowedIds } } : {}),
          locationType: "FACTORY" as const,
        };

    const firstFac = await db.location.findFirst({
      where: locQuery,
      orderBy: { code: "asc" },
    });
    if (firstFac) {
      locationId = firstFac.id;
    }
  }

  if (locationId) {
    const canScan = canAccessLocation(actor, "factory.scan", locationId);
    const canRead = canAccessLocation(actor, "order.read", locationId);
    if (!canScan && !canRead && !q) {
      return NextResponse.json({ error: "Access denied to plant location" }, { status: 403 });
    }
  } else if (!q) {
    return NextResponse.json({ error: "locationId is required" }, { status: 400 });
  }

  const baseWhere = {
    order: { organizationId: actor.organizationId, deletedAt: null },
    custodyState: "AT_FACTORY" as const,
    ...(locationId ? { custodyLocationId: locationId } : {}),
  };

  const where = q
    ? {
        order: { organizationId: actor.organizationId, deletedAt: null },
        OR: [
          { tagCode: { contains: q, mode: "insensitive" as const } },
          { order: { orderNumber: { contains: q, mode: "insensitive" as const } } },
          { garmentType: { contains: q, mode: "insensitive" as const } },
          { order: { customer: { mobile: { contains: q } } } },
          { order: { customer: { name: { contains: q, mode: "insensitive" as const } } } },
        ],
        ...(stage ? { productionStage: stage } : {}),
      }
    : {
        ...baseWhere,
        ...(stage ? { productionStage: stage } : {}),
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
        originLocationId: true,
        custodyState: true,
        custodyLocationId: true,
        custodyManifestId: true,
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
            originLocationId: true,
            isExpress: true,
            customer: { select: { name: true, mobile: true } },
            garments: {
              select: {
                id: true,
                tagCode: true,
                garmentType: true,
                productionStage: true,
                serviceKey: true,
              },
            },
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

const postBodySchema = z.object({
  locationId: z.string(),
  stage: z.enum(["RECEIVED", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"]).optional(),
  targetStage: z.enum(["RECEIVED", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"]).optional(),
  tagCodes: z.array(z.string()).optional(),
  scans: z.array(z.string()).optional(),
});

export const POST = route(async (req, actor) => {
  const json = await req.json();
  const input = postBodySchema.parse(json);
  const targetStage = (input.stage || input.targetStage || "IN_PROCESSING") as ProductionStage;
  const rawTags = input.tagCodes || input.scans || [];

  if (rawTags.length === 0) {
    return NextResponse.json({ error: "At least one tagCode is required" }, { status: 400 });
  }

  const canScan = canAccessLocation(actor, "factory.scan", input.locationId);
  const canRead = canAccessLocation(actor, "order.read", input.locationId);
  if (!canScan && !canRead) {
    assertLocationAccess(actor, "factory.scan", input.locationId);
  }

  const scannedTags = [...new Set(rawTags.map(tagCodeFromScan))];

  const result = await db.$transaction(async (tx) => {
    const garments = await tx.garment.findMany({
      where: {
        order: { organizationId: actor.organizationId, deletedAt: null },
        OR: [
          { tagCode: { in: scannedTags } },
          { order: { orderNumber: { in: scannedTags } } },
        ],
      },
      select: {
        id: true,
        tagCode: true,
        orderId: true,
        custodyState: true,
        custodyLocationId: true,
        productionStage: true,
      },
    });

    if (garments.length === 0) {
      return {
        ok: false,
        error: `No garments found for tags/order: ${scannedTags.join(", ")}`,
        missingTags: scannedTags,
      };
    }

    // Validate transition - auto-set custody to factory
    const errors: string[] = [];
    for (const g of garments) {
      if (g.productionStage === targetStage) continue;
      const validation = validateStageTransition({ ...g, custodyState: "AT_FACTORY" } as any, targetStage);
      if (!validation.ok) {
        errors.push(`${g.tagCode}: ${validation.reason}`);
      }
    }
    if (errors.length > 0 && errors.length === garments.length) {
      throw new HttpError(422, "Invalid stage transition", { validationErrors: errors });
    }

    const garmentIds = garments.map((g) => g.id);

    // Update garments
    await tx.garment.updateMany({
      where: { id: { in: garmentIds } },
      data: {
        productionStage: targetStage,
        custodyState: "AT_FACTORY",
        custodyLocationId: input.locationId,
      },
    });

    // Create production logs
    await tx.productionLog.createMany({
      data: garments.map((g) => ({
        garmentId: g.id,
        stage: targetStage,
        action: "SCAN",
        operatorId: actor.userId,
        locationId: input.locationId,
        notes: `Batch advanced to ${targetStage}`,
      })),
    });

    // Recompute order statuses
    const affectedOrderIds = [...new Set(garments.map((g) => g.orderId))];
    const orderUpdates: { orderId: string; newStatus: string }[] = [];

    for (const orderId of affectedOrderIds) {
      const order = await tx.order.findUniqueOrThrow({
        where: { id: orderId },
        include: { garments: { select: { productionStage: true } } },
      });

      const nextStatus = orderStatusFromStages(
        order.garments.map((g) => g.productionStage as ProductionStage),
        order.status
      );

      if (nextStatus) {
        await tx.order.update({
          where: { id: orderId },
          data: { status: nextStatus as any },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: nextStatus as any,
            userId: actor.userId,
            locationId: input.locationId,
            note: `Progressed to ${nextStatus} via batch factory scan`,
          },
        });
        orderUpdates.push({ orderId, newStatus: nextStatus });
      }
    }

    await audit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        locationId: input.locationId,
        action: "UPDATE",
        entity: "ProductionBatch",
        after: {
          targetStage,
          scannedCount: scannedTags.length,
          orderUpdates,
        },
        ip: req.headers.get("x-forwarded-for"),
      },
      tx
    );

    return {
      ok: true,
      updatedCount: garments.length,
      stage: targetStage,
      orderUpdates,
    };
  });

  return NextResponse.json(result);
});
