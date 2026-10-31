import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { tagCodeFromScan } from "@/lib/logistics/pure";
import { orderStatusFromStages, validateStageTransition, type ProductionStage } from "@/lib/factory/pure";

const bodySchema = z.object({
  locationId: z.string(),
  targetStage: z.enum(["IN_PROCESSING", "QUALITY_CHECK", "PACKED"]),
  scans: z.array(z.string()).min(1),
});

export const POST = route(async (req, actor) => {
  const input = bodySchema.parse(await req.json());
  assertLocationAccess(actor, "factory.scan", input.locationId);

  const scannedTags = [...new Set(input.scans.map(tagCodeFromScan))];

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
      const validation = validateStageTransition(g as any, input.targetStage);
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
      data: { productionStage: input.targetStage },
    });

    // Create production logs
    await tx.productionLog.createMany({
      data: garments.map((g) => ({
        garmentId: g.id,
        stage: input.targetStage,
        action: "SCAN",
        operatorId: actor.userId,
        locationId: input.locationId,
        notes: `Advanced to ${input.targetStage}`,
      })),
    });

    // Check affected orders and update order statuses if all garments progressed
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
            note: `Progressed to ${nextStatus} via factory scan`,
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
          targetStage: input.targetStage,
          scannedCount: scannedTags.length,
          orderUpdates,
        },
        ip: req.headers.get("x-forwarded-for"),
      },
      tx
    );

    return {
      updatedCount: garments.length,
      stage: input.targetStage,
      orderUpdates,
    };
  });

  return NextResponse.json(result);
});
