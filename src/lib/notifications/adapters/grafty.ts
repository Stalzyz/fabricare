import type { DispatchResult, NotificationEvent } from "../types";
import { formatRupees, compileWhatsAppText } from "../pure";

export interface GraftyParameter {
  name: string;
  value: string;
}

export interface GraftyButton {
  type: "url" | "quick_reply";
  title: string;
  value: string;
}

export interface GraftyTemplateMessage {
  to: string;
  type: "template";
  senderId?: string;
  template: {
    name: string;
    language: string;
    parameters: Record<string, string>;
  };
  buttons?: GraftyButton[];
}

export interface GraftyInteractiveMessage {
  to: string;
  type: "interactive";
  senderId?: string;
  text: string;
  buttons: Array<{ id: string; title: string }>;
}

export interface GraftyTextMessage {
  to: string;
  type: "text";
  senderId?: string;
  text: string;
}

export type GraftyOutgoingPayload =
  | GraftyTemplateMessage
  | GraftyInteractiveMessage
  | GraftyTextMessage;

/**
 * Compiles a structured Grafty template payload with named parameters and quick-action buttons.
 */
export function compileGraftyPayload(
  recipientPhone: string,
  event: NotificationEvent,
  instanceId?: string
): GraftyTemplateMessage {
  const phone = recipientPhone.replace(/\D/g, "");
  const senderId = instanceId || process.env.GRAFTY_SENDER_ID || process.env.GRAFTY_INSTANCE_ID;

  switch (event.name) {
    case "order.booked": {
      const d = event.data;
      const readyDate = d.promisedAt ? new Date(d.promisedAt).toLocaleDateString("en-IN") : "Shortly";
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_order_booked_v1",
          language: "en",
          parameters: {
            customer_name: d.customerName,
            order_number: d.orderNumber,
            store_name: d.locationName,
            garments_count: String(d.itemCount),
            services: d.services.join(", "),
            ready_date: readyDate,
            total_amount: formatRupees(d.totalPaise),
            paid_amount: formatRupees(d.paidPaise),
            due_amount: formatRupees(d.duePaise),
            bill_url: d.digitalBillUrl,
          },
        },
        buttons: [
          { type: "url", title: "View Digital Bill", value: d.digitalBillUrl },
        ],
      };
    }

    case "payment.received": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_payment_received_v1",
          language: "en",
          parameters: {
            customer_name: d.customerName,
            order_number: d.orderNumber,
            paid_amount: formatRupees(d.amountPaise),
            payment_method: d.method,
            total_amount: formatRupees(d.totalPaise),
            due_amount: formatRupees(d.duePaise),
            receipt_number: d.receiptNumber || d.orderNumber,
          },
        },
      };
    }

    case "order.ready": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_order_ready_v1",
          language: "en",
          parameters: {
            customer_name: d.customerName,
            order_number: d.orderNumber,
            store_name: d.locationName,
            store_address: d.locationAddress || "",
            store_phone: d.locationPhone || "",
            garments_count: String(d.itemCount),
            due_amount: formatRupees(d.duePaise),
            collection_url: d.collectionUrl,
          },
        },
        buttons: [
          { type: "url", title: "Pickup Pass & QR", value: d.collectionUrl },
        ],
      };
    }

    case "order.handed_over": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_order_delivered_v1",
          language: "en",
          parameters: {
            customer_name: d.customerName,
            order_number: d.orderNumber,
            garments_count: String(d.itemCount),
            feedback_url: d.feedbackUrl || "",
          },
        },
        buttons: d.feedbackUrl
          ? [{ type: "url", title: "Rate Service", value: d.feedbackUrl }]
          : undefined,
      };
    }

    case "qc.defect_flagged": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_qc_defect_v1",
          language: "en",
          parameters: {
            customer_name: d.customerName,
            order_number: d.orderNumber,
            garment_type: d.garmentType,
            tag_code: d.tagCode,
            defect_description: d.defectDescription,
            extra_amount: d.extraPaise ? formatRupees(d.extraPaise) : "₹0.00",
            decision_url: d.decisionUrl,
          },
        },
        buttons: [
          { type: "url", title: "Review & Sign-Off", value: d.decisionUrl },
        ],
      };
    }

    case "manifest.dispatched": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_manifest_dispatched_v1",
          language: "en",
          parameters: {
            manifest_number: d.manifestNumber,
            source_branch: d.sourceLocationName,
            destination_branch: d.destinationLocationName,
            driver_name: d.driverName,
            garments_count: String(d.garmentCount),
            hamper_count: String(d.hamperCount),
            receiver_otp: d.receiverOtp,
          },
        },
        buttons: d.manifestUrl
          ? [{ type: "url", title: "View Manifest", value: d.manifestUrl }]
          : undefined,
      };
    }

    case "drawer.closed": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_drawer_closed_v1",
          language: "en",
          parameters: {
            store_name: d.locationName,
            cashier_name: d.cashierName,
            audit_date: d.auditDate,
            opening_float: formatRupees(d.openingFloatPaise),
            expected_cash: formatRupees(d.expectedCashPaise),
            actual_cash: formatRupees(d.actualCashPaise),
            variance_amount: formatRupees(Math.abs(d.variancePaise)),
            variance_type: d.varianceType,
          },
        },
      };
    }

    case "store.order_ready_for_delivery": {
      const d = event.data;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_store_order_ready_v1",
          language: "en",
          parameters: {
            order_number: d.orderNumber,
            customer_name: d.customerName,
            store_name: d.storeName,
            garments_count: String(d.garmentCount),
          },
        },
      };
    }

    default: {
      const anyEvt = event as any;
      return {
        to: phone,
        type: "template",
        senderId,
        template: {
          name: "fabricare_generic_update_v1",
          language: "en",
          parameters: {
            order_number: anyEvt?.data?.orderNumber || "N/A",
          },
        },
      };
    }
  }
}

/**
 * Sends a notification event via Grafty WhatsApp CRM API.
 * Uses live HTTP API when GRAFTY_API_KEY is present in production,
 * or logs cleanly and generates a simulated ID in development/test.
 */
export async function sendGraftyWhatsAppNotification(
  recipientPhone: string,
  event: NotificationEvent,
  instanceId?: string
): Promise<DispatchResult> {
  const apiKey = process.env.GRAFTY_API_KEY;
  const baseUrl = (process.env.GRAFTY_API_URL || "https://api.grafty.pro/api/v1").replace(/\/+$/, "");
  const payload = compileGraftyPayload(recipientPhone, event, instanceId);

  // If live credentials exist and we are in production
  if (apiKey && process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(`${baseUrl}/messages/template`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Api-Key": apiKey,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          error: data.message || data.error || `Grafty API error (${res.status})`,
        };
      }

      return {
        success: true,
        providerMsgId: data.messageId || data.id || data.data?.messageId,
      };
    } catch (e: any) {
      return { success: false, error: e.message || "Failed to reach Grafty API" };
    }
  }

  // DEV / MOCK MODE: Log formatted Grafty WhatsApp output
  const mockId = `grafty_msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const messageBody = compileWhatsAppText(event);

  if (process.env.NODE_ENV !== "test") {
    console.log(`\n--- [GRAFTY WHATSAPP DISPATCH (MOCK)] to ${recipientPhone} ---`);
    console.log(`Template: ${payload.template.name}`);
    console.log(`Params:`, payload.template.parameters);
    console.log(`Preview:\n${messageBody}`);
    console.log(`Provider Msg ID: ${mockId}\n------------------------------------------------\n`);
  }

  return {
    success: true,
    providerMsgId: mockId,
  };
}

/**
 * Sends an interactive message with quick reply buttons (e.g. for inbound chatbot replies).
 */
export async function sendGraftyInteractiveMessage(
  recipientPhone: string,
  text: string,
  buttons: Array<{ id: string; title: string }>,
  instanceId?: string
): Promise<DispatchResult> {
  const apiKey = process.env.GRAFTY_API_KEY;
  const baseUrl = (process.env.GRAFTY_API_URL || "https://api.grafty.pro/api/v1").replace(/\/+$/, "");
  const phone = recipientPhone.replace(/\D/g, "");
  const senderId = instanceId || process.env.GRAFTY_SENDER_ID || process.env.GRAFTY_INSTANCE_ID;

  const payload: GraftyInteractiveMessage = {
    to: phone,
    type: "interactive",
    senderId,
    text,
    buttons,
  };

  if (apiKey && process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(`${baseUrl}/messages/interactive`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Api-Key": apiKey,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          error: data.message || data.error || `Grafty API error (${res.status})`,
        };
      }

      return {
        success: true,
        providerMsgId: data.messageId || data.id,
      };
    } catch (e: any) {
      return { success: false, error: e.message || "Failed to reach Grafty API" };
    }
  }

  const mockId = `grafty_interactive_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  if (process.env.NODE_ENV !== "test") {
    console.log(`\n--- [GRAFTY INTERACTIVE MESSAGE (MOCK)] to ${recipientPhone} ---`);
    console.log(`Text: ${text}`);
    console.log(`Buttons:`, buttons.map((b) => b.title).join(" | "));
    console.log(`ID: ${mockId}\n------------------------------------------------\n`);
  }

  return {
    success: true,
    providerMsgId: mockId,
  };
}

/**
 * Sends plain text WhatsApp message via Grafty.
 */
export async function sendGraftyTextMessage(
  recipientPhone: string,
  text: string,
  instanceId?: string
): Promise<DispatchResult> {
  const apiKey = process.env.GRAFTY_API_KEY;
  const baseUrl = (process.env.GRAFTY_API_URL || "https://api.grafty.pro/api/v1").replace(/\/+$/, "");
  const phone = recipientPhone.replace(/\D/g, "");
  const senderId = instanceId || process.env.GRAFTY_SENDER_ID || process.env.GRAFTY_INSTANCE_ID;

  const payload: GraftyTextMessage = {
    to: phone,
    type: "text",
    senderId,
    text,
  };

  if (apiKey && process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(`${baseUrl}/messages/text`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Api-Key": apiKey,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          success: false,
          error: data.message || data.error || `Grafty API error (${res.status})`,
        };
      }

      return {
        success: true,
        providerMsgId: data.messageId || data.id,
      };
    } catch (e: any) {
      return { success: false, error: e.message || "Failed to reach Grafty API" };
    }
  }

  const mockId = `grafty_text_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  return {
    success: true,
    providerMsgId: mockId,
  };
}
