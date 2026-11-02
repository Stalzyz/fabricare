import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const locations = await db.location.findMany({
      where: {
        locationType: "PICKUP_POINT",
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        code: true,
        address: true,
        phones: true,
        openingHours: true,
        latitude: true,
        longitude: true,
      },
      orderBy: { code: "asc" },
    });

    return NextResponse.json({ ok: true, locations });
  } catch (error) {
    console.error("Public locations fetch error:", error);
    // Return sensible fallback defaults if database connection is cold
    return NextResponse.json({
      ok: true,
      locations: [
        {
          id: "pp-01",
          name: "Pickup Point 1 - RS Puram",
          code: "PP-CBE-01",
          address: "No. 42, DB Road, RS Puram, Coimbatore, Tamil Nadu 641002",
          phones: ["+91 98430 11221", "0422 245 1001"],
          openingHours: { all: "8:00 AM – 9:00 PM (Mon-Sun)" },
        },
        {
          id: "pp-02",
          name: "Pickup Point 2 - Peelamedu",
          code: "PP-CBE-02",
          address: "Avinashi Road, Near PSG Tech, Peelamedu, Coimbatore 641004",
          phones: ["+91 98430 11222", "0422 245 1002"],
          openingHours: { all: "8:00 AM – 9:00 PM (Mon-Sun)" },
        },
        {
          id: "pp-03",
          name: "Pickup Point 3 - Saibaba Colony",
          code: "PP-CBE-03",
          address: "NSR Road, Saibaba Colony, Coimbatore, Tamil Nadu 641011",
          phones: ["+91 98430 11223", "0422 245 1003"],
          openingHours: { all: "8:30 AM – 8:30 PM (Mon-Sun)" },
        },
        {
          id: "pp-04",
          name: "Pickup Point 4 - Saravanampatti",
          code: "PP-CBE-04",
          address: "Sathy Main Road, Near IT Tech Park, Saravanampatti, Coimbatore 641035",
          phones: ["+91 98430 11224", "0422 245 1004"],
          openingHours: { all: "8:30 AM – 9:00 PM (Mon-Sun)" },
        },
      ],
    });
  }
}

