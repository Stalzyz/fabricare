import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendGraftyInteractiveMessage } from "@/lib/notifications/adapters/grafty";

const pickupRequestSchema = z.object({
  customerName: z.string().min(2),
  customerMobile: z.string().min(10),
  address: z.string().min(5),
  pincode: z.string().min(6),
  locationId: z.string().optional(),
  pickupDate: z.string(),
  pickupSlot: z.string(),
  garmentEstimate: z.number().int().min(1).default(1),
  services: z.array(z.string()).default(["Dry Clean"]),
  offerCode: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * POST /api/pickup-requests
 * Book a doorstep garment pickup from the Home Pickup Kiosk or WhatsApp chatbot.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = pickupRequestSchema.parse(body);

    const cleanMobile = input.customerMobile.replace(/\D/g, "");
    const formattedMobile = cleanMobile.startsWith("91") ? `+${cleanMobile}` : `+91${cleanMobile.slice(-10)}`;

    // Resolve or match nearby pickup point location by pincode or provided locationId
    let location = input.locationId
      ? await db.location.findUnique({ where: { id: input.locationId } })
      : null;

    if (!location) {
      // Find location serving this pincode or default to first active branch
      location = await db.location.findFirst({
        where: {
          locationType: "PICKUP_POINT",
          isActive: true,
          deletedAt: null,
          pincodes: { has: input.pincode },
        },
      });

      if (!location) {
        location = await db.location.findFirst({
          where: {
            locationType: "PICKUP_POINT",
            isActive: true,
            deletedAt: null,
          },
        });
      }
    }

    if (!location) {
      return NextResponse.json({ error: "No active service location available" }, { status: 400 });
    }

    // Resolve or upsert customer record
    let customer = await db.customer.findFirst({
      where: {
        organizationId: location.organizationId,
        OR: [
          { mobile: formattedMobile },
          { mobile: { endsWith: cleanMobile.slice(-10) } },
        ],
      },
    });

    if (!customer) {
      customer = await db.customer.create({
        data: {
          organizationId: location.organizationId,
          name: input.customerName,
          mobile: formattedMobile,
          notes: `Home pickup customer: ${input.address}`,
        },
      });
    }

    // Booking Reference ID
    const bookingRef = `PU-${Date.now().toString(36).toUpperCase()}`;

    // Send WhatsApp confirmation via Grafty
    const whatsappMessage = [
      `Home Pickup Scheduled! 🚚`,
      `Dear ${customer.name}, we have booked your doorstep collection.`,
      ``,
      `🔖 Booking Ref: *${bookingRef}*`,
      `🗓️ Date: ${input.pickupDate} (${input.pickupSlot})`,
      `📍 Address: ${input.address}, Pin: ${input.pincode}`,
      `🧺 Est. Garments: ~${input.garmentEstimate} items (${input.services.join(", ")})`,
      input.offerCode ? `🏷️ Promo Code: *${input.offerCode.toUpperCase()}* applied` : "",
      ``,
      `Our logistics van executive will arrive with garment bags and digital scales.`,
    ].filter(Boolean).join("\n");

    await sendGraftyInteractiveMessage(
      formattedMobile,
      whatsappMessage,
      [
        { id: `TRACK_PU_${bookingRef}`, title: "Driver Live ETA" },
        { id: "SUPPORT", title: "Reschedule" },
      ]
    );

    return NextResponse.json({
      success: true,
      bookingRef,
      pickupDate: input.pickupDate,
      pickupSlot: input.pickupSlot,
      assignedStore: {
        name: location.name,
        code: location.code,
      },
      customer: {
        name: customer.name,
        mobile: customer.mobile,
      },
    }, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input", issues: error.issues }, { status: 400 });
    }
    console.error("[Pickup Request Error]", error);
    return NextResponse.json({ error: "Failed to schedule pickup" }, { status: 500 });
  }
}
