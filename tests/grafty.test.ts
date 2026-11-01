import { describe, expect, it } from "vitest";
import {
  compileGraftyPayload,
  sendGraftyWhatsAppNotification,
  sendGraftyInteractiveMessage,
} from "@/lib/notifications/adapters/grafty";
import {
  formatGraftyInboundAutoReply,
  getFriendlyOrderStatusLabel,
  parseGraftyWebhookPayload,
  type ActiveOrderSummary,
} from "@/lib/notifications/pure";
import type { NotificationEvent } from "@/lib/notifications/types";

const mockBookedEvent: NotificationEvent = {
  name: "order.booked",
  data: {
    orderId: "ord_101",
    orderNumber: "PP-CBE-01-2610-0010",
    organizationId: "org_grekam",
    customerName: "Karthik Raja",
    customerMobile: "+919876500001",
    customerEmail: "karthik@example.com",
    locationName: "Grekam RS Puram",
    itemCount: 4,
    services: ["Dry Clean", "Starch Press"],
    totalPaise: 48000,
    paidPaise: 20000,
    duePaise: 28000,
    promisedAt: new Date("2026-11-05T14:00:00Z"),
    digitalBillUrl: "https://fabricare.grekam.in/orders/ord_101",
  },
};

const mockReadyEvent: NotificationEvent = {
  name: "order.ready",
  data: {
    orderId: "ord_101",
    orderNumber: "PP-CBE-01-2610-0010",
    organizationId: "org_grekam",
    customerName: "Karthik Raja",
    customerMobile: "+919876500001",
    locationName: "Grekam RS Puram",
    locationAddress: "45 DB Road, RS Puram, Coimbatore",
    locationPhone: "+91 94422 66000",
    itemCount: 4,
    duePaise: 28000,
    collectionUrl: "https://fabricare.grekam.in/orders/ord_101?pass=1",
  },
};

const mockPaymentEvent: NotificationEvent = {
  name: "payment.received",
  data: {
    orderId: "ord_101",
    orderNumber: "PP-CBE-01-2610-0010",
    organizationId: "org_grekam",
    customerName: "Karthik Raja",
    customerMobile: "+919876500001",
    amountPaise: 28000,
    totalPaise: 48000,
    paidPaise: 48000,
    duePaise: 0,
    method: "UPI",
    receiptNumber: "REC-2610-0099",
  },
};

const mockHandoverEvent: NotificationEvent = {
  name: "order.handed_over",
  data: {
    orderId: "ord_101",
    orderNumber: "PP-CBE-01-2610-0010",
    organizationId: "org_grekam",
    customerName: "Karthik Raja",
    customerMobile: "+919876500001",
    itemCount: 4,
    feedbackUrl: "https://fabricare.grekam.in/feedback/ord_101",
  },
};

describe("Grafty Payload Compilers", () => {
  it("compiles Grafty template payload for order.booked", () => {
    const payload = compileGraftyPayload("+919876500001", mockBookedEvent, "grekam_main");
    expect(payload.to).toBe("919876500001");
    expect(payload.type).toBe("template");
    expect(payload.senderId).toBe("grekam_main");
    expect(payload.template.name).toBe("fabricare_order_booked_v1");
    expect(payload.template.parameters.customer_name).toBe("Karthik Raja");
    expect(payload.template.parameters.order_number).toBe("PP-CBE-01-2610-0010");
    expect(payload.template.parameters.store_name).toBe("Grekam RS Puram");
    expect(payload.template.parameters.garments_count).toBe("4");
    expect(payload.template.parameters.total_amount).toBe("₹480.00");
    expect(payload.template.parameters.due_amount).toBe("₹280.00");
    expect(payload.buttons?.[0].value).toBe("https://fabricare.grekam.in/orders/ord_101");
  });

  it("compiles Grafty template payload for order.ready", () => {
    const payload = compileGraftyPayload("+919876500001", mockReadyEvent);
    expect(payload.template.name).toBe("fabricare_order_ready_v1");
    expect(payload.template.parameters.store_address).toContain("RS Puram");
    expect(payload.template.parameters.due_amount).toBe("₹280.00");
    expect(payload.buttons?.[0].value).toBe("https://fabricare.grekam.in/orders/ord_101?pass=1");
  });

  it("compiles Grafty template payload for payment.received", () => {
    const payload = compileGraftyPayload("+919876500001", mockPaymentEvent);
    expect(payload.template.name).toBe("fabricare_payment_received_v1");
    expect(payload.template.parameters.paid_amount).toBe("₹280.00");
    expect(payload.template.parameters.payment_method).toBe("UPI");
    expect(payload.template.parameters.due_amount).toBe("₹0.00");
  });

  it("compiles Grafty template payload for order.handed_over", () => {
    const payload = compileGraftyPayload("+919876500001", mockHandoverEvent);
    expect(payload.template.name).toBe("fabricare_order_delivered_v1");
    expect(payload.template.parameters.garments_count).toBe("4");
    expect(payload.buttons?.[0].value).toBe("https://fabricare.grekam.in/feedback/ord_101");
  });

  it("compiles Grafty template payload for qc.defect_flagged with sign-off button", () => {
    const mockQcEvent: NotificationEvent = {
      name: "qc.defect_flagged",
      data: {
        garmentId: "garm_111",
        tagCode: "CB-0482",
        orderId: "ord_101",
        orderNumber: "PP-CBE-01-2610-0010",
        organizationId: "org_grekam",
        customerName: "Karthik Raja",
        customerMobile: "+919876500001",
        customerEmail: "karthik@example.com",
        garmentType: "Silk Shirt",
        defectDescription: "Collar wear and color bleed risk",
        decisionUrl: "https://fabricare.grekam.in/track/PP-CBE-01-2610-0010",
      },
    };
    const payload = compileGraftyPayload("+919876500001", mockQcEvent);
    expect(payload.template.name).toBe("fabricare_qc_defect_v1");
    expect(payload.template.parameters.tag_code).toBe("CB-0482");
    expect(payload.template.parameters.defect_description).toBe("Collar wear and color bleed risk");
    expect(payload.buttons?.[0].value).toBe("https://fabricare.grekam.in/track/PP-CBE-01-2610-0010");
  });

  it("compiles Grafty template payload for manifest.dispatched with OTP", () => {
    const mockManifestEvent: NotificationEvent = {
      name: "manifest.dispatched",
      data: {
        manifestId: "mnf_202",
        manifestNumber: "MF-CBE-01-2610-0022",
        organizationId: "org_grekam",
        sourceLocationName: "Grekam RS Puram",
        destinationLocationName: "Central Factory",
        driverName: "Suresh P",
        driverMobile: "+919876500002",
        receiverOtp: "9412",
        hamperCount: 4,
        garmentCount: 92,
        dispatchTime: "11:15 AM",
      },
    };
    const payload = compileGraftyPayload("+919876500002", mockManifestEvent);
    expect(payload.template.name).toBe("fabricare_manifest_dispatched_v1");
    expect(payload.template.parameters.manifest_number).toBe("MF-CBE-01-2610-0022");
    expect(payload.template.parameters.receiver_otp).toBe("9412");
    expect(payload.template.parameters.garments_count).toBe("92");
  });

  it("compiles Grafty template payload for drawer.closed with discrepancy", () => {
    const mockDrawerEvent: NotificationEvent = {
      name: "drawer.closed",
      data: {
        sessionId: "sess_303",
        organizationId: "org_grekam",
        locationId: "loc_1",
        locationName: "Grekam RS Puram",
        cashierName: "Priya S",
        managerMobile: "+919876500003",
        openingFloatPaise: 200000,
        expectedCashPaise: 1420000,
        actualCashPaise: 1350000,
        variancePaise: -70000,
        varianceType: "SHORTAGE",
        auditDate: "Nov 1, 2026",
      },
    };
    const payload = compileGraftyPayload("+919876500003", mockDrawerEvent);
    expect(payload.template.name).toBe("fabricare_drawer_closed_v1");
    expect(payload.template.parameters.cashier_name).toBe("Priya S");
    expect(payload.template.parameters.variance_amount).toBe("₹700.00");
    expect(payload.template.parameters.variance_type).toBe("SHORTAGE");
  });
});

describe("Grafty Dispatch Simulation", () => {
  it("simulates Grafty template dispatch in test mode", async () => {
    const result = await sendGraftyWhatsAppNotification("+919876500001", mockBookedEvent);
    expect(result.success).toBe(true);
    expect(result.providerMsgId).toMatch(/^grafty_msg_/);
  });

  it("simulates Grafty interactive message dispatch in test mode", async () => {
    const result = await sendGraftyInteractiveMessage("+919876500001", "Order status ready", [
      { id: "PASS", title: "Show QR" },
    ]);
    expect(result.success).toBe(true);
    expect(result.providerMsgId).toMatch(/^grafty_interactive_/);
  });
});

describe("Friendly Order Status Labels", () => {
  it("translates internal statuses to customer-friendly descriptions", () => {
    expect(getFriendlyOrderStatusLabel("RECEIVED_AT_PICKUP")).toBe("Tagged & Received at Store");
    expect(getFriendlyOrderStatusLabel("IN_PROCESSING")).toBe("In Processing (Dry Clean / Wash & Press)");
    expect(getFriendlyOrderStatusLabel("QUALITY_CHECK")).toBe("Undergoing 6-Point Quality Check");
    expect(getFriendlyOrderStatusLabel("PACKED")).toBe("Garments Inspected & Packed");
    expect(getFriendlyOrderStatusLabel("READY_AT_PICKUP")).toBe("✨ Ready for Collection at Store");
    expect(getFriendlyOrderStatusLabel("UNKNOWN_STAGE")).toBe("UNKNOWN_STAGE");
  });
});

describe("Grafty Inbound Auto-Reply Generator", () => {
  it("generates friendly greeting when customer has no active orders", () => {
    const reply = formatGraftyInboundAutoReply("Karthik Raja", []);
    expect(reply.text).toContain("Hello Karthik Raja!");
    expect(reply.text).toContain("no active orders");
    expect(reply.buttons.some((b) => b.id === "PRICING")).toBe(true);
    expect(reply.buttons.some((b) => b.id === "LOCATIONS")).toBe(true);
  });

  it("generates detailed status card when customer has a single active order", () => {
    const activeOrder: ActiveOrderSummary = {
      id: "ord_101",
      orderNumber: "PP-CBE-01-2610-0010",
      status: "IN_PROCESSING",
      itemCount: 4,
      totalPaise: 48000,
      duePaise: 28000,
      locationName: "Grekam RS Puram",
      promisedAt: new Date("2026-11-05T14:00:00Z"),
      trackingUrl: "https://fabricare.grekam.in/orders/ord_101",
    };

    const reply = formatGraftyInboundAutoReply("Karthik Raja", [activeOrder]);
    expect(reply.text).toContain("PP-CBE-01-2610-0010");
    expect(reply.text).toContain("In Processing (Dry Clean / Wash & Press)");
    expect(reply.text).toContain("4 garments");
    expect(reply.text).toContain("Due: ₹280.00");
    expect(reply.text).toContain("https://fabricare.grekam.in/orders/ord_101");
    expect(reply.buttons.some((b) => b.id === "TRACK_PP-CBE-01-2610-0010")).toBe(true);
    expect(reply.buttons.some((b) => b.id === "PAY_PP-CBE-01-2610-0010")).toBe(true);
  });

  it("generates multi-order summary when customer has multiple active orders", () => {
    const orders: ActiveOrderSummary[] = [
      {
        id: "ord_1",
        orderNumber: "PP-CBE-01-2610-0001",
        status: "READY_AT_PICKUP",
        itemCount: 2,
        totalPaise: 25000,
        duePaise: 0,
        locationName: "Grekam RS Puram",
        trackingUrl: "https://fabricare.grekam.in/orders/ord_1",
      },
      {
        id: "ord_2",
        orderNumber: "PP-CBE-01-2610-0002",
        status: "IN_PROCESSING",
        itemCount: 5,
        totalPaise: 60000,
        duePaise: 60000,
        locationName: "Grekam RS Puram",
        trackingUrl: "https://fabricare.grekam.in/orders/ord_2",
      },
    ];

    const reply = formatGraftyInboundAutoReply("Karthik Raja", orders);
    expect(reply.text).toContain("2 active orders");
    expect(reply.text).toContain("PP-CBE-01-2610-0001");
    expect(reply.text).toContain("PP-CBE-01-2610-0002");
    expect(reply.buttons.some((b) => b.id === "LATEST_ORDER")).toBe(true);
  });
});

describe("Grafty Webhook Payload Parser", () => {
  it("parses delivery receipt status payload", () => {
    const raw = {
      event: "message.status",
      data: {
        messageId: "grafty_msg_987123",
        status: "delivered",
        timestamp: "2026-10-30T10:15:00Z",
      },
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("STATUS_UPDATE");
    if (parsed.type === "STATUS_UPDATE") {
      expect(parsed.messageId).toBe("grafty_msg_987123");
      expect(parsed.status).toBe("DELIVERED");
      expect(parsed.timestamp.toISOString()).toBe("2026-10-30T10:15:00.000Z");
    }
  });

  it("parses read receipt status payload", () => {
    const raw = {
      type: "status",
      messageId: "grafty_msg_987123",
      status: "read",
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("STATUS_UPDATE");
    if (parsed.type === "STATUS_UPDATE") {
      expect(parsed.status).toBe("READ");
    }
  });

  it("parses inbound customer message payload", () => {
    const raw = {
      event: "message.received",
      data: {
        from: "+919876500001",
        text: "STATUS",
        timestamp: "2026-10-30T10:20:00Z",
      },
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("INBOUND_MESSAGE");
    if (parsed.type === "INBOUND_MESSAGE") {
      expect(parsed.from).toBe("+919876500001");
      expect(parsed.text).toBe("STATUS");
    }
  });

  it("parses direct flattened inbound message", () => {
    const raw = {
      from: "919876500001",
      text: "TRACK PP-CBE-01-2610-0010",
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("INBOUND_MESSAGE");
    if (parsed.type === "INBOUND_MESSAGE") {
      expect(parsed.from).toBe("919876500001");
      expect(parsed.text).toBe("TRACK PP-CBE-01-2610-0010");
    }
  });

  it("parses inbound doorstep pickup request keyword", () => {
    const raw = {
      event: "message.received",
      data: {
        from: "+919876500001",
        text: "PICKUP from my apartment tomorrow",
        timestamp: "2026-10-30T10:25:00Z",
      },
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("INBOUND_MESSAGE");
    if (parsed.type === "INBOUND_MESSAGE") {
      expect(parsed.from).toBe("+919876500001");
      expect(parsed.text).toContain("PICKUP");
    }
  });

  it("parses inbound high rating feedback for Google review redirect", () => {
    const raw = {
      event: "message.received",
      data: {
        from: "+919876500001",
        text: "RATE_5_PP-CBE-01-2610-0010",
        timestamp: "2026-10-30T10:30:00Z",
      },
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("INBOUND_MESSAGE");
    if (parsed.type === "INBOUND_MESSAGE") {
      expect(parsed.text).toBe("RATE_5_PP-CBE-01-2610-0010");
    }
  });

  it("parses inbound complaint for escalation ticket creation", () => {
    const raw = {
      event: "message.received",
      data: {
        from: "+919876500001",
        text: "RATE_2 stain was not removed on my silk shirt",
        timestamp: "2026-10-30T10:35:00Z",
      },
    };

    const parsed = parseGraftyWebhookPayload(raw);
    expect(parsed.type).toBe("INBOUND_MESSAGE");
    if (parsed.type === "INBOUND_MESSAGE") {
      expect(parsed.text).toContain("stain was not removed");
    }
  });

  it("returns UNKNOWN for invalid payloads", () => {
    expect(parseGraftyWebhookPayload(null).type).toBe("UNKNOWN");
    expect(parseGraftyWebhookPayload("string").type).toBe("UNKNOWN");
    expect(parseGraftyWebhookPayload({ foo: "bar" }).type).toBe("UNKNOWN");
  });
});

