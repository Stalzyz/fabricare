import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getActor } from "@/lib/auth";

export async function GET() {
  try {
    const actor = await getActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (actor.roleKey !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden: Super Admin access required" }, { status: 403 });
    }

    const logs = await db.auditLog.findMany({
      where: {
        organizationId: actor.organizationId,
        action: { in: ["LOGIN", "TERMINAL_LOGIN", "PASSWORD_CHANGED", "PASSWORD_RESET"] },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    const userIds = [...new Set(logs.map((l) => l.userId).filter((id): id is string => Boolean(id)))];
    const users = userIds.length
      ? await db.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, name: true, email: true, mobile: true },
        })
      : [];
    const userMap = new Map(users.map((u) => [u.id, u]));

    const enriched = logs.map((l) => ({
      id: l.id,
      action: l.action,
      ip: l.ip,
      createdAt: l.createdAt,
      after: l.after,
      user: l.userId ? userMap.get(l.userId) ?? null : null,
    }));

    return NextResponse.json({ logs: enriched });
  } catch {
    return NextResponse.json({ error: "Failed to load login logs" }, { status: 500 });
  }
}
