import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getActor, hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";

const resetPasswordSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const actor = await getActor();
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (actor.roleKey !== "SUPER_ADMIN" && actor.roleKey !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const body = await req.json();
    const { userId, newPassword } = resetPasswordSchema.parse(body);

    const target = await db.user.findFirst({
      where: {
        id: userId,
        organizationId: actor.organizationId,
        deletedAt: null,
      },
    });

    if (!target) {
      return NextResponse.json({ error: "Target user not found" }, { status: 404 });
    }

    await db.user.update({
      where: { id: target.id },
      data: { passwordHash: hashPassword(newPassword) },
    });

    await audit({
      organizationId: actor.organizationId,
      userId: actor.userId,
      action: "PASSWORD_RESET",
      entity: "User",
      entityId: target.id,
      after: { targetEmail: target.email, targetMobile: target.mobile },
      ip: req.headers.get("x-forwarded-for") ?? undefined,
    });

    return NextResponse.json({ ok: true, message: `Password reset for ${target.name}` });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to reset password" }, { status: 500 });
  }
}
