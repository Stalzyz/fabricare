import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizeMobile } from "@/lib/mobile";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

const contactSchema = z.object({
  name: z.string().min(2, "Name is required"),
  mobile: z.string().min(8, "Valid mobile number is required"),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  companyName: z.string().optional().or(z.literal("")),
  industry: z.string().optional().or(z.literal("")),
  estimatedVolume: z.string().optional().or(z.literal("")),
  services: z.array(z.string()).optional(),
  cityZone: z.string().optional().or(z.literal("")),
  pickupPointId: z.string().optional().or(z.literal("")),
  service: z.string().optional().or(z.literal("")),
  message: z.string().min(3, "Inquiry details or message is required"),
  isB2B: z.boolean().default(true),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const data = contactSchema.parse(body);

    let cleanMobile = data.mobile.trim();
    try {
      const norm = normalizeMobile(cleanMobile);
      if (norm) cleanMobile = norm;
    } catch {
      // Keep trimmed mobile if national normalization throws
    }

    const org = await db.organization.findFirst({ select: { id: true, name: true } });
    if (!org) {
      return NextResponse.json({ error: "System organization not configured" }, { status: 500 });
    }

    const servicesList = data.services && data.services.length > 0
      ? data.services.join(", ")
      : (data.service || "Commercial Linen & Garment Care");

    const isB2B = Boolean(data.isB2B || data.companyName || data.industry || data.estimatedVolume);
    const company = data.companyName?.trim() || (isB2B ? `${data.name}'s Commercial Account` : null);

    const leadDossier = isB2B
      ? `[B2B Commercial Lead]
Company: ${company}
Sector: ${data.industry || "General Commercial"}
Est. Volume: ${data.estimatedVolume || "Custom"}
Services: ${servicesList}
Zone / Location: ${data.cityZone || "Coimbatore Region"}
Scope / Notes: ${data.message}
Submitted: ${new Date().toISOString()}`
      : `[Retail Web Lead]
Pickup Point: ${data.pickupPointId || "Any"}
Service: ${data.service || "Standard Care"}
Message: ${data.message}
Submitted: ${new Date().toISOString()}`;

    // 1. Find or create/update Customer in CRM
    let customer = await db.customer.findFirst({
      where: { organizationId: org.id, mobile: cleanMobile },
    });

    if (customer) {
      customer = await db.customer.update({
        where: { id: customer.id },
        data: {
          isB2B: isB2B ? true : customer.isB2B,
          companyName: company || customer.companyName,
          companyAddress: data.cityZone || customer.companyAddress,
          email: data.email?.trim() || customer.email,
          loyaltyTier: isB2B ? "B2B_LEAD" : customer.loyaltyTier,
          notes: customer.notes ? `${customer.notes}\n\n---\n${leadDossier}` : leadDossier,
        },
      });
    } else {
      customer = await db.customer.create({
        data: {
          organizationId: org.id,
          name: data.name.trim(),
          mobile: cleanMobile,
          email: data.email?.trim() || null,
          companyName: company,
          companyAddress: data.cityZone || null,
          isB2B,
          creditDays: isB2B ? 30 : 0,
          loyaltyTier: isB2B ? "B2B_LEAD" : "STANDARD",
          notes: leadDossier,
        },
      });
    }

    // 2. For B2B leads: Create a formal B2B Proposal in DRAFT status
    let proposalNumber: string | null = null;
    if (isB2B) {
      try {
        const yearMonth = new Date().toISOString().slice(2, 7).replace("-", "");
        const randCode = Math.floor(100 + Math.random() * 900);
        proposalNumber = `PROP-${yearMonth}-${randCode}`;

        let volumePcs = 300;
        if (data.estimatedVolume?.includes("5,000+")) volumePcs = 5000;
        else if (data.estimatedVolume?.includes("1,500")) volumePcs = 2000;
        else if (data.estimatedVolume?.includes("500")) volumePcs = 750;

        await db.b2BProposal.create({
          data: {
            organizationId: org.id,
            proposalNumber,
            customerId: customer.id,
            companyName: company || customer.name,
            contactPerson: data.name.trim(),
            contactMobile: cleanMobile,
            contactEmail: data.email?.trim() || null,
            billingCycle: "NET_30",
            estimatedMonthlyPcs: volumePcs,
            rateSchedule: [],
            slaHours: 48,
            pickupFrequency: "3x Per Week",
            specialTerms: `Sector: ${data.industry || "Commercial"} | Zone: ${data.cityZone || "Coimbatore"}`,
            notes: `Inquiry: ${data.message}\nServices Requested: ${servicesList}`,
            status: "DRAFT",
          },
        });
      } catch (propErr) {
        console.warn("Could not auto-create B2B proposal draft:", propErr);
      }
    }

    // 3. Create high-priority internal Staff Task
    try {
      const staff = await db.user.findFirst({
        where: { organizationId: org.id, isActive: true },
        select: { id: true },
      });

      if (staff) {
        await db.employeeTask.create({
          data: {
            organizationId: org.id,
            title: isB2B
              ? `B2B Proposal Lead: ${company} (${data.name})`
              : `Customer Inquiry: ${data.name} (${cleanMobile})`,
            description: `${leadDossier}\n${proposalNumber ? `Draft Proposal: ${proposalNumber}` : ""}`,
            priority: isB2B ? "HIGH" : "MEDIUM",
            status: "PENDING",
            category: isB2B ? "SALES_VISIT" : "CUSTOMER_SUPPORT",
            assignedToId: staff.id,
            dueDate: new Date(Date.now() + (isB2B ? 12 : 24) * 3600 * 1000),
          },
        });
      }
    } catch (taskErr) {
      console.warn("Could not create EmployeeTask:", taskErr);
    }

    // 4. Automation System Integration: Queue Notification Logs
    try {
      // WhatsApp notification dispatch / log
      await db.notificationLog.create({
        data: {
          organizationId: org.id,
          customerId: customer.id,
          channel: "WHATSAPP",
          recipient: cleanMobile,
          templateKey: isB2B ? "b2b_lead_received" : "customer_inquiry_received",
          status: "QUEUED",
          payload: {
            customerName: data.name,
            companyName: company,
            industry: data.industry,
            estimatedVolume: data.estimatedVolume,
            proposalNumber,
            services: servicesList,
          },
        },
      });

      // Email notification dispatch / log if provided
      if (data.email && data.email.includes("@")) {
        await db.notificationLog.create({
          data: {
            organizationId: org.id,
            customerId: customer.id,
            channel: "EMAIL",
            recipient: data.email.trim(),
            templateKey: isB2B ? "b2b_proposal_brief" : "customer_inquiry_confirmation",
            status: "QUEUED",
            payload: {
              customerName: data.name,
              companyName: company,
              proposalNumber,
              services: servicesList,
            },
          },
        });
      }
    } catch (autoErr) {
      console.warn("Could not queue notification logs:", autoErr);
    }

    return NextResponse.json({
      ok: true,
      message: isB2B
        ? `Thank you. Your commercial inquiry for ${company} has been registered. Our corporate accounts manager will contact you within 4 business hours.`
        : "Thank you for contacting Fabricare. We've received your message and will get back to you shortly.",
      leadId: customer.id,
      proposalNumber,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues[0]?.message || "Invalid input data" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to process inquiry" }, { status: 500 });
  }
}
