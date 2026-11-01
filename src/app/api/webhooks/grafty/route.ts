import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  formatGraftyInboundAutoReply,
  parseGraftyWebhookPayload,
  type ActiveOrderSummary,
} from "@/lib/notifications/pure";
import { sendGraftyInteractiveMessage } from "@/lib/notifications/adapters/grafty";

/**
 * GET /api/webhooks/grafty
 * Webhook handshake and healthcheck endpoint for Grafty.pro WhatsApp CRM.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || searchParams.get("hub.verify_token") || searchParams.get("secret");
  const challenge = searchParams.get("challenge") || searchParams.get("hub.challenge");

  const expectedSecret = process.env.GRAFTY_WEBHOOK_SECRET || "fabricare_grafty_secret";

  if (token && token === expectedSecret) {
    if (challenge) {
      return new Response(challenge, { status: 200 });
    }
    return NextResponse.json({ status: "ok", service: "fabricare-grafty-webhook" }, { status: 200 });
  }

  // Allow standard healthcheck if no token query is passed
  if (!token) {
    return NextResponse.json({ status: "active", provider: "grafty" }, { status: 200 });
  }

  return NextResponse.json({ error: "Forbidden - Invalid verify token" }, { status: 403 });
}

/**
 * POST /api/webhooks/grafty
 * Handles:
 * 1. Delivery status receipts (DELIVERED, READ, FAILED) -> Updates NotificationLog
 * 2. Inbound customer keywords (STATUS, TRACK, BILL, HELP) -> Auto-replies with live garment tracking,
 *    pickup QR pass link, and UPI payment buttons.
 */
export async function POST(req: Request) {
  try {
    const rawBody = await req.json().catch(() => null);
    if (!rawBody) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const parsed = parseGraftyWebhookPayload(rawBody);

    // 1. Process Message Delivery Status Receipts
    if (parsed.type === "STATUS_UPDATE") {
      const { messageId, status, timestamp, error } = parsed;

      if (messageId) {
        if (status === "DELIVERED") {
          await db.notificationLog.updateMany({
            where: { providerMsgId: messageId },
            data: { status: "DELIVERED", deliveredAt: timestamp },
          });
        } else if (status === "READ") {
          await db.notificationLog.updateMany({
            where: { providerMsgId: messageId },
            data: { status: "READ", readAt: timestamp },
          });
        } else if (status === "FAILED") {
          await db.notificationLog.updateMany({
            where: { providerMsgId: messageId },
            data: { status: "FAILED", errorMessage: error || "Delivery failed via Grafty" },
          });
        }
      }

      return NextResponse.json({
        success: true,
        event: "status_update",
        messageId,
        status,
      });
    }

    // 2. Process Inbound Customer WhatsApp Interactions
    if (parsed.type === "INBOUND_MESSAGE") {
      const fromPhone = parsed.from;
      const digitsOnly = fromPhone.replace(/\D/g, "");
      const last10Digits = digitsOnly.slice(-10);

      // Lookup customer by exact or 10-digit mobile
      const customer = await db.customer.findFirst({
        where: {
          OR: [
            { mobile: fromPhone },
            { mobile: `+${digitsOnly}` },
            { mobile: { endsWith: last10Digits } },
          ],
        },
        include: {
          orders: {
            where: {
              status: { notIn: ["COLLECTED", "CANCELLED"] },
              deletedAt: null,
            },
            include: {
              garments: true,
              items: true,
            },
            orderBy: { createdAt: "desc" },
            take: 3,
          },
        },
      });

      const appBaseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://fabricare.grekam.in").replace(/\/+$/, "");
      const incomingKeyword = (parsed.text || "").toUpperCase().trim();

      // Check if user is approving or declining a flagged QC defect / stain risk (M2 sign-off)
      const isQcDecision =
        incomingKeyword.startsWith("QC_APPROVE_") ||
        incomingKeyword.startsWith("QC_RETURN_") ||
        incomingKeyword.startsWith("APPROVE_") ||
        incomingKeyword.startsWith("DECLINE_");

      if (isQcDecision) {
        const isApprove = incomingKeyword.includes("APPROVE");
        const garmentIdentifier = incomingKeyword
          .replace("QC_APPROVE_", "")
          .replace("QC_RETURN_", "")
          .replace("APPROVE_", "")
          .replace("DECLINE_", "")
          .trim();

        // Search garment by id or tag code
        const garment = await db.garment.findFirst({
          where: {
            OR: [
              { id: garmentIdentifier },
              { tagCode: garmentIdentifier },
            ],
            ...(customer ? { order: { customerId: customer.id } } : {}),
          },
          include: { order: true },
        });

        if (garment) {
          const newStatus = isApprove ? "APPROVED" : "DECLINED";
          await db.garment.update({
            where: { id: garment.id },
            data: {
              stainApprovalStatus: newStatus,
              productionStage: isApprove ? "IN_PROCESSING" : "QUALITY_CHECK",
            },
          });

          await db.orderStatusHistory.create({
            data: {
              orderId: garment.orderId,
              status: garment.order.status,
              locationId: garment.originLocationId,
              note: `Customer via WhatsApp ${newStatus} specialty cleaning for Garment #${garment.tagCode}`,
            },
          });

          const replyText = isApprove
            ? `Thank you ${customer?.name || ""}! Your approval for Garment #${garment.tagCode} (${garment.garmentType}) has been logged. Our master cleaner will proceed with specialized care.`
            : `Understood ${customer?.name || ""}. Garment #${garment.tagCode} (${garment.garmentType}) will be returned safely without chemical treatment. No additional fee will be applied.`;

          await sendGraftyInteractiveMessage(fromPhone, replyText, [
            { id: "VIEW_STATUS", title: "Track Order Status" },
          ]);

          return NextResponse.json({
            success: true,
            handled: true,
            action: isApprove ? "qc_defect_approved" : "qc_defect_declined",
            garmentId: garment.id,
            decision: newStatus,
          });
        }
      }

      // Check if user is rating 4-5 stars (Google Review prompt)
      const isRatingFiveOrFour =
        incomingKeyword.startsWith("RATE_5") ||
        incomingKeyword.startsWith("RATE_4") ||
        incomingKeyword === "5" ||
        incomingKeyword === "4" ||
        incomingKeyword.includes("EXCELLENT") ||
        incomingKeyword.includes("GREAT");

      if (isRatingFiveOrFour) {
        const storeName = "Fabricare Grekam";
        const googleReviewUrl = process.env.GOOGLE_REVIEW_URL || "https://g.page/r/fabricare-grekam/review";

        const reviewMessage = [
          `Thank you so much ${customer ? customer.name : ""}! 🎉 ⭐⭐⭐⭐⭐`,
          `Your 5-star rating means the world to our garment care specialists at ${storeName}.`,
          ``,
          `Could you take 10 seconds to share your review on Google Maps?`,
          `It helps your neighbors in the community discover quality dry cleaning:`,
          googleReviewUrl,
        ].join("\n");

        await sendGraftyInteractiveMessage(fromPhone, reviewMessage, [
          { id: "OPEN_GOOGLE_REVIEW", title: "Review on Google Maps" },
        ]);

        return NextResponse.json({
          success: true,
          handled: true,
          action: "google_review_prompt_sent",
        });
      }

      // Check if user is rating 1-3 stars or filing an issue (SupportTicket escalation)
      const isRatingLowOrComplaint =
        incomingKeyword.startsWith("RATE_1") ||
        incomingKeyword.startsWith("RATE_2") ||
        incomingKeyword.startsWith("RATE_3") ||
        incomingKeyword === "1" ||
        incomingKeyword === "2" ||
        incomingKeyword === "3" ||
        incomingKeyword.includes("STAIN") ||
        incomingKeyword.includes("WRINKLE") ||
        incomingKeyword.includes("DAMAGE") ||
        incomingKeyword.includes("COMPLAINT") ||
        incomingKeyword.includes("BAD");

      if (isRatingLowOrComplaint) {
        const latestOrder = customer?.orders?.[0];
        const ticket = await db.supportTicket.create({
          data: {
            organizationId: customer?.organizationId || "org_grekam",
            customerId: customer?.id,
            orderId: latestOrder?.id,
            locationId: latestOrder?.originLocationId,
            rating: incomingKeyword.includes("1") ? 1 : incomingKeyword.includes("2") ? 2 : 3,
            issueType: incomingKeyword.includes("STAIN") ? "QUALITY_ISSUE" : "OTHER",
            status: "OPEN",
            description: parsed.text,
          },
        });

        const ticketRef = `TKT-${ticket.id.slice(-6).toUpperCase()}`;

        const escalationMessage = [
          `We are truly sorry your garments were not 100% perfect! 😔`,
          `Your feedback has been escalated directly to our Store Manager & Factory QC Lead.`,
          ``,
          `🔖 Priority Ticket: *${ticketRef}*`,
          `Our store manager will personally call you within 2 hours to arrange a free re-clean, re-press, or refund.`,
          `Thank you for helping us maintain the highest dry cleaning standards!`,
        ].join("\n");

        await sendGraftyInteractiveMessage(fromPhone, escalationMessage, [
          { id: `TICKET_${ticketRef}`, title: "Call Store Manager" },
        ]);

        return NextResponse.json({
          success: true,
          handled: true,
          action: "escalation_ticket_created",
          ticketId: ticket.id,
          ticketRef,
        });
      }

      // Check if user is asking for Home Pickup
      if (incomingKeyword.includes("PICKUP") || incomingKeyword.includes("BOOK") || incomingKeyword.includes("HOME")) {
        const pickupPrompt = [
          `Schedule Doorstep Pickup 🚚`,
          `Hello ${customer ? customer.name : "there"}! We collect and deliver right to your doorstep.`,
          ``,
          `Tap below to select your preferred date, time slot, and address:`,
          `${appBaseUrl}/kiosk/pickup`,
        ].join("\n");

        await sendGraftyInteractiveMessage(fromPhone, pickupPrompt, [
          { id: "BOOK_NOW", title: "Open Booking Kiosk" },
          { id: "PRICES", title: "View Rates" },
        ]);

        return NextResponse.json({
          success: true,
          handled: true,
          action: "pickup_link_sent",
        });
      }

      if (!customer) {
        // Customer not yet registered in Fabricare system
        const replyText = [
          `Hello! 👋 Welcome to Fabricare (Grekam Dry Cleaners).`,
          ``,
          `We couldn't find an active account linked to *+${digitsOnly}*.`,
          `Book a doorstep pickup or visit your nearest branch:`,
          `🚚 Book Online: ${appBaseUrl}/kiosk/pickup`,
          `📞 Helpline: +91 94422 66000`,
        ].join("\n");

        await sendGraftyInteractiveMessage(fromPhone, replyText, [
          { id: "BOOK_PICKUP", title: "Schedule Pickup" },
          { id: "PRICING", title: "View Rates" },
          { id: "LOCATIONS", title: "Store Locations" },
        ]);

        return NextResponse.json({
          success: true,
          handled: true,
          action: "unregistered_greeting_sent",
        });
      }

      // Fetch location details for active orders
      const activeOrders = customer.orders || [];
      const locationIds = Array.from(new Set(activeOrders.map((o) => o.originLocationId)));
      const locations = await db.location.findMany({
        where: { id: { in: locationIds } },
      });
      const locationMap = new Map(locations.map((loc) => [loc.id, loc]));

      const orderSummaries: ActiveOrderSummary[] = activeOrders.map((order) => {
        const loc = locationMap.get(order.originLocationId);
        const itemCount =
          order.garments && order.garments.length > 0
            ? order.garments.length
            : order.items?.reduce((acc, it) => acc + it.quantity, 0) || 0;

        return {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          itemCount,
          totalPaise: order.totalPaise,
          duePaise: Math.max(0, order.totalPaise - order.paidPaise),
          locationName: loc?.name || "Fabricare Store",
          locationPhone: loc?.phones?.[0] || null,
          promisedAt: order.promisedAt,
          trackingUrl: `${appBaseUrl}/orders/${order.id}`,
        };
      });

      // Format dynamic interactive response
      const autoReply = formatGraftyInboundAutoReply(
        customer.name,
        orderSummaries,
        parsed.text
      );

      // Send interactive reply back to customer via Grafty
      await sendGraftyInteractiveMessage(
        fromPhone,
        autoReply.text,
        autoReply.buttons
      );

      return NextResponse.json({
        success: true,
        handled: true,
        action: "auto_reply_sent",
        customer: customer.name,
        activeOrdersCount: orderSummaries.length,
      });
    }

    return NextResponse.json({
      success: true,
      handled: false,
      message: "Unrecognized Grafty payload format",
    });
  } catch (error: any) {
    console.error("[Grafty Webhook Error]", error);
    return NextResponse.json(
      { error: "Internal webhook processing error", details: error.message },
      { status: 500 }
    );
  }
}
