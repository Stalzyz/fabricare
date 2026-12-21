import { NextResponse } from "next/server";
import { getActor } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const actor = await getActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userLoc = await db.userLocation.findFirst({
    where: { userId: actor.userId, locationId: { not: null } },
    include: { location: { select: { id: true, name: true, code: true, locationType: true } } },
  });

  return NextResponse.json({
    user: {
      userId: actor.userId,
      organizationId: actor.organizationId,
      name: actor.name,
      mobile: actor.mobile,
      roleKey: actor.roleKey,
      locationId: userLoc?.location?.id ?? null,
      locationName: userLoc?.location?.name ?? null,
    },
  });
}
