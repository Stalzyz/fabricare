import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * Public Customer Order Tracking & Stain Consent API
 * Unauthenticated endpoint secured by orderNumber / mobile query.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || searchParams.get("orderNumber");

  if (!q) {
    return NextResponse.json({ error: "Please provide an order number or registered mobile number." }, { status: 400 });
  }

  const query = q.trim();

  // Find order by orderNumber, customer mobile, or garment tagCode
  const order = await db.order.findFirst({
    where: {
      OR: [
        { orderNumber: { equals: query, mode: "insensitive" } },
        { customer: { mobile: query } },
        { garments: { some: { tagCode: { equals: query, mode: "insensitive" } } } },
      ],
    },
    include: {
      customer: { select: { name: true, mobile: true } },
      garments: {
        select: {
          id: true,
          tagCode: true,
          garmentType: true,
          serviceKey: true,
          colour: true,
          productionStage: true,
          declaredDamage: true,
          stainApprovalStatus: true,
          stainExtraPaise: true,
          stainPhotoUrl: true,
        },
      },
      history: {
        orderBy: { createdAt: "asc" },
        select: { status: true, note: true, createdAt: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!order) {
    return NextResponse.json({ error: `No active order found matching '${query}'.` }, { status: 404 });
  }

  // Fetch location details
  const pickupLocation = await db.location.findUnique({
    where: { id: order.originLocationId },
    select: { code: true, name: true, address: true, phones: true },
  });

  const locationInfo = pickupLocation || {
    code: "PP-CBE-01",
    name: "Coimbatore Flagship",
    address: "Commercial Centre",
    phones: ["+91 98422 12345"],
  };

  // Calculate milestone index
  const statusToMilestone: Record<string, number> = {
    RECEIVED_AT_PICKUP: 0,
    IN_COLLECTION_MANIFEST: 1,
    AT_FACTORY: 2,
    IN_PROCESSING: 2,
    QUALITY_CHECK: 3,
    PACKED: 3,
    IN_DISPATCH_MANIFEST: 4,
    READY_AT_PICKUP: 4,
    COLLECTED: 5,
    CANCELLED: -1,
  };

  const currentMilestoneIndex = statusToMilestone[order.status] ?? 0;

  const milestones = [
    { title: "Intake Booked", desc: `Received at ${locationInfo.name}` },
    { title: "Transit to Plant", desc: "En route to Central Cleaning Facility" },
    { title: "Washing & Care", desc: "Hydrocarbon eco-clean & stain treatment" },
    { title: "Pressing & QC", desc: "Steam finishing and optical inspection" },
    { title: "Ready at Branch", desc: `Fresh and bagged at ${locationInfo.code}` },
    { title: "Collected", desc: "Handed over to customer" },
  ];

  // Estimated delivery date (48-72h standard)
  const promisedDate = new Date(order.createdAt);
  promisedDate.setHours(promisedDate.getHours() + (order.isExpress ? 24 : 72));

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    isExpress: order.isExpress,
    createdAt: order.createdAt,
    promisedDeliveryDate: promisedDate.toISOString(),
    customerName: order.customer.name,
    pickupPoint: locationInfo,
    currentMilestoneIndex,
    milestones,
    garments: order.garments,
    totalGarmentsCount: order.garments.length,
    history: order.history,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { garmentId, decision } = body;

    if (!garmentId || !["APPROVE", "DECLINE"].includes(decision)) {
      return NextResponse.json({ error: "Invalid stain decision payload" }, { status: 400 });
    }

    const garment = await db.garment.findUnique({
      where: { id: garmentId },
      include: { order: true },
    });

    if (!garment || !garment.order) {
      return NextResponse.json({ error: "Garment or order not found" }, { status: 404 });
    }

    const newStatus = decision === "APPROVE" ? "APPROVED" : "DECLINED";

    const updatedGarment = await db.garment.update({
      where: { id: garmentId },
      data: {
        stainApprovalStatus: newStatus,
      },
    });

    // Record in OrderStatusHistory
    await db.orderStatusHistory.create({
      data: {
        orderId: garment.orderId,
        status: garment.order.status,
        locationId: garment.originLocationId,
        note: `Customer ${newStatus} specialty spotting fee for Garment #${garment.tagCode}`,
      },
    });

    return NextResponse.json({
      success: true,
      decision: newStatus,
      garment: updatedGarment,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to submit decision" }, { status: 500 });
  }
}
