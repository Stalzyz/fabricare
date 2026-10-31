import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";
import { calculateHaversineDistanceMeters } from "@/lib/geo";

/**
 * GET /api/admin/attendance
 * Retrieves employee attendance logs, live branch rosters, and geofence metrics.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const { searchParams } = new URL(req.url);
  const locationId = searchParams.get("locationId");
  const dateStr = searchParams.get("date"); // YYYY-MM-DD or default today

  const todayStr = dateStr || new Date().toISOString().slice(0, 10);
  const dayStart = new Date(todayStr);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(todayStr);
  dayEnd.setHours(23, 59, 59, 999);

  const whereClause: Record<string, unknown> = {
    organizationId: orgId,
    date: { gte: dayStart, lte: dayEnd },
  };
  if (locationId && locationId !== "ALL") {
    whereClause.locationId = locationId;
  }

  const monthStart = new Date(todayStr.slice(0, 7) + "-01");
  monthStart.setHours(0, 0, 0, 0);

  const [attendances, locations, users, allMonthlyAttendances] = await Promise.all([
    db.employeeAttendance.findMany({
      where: whereClause,
      include: {
        user: { select: { id: true, name: true, email: true, mobile: true } },
        location: { select: { id: true, name: true, code: true } },
      },
      orderBy: { checkInTime: "desc" },
    }),
    db.location.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, code: true, locationType: true, address: true },
      orderBy: { code: "asc" },
    }),
    db.user.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, email: true, mobile: true },
      orderBy: { name: "asc" },
    }),
    db.employeeAttendance.findMany({
      where: {
        organizationId: orgId,
        date: { gte: monthStart },
      },
      select: {
        id: true,
        status: true,
        isWithinGeofence: true,
        workMinutes: true,
        overtimeMinutes: true,
      },
    }),
  ]);

  const presentCount = attendances.filter((a) => a.status === "PRESENT").length;
  const lateCount = attendances.filter((a) => a.status === "LATE").length;
  const geofencedBreachCount = attendances.filter((a) => !a.isWithinGeofence).length;

  return NextResponse.json({
    attendances,
    locations,
    users,
    date: todayStr,
    metrics: {
      totalStaff: users.length,
      clockedInToday: attendances.length,
      presentOnTime: presentCount,
      lateArrivals: lateCount,
      geofencedBreaches: geofencedBreachCount,
      monthTotalPresents: allMonthlyAttendances.filter((a) => a.status === "PRESENT" || a.status === "LATE").length,
    },
  });
});

/**
 * POST /api/admin/attendance
 * Handles GPS-validated clock-in, geofence radius checks, and clock-out.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action } = body;

  // Preset location coordinates for Coimbatore branches & plant
  const locationGpsCoordinates: Record<string, { lat: number; lng: number; radiusM: number }> = {
    "PP-CBE-01": { lat: 11.0118, lng: 76.9554, radiusM: 150 }, // R.S. Puram
    "PP-CBE-02": { lat: 11.0183, lng: 76.9644, radiusM: 150 }, // Gandhipuram
    "PLANT-01": { lat: 11.052, lng: 76.995, radiusM: 300 }, // Saravanampatti Plant
  };

  if (action === "clock_in") {
    const { userId, locationId, checkInLat, checkInLng, shiftType = "MORNING", notes } = body;

    const targetUserId = userId || actor.userId || (await db.user.findFirst({ where: { organizationId: orgId } }))?.id;
    if (!targetUserId || !locationId) {
      return NextResponse.json({ error: "userId and locationId are required" }, { status: 400 });
    }

    const location = await db.location.findFirst({
      where: { id: locationId, organizationId: orgId },
    });
    if (!location) {
      return NextResponse.json({ error: "Location not found" }, { status: 404 });
    }

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // Check if user already clocked in today
    const existing = await db.employeeAttendance.findFirst({
      where: {
        organizationId: orgId,
        userId: targetUserId,
        date: { gte: todayStart, lte: todayEnd },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Staff member has already clocked in for today" },
        { status: 400 }
      );
    }

    // Determine Geofence validity
    let isWithinGeofence = true;
    let distanceMeters = 0;

    const locCoords = locationGpsCoordinates[location.code] || {
      lat: 11.0118,
      lng: 76.9554,
      radiusM: 150,
    };

    if (checkInLat && checkInLng) {
      distanceMeters = calculateHaversineDistanceMeters(
        parseFloat(checkInLat),
        parseFloat(checkInLng),
        locCoords.lat,
        locCoords.lng
      );
      isWithinGeofence = distanceMeters <= locCoords.radiusM;
    }

    // Determine status (LATE if after 09:15 AM for morning shift)
    const currentHour = now.getHours();
    const currentMin = now.getMinutes();
    const isLate = shiftType === "MORNING" && (currentHour > 9 || (currentHour === 9 && currentMin > 15));

    const attendance = await db.employeeAttendance.create({
      data: {
        organizationId: orgId,
        userId: targetUserId,
        locationId,
        date: now,
        checkInTime: now,
        checkInLat: checkInLat ? parseFloat(checkInLat) : null,
        checkInLng: checkInLng ? parseFloat(checkInLng) : null,
        selfieUrl: body.selfieUrl || null,
        isWithinGeofence,
        distanceMeters,
        shiftType,
        status: isLate ? "LATE" : "PRESENT",
        notes: notes || null,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        location: { select: { id: true, name: true, code: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "attendance.clock_in",
      entity: "EmployeeAttendance",
      entityId: attendance.id,
      after: {
        userId: targetUserId,
        locationName: location.name,
        distanceMeters,
        isWithinGeofence,
        status: attendance.status,
      },
    });

    return NextResponse.json({ success: true, attendance });
  }

  if (action === "clock_out") {
    const { attendanceId, notes } = body;

    if (!attendanceId) {
      return NextResponse.json({ error: "attendanceId is required" }, { status: 400 });
    }

    const attendance = await db.employeeAttendance.findFirst({
      where: { id: attendanceId, organizationId: orgId },
    });
    if (!attendance) {
      return NextResponse.json({ error: "Attendance record not found" }, { status: 404 });
    }

    const now = new Date();
    const checkIn = new Date(attendance.checkInTime);
    const workMinutes = Math.max(0, Math.round((now.getTime() - checkIn.getTime()) / 60000));
    const overtimeMinutes = Math.max(0, workMinutes - 480); // overtime beyond 8 hours (480 mins)

    const updated = await db.employeeAttendance.update({
      where: { id: attendanceId },
      data: {
        checkOutTime: now,
        workMinutes,
        overtimeMinutes,
        notes: notes !== undefined ? notes : attendance.notes,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        location: { select: { id: true, name: true, code: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "attendance.clock_out",
      entity: "EmployeeAttendance",
      entityId: attendanceId,
      after: { workMinutes, overtimeMinutes },
    });

    return NextResponse.json({ success: true, attendance: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
});
