import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertLocationAccess, accessibleLocationIds, canAccessLocation } from "@/lib/scope";
import { HttpError } from "@/lib/http-error";
import { tagCodeFromScan } from "@/lib/logistics/pure";
import { orderStatusFromStages, validateStageTransition, type ProductionStage } from "@/lib/factory/pure";
import { checkAndHandleOrderCompletion } from "@/lib/factory/order-completion";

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
        stainPhotoUrl: true,
        photos: {
          select: { id: true, url: true, createdAt: true },
          orderBy: { createdAt: "desc" },
        },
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
                stainPhotoUrl: true,
                photos: {
                  select: { id: true, url: true },
                  take: 1,
                },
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

  // Fetch confirmed inbound orders booked across counters (pipeline awaiting intake)
  const inboundOrders = await db.order.findMany({
    where: {
      organizationId: actor.organizationId,
      deletedAt: null,
      status: { in: ["RECEIVED_AT_PICKUP", "IN_COLLECTION_MANIFEST"] },
    },
    include: {
      customer: { select: { name: true, mobile: true } },
      garments: {
        select: {
          id: true,
          tagCode: true,
          garmentType: true,
          serviceKey: true,
          productionStage: true,
          custodyState: true,
          colour: true,
          brand: true,
          declaredDamage: true,
          stainPhotoUrl: true,
          photos: {
            select: { id: true, url: true, createdAt: true },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
    orderBy: [{ isExpress: "desc" }, { createdAt: "desc" }],
    take: 60,
  });

  const locIds = [...new Set(inboundOrders.map((o) => o.originLocationId))];
  const locations = await db.location.findMany({
    where: { id: { in: locIds } },
    select: { id: true, code: true, name: true },
  });
  const locMap = new Map(locations.map((l) => [l.id, l]));

  const enrichedInbound = inboundOrders.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    isExpress: o.isExpress,
    promisedAt: o.promisedAt,
    createdAt: o.createdAt,
    customer: o.customer,
    originLocation: locMap.get(o.originLocationId) || { id: o.originLocationId, code: "STORE", name: "Store Counter" },
    garments: o.garments,
    totalGarments: o.garments.length,
  }));

  return NextResponse.json({
    garments,
    stageCounts,
    inboundOrders: enrichedInbound,
    inboundStats: {
      totalOrders: enrichedInbound.length,
      totalGarments: enrichedInbound.reduce((sum, o) => sum + o.totalGarments, 0),
      expressOrders: enrichedInbound.filter((o) => o.isExpress).length,
    },
  });
});

const postBodySchema = z.object({
  action: z.enum(["batch_stage", "receive_inbound", "attach_photo", "advance_garment"]).optional(),
  orderId: z.string().optional(),
  orderIds: z.array(z.string()).optional(),
  locationId: z.string().optional(),
  garmentId: z.string().optional(),
  photoUrl: z.string().optional(),
  isStain: z.boolean().optional(),
  stage: z.enum(["RECEIVED", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"]).optional(),
  targetStage: z.enum(["RECEIVED", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"]).optional(),
  tagCodes: z.array(z.string()).optional(),
  scans: z.array(z.string()).optional(),
});

export const POST = route(async (req, actor) => {
  const json = await req.json();
  const input = postBodySchema.parse(json);

  // Photo attachment action for factory operators and QC inspectors
  if (input.action === "attach_photo") {
    if (!input.garmentId || !input.photoUrl) {
      throw new HttpError(400, "garmentId and photoUrl are required");
    }
    const garment = await db.garment.findFirst({
      where: {
        id: input.garmentId,
        order: { organizationId: actor.organizationId },
      },
      include: { order: true },
    });
    if (!garment) throw new HttpError(404, "Garment not found");

    const createdPhoto = await db.garmentPhoto.create({
      data: {
        garmentId: garment.id,
        url: input.photoUrl,
      },
    });

    if (input.isStain) {
      await db.garment.update({
        where: { id: garment.id },
        data: { stainPhotoUrl: input.photoUrl },
      });
    }

    await audit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        locationId: input.locationId || garment.originLocationId,
        action: "UPDATE",
        entity: "GarmentPhoto",
        entityId: createdPhoto.id,
        after: {
          garmentId: garment.id,
          tagCode: garment.tagCode,
          orderNumber: garment.order?.orderNumber,
          photoUrl: input.photoUrl,
          isStain: input.isStain,
        },
        ip: req.headers.get("x-forwarded-for"),
      }
    );

    return NextResponse.json({ ok: true, photo: createdPhoto });
  }

  if (!input.locationId) {
    throw new HttpError(400, "locationId is required for factory operations");
  }
  const locationId = input.locationId;

  const canScan = canAccessLocation(actor, "factory.scan", locationId);
  const canRead = canAccessLocation(actor, "order.read", locationId);
  if (!canScan && !canRead) {
    assertLocationAccess(actor, "factory.scan", locationId);
  }

  // 1. Individual Garment-Wise Fulfillment Progression
  if (input.action === "advance_garment") {
    const rawId = input.garmentId || (input.tagCodes && input.tagCodes[0]) || (input.scans && input.scans[0]);
    if (!rawId) {
      throw new HttpError(400, "garmentId or tagCode is required to advance garment");
    }

    const cleanTag = tagCodeFromScan(rawId);

    const garment = await db.garment.findFirst({
      where: {
        order: { organizationId: actor.organizationId, deletedAt: null },
        OR: [{ id: rawId }, { tagCode: cleanTag }],
      },
      include: {
        order: {
          select: { id: true, orderNumber: true, status: true, originLocationId: true },
        },
      },
    });

    if (!garment) {
      throw new HttpError(404, `Garment not found for tag: ${cleanTag}`);
    }

    // Determine target stage
    let nextStage = (input.targetStage || input.stage) as ProductionStage;
    if (!nextStage) {
      const current = (garment.productionStage || "RECEIVED") as ProductionStage;
      if (current === "RECEIVED") nextStage = "IN_PROCESSING";
      else if (current === "IN_PROCESSING") nextStage = "QUALITY_CHECK";
      else if (current === "QUALITY_CHECK") nextStage = "PACKED";
      else nextStage = "PACKED";
    }

    const result = await db.$transaction(async (tx) => {
      const updated = await tx.garment.update({
        where: { id: garment.id },
        data: {
          productionStage: nextStage,
          custodyState: "AT_FACTORY",
          custodyLocationId: locationId,
        },
      });

      await tx.productionLog.create({
        data: {
          garmentId: garment.id,
          stage: nextStage,
          action: "GARMENT_FULFILLMENT",
          operatorId: actor.userId,
          locationId,
          notes: `Individual garment progression to ${nextStage}`,
        },
      });

      // Check if all garments in this order are now PACKED (finished)
      const orderCompletion = await checkAndHandleOrderCompletion(garment.orderId, actor, tx);

      // If not all finished yet, update intermediate order status
      if (!orderCompletion.isCompleted) {
        const orderGarments = await tx.garment.findMany({
          where: { orderId: garment.orderId },
          select: { productionStage: true },
        });

        const intermediate = orderStatusFromStages(
          orderGarments.map((g) => g.productionStage as ProductionStage),
          garment.order.status
        );

        if (intermediate && intermediate !== garment.order.status) {
          await tx.order.update({
            where: { id: garment.orderId },
            data: { status: intermediate as any },
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: garment.orderId,
              status: intermediate as any,
              userId: actor.userId,
              locationId,
              note: `Progressed to ${intermediate} via garment ${garment.tagCode} update`,
            },
          });
        }
      }

      await audit(
        {
          organizationId: actor.organizationId,
          userId: actor.userId,
          locationId,
          action: "UPDATE",
          entity: "Garment",
          entityId: garment.id,
          after: {
            tagCode: garment.tagCode,
            previousStage: garment.productionStage,
            targetStage: nextStage,
            orderCompletion,
          },
          ip: req.headers.get("x-forwarded-for"),
        },
        tx
      );

      return {
        garment: updated,
        orderCompletion,
      };
    });

    return NextResponse.json({
      ok: true,
      garment: result.garment,
      targetStage: nextStage,
      orderCompletion: result.orderCompletion,
    });
  }

  // 2. One-click / Bulk Inbound Intake Action
  if (input.action === "receive_inbound") {
    const targetOrderIds = input.orderIds || (input.orderId ? [input.orderId] : []);
    const ordersWhere = targetOrderIds.length > 0
      ? { id: { in: targetOrderIds }, organizationId: actor.organizationId, deletedAt: null }
      : { organizationId: actor.organizationId, deletedAt: null, status: { in: ["RECEIVED_AT_PICKUP", "IN_COLLECTION_MANIFEST"] as any } };

    const ordersToReceive = await db.order.findMany({
      where: ordersWhere,
      include: { garments: true },
    });

    if (ordersToReceive.length === 0) {
      return NextResponse.json({ ok: false, error: "No inbound orders found to receive" }, { status: 404 });
    }

    const allGarmentIds = ordersToReceive.flatMap((o) => o.garments.map((g) => g.id));
    const targetStage = (input.stage || input.targetStage || "IN_PROCESSING") as ProductionStage;

    await db.$transaction(async (tx) => {
      // Move all garments to factory and target stage
      await tx.garment.updateMany({
        where: { id: { in: allGarmentIds } },
        data: {
          custodyState: "AT_FACTORY",
          custodyLocationId: locationId,
          productionStage: targetStage,
        },
      });

      // Update orders to IN_PROCESSING or AT_FACTORY
      const orderIds = ordersToReceive.map((o) => o.id);
      await tx.order.updateMany({
        where: { id: { in: orderIds } },
        data: {
          status: targetStage === "RECEIVED" ? "AT_FACTORY" : "IN_PROCESSING",
          currentLocationId: locationId,
          updatedAt: new Date(),
        },
      });

      // Create production logs
      await tx.productionLog.createMany({
        data: allGarmentIds.map((gId) => ({
          garmentId: gId,
          stage: targetStage,
          action: "RECEIVE",
          operatorId: actor.userId,
          locationId: locationId,
          notes: `Direct intake into central plant (${ordersToReceive.length} orders)`,
        })),
      });

      // Create order status history
      for (const order of ordersToReceive) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            status: targetStage === "RECEIVED" ? "AT_FACTORY" : "IN_PROCESSING",
            userId: actor.userId,
            locationId: locationId,
            note: "Confirmed counter order received into plant floor to start processing",
          },
        });
      }

      await audit(
        {
          organizationId: actor.organizationId,
          userId: actor.userId,
          locationId: locationId,
          action: "UPDATE",
          entity: "ProductionBatch",
          after: {
            action: "RECEIVE_INBOUND",
            ordersCount: ordersToReceive.length,
            garmentsCount: allGarmentIds.length,
            targetStage,
          },
          ip: req.headers.get("x-forwarded-for"),
        },
        tx
      );
    });

    return NextResponse.json({
      ok: true,
      receivedOrdersCount: ordersToReceive.length,
      updatedGarmentsCount: allGarmentIds.length,
      targetStage,
    });
  }

  // 2. Barcode Scanning Batch Stage Progression
  const targetStage = (input.stage || input.targetStage || "IN_PROCESSING") as ProductionStage;
  const rawTags = input.tagCodes || input.scans || [];

  if (rawTags.length === 0) {
    return NextResponse.json({ error: "At least one tagCode is required" }, { status: 400 });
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
        custodyLocationId: locationId,
      },
    });

    // Create production logs
    await tx.productionLog.createMany({
      data: garments.map((g) => ({
        garmentId: g.id,
        stage: targetStage,
        action: "SCAN",
        operatorId: actor.userId,
        locationId: locationId,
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
            locationId: locationId,
            note: `Progressed to ${nextStatus} via batch factory scan`,
          },
        });
        orderUpdates.push({ orderId, newStatus: nextStatus });
      }
    }

    // Check completion for all affected orders and send delivery dispatch notice if 100% finished
    const completedOrders: any[] = [];
    for (const orderId of affectedOrderIds) {
      const completion = await checkAndHandleOrderCompletion(orderId, actor, tx);
      if (completion.isCompleted) {
        completedOrders.push(completion);
      }
    }

    await audit(
      {
        organizationId: actor.organizationId,
        userId: actor.userId,
        locationId: locationId,
        action: "UPDATE",
        entity: "ProductionBatch",
        after: {
          targetStage,
          scannedCount: scannedTags.length,
          orderUpdates,
          completedOrders,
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
      completedOrders,
    };
  });

  return NextResponse.json(result);
});
