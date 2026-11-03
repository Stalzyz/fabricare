import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { evaluateQc, orderStatusFromStages, type ProductionStage } from "@/lib/factory/pure";
import { dispatchNotification } from "@/lib/notifications/dispatcher";
import { checkAndHandleOrderCompletion } from "@/lib/factory/order-completion";

const qcSchema = z.object({
  locationId: z.string().optional(),
  garmentId: z.string(),
  decision: z.enum(["PASS", "REWORK"]).optional(),
  action: z.enum(["PASS", "REWORK"]).optional(),
  reason: z.string().optional(),
  reworkReason: z.string().optional(),
  note: z.string().optional(),
  notes: z.string().optional(),
}).transform((d) => ({
  locationId: d.locationId,
  garmentId: d.garmentId,
  decision: (d.decision || d.action || "PASS") as "PASS" | "REWORK",
  reason: (d.reason || d.reworkReason) as any,
  note: d.note || d.notes,
}));

export const POST = route(async (req, actor) => {
  const input = qcSchema.parse(await req.json());

  const result = await db.$transaction(async (tx) => {
    const garment = await tx.garment.findFirst({
      where: {
        id: input.garmentId,
        order: { organizationId: actor.organizationId, deletedAt: null },
      },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            status: true,
            customer: { select: { id: true, name: true, mobile: true, email: true } },
          },
        },
      },
    });

    if (!garment) throw new HttpError(404, "Garment not found");

    const effectiveLocId =
      input.locationId ||
      garment.custodyLocationId ||
      garment.originLocationId;

    if (effectiveLocId) {
      assertLocationAccess(actor, "factory.scan", effectiveLocId);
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
        locationId: effectiveLocId || "",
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
          locationId: effectiveLocId || "",
          note: `Order updated to ${nextOrderStatus} following QC on garment ${garment.tagCode}`,
        },
      });
    }

    // Check if order is 100% finished to trigger store delivery notice
    const orderCompletion = nextStage === "PACKED"
      ? await checkAndHandleOrderCompletion(garment.orderId, actor, tx)
      : null;

    await audit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        locationId: effectiveLocId || "",
        action: "UPDATE",
        entity: "GarmentQC",
        entityId: garment.id,
        after: {
          tagCode: garment.tagCode,
          decision: input.decision,
          nextStage,
          reworkCount: updated.reworkCount,
          qcNote,
          orderCompletion,
        },
        ip: req.headers.get("x-forwarded-for"),
      },
      tx
    );

    return {
      success: true,
      garmentId: garment.id,
      tagCode: garment.tagCode,
      garmentType: garment.garmentType,
      stainPhotoUrl: garment.stainPhotoUrl,
      decision: input.decision,
      stage: nextStage,
      reworkCount: updated.reworkCount,
      qcNote,
      order: garment.order,
      orderCompletion,
    };
  });

  // Asynchronously dispatch M2: Garment QC Defect / Stain Sign-Off Notice
  if (input.decision === "REWORK" && result.order?.customer?.mobile) {
    const host = req.headers.get("host") || "localhost:3000";
    const proto = req.headers.get("x-forwarded-proto") || "http";
    const appUrl = `${proto}://${host}`;

    dispatchNotification({
      name: "qc.defect_flagged",
      data: {
        garmentId: result.garmentId,
        tagCode: result.tagCode,
        orderId: result.order.id,
        orderNumber: result.order.orderNumber,
        organizationId: actor.organizationId,
        customerName: result.order.customer.name,
        customerMobile: result.order.customer.mobile,
        customerEmail: result.order.customer.email,
        garmentType: result.garmentType,
        defectDescription: result.qcNote || "Defect observed during quality check",
        photoUrl: result.stainPhotoUrl || null,
        decisionUrl: `${appUrl}/track/${result.order.orderNumber}`,
        inspectorName: actor.name || "Factory QC Inspector",
      },
    }).catch((err) => console.error("[QC Notification Error]", err));
  }

  return NextResponse.json({
    success: result.success,
    garmentId: result.garmentId,
    tagCode: result.tagCode,
    decision: result.decision,
    stage: result.stage,
    reworkCount: result.reworkCount,
  });
});
