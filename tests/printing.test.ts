import { describe, expect, it } from "vitest";
import {
  buildEscPosReceipt,
  buildThermalReceiptText,
  formatCenter,
  formatDivider,
  formatThermalLine,
  generateQrDataUrl,
  generateQrSvg,
  type ReceiptData,
} from "@/lib/printing/pure";

const sampleReceipt: ReceiptData = {
  orgName: "Grekam Dry Cleaners",
  locationName: "Pickup Point 1",
  locationCode: "PP-CBE-01",
  address: "123 DB Road, RS Puram, Coimbatore",
  phone: "+91 98765 43210",
  gstNumber: "33AAAAA0000A1Z5",
  receiptHeader: "Clean Clothes, Happy Life",
  receiptFooter: "Collect within 15 days.",
  invoiceNumber: "INV-CBE1-00007",
  orderNumber: "PP-CBE-01-2610-0007",
  createdAt: new Date("2026-10-30T10:00:00Z"),
  customerName: "Ramesh Kumar",
  customerMobile: "+91 90000 00001",
  lines: [
    { serviceName: "Dry clean", garmentType: "SHIRT", quantity: 2, unitPaise: 12000, totalPaise: 24000 },
    { serviceName: "Dry clean", garmentType: "SUIT", quantity: 1, unitPaise: 40000, totalPaise: 40000 },
  ],
  subtotalPaise: 64000,
  expressSurchargePaise: 0,
  discountPaise: 4000,
  taxPaise: 10800,
  totalPaise: 70800,
  paidPaise: 70800,
  balancePaise: 0,
  paymentMethod: "UPI",
};

describe("thermal formatting helpers", () => {
  it("formats aligned two-column lines to exact width", () => {
    const line = formatThermalLine("Subtotal:", "Rs 640.00", 32);
    expect(line.length).toBe(32);
    expect(line.startsWith("Subtotal:")).toBe(true);
    expect(line.endsWith("Rs 640.00")).toBe(true);
  });

  it("centers text within the column width", () => {
    const centered = formatCenter("Grekam Dry Cleaners", 32);
    expect(centered.length).toBe(32);
    expect(centered.trim()).toBe("Grekam Dry Cleaners");
  });

  it("creates dividers matching the width", () => {
    expect(formatDivider("-", 32)).toBe("-".repeat(32));
    expect(formatDivider("=", 42)).toBe("=".repeat(42));
  });

  it("generates a complete readable receipt text", () => {
    const txt = buildThermalReceiptText(sampleReceipt, 42);
    expect(txt).toContain("GREKAM DRY CLEANERS");
    expect(txt).toContain("INV-CBE1-00007");
    expect(txt).toContain("PP-CBE-01-2610-0007");
    expect(txt).toContain("Ramesh Kumar");
    expect(txt).toContain("SHIRT (Dry clean)");
    expect(txt).toContain("NET TOTAL:");
    expect(txt).toContain("Rs 708.00");
  });
});

describe("QR code generation", () => {
  it("generates valid QR data URL starting with data:image/png", async () => {
    const dataUrl = await generateQrDataUrl("DC1|ord1|gar1|loc1|PP-01");
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });

  it("generates valid SVG string containing <svg tag", async () => {
    const svg = await generateQrSvg("DC1|ord1|gar1|loc1|PP-01");
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });
});

describe("ESC/POS binary generation", () => {
  it("creates binary buffer with ESC @ and cut commands", () => {
    const bytes = buildEscPosReceipt(sampleReceipt);
    expect(bytes).toBeInstanceOf(Uint8Array);
    expect(bytes.length).toBeGreaterThan(100);
    // Starts with ESC @ (0x1B 0x40)
    expect(bytes[0]).toBe(0x1b);
    expect(bytes[1]).toBe(0x40);
    // Contains GS V cut command near end (0x1D 0x56)
    const hasCut = bytes.some((b, i) => b === 0x1d && bytes[i + 1] === 0x56);
    expect(hasCut).toBe(true);
  });
});
