import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  mobile: z.string().min(8, "Valid mobile number is required"),
  email: z.string().email().optional().or(z.literal("")),
  pickupPointId: z.string().optional(),
  service: z.string().optional(),
  message: z.string().min(3, "Message is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = contactSchema.parse(body);

    // Save lead/customer if not existing, or record an inquiry task
    try {
      const org = await db.organization.findFirst({ select: { id: true } });
      if (org) {
        // Find or create customer lead
        const existingCustomer = await db.customer.findFirst({
          where: { organizationId: org.id, mobile: data.mobile },
        });

        if (!existingCustomer) {
          await db.customer.create({
            data: {
              organizationId: org.id,
              name: data.name,
              mobile: data.mobile,
              email: data.email || null,
              notes: `Web Inquiry [${data.service || "General"}]: ${data.message}`,
            },
          });
        }

        // Find active staff member to assign the task
        const staff = await db.user.findFirst({
          where: { organizationId: org.id, isActive: true },
          select: { id: true },
        });

        if (staff) {
          await db.employeeTask.create({
            data: {
              organizationId: org.id,
              title: `Web Inquiry from ${data.name} (${data.mobile})`,
              description: `Service: ${data.service || "General"}\nPickup Point: ${data.pickupPointId || "Any"}\nMessage: ${data.message}`,
              priority: "MEDIUM",
              status: "PENDING",
              category: "CUSTOMER_SUPPORT",
              assignedToId: staff.id,
              dueDate: new Date(Date.now() + 24 * 3600 * 1000),
            },
          });
        }
      }
    } catch (dbErr) {
      console.warn("Could not persist contact message to DB:", dbErr);
    }

    return NextResponse.json({
      ok: true,
      message: "Thank you for contacting Fabricare. We've received your message and will get back to you soon.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to submit message" }, { status: 500 });
  }
}
