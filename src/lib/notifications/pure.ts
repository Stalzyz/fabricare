import type { NotificationEvent } from "./types";

export const formatRupees = (paise: number) => `₹${(paise / 100).toFixed(2)}`;

/** Compiles human-readable WhatsApp message body with emojis and dynamic links */
export function compileWhatsAppText(event: NotificationEvent): string {
  switch (event.name) {
    case "order.booked": {
      const d = event.data;
      const readyDate = d.promisedAt ? new Date(d.promisedAt).toLocaleDateString() : "Shortly";
      return [
        `Hello ${d.customerName}, 👋`,
        `Thank you for choosing Fabricare! Your order #${d.orderNumber} is booked at ${d.locationName}.`,
        ``,
        `🧺 Items: ${d.itemCount} garments`,
        `✨ Services: ${d.services.join(", ")}`,
        `🗓️ Ready By: ${readyDate}`,
        `💰 Total: ${formatRupees(d.totalPaise)} (Paid: ${formatRupees(d.paidPaise)} | Due: ${formatRupees(d.duePaise)})`,
        ``,
        `Track your clothes & view digital bill:`,
        d.digitalBillUrl,
      ].join("\n");
    }

    case "payment.received": {
      const d = event.data;
      return [
        `Payment Received! 💳`,
        `Dear ${d.customerName}, we received ${formatRupees(d.amountPaise)} via ${d.method} for Order #${d.orderNumber}.`,
        `Total: ${formatRupees(d.totalPaise)} | Balance Due: ${formatRupees(d.duePaise)}.`,
        `Thank you!`,
      ].join("\n");
    }

    case "order.ready": {
      const d = event.data;
      return [
        `Great news ${d.customerName}! ✨`,
        `Your garments for Order #${d.orderNumber} (${d.itemCount} pcs) are quality-checked and READY for collection at ${d.locationName}.`,
        d.locationAddress ? `📍 Address: ${d.locationAddress}` : "",
        d.locationPhone ? `📞 Store Tel: ${d.locationPhone}` : "",
        d.duePaise > 0 ? `💵 Balance Due: ${formatRupees(d.duePaise)}` : `✓ Fully Paid`,
        ``,
        `Show your pickup barcode for fast collection:`,
        d.collectionUrl,
      ].filter(Boolean).join("\n");
    }

    case "order.handed_over": {
      const d = event.data;
      return [
        `Order Collected! 🛍️`,
        `Dear ${d.customerName}, all ${d.itemCount} garments for Order #${d.orderNumber} have been handed over.`,
        `Thank you for trusting us with your fabric care!`,
        d.feedbackUrl ? `How was your experience? ${d.feedbackUrl}` : "",
      ].filter(Boolean).join("\n");
    }
  }
}

/** Compiles Meta Cloud API template component variables */
export function compileWhatsAppTemplatePayload(event: NotificationEvent) {
  switch (event.name) {
    case "order.booked": {
      const d = event.data;
      return {
        templateName: "order_booked_v1",
        parameters: [
          { type: "text", text: d.customerName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: d.locationName },
          { type: "text", text: String(d.itemCount) },
          { type: "text", text: formatRupees(d.totalPaise) },
          { type: "text", text: formatRupees(d.duePaise) },
        ],
      };
    }
    case "order.ready": {
      const d = event.data;
      return {
        templateName: "order_ready_v1",
        parameters: [
          { type: "text", text: d.customerName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: d.locationName },
          { type: "text", text: formatRupees(d.duePaise) },
        ],
      };
    }
    case "payment.received": {
      const d = event.data;
      return {
        templateName: "payment_received_v1",
        parameters: [
          { type: "text", text: d.customerName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: formatRupees(d.amountPaise) },
          { type: "text", text: formatRupees(d.duePaise) },
        ],
      };
    }
    case "order.handed_over": {
      const d = event.data;
      return {
        templateName: "order_delivered_v1",
        parameters: [
          { type: "text", text: d.customerName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: String(d.itemCount) },
        ],
      };
    }
  }
}

/** Compiles styled HTML email message */
export function compileEmailHtml(event: NotificationEvent): { subject: string; html: string } {
  const containerStyle = "font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px;";
  const headerStyle = "background-color: #0f172a; color: #ffffff; padding: 18px 24px; border-radius: 6px; text-align: center;";
  const btnStyle = "display: inline-block; padding: 12px 24px; background-color: #0284c7; color: #ffffff; text-decoration: none; font-weight: bold; border-radius: 6px; margin: 16px 0;";

  switch (event.name) {
    case "order.booked": {
      const d = event.data;
      return {
        subject: `Order Confirmed: #${d.orderNumber} - Fabricare`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 20px;">FABRICARE DRY CLEANERS</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Order Confirmed: #${d.orderNumber}</h2>
            <p>Dear ${d.customerName},</p>
            <p>Thank you for choosing Fabricare. Your garments have been tagged and received at <strong>${d.locationName}</strong>.</p>
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Garments:</strong> ${d.itemCount} items</p>
              <p style="margin: 4px 0;"><strong>Services:</strong> ${d.services.join(", ")}</p>
              <p style="margin: 4px 0;"><strong>Total Amount:</strong> ${formatRupees(d.totalPaise)}</p>
              <p style="margin: 4px 0;"><strong>Paid:</strong> ${formatRupees(d.paidPaise)}</p>
              <p style="margin: 4px 0; color: ${d.duePaise > 0 ? "#b91c1c" : "#16a34a"};"><strong>Balance Due:</strong> ${formatRupees(d.duePaise)}</p>
            </div>
            <div style="text-align: center;">
              <a href="${d.digitalBillUrl}" style="${btnStyle}">View Digital Invoice & Track Order</a>
            </div>
            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
              Please present your digital bill when collecting your garments. For questions, contact ${d.locationName}.
            </p>
          </div>
        `,
      };
    }

    case "order.ready": {
      const d = event.data;
      return {
        subject: `Your Clothes Are Ready! Order #${d.orderNumber} - Fabricare`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 20px;">FABRICARE DRY CLEANERS</h1>
            </div>
            <h2 style="color: #16a34a; margin-top: 24px;">Ready for Collection ✨</h2>
            <p>Dear ${d.customerName},</p>
            <p>Your garments for <strong>Order #${d.orderNumber}</strong> are fresh, pressed, quality-inspected, and ready for collection at <strong>${d.locationName}</strong>.</p>
            <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 6px; margin: 16px 0;">
              ${d.locationAddress ? `<p style="margin: 4px 0;"><strong>Pickup Store:</strong> ${d.locationAddress}</p>` : ""}
              ${d.locationPhone ? `<p style="margin: 4px 0;"><strong>Phone:</strong> ${d.locationPhone}</p>` : ""}
              <p style="margin: 4px 0;"><strong>Items Ready:</strong> ${d.itemCount}</p>
              <p style="margin: 4px 0;"><strong>Balance Due:</strong> ${formatRupees(d.duePaise)}</p>
            </div>
            <div style="text-align: center;">
              <a href="${d.collectionUrl}" style="${btnStyle}">Open Pickup Pass & Barcode</a>
            </div>
          </div>
        `,
      };
    }

    case "payment.received": {
      const d = event.data;
      return {
        subject: `Payment Receipt: ${formatRupees(d.amountPaise)} - Order #${d.orderNumber}`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 20px;">FABRICARE DRY CLEANERS</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Payment Received</h2>
            <p>Dear ${d.customerName},</p>
            <p>We have credited a payment of <strong>${formatRupees(d.amountPaise)}</strong> via ${d.method} toward Order #${d.orderNumber}.</p>
            <div style="background-color: #f8fafc; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Total Bill:</strong> ${formatRupees(d.totalPaise)}</p>
              <p style="margin: 4px 0;"><strong>Total Paid:</strong> ${formatRupees(d.paidPaise)}</p>
              <p style="margin: 4px 0;"><strong>Remaining Due:</strong> ${formatRupees(d.duePaise)}</p>
            </div>
          </div>
        `,
      };
    }

    case "order.handed_over": {
      const d = event.data;
      return {
        subject: `Order Completed: #${d.orderNumber} - Fabricare`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 20px;">FABRICARE DRY CLEANERS</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Order Collected</h2>
            <p>Dear ${d.customerName},</p>
            <p>All ${d.itemCount} garments for Order #${d.orderNumber} have been successfully handed over to you.</p>
            <p>Thank you for choosing Fabricare. We look forward to serving you again!</p>
          </div>
        `,
      };
    }
  }
}

export interface ActiveOrderSummary {
  id: string;
  orderNumber: string;
  status: string;
  itemCount: number;
  totalPaise: number;
  duePaise: number;
  locationName: string;
  locationPhone?: string | null;
  promisedAt?: Date | null;
  trackingUrl: string;
}

export function getFriendlyOrderStatusLabel(status: string): string {
  switch (status) {
    case "RECEIVED_AT_PICKUP":
      return "Tagged & Received at Store";
    case "IN_COLLECTION_MANIFEST":
      return "In Transit to Central Cleaning Facility";
    case "AT_FACTORY":
      return "Received at Factory";
    case "IN_PROCESSING":
      return "In Processing (Dry Clean / Wash & Press)";
    case "QUALITY_CHECK":
      return "Undergoing 6-Point Quality Check";
    case "PACKED":
      return "Garments Inspected & Packed";
    case "IN_DISPATCH_MANIFEST":
      return "In Transit to Store for Pickup";
    case "READY_AT_PICKUP":
      return "✨ Ready for Collection at Store";
    case "COLLECTED":
      return "Order Collected";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status;
  }
}

export function formatGraftyInboundAutoReply(
  customerName: string,
  orders: ActiveOrderSummary[],
  keyword?: string
): { text: string; buttons: Array<{ id: string; title: string }> } {
  // If no active orders
  if (!orders || orders.length === 0) {
    return {
      text: [
        `Hello ${customerName}! 👋`,
        `Thank you for messaging Fabricare.`,
        ``,
        `You currently have no active orders in process.`,
        `Visit any of our branches or reply with:`,
        `• *PRICES* - View service rates`,
        `• *LOCATIONS* - Find your nearest store`,
        `• *HELP* - Contact customer support`,
      ].join("\n"),
      buttons: [
        { id: "PRICING", title: "Price List" },
        { id: "LOCATIONS", title: "Store Locations" },
        { id: "SUPPORT", title: "Customer Care" },
      ],
    };
  }

  // If exactly one active order
  if (orders.length === 1) {
    const o = orders[0];
    const statusDesc = getFriendlyOrderStatusLabel(o.status);
    const readyDate = o.promisedAt ? new Date(o.promisedAt).toLocaleDateString("en-IN") : "Shortly";

    const lines = [
      `Hello ${customerName}! 👋`,
      `Here is the live status for Order *#${o.orderNumber}*:`,
      ``,
      `📍 Store: ${o.locationName}`,
      `📦 Status: *${statusDesc}*`,
      `🧺 Items: ${o.itemCount} garments`,
      `🗓️ Ready By: ${readyDate}`,
      `💰 Total: ${formatRupees(o.totalPaise)} | Due: ${formatRupees(o.duePaise)}`,
      ``,
      `Track live & view pickup pass:`,
      o.trackingUrl,
    ];

    const buttons: Array<{ id: string; title: string }> = [
      { id: `TRACK_${o.orderNumber}`, title: "View Pickup Pass" },
    ];

    if (o.duePaise > 0) {
      buttons.push({ id: `PAY_${o.orderNumber}`, title: "Pay Online" });
    } else {
      buttons.push({ id: `STORE_${o.orderNumber}`, title: "Store Details" });
    }

    return {
      text: lines.join("\n"),
      buttons,
    };
  }

  // If multiple active orders
  const summaryLines = orders.map(
    (o, idx) =>
      `${idx + 1}. *#${o.orderNumber}* (${o.itemCount} pcs) - ${getFriendlyOrderStatusLabel(o.status)}\n   Due: ${formatRupees(o.duePaise)} | ${o.trackingUrl}`
  );

  return {
    text: [
      `Hello ${customerName}! 👋`,
      `You have *${orders.length} active orders* with Fabricare:`,
      ``,
      ...summaryLines,
      ``,
      `Tap any link above to view your pickup barcode or bill.`,
    ].join("\n"),
    buttons: [
      { id: "LATEST_ORDER", title: "Latest Order" },
      { id: "SUPPORT", title: "Customer Care" },
    ],
  };
}

export type ParsedGraftyWebhook =
  | {
      type: "STATUS_UPDATE";
      messageId: string;
      status: "DELIVERED" | "READ" | "FAILED" | "SENT";
      timestamp: Date;
      error?: string;
    }
  | {
      type: "INBOUND_MESSAGE";
      from: string;
      messageId?: string;
      text: string;
      timestamp: Date;
    }
  | {
      type: "UNKNOWN";
      raw: any;
    };

export function parseGraftyWebhookPayload(body: any): ParsedGraftyWebhook {
  if (!body || typeof body !== "object") {
    return { type: "UNKNOWN", raw: body };
  }

  // Check for status update (format 1: { event: "message.status", data: { ... } })
  if (
    body.event === "message.status" ||
    body.event === "status_update" ||
    body.type === "status" ||
    (body.messageId && body.status && !body.from)
  ) {
    const data = body.data || body;
    const rawStatus = (data.status || "").toUpperCase();
    let status: "DELIVERED" | "READ" | "FAILED" | "SENT" = "SENT";
    if (rawStatus === "DELIVERED") status = "DELIVERED";
    else if (rawStatus === "READ" || rawStatus === "SEEN") status = "READ";
    else if (rawStatus === "FAILED" || rawStatus === "REJECTED") status = "FAILED";
    else if (rawStatus === "SENT") status = "SENT";

    const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();

    return {
      type: "STATUS_UPDATE",
      messageId: data.messageId || data.id,
      status,
      timestamp,
      error: data.error || data.errorMessage,
    };
  }

  // Check for inbound message (format 1: { event: "message.received", data: { from, text } })
  if (
    body.event === "message.received" ||
    body.event === "inbound_message" ||
    body.type === "message" ||
    body.from ||
    body.sender
  ) {
    const data = body.data || body;
    const from = data.from || data.sender || data.mobile || "";
    const text =
      typeof data.text === "string"
        ? data.text
        : data.message?.text || data.text?.body || data.body || "";
    const timestamp = data.timestamp ? new Date(data.timestamp) : new Date();

    return {
      type: "INBOUND_MESSAGE",
      from: String(from),
      messageId: data.messageId || data.id,
      text: String(text).trim(),
      timestamp,
    };
  }

  return { type: "UNKNOWN", raw: body };
}

