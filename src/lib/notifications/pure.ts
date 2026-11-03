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
        d.pickupOtp ? `🔐 Pickup Handover OTP: *${d.pickupOtp}*` : "",
        d.locationAddress ? `📍 Address: ${d.locationAddress}` : "",
        d.locationPhone ? `📞 Store Tel: ${d.locationPhone}` : "",
        d.duePaise > 0 ? `💵 Balance Due: ${formatRupees(d.duePaise)}` : `✓ Fully Paid`,
        d.upiIntentUrl ? `⚡ Instant UPI Payment: ${d.upiIntentUrl}` : "",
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

    case "qc.defect_flagged": {
      const d = event.data;
      return [
        `Quality Inspection Notice: Order #${d.orderNumber} 🔍`,
        `Hello ${d.customerName}, during factory inspection of your ${d.garmentType} (Tag #${d.tagCode}), our technician noted:`,
        `"${d.defectDescription}"`,
        d.extraPaise && d.extraPaise > 0 ? `Specialized treatment fee: ${formatRupees(d.extraPaise)}` : "",
        d.photoUrl ? `Inspection Photo: ${d.photoUrl}` : "",
        ``,
        `To approve specialty treatment or request return without cleaning, tap below:`,
        d.decisionUrl,
      ].filter(Boolean).join("\n");
    }

    case "manifest.dispatched": {
      const d = event.data;
      return [
        `[FLEET DISPATCH ALERT] 🚚`,
        `Transit Manifest #${d.manifestNumber} has departed ${d.sourceLocationName} towards ${d.destinationLocationName}.`,
        `• Driver: ${d.driverName} (${d.driverMobile})`,
        d.vehicleNumber ? `• Vehicle: ${d.vehicleNumber}` : "",
        `• Cargo: ${d.hamperCount} sealed hampers (${d.garmentCount} garments)`,
        `• Receiver Gate Handover OTP: *${d.receiverOtp}*`,
        `• Dispatched: ${d.dispatchTime}`,
      ].filter(Boolean).join("\n");
    }

    case "drawer.closed": {
      const d = event.data;
      const isShortage = d.varianceType === "SHORTAGE";
      return [
        `[EOD TILL ALERT] 📊 ${d.locationName}`,
        `Shift register closed by ${d.cashierName} on ${d.auditDate}.`,
        `• Opening Float: ${formatRupees(d.openingFloatPaise)}`,
        `• System Cash Expected: ${formatRupees(d.expectedCashPaise)}`,
        `• Physical Counted: ${formatRupees(d.actualCashPaise)}`,
        `• Till Discrepancy: ${isShortage ? "-" : "+"}${formatRupees(Math.abs(d.variancePaise))} (${d.varianceType})`,
      ].join("\n");
    }

    case "store.order_ready_for_delivery": {
      const d = event.data;
      return [
        `[STORE DELIVERY READY] 📦 Order #${d.orderNumber}`,
        `All ${d.garmentCount} garments have completed processing and are staged for delivery to ${d.storeName} (${d.storeCode}).`,
        `• Customer: ${d.customerName} (${d.customerMobile})`,
        `• Items: ${d.garments.map((g) => `${g.tagCode}: ${g.garmentType}`).join(", ")}`,
        `• Completed At: ${d.finishedAt}`,
      ].join("\n");
    }
  }
}

/** Compiles Meta Cloud API template component variables */
export function compileWhatsAppTemplatePayload(event: NotificationEvent) {
  switch (event.name) {
    case "store.order_ready_for_delivery": {
      const d = event.data;
      return {
        templateName: "store_order_ready_v1",
        parameters: [
          { type: "text", text: d.storeName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: String(d.garmentCount) },
          { type: "text", text: d.customerName },
        ],
      };
    }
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
    case "qc.defect_flagged": {
      const d = event.data;
      return {
        templateName: "qc_defect_flagged_v1",
        parameters: [
          { type: "text", text: d.customerName },
          { type: "text", text: d.orderNumber },
          { type: "text", text: d.garmentType },
          { type: "text", text: d.tagCode },
          { type: "text", text: d.defectDescription },
        ],
      };
    }
    case "manifest.dispatched": {
      const d = event.data;
      return {
        templateName: "manifest_dispatched_v1",
        parameters: [
          { type: "text", text: d.manifestNumber },
          { type: "text", text: d.sourceLocationName },
          { type: "text", text: d.destinationLocationName },
          { type: "text", text: String(d.garmentCount) },
          { type: "text", text: d.receiverOtp },
        ],
      };
    }
    case "drawer.closed": {
      const d = event.data;
      return {
        templateName: "drawer_closed_v1",
        parameters: [
          { type: "text", text: d.locationName },
          { type: "text", text: d.cashierName },
          { type: "text", text: formatRupees(d.variancePaise) },
          { type: "text", text: d.varianceType },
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

    case "qc.defect_flagged": {
      const d = event.data;
      return {
        subject: `Inspection Notice: Defect Flagged on Order #${d.orderNumber} (${d.garmentType})`,
        html: `
          <div style="${containerStyle}">
            <div style="background-color: #dc2626; color: #ffffff; padding: 18px 24px; border-radius: 6px; text-align: center;">
              <h1 style="margin: 0; font-size: 20px;">GARMENT INSPECTION NOTICE</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Special Attention Required</h2>
            <p>Dear ${d.customerName},</p>
            <p>During 6-point intake inspection at our central cleaning facility, our technician flagged an issue with your <strong>${d.garmentType} (Tag #${d.tagCode})</strong>.</p>
            <div style="background-color: #fef2f2; border: 1px solid #fecaca; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Order:</strong> #${d.orderNumber}</p>
              <p style="margin: 4px 0;"><strong>Item:</strong> ${d.garmentType} (#${d.tagCode})</p>
              <p style="margin: 4px 0; color: #dc2626;"><strong>Observation:</strong> ${d.defectDescription}</p>
              ${d.extraPaise && d.extraPaise > 0 ? `<p style="margin: 4px 0;"><strong>Specialized Treatment Fee:</strong> ${formatRupees(d.extraPaise)}</p>` : ""}
            </div>
            ${d.photoUrl ? `<div style="text-align: center; margin: 16px 0;"><img src="${d.photoUrl}" alt="Defect Photo" style="max-width: 100%; border-radius: 8px; border: 1px solid #e2e8f0;" /></div>` : ""}
            <div style="text-align: center;">
              <a href="${d.decisionUrl}" style="${btnStyle}">Review & Confirm Treatment</a>
            </div>
            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
              Cleaning on this garment has been temporarily paused to protect your fabric. Please respond at your earliest convenience.
            </p>
          </div>
        `,
      };
    }

    case "manifest.dispatched": {
      const d = event.data;
      return {
        subject: `[FLEET MANIFEST] Dispatched #${d.manifestNumber} (${d.sourceLocationName} -> ${d.destinationLocationName})`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 20px;">INTER-BRANCH LOGISTICS MANIFEST</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Manifest Dispatched: #${d.manifestNumber}</h2>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Origin Branch:</strong> ${d.sourceLocationName}</p>
              <p style="margin: 4px 0;"><strong>Destination:</strong> ${d.destinationLocationName}</p>
              <p style="margin: 4px 0;"><strong>Driver:</strong> ${d.driverName} (${d.driverMobile})</p>
              ${d.vehicleNumber ? `<p style="margin: 4px 0;"><strong>Vehicle:</strong> ${d.vehicleNumber}</p>` : ""}
              <p style="margin: 4px 0;"><strong>Sealed Hampers:</strong> ${d.hamperCount}</p>
              <p style="margin: 4px 0;"><strong>Garments Count:</strong> ${d.garmentCount} items</p>
              <p style="margin: 4px 0; color: #16a34a; font-size: 16px;"><strong>Gate Handover OTP:</strong> <code>${d.receiverOtp}</code></p>
              <p style="margin: 4px 0;"><strong>Timestamp:</strong> ${d.dispatchTime}</p>
            </div>
          </div>
        `,
      };
    }

    case "drawer.closed": {
      const d = event.data;
      const isShortage = d.varianceType === "SHORTAGE";
      return {
        subject: `[EOD AUDIT] Cash Drawer Reconciled: ${d.locationName} (${d.varianceType})`,
        html: `
          <div style="${containerStyle}">
            <div style="background-color: ${isShortage ? "#dc2626" : "#0f172a"}; color: #ffffff; padding: 18px 24px; border-radius: 6px; text-align: center;">
              <h1 style="margin: 0; font-size: 20px;">DAILY REGISTER RECONCILIATION</h1>
            </div>
            <h2 style="color: #0f172a; margin-top: 24px;">Shift Close Report - ${d.locationName}</h2>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Location:</strong> ${d.locationName}</p>
              <p style="margin: 4px 0;"><strong>Cashier:</strong> ${d.cashierName}</p>
              <p style="margin: 4px 0;"><strong>Date:</strong> ${d.auditDate}</p>
              <p style="margin: 4px 0;"><strong>Opening Float:</strong> ${formatRupees(d.openingFloatPaise)}</p>
              <p style="margin: 4px 0;"><strong>Expected Collections:</strong> ${formatRupees(d.expectedCashPaise)}</p>
              <p style="margin: 4px 0;"><strong>Actual Cash Counted:</strong> ${formatRupees(d.actualCashPaise)}</p>
              <p style="margin: 4px 0; font-size: 16px; color: ${isShortage ? "#dc2626" : d.varianceType === "EXCESS" ? "#2563eb" : "#16a34a"};">
                <strong>Discrepancy / Variance:</strong> ${isShortage ? "-" : "+"}${formatRupees(Math.abs(d.variancePaise))} (${d.varianceType})
              </p>
            </div>
          </div>
        `,
      };
    }

    case "store.order_ready_for_delivery": {
      const d = event.data;
      const itemsList = d.garments
        .map(
          (g) =>
            `<tr style="border-bottom: 1px solid #e2e8f0;"><td style="padding: 8px 12px; font-family: monospace; font-size: 12px; color: #173D32; font-weight: 700;">${g.tagCode}</td><td style="padding: 8px 12px; font-weight: 600;">${g.garmentType}</td><td style="padding: 8px 12px; color: #64748b;">${g.serviceKey.replace(/_/g, " ")}</td><td style="padding: 8px 12px;">${g.colour || "Standard"}</td></tr>`
        )
        .join("");

      return {
        subject: `[Store Delivery Ready] Order #${d.orderNumber} Completed for ${d.storeName}`,
        html: `
          <div style="${containerStyle}">
            <div style="${headerStyle}">
              <h1 style="margin: 0; font-size: 18px; letter-spacing: 0.05em; text-transform: uppercase;">Fabricare Central Plant</h1>
            </div>
            <h2 style="color: #173D32; margin-top: 22px; font-size: 18px;">Order Ready for Store Delivery</h2>
            <p>Dear Store Team at <strong>${d.storeName} (${d.storeCode})</strong>,</p>
            <p>All <strong>${d.garmentCount} garments</strong> for <strong>Order #${d.orderNumber}</strong> have completed factory processing, steam pressing, and quality inspection.</p>
            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; padding: 16px; border-radius: 6px; margin: 16px 0;">
              <p style="margin: 4px 0;"><strong>Customer:</strong> ${d.customerName} (${d.customerMobile})</p>
              <p style="margin: 4px 0;"><strong>Destination Store:</strong> ${d.storeName} (${d.storeCode})</p>
              <p style="margin: 4px 0;"><strong>Completed At:</strong> ${d.finishedAt}</p>
              <p style="margin: 4px 0; color: #16a34a; font-weight: 700;">Status: Packed & Staged for Delivery Van Dispatch</p>
            </div>
            <h3 style="font-size: 14px; margin-top: 18px; margin-bottom: 8px; color: #334155;">Completed Garments Breakdown:</h3>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px; text-align: left;">
              <thead>
                <tr style="background-color: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
                  <th style="padding: 8px 12px;">Tag Code</th>
                  <th style="padding: 8px 12px;">Item</th>
                  <th style="padding: 8px 12px;">Service</th>
                  <th style="padding: 8px 12px;">Colour</th>
                </tr>
              </thead>
              <tbody>
                ${itemsList}
              </tbody>
            </table>
            <p style="margin-top: 20px; font-size: 12px; color: #64748b; line-height: 1.5;">
              These garments are sealed, tagged, and placed on outbound dispatch racks awaiting vehicle loading. Once delivered to your pickup counter, scan them to notify the customer for handover.
            </p>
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

