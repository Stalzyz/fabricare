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

const mockQcEvent: NotificationEvent = {
  name: "qc.defect_flagged",
  data: {
    garmentId: "garm_456",
    tagCode: "CB-0482",
    orderId: "ord_123",
    orderNumber: "PP-CBE-01-2610-0007",
    organizationId: "org_1",
    customerName: "Ramesh Kumar",
    customerMobile: "+919876543210",
    customerEmail: "ramesh@example.com",
    garmentType: "Silk Saree",
    defectDescription: "Color run risk on border embroidery",
    photoUrl: "https://fabricare.app/photos/garm_456.jpg",
    extraPaise: 15000,
    decisionUrl: "https://fabricare.app/track/PP-CBE-01-2610-0007",
    inspectorName: "Karthik QC",
  },
};

const mockManifestEvent: NotificationEvent = {
  name: "manifest.dispatched",
  data: {
    manifestId: "mnf_789",
    manifestNumber: "MF-CBE-01-2610-0012",
    organizationId: "org_1",
    sourceLocationName: "RS Puram Branch",
    destinationLocationName: "Central Plant",
    driverName: "Murugan S",
    driverMobile: "+919876543211",
    vehicleNumber: "TN-38-BZ-4412",
    receiverOtp: "8294",
    hamperCount: 3,
    garmentCount: 68,
    dispatchTime: "10:30 AM",
    factoryEmail: "factory@fabricare.app",
    manifestUrl: "https://fabricare.app/manifests/mnf_789",
  },
};

const mockDrawerEvent: NotificationEvent = {
  name: "drawer.closed",
  data: {
    sessionId: "sess_999",
    organizationId: "org_1",
    locationId: "loc_1",
    locationName: "RS Puram Branch",
    cashierName: "Priya S",
    managerMobile: "+919876543212",
    financeEmail: "finance@fabricare.app",
    openingFloatPaise: 200000,
    expectedCashPaise: 1420000,
    actualCashPaise: 1350000,
    variancePaise: -70000,
    varianceType: "SHORTAGE",
    auditDate: "Nov 1, 2026",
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

  it("compiles QC defect flagged whatsapp message with decision URL", () => {
    const text = compileWhatsAppText(mockQcEvent);
    expect(text).toContain("Color run risk");
    expect(text).toContain("Silk Saree");
    expect(text).toContain("CB-0482");
    expect(text).toContain("https://fabricare.app/track/PP-CBE-01-2610-0007");
  });

  it("compiles transit manifest whatsapp alert with OTP for driver", () => {
    const text = compileWhatsAppText(mockManifestEvent);
    expect(text).toContain("MF-CBE-01-2610-0012");
    expect(text).toContain("68 garments");
    expect(text).toContain("8294");
    expect(text).toContain("Murugan S");
  });

  it("compiles EOD cash drawer discrepancy alert for store manager", () => {
    const text = compileWhatsAppText(mockDrawerEvent);
    expect(text).toContain("RS Puram Branch");
    expect(text).toContain("SHORTAGE");
    expect(text).toContain("₹700.00");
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

  it("compiles QC defect inspection email with warning headers", () => {
    const email = compileEmailHtml(mockQcEvent);
    expect(email.subject).toContain("Silk Saree");
    expect(email.html).toContain("GARMENT INSPECTION NOTICE");
    expect(email.html).toContain("Color run risk");
    expect(email.html).toContain("https://fabricare.app/photos/garm_456.jpg");
  });

  it("compiles logistics manifest dispatch email for factory receiving desk", () => {
    const email = compileEmailHtml(mockManifestEvent);
    expect(email.subject).toContain("MF-CBE-01-2610-0012");
    expect(email.html).toContain("8294");
    expect(email.html).toContain("68 items");
  });

  it("compiles cash drawer discrepancy email for finance team", () => {
    const email = compileEmailHtml(mockDrawerEvent);
    expect(email.subject).toContain("SHORTAGE");
    expect(email.html).toContain("DAILY REGISTER RECONCILIATION");
    expect(email.html).toContain("₹700.00");
  });
});
