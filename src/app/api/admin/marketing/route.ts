import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/marketing
 * Retrieves sales client visits, geo-coordinates, outcomes, and sales rep pipeline metrics.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const { searchParams } = new URL(req.url);
  const repId = searchParams.get("salesRepId");
  const category = searchParams.get("category");
  const outcome = searchParams.get("outcome");

  const whereClause: Record<string, unknown> = { organizationId: orgId };
  if (repId && repId !== "ALL") {
    whereClause.salesRepId = repId;
  }
  if (category && category !== "ALL") {
    whereClause.clientCategory = category;
  }
  if (outcome && outcome !== "ALL") {
    whereClause.visitOutcome = outcome;
  }

  const [visits, salesReps] = await Promise.all([
    db.salesClientVisit.findMany({
      where: whereClause,
      include: {
        salesRep: {
          select: { id: true, name: true, email: true, mobile: true },
        },
      },
      orderBy: { checkInTime: "desc" },
    }),
    db.user.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, email: true, mobile: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const totalDealsValuePaise = visits.reduce((acc, v) => acc + (v.dealValuePaise || 0), 0);
  const wonDealsValuePaise = visits
    .filter((v) => v.visitOutcome === "WON")
    .reduce((acc, v) => acc + (v.dealValuePaise || 0), 0);

  return NextResponse.json({
    visits,
    salesReps,
    metrics: {
      totalVisits: visits.length,
      dealsWon: visits.filter((v) => v.visitOutcome === "WON").length,
      dealsPipeline: visits.filter((v) => v.visitOutcome === "PIPELINE").length,
      dealsLost: visits.filter((v) => v.visitOutcome === "LOST").length,
      totalPipelineValuePaise: totalDealsValuePaise,
      wonRevenuePaise: wonDealsValuePaise,
      gpsVerifiedCount: visits.filter((v) => v.latitude && v.longitude).length,
    },
  });
});

/**
 * POST /api/admin/marketing
 * Logs field sales check-in with GPS coords, checkout outcomes, and deal values.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action } = body;

  if (action === "log_visit") {
    const {
      clientName,
      contactPerson,
      contactPhone,
      clientCategory,
      latitude,
      longitude,
      geofenceRadiusM = 100,
      salesRepId,
      visitOutcome = "PIPELINE",
      dealValuePaise = 0,
      visitNotes,
    } = body;

    if (!clientName || !clientCategory) {
      return NextResponse.json(
        { error: "Client name and category are required" },
        { status: 400 }
      );
    }

    const targetRepId = salesRepId || actor.userId || (await db.user.findFirst({ where: { organizationId: orgId } }))?.id;
    if (!targetRepId) {
      return NextResponse.json({ error: "Sales representative is required" }, { status: 400 });
    }

    const lat = latitude ? parseFloat(latitude) : 11.0183;
    const lng = longitude ? parseFloat(longitude) : 76.9644;

    const visit = await db.salesClientVisit.create({
      data: {
        organizationId: orgId,
        salesRepId: targetRepId,
        clientName,
        contactPerson: contactPerson || null,
        contactPhone: contactPhone || null,
        clientCategory,
        latitude: lat,
        longitude: lng,
        geofenceRadiusM: parseInt(String(geofenceRadiusM), 10) || 100,
        checkInTime: new Date(),
        visitOutcome,
        dealValuePaise: parseInt(String(dealValuePaise), 10) || 0,
        visitNotes: visitNotes || null,
      },
      include: {
        salesRep: { select: { id: true, name: true, email: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "sales.visit_logged",
      entity: "SalesClientVisit",
      entityId: visit.id,
      after: { clientName, clientCategory, latitude: lat, longitude: lng },
    });

    return NextResponse.json({ success: true, visit });
  }

  if (action === "check_out_visit") {
    const { visitId, visitOutcome, dealValuePaise, visitNotes } = body;

    if (!visitId) {
      return NextResponse.json({ error: "visitId is required" }, { status: 400 });
    }

    const existing = await db.salesClientVisit.findFirst({
      where: { id: visitId, organizationId: orgId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Visit not found" }, { status: 404 });
    }

    const updated = await db.salesClientVisit.update({
      where: { id: visitId },
      data: {
        checkOutTime: new Date(),
        visitOutcome: visitOutcome || existing.visitOutcome,
        dealValuePaise: dealValuePaise !== undefined ? parseInt(String(dealValuePaise), 10) : existing.dealValuePaise,
        visitNotes: visitNotes !== undefined ? visitNotes : existing.visitNotes,
      },
      include: {
        salesRep: { select: { id: true, name: true, email: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "sales.visit_checkout",
      entity: "SalesClientVisit",
      entityId: visitId,
      before: { visitOutcome: existing.visitOutcome },
      after: { visitOutcome: updated.visitOutcome, dealValuePaise: updated.dealValuePaise },
    });

    return NextResponse.json({ success: true, visit: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
});
