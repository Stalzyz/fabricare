import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { evaluateQc, orderStatusFromStages, type ProductionStage } from "@/lib/factory/pure";

const qcSchema = z.object({
  locationId: z.string(),
  garmentId: z.string(),
  decision: z.enum(["PASS", "REWORK"]),
  reason: z.enum([
    "STAIN_NOT_REMOVED",
    "WRINKLE_FINISH",
    "ODOR_PERSISTS",
    "LINT_HAIR",
    "BUTTON_DAMAGE",
    "OTHER",
  ]).optional(),
  note: z.string().optional(),
});

export const POST = route(async (req, actor) => {
  const input = qcSchema.parse(await req.json());
  assertLocationAccess(actor, "factory.scan", input.locationId);

  const result = await db.$transaction(async (tx) => {
    const garment = await tx.garment.findFirst({
      where: {
        id: input.garmentId,
        order: { organizationId: actor.organizationId, deletedAt: null },
      },
      include: {
        order: { select: { id: true, status: true } },
      },
    });

    if (!garment) throw new HttpError(404, "Garment not found");
    if (garment.custodyState !== "AT_FACTORY" || garment.custodyLocationId !== input.locationId) {
      throw new HttpError(422, "Garment is not currently held at this factory");
    }

    const evaluation = evaluateQc(garment.productionStage, {
      decision: input.decision,
      reason: input.reason,
      note: input.note,
    });

    if (!evaluation.ok) {
      throw new HttpError(422, evaluation.reason ?? "QC evaluation failed");
    }

    const nextStage = evaluation.nextStage!;
    const isRework = input.decision === "REWORK";
    const qcNote = input.reason ? `${input.reason}${input.note ? ` - ${input.note}` : ""}` : input.note;

    const updated = await tx.garment.update({
      where: { id: garment.id },
      data: {
        productionStage: nextStage,
        ...(isRework
          ? {
              reworkCount: { increment: 1 },
              lastQcNote: qcNote,
            }
          : {}),
      },
    });

    await tx.productionLog.create({
      data: {
        garmentId: garment.id,
        stage: nextStage,
        action: isRework ? "QC_REWORK" : "QC_PASS",
        operatorId: actor.userId,
        locationId: input.locationId,
        notes: qcNote ?? (isRework ? "Sent back for rework" : "Passed quality check"),
      },
    });

    // Check order status progression or regression
    const orderGarments = await tx.garment.findMany({
      where: { orderId: garment.orderId },
      select: { productionStage: true },
    });

    const nextOrderStatus = orderStatusFromStages(
      orderGarments.map((g) => g.productionStage as ProductionStage),
      garment.order.status
    );

    if (nextOrderStatus && nextOrderStatus !== garment.order.status) {
      await tx.order.update({
        where: { id: garment.orderId },
        data: { status: nextOrderStatus as any },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId: garment.orderId,
          status: nextOrderStatus as any,
          userId: actor.userId,
          locationId: input.locationId,
          note: `Order updated to ${nextOrderStatus} following QC on garment ${garment.tagCode}`,
        },
      });
    }

    await audit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        locationId: input.locationId,
        action: "UPDATE",
        entity: "GarmentQC",
        entityId: garment.id,
        after: {
          tagCode: garment.tagCode,
          decision: input.decision,
          nextStage,
          reworkCount: updated.reworkCount,
          qcNote,
        },
        ip: req.headers.get("x-forwarded-for"),
      },
      tx
    );

    return {
      success: true,
      garmentId: garment.id,
      tagCode: garment.tagCode,
      decision: input.decision,
      stage: nextStage,
      reworkCount: updated.reworkCount,
    };
  });

  return NextResponse.json(result);
});
