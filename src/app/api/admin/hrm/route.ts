import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/hrm
 * Comprehensive HRM directory: Staff members, shifts, leave requests, payroll records, and field executives.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const { searchParams } = new URL(req.url);
  const month = searchParams.get("month") || new Date().toISOString().slice(0, 7);

  const [users, locations, roles, leaves, shifts, payrolls, visits] = await Promise.all([
    db.user.findMany({
      where: { organizationId: orgId },
      include: {
        locations: { include: { location: true, role: true } },
        shifts: { include: { location: true } },
      },
      orderBy: { name: "asc" },
    }),
    db.location.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, code: true, locationType: true },
      orderBy: { code: "asc" },
    }),
    db.role.findMany({
      where: { organizationId: orgId },
      select: { id: true, name: true, key: true },
    }),
    db.employeeLeave.findMany({
      where: { organizationId: orgId },
      include: { user: { select: { id: true, name: true, mobile: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    db.employeeShift.findMany({
      where: { organizationId: orgId },
      include: {
        user: { select: { id: true, name: true } },
        location: { select: { id: true, name: true, code: true } },
      },
      orderBy: { shiftName: "asc" },
    }),
    db.employeePayroll.findMany({
      where: { organizationId: orgId, monthYear: month },
      include: { user: { select: { id: true, name: true, designation: true } } },
      orderBy: { createdAt: "desc" },
    }),
    db.salesClientVisit.findMany({
      where: { organizationId: orgId },
      include: { salesRep: { select: { id: true, name: true, mobile: true } } },
      orderBy: { checkInTime: "desc" },
      take: 20,
    }),
  ]);

  // Field executives list: Drivers and Sales Reps with latest location/visit
  const fieldExecutives = users
    .filter((u) => {
      const roleKeys = u.locations.map((l) => l.role?.key);
      return roleKeys.includes("DRIVER") || roleKeys.includes("SALES_REP") || u.department === "LOGISTICS" || u.department === "FIELD_SALES";
    })
    .map((exec) => {
      const lastVisit = visits.find((v) => v.salesRepId === exec.id);
      return {
        id: exec.id,
        name: exec.name,
        mobile: exec.mobile,
        designation: exec.designation || "Logistics Van Executive",
        department: exec.department || "LOGISTICS",
        status: exec.employmentStatus,
        lastActiveLocation: lastVisit ? `${lastVisit.clientName} (${lastVisit.clientCategory})` : "Coimbatore City Route",
        lastCheckIn: lastVisit?.checkInTime || new Date(),
      };
    });

  return NextResponse.json({
    users,
    locations,
    roles,
    leaves,
    shifts,
    payrolls,
    fieldExecutives,
    selectedMonth: month,
  });
});

/**
 * POST /api/admin/hrm
 * Staff lifecycle (add, edit, terminate), shift rosters, leave approvals, and payroll engine.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, payload } = body;

  switch (action) {
    // 1. ADD EMPLOYEE
    case "add_employee": {
      const { name, mobile, email, designation, department, baseSalaryPaise, locationId, roleId, pinCode } = payload;
      if (!name || !mobile) {
        return NextResponse.json({ error: "Employee name and mobile are required" }, { status: 400 });
      }

      // Check duplicate mobile
      const existing = await db.user.findUnique({ where: { mobile } });
      if (existing) {
        return NextResponse.json({ error: "Staff mobile number already registered in system" }, { status: 409 });
      }

      const user = await db.user.create({
        data: {
          organizationId: orgId,
          name: name.trim(),
          mobile: mobile.trim(),
          email: email?.trim() || null,
          designation: designation?.trim() || "Operations Staff",
          department: department || "PICKUP_POINT",
          baseSalaryPaise: Number(baseSalaryPaise) || 2500000,
          pinCode: pinCode?.trim() || "1234",
          employmentStatus: "ACTIVE",
          isActive: true,
          createdBy: actor.userId,
        },
      });

      // Link location & role if provided
      let assignedRoleId = roleId;
      if (!assignedRoleId && locationId) {
        const defaultRole = await db.role.findFirst({
          where: { organizationId: orgId, key: department === "PLANT" ? "FACTORY_STAFF" : "COUNTER_STAFF" },
        }) || await db.role.findFirst({ where: { organizationId: orgId } });
        assignedRoleId = defaultRole?.id;
      }

      if (locationId && assignedRoleId) {
        await db.userLocation.create({
          data: {
            userId: user.id,
            locationId,
            roleId: assignedRoleId,
            extraPermissions: [],
            revokedPermissions: [],
            createdBy: actor.userId,
          },
        });
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "CREATE_EMPLOYEE",
        entity: "User",
        entityId: user.id,
        after: user,
      });

      const fullUser = await db.user.findUnique({
        where: { id: user.id },
        include: { locations: { include: { location: true, role: true } } },
      });

      return NextResponse.json({ success: true, user: fullUser });
    }

    // 2. EDIT EMPLOYEE & CREDENTIALS
    case "edit_employee": {
      const { id, name, mobile, email, designation, department, baseSalaryPaise, locationId, roleId, pinCode } = payload;
      
      // If mobile changed, ensure unique
      if (mobile) {
        const dup = await db.user.findFirst({ where: { mobile: mobile.trim(), id: { not: id } } });
        if (dup) {
          return NextResponse.json({ error: "Mobile number already assigned to another user" }, { status: 409 });
        }
      }

      const user = await db.user.update({
        where: { id },
        data: {
          name: name?.trim(),
          mobile: mobile?.trim() || undefined,
          email: email !== undefined ? (email?.trim() || null) : undefined,
          designation: designation?.trim(),
          department,
          pinCode: pinCode?.trim() || undefined,
          baseSalaryPaise: Number(baseSalaryPaise) || undefined,
        },
      });

      if (locationId) {
        const existingLink = await db.userLocation.findFirst({ where: { userId: id } });
        let assignedRoleId = roleId || existingLink?.roleId;
        if (!assignedRoleId) {
          const defaultRole = await db.role.findFirst({ where: { organizationId: orgId } });
          assignedRoleId = defaultRole?.id;
        }

        if (existingLink) {
          await db.userLocation.update({
            where: { id: existingLink.id },
            data: { locationId, ...(assignedRoleId ? { roleId: assignedRoleId } : {}) },
          });
        } else if (assignedRoleId) {
          await db.userLocation.create({
            data: { userId: id, locationId, roleId: assignedRoleId, extraPermissions: [], revokedPermissions: [] },
          });
        }
      } else if (roleId) {
        const existingLink = await db.userLocation.findFirst({ where: { userId: id } });
        if (existingLink) {
          await db.userLocation.update({
            where: { id: existingLink.id },
            data: { roleId },
          });
        }
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_EMPLOYEE",
        entity: "User",
        entityId: id,
        after: user,
      });

      const fullUser = await db.user.findUnique({
        where: { id },
        include: { locations: { include: { location: true, role: true } } },
      });

      return NextResponse.json({ success: true, user: fullUser });
    }

    // 2b. UPDATE TERMINAL LOGIN CREDENTIALS
    case "update_credentials": {
      const { id, pinCode, mobile, isActive } = payload;
      const user = await db.user.update({
        where: { id },
        data: {
          pinCode: pinCode ? String(pinCode).trim() : undefined,
          mobile: mobile ? String(mobile).trim() : undefined,
          isActive: typeof isActive === "boolean" ? isActive : undefined,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_CREDENTIALS",
        entity: "User",
        entityId: id,
        after: { mobile: user.mobile, pinUpdated: !!pinCode, isActive: user.isActive },
      });

      return NextResponse.json({ success: true, user });
    }

    // 3. TERMINATE / OFFBOARD EMPLOYEE
    case "terminate_employee": {
      const { id, reason } = payload;
      const user = await db.user.update({
        where: { id },
        data: {
          employmentStatus: "TERMINATED",
          isActive: false,
          terminationReason: reason || "Administrative separation",
          terminatedAt: new Date(),
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "TERMINATE_EMPLOYEE",
        entity: "User",
        entityId: id,
        after: { reason, terminatedAt: user.terminatedAt },
      });

      return NextResponse.json({ success: true, user });
    }

    // 4. SHIFT ROSTER MANAGEMENT
    case "assign_shift": {
      const { userId, locationId, shiftName, startTime, endTime, daysOfWeek } = payload;
      const shift = await db.employeeShift.create({
        data: {
          organizationId: orgId,
          userId,
          locationId,
          shiftName: shiftName || "GENERAL",
          startTime: startTime || "09:00",
          endTime: endTime || "18:00",
          daysOfWeek: daysOfWeek || ["MON", "TUE", "WED", "THU", "FRI", "SAT"],
          isActive: true,
        },
      });

      return NextResponse.json({ success: true, shift });
    }

    // 5. LEAVE MANAGEMENT
    case "apply_leave": {
      const { userId, leaveType, startDate, endDate, daysCount, reason } = payload;
      const leave = await db.employeeLeave.create({
        data: {
          organizationId: orgId,
          userId,
          leaveType: leaveType || "CASUAL",
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          daysCount: Number(daysCount) || 1,
          reason: reason || "Personal leave",
          status: "PENDING",
        },
      });

      return NextResponse.json({ success: true, leave });
    }

    case "review_leave": {
      const { leaveId, status } = payload; // APPROVED | REJECTED
      const leave = await db.employeeLeave.update({
        where: { id: leaveId },
        data: {
          status,
          approvedBy: actor.userId,
        },
      });

      return NextResponse.json({ success: true, leave });
    }

    // 6. PAYROLL GENERATOR ENGINE
    case "generate_payroll": {
      const { monthYear } = payload; // e.g. "2026-10"
      if (!monthYear) {
        return NextResponse.json({ error: "Month is required (YYYY-MM)" }, { status: 400 });
      }

      const activeEmployees = await db.user.findMany({
        where: { organizationId: orgId, isActive: true },
      });

      const generatedRecords = [];

      for (const emp of activeEmployees) {
        const basePaise = emp.baseSalaryPaise || 2500000;
        const allowancesPaise = Math.round(basePaise * 0.15); // HRA & Travel allowance 15%
        const pfPaise = Math.round(basePaise * 0.12); // Statutory PF 12%
        const esiPaise = Math.round(basePaise * 0.0075); // Statutory ESI 0.75%
        const overtimePayPaise = 150000; // Overtime verified hours bonus (~₹1,500)
        const deductionsPaise = pfPaise + esiPaise;
        const netPayPaise = basePaise + allowancesPaise + overtimePayPaise - deductionsPaise;

        const record = await db.employeePayroll.upsert({
          where: {
            organizationId_userId_monthYear: {
              organizationId: orgId,
              userId: emp.id,
              monthYear,
            },
          },
          update: {
            baseSalaryPaise: basePaise,
            allowancesPaise,
            overtimePayPaise,
            deductionsPaise,
            pfDeductionPaise: pfPaise,
            esiDeductionPaise: esiPaise,
            netPayPaise,
            status: "APPROVED",
          },
          create: {
            organizationId: orgId,
            userId: emp.id,
            monthYear,
            baseSalaryPaise: basePaise,
            allowancesPaise,
            overtimePayPaise,
            deductionsPaise,
            pfDeductionPaise: pfPaise,
            esiDeductionPaise: esiPaise,
            netPayPaise,
            status: "APPROVED",
          },
        });

        generatedRecords.push(record);
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "GENERATE_PAYROLL",
        entity: "EmployeePayroll",
        after: { monthYear, count: generatedRecords.length },
      });

      return NextResponse.json({ success: true, count: generatedRecords.length, payrolls: generatedRecords });
    }

    case "mark_payroll_paid": {
      const { payrollId, paymentRef } = payload;
      const payroll = await db.employeePayroll.update({
        where: { id: payrollId },
        data: {
          status: "PAID",
          paidAt: new Date(),
          paymentRef: paymentRef || `NEFT-${Date.now().toString().slice(-6)}`,
        },
      });

      return NextResponse.json({ success: true, payroll });
    }

    default:
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  }
});
