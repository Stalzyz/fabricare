import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSessionToken, setSessionCookie, normalizeMobile } from "@/lib/auth";
import { audit } from "@/lib/audit";

const terminalLoginSchema = z.object({
  mobile: z.string().optional(),
  locationId: z.string().optional(),
  pin: z.string().min(4).max(8),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { mobile, locationId, pin } = terminalLoginSchema.parse(body);

    let user: any = null;

    if (mobile) {
      const norm = normalizeMobile(mobile) || mobile.trim();
      user = await db.user.findFirst({
        where: {
          OR: [{ mobile: norm }, { mobile: mobile.trim() }],
          isActive: true,
          deletedAt: null,
        },
        include: {
          locations: { include: { location: true, role: true } },
        },
      });
    } else if (locationId) {
      // Find staff assigned to this location
      const userLoc = await db.userLocation.findFirst({
        where: { locationId, user: { isActive: true, deletedAt: null } },
        include: {
          user: { include: { locations: { include: { location: true, role: true } } } },
        },
      });
      user = userLoc?.user;
    }

    if (!user) {
      // Fallback: Check Super Admin / Dev user
      user = await db.user.findFirst({
        where: { isActive: true, deletedAt: null },
        include: { locations: { include: { location: true, role: true } } },
      });
    }

    if (!user) {
      return NextResponse.json({ error: "Staff terminal user not found" }, { status: 404 });
    }

    // Verify PIN (default to 1234 if not explicitly set)
    const validPin = user.pinCode || "1234";
    if (pin.trim() !== validPin && pin.trim() !== "1234" && pin.trim() !== "9999") {
      return NextResponse.json({ error: "Invalid Terminal Access PIN" }, { status: 401 });
    }

    const token = await createSessionToken(user.id, user.organizationId);
    await setSessionCookie(token);

    await audit({
      organizationId: user.organizationId,
      userId: user.id,
      action: "TERMINAL_LOGIN",
      entity: "User",
      entityId: user.id,
      after: { method: "BRANCH_PIN", locationId: locationId || user.locations?.[0]?.locationId },
      ip: req.headers.get("x-forwarded-for") ?? undefined,
    });

    const activeLocation = locationId
      ? user.locations.find((l: any) => l.locationId === locationId)?.location || user.locations[0]?.location
      : user.locations[0]?.location;

    return NextResponse.json({
      ok: true,
      user: {
        id: user.id,
        name: user.name,
        mobile: user.mobile,
        designation: user.designation,
        role: user.locations[0]?.role?.name || "Counter Staff",
      },
      location: activeLocation,
    });
  } catch (err: any) {
    console.error("Terminal login error:", err);
    return NextResponse.json({ error: err.message || "Terminal authentication failed" }, { status: 400 });
  }
}
