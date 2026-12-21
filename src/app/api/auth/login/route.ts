import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSessionToken, setSessionCookie, verifyPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email("Valid email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, password } = loginSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    const user = await db.user.findFirst({
      where: {
        email: { equals: normalizedEmail, mode: "insensitive" },
        isActive: true,
        deletedAt: null,
      },
      include: {
        locations: { include: { location: true, role: true } },
      },
    });

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const roleKey = user.locations[0]?.role?.key || "STAFF";
    const token = await createSessionToken(user.id, user.organizationId, roleKey);
    await setSessionCookie(token);

    await audit({
      organizationId: user.organizationId,
      userId: user.id,
      action: "LOGIN",
      entity: "User",
      entityId: user.id,
      after: { method: "EMAIL_PASSWORD" },
      ip: req.headers.get("x-forwarded-for") ?? undefined,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        roleKey: user.locations[0]?.role?.key || "SUPER_ADMIN",
        roleName: user.locations[0]?.role?.name || "Super Admin",
      },
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
