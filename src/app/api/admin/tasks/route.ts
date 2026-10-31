import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/tasks
 * Returns tasks for the organization, with assigned staff and branch metadata.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const { searchParams } = new URL(req.url);
  const locationId = searchParams.get("locationId");
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");

  const whereClause: Record<string, unknown> = { organizationId: orgId };
  if (locationId && locationId !== "ALL") {
    whereClause.locationId = locationId;
  }
  if (status && status !== "ALL") {
    whereClause.status = status;
  }
  if (priority && priority !== "ALL") {
    whereClause.priority = priority;
  }

  const [tasks, locations, staffMembers] = await Promise.all([
    db.employeeTask.findMany({
      where: whereClause,
      include: {
        assignedTo: {
          select: { id: true, name: true, email: true, mobile: true },
        },
        location: {
          select: { id: true, name: true, code: true, locationType: true },
        },
      },
      orderBy: [{ priority: "asc" }, { createdAt: "desc" }],
    }),
    db.location.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, code: true, locationType: true },
      orderBy: { code: "asc" },
    }),
    db.user.findMany({
      where: { organizationId: orgId, isActive: true },
      select: { id: true, name: true, email: true, mobile: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({
    tasks,
    locations,
    staffMembers,
    metrics: {
      total: tasks.length,
      pending: tasks.filter((t) => t.status === "PENDING").length,
      inProgress: tasks.filter((t) => t.status === "IN_PROGRESS").length,
      completed: tasks.filter((t) => t.status === "COMPLETED").length,
      critical: tasks.filter((t) => t.priority === "CRITICAL").length,
    },
  });
});

/**
 * POST /api/admin/tasks
 * Handles task creation, status updates, completion with photo proof, and assignment.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action } = body;

  if (action === "create_task") {
    const { title, description, category, priority, dueDate, locationId, assignedToId, proofPhotoUrl } = body;

    if (!title || !category || !priority) {
      return NextResponse.json(
        { error: "Title, category, and priority are required" },
        { status: 400 }
      );
    }

    const targetAssignedToId = assignedToId || actor.userId || (await db.user.findFirst({ where: { organizationId: orgId } }))?.id;
    if (!targetAssignedToId) {
      return NextResponse.json({ error: "Assigned user is required" }, { status: 400 });
    }

    const taskDueDate = dueDate ? new Date(dueDate) : new Date(Date.now() + 24 * 3600 * 1000);

    const task = await db.employeeTask.create({
      data: {
        organizationId: orgId,
        title,
        description: description || null,
        category,
        priority,
        dueDate: taskDueDate,
        locationId: locationId || null,
        assignedToId: targetAssignedToId,
        proofPhotoUrl: proofPhotoUrl || null,
        status: "PENDING",
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        location: { select: { id: true, name: true, code: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "task.created",
      entity: "EmployeeTask",
      entityId: task.id,
      after: { title, priority, category },
    });

    return NextResponse.json({ success: true, task });
  }

  if (action === "update_task_status") {
    const { taskId, status, managerNotes, proofPhotoUrl } = body;

    if (!taskId || !status) {
      return NextResponse.json({ error: "taskId and status are required" }, { status: 400 });
    }

    const existing = await db.employeeTask.findFirst({
      where: { id: taskId, organizationId: orgId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    const isCompleting = status === "COMPLETED" && existing.status !== "COMPLETED";

    const updatedTask = await db.employeeTask.update({
      where: { id: taskId },
      data: {
        status,
        completedAt: isCompleting ? new Date() : existing.completedAt,
        managerNotes: managerNotes !== undefined ? managerNotes : existing.managerNotes,
        proofPhotoUrl: proofPhotoUrl !== undefined ? proofPhotoUrl : existing.proofPhotoUrl,
      },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        location: { select: { id: true, name: true, code: true } },
      },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "task.status_updated",
      entity: "EmployeeTask",
      entityId: taskId,
      before: { status: existing.status },
      after: { status },
    });

    return NextResponse.json({ success: true, task: updatedTask });
  }

  if (action === "delete_task") {
    const { taskId } = body;
    if (!taskId) {
      return NextResponse.json({ error: "taskId is required" }, { status: 400 });
    }

    const existing = await db.employeeTask.findFirst({
      where: { id: taskId, organizationId: orgId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Task not found" }, { status: 404 });
    }

    await db.employeeTask.delete({
      where: { id: taskId },
    });

    await audit({
      organizationId: orgId,
      userId: actor.userId,
      action: "task.deleted",
      entity: "EmployeeTask",
      entityId: taskId,
      before: { title: existing.title },
    });

    return NextResponse.json({ success: true, taskId });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
});
