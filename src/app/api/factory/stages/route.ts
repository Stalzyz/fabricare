import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { tagCodeFromScan } from "@/lib/logistics/pure";
import { orderStatusFromStages, validateStageTransition, type ProductionStage } from "@/lib/factory/pure";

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

  assertLocationAccess(actor, "factory.scan", input.locationId);

  const scannedTags = [...new Set(rawTags.map(tagCodeFromScan))];

  const result = await db.$transaction(async (tx) => {
    const garments = await tx.garment.findMany({
      where: {
        tagCode: { in: scannedTags },
        order: { organizationId: actor.organizationId, deletedAt: null },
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

    if (garments.length !== scannedTags.length) {
      const foundTags = new Set(garments.map((g) => g.tagCode));
      const missing = scannedTags.filter((t) => !foundTags.has(t));
      throw new HttpError(404, `Garments not found for tags: ${missing.join(", ")}`, { missingTags: missing });
    }

    // Validate that all garments are at this factory
    const wrongLocation = garments.filter(
      (g) => g.custodyState !== "AT_FACTORY" || g.custodyLocationId !== input.locationId
    );
    if (wrongLocation.length > 0) {
      throw new HttpError(422, "Some garments are not currently held at this factory", {
        invalidGarments: wrongLocation.map((g) => ({ tagCode: g.tagCode, custody: g.custodyState })),
      });
    }

    // Validate transition
    const errors: string[] = [];
    for (const g of garments) {
      const validation = validateStageTransition(g as any, targetStage);
      if (!validation.ok) {
        errors.push(`${g.tagCode}: ${validation.reason}`);
      }
    }
    if (errors.length > 0) {
      throw new HttpError(422, "Invalid stage transition", { validationErrors: errors });
    }

    const garmentIds = garments.map((g) => g.id);

    // Update garments
    await tx.garment.updateMany({
      where: { id: { in: garmentIds } },
      data: { productionStage: targetStage },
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
