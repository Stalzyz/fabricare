import { describe, expect, it } from "vitest";
import {
  compileEmailHtml,
  compileWhatsAppTemplatePayload,
  compileWhatsAppText,
  formatRupees,
} from "@/lib/notifications/pure";
import type { NotificationEvent } from "@/lib/notifications/types";

const mockBookedEvent: NotificationEvent = {
  name: "order.booked",
  data: {
    orderId: "ord_123",
    orderNumber: "PP-CBE-01-2610-0007",
    organizationId: "org_1",
    customerName: "Ramesh Kumar",
    customerMobile: "+919876543210",
    customerEmail: "ramesh@example.com",
    locationName: "Pickup Point 1",
    itemCount: 3,
    services: ["Dry clean", "Steam press"],
    totalPaise: 35000,
    paidPaise: 20000,
    duePaise: 15000,
    promisedAt: new Date("2026-11-02T12:00:00Z"),
    digitalBillUrl: "https://fabricare.app/orders/ord_123",
  },
};

const mockReadyEvent: NotificationEvent = {
  name: "order.ready",
  data: {
    orderId: "ord_123",
    orderNumber: "PP-CBE-01-2610-0007",
    organizationId: "org_1",
    customerName: "Ramesh Kumar",
    customerMobile: "+919876543210",
    locationName: "Pickup Point 1",
    locationAddress: "123 DB Road, RS Puram, Coimbatore",
    locationPhone: "+91 98765 43210",
    itemCount: 3,
    duePaise: 15000,
    collectionUrl: "https://fabricare.app/collect/ord_123",
  },
};

describe("currency formatting", () => {
  it("formats integer paise to rupee string", () => {
    expect(formatRupees(15000)).toBe("₹150.00");
    expect(formatRupees(0)).toBe("₹0.00");
    expect(formatRupees(123450)).toBe("₹1234.50");
  });
});

describe("whatsapp message compilers", () => {
  it("compiles order booked text message with all key details", () => {
    const text = compileWhatsAppText(mockBookedEvent);
    expect(text).toContain("Ramesh Kumar");
    expect(text).toContain("PP-CBE-01-2610-0007");
    expect(text).toContain("3 garments");
    expect(text).toContain("₹350.00");
    expect(text).toContain("Due: ₹150.00");
    expect(text).toContain("https://fabricare.app/orders/ord_123");
  });

  it("compiles order ready text message with pickup details", () => {
    const text = compileWhatsAppText(mockReadyEvent);
    expect(text).toContain("READY for collection");
    expect(text).toContain("123 DB Road, RS Puram");
    expect(text).toContain("Balance Due: ₹150.00");
    expect(text).toContain("https://fabricare.app/collect/ord_123");
  });

  it("compiles Meta API template payload with variables", () => {
    const meta = compileWhatsAppTemplatePayload(mockBookedEvent);
    expect(meta.templateName).toBe("order_booked_v1");
    expect(meta.parameters.map((p) => p.text)).toContain("Ramesh Kumar");
    expect(meta.parameters.map((p) => p.text)).toContain("PP-CBE-01-2610-0007");
  });
});

describe("email html compilers", () => {
  it("compiles branded HTML email for order booking", () => {
    const email = compileEmailHtml(mockBookedEvent);
    expect(email.subject).toContain("PP-CBE-01-2610-0007");
    expect(email.html).toContain("FABRICARE DRY CLEANERS");
    expect(email.html).toContain("Ramesh Kumar");
    expect(email.html).toContain("https://fabricare.app/orders/ord_123");
  });

  it("compiles branded HTML email for ready collection", () => {
    const email = compileEmailHtml(mockReadyEvent);
    expect(email.subject).toContain("Ready!");
    expect(email.html).toContain("Pickup Store");
    expect(email.html).toContain("123 DB Road");
  });
});
