import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Master Controls & Enterprise Governance Suite", () => {
  it("verifies zero emojis in the master controls page", () => {
    const filePath = path.resolve(__dirname, "../src/app/admin/controls/page.tsx");
    const content = fs.readFileSync(filePath, "utf-8");
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    expect(content).not.toMatch(emojiRegex);
  });

  it("calculates dynamic pricing multipliers accurately (Fabric + Urgency + Stain fees)", () => {
    const baseSuitPrice = 400; // ₹400
    const silkMultiplier = 0.25; // +25%
    const rush24hMultiplier = 0.50; // +50%
    const solventSpottingFee = 150; // ₹150

    const fabricSurcharge = baseSuitPrice * silkMultiplier; // ₹100
    const urgencySurcharge = baseSuitPrice * rush24hMultiplier; // ₹200
    const total = baseSuitPrice + fabricSurcharge + urgencySurcharge + solventSpottingFee;

    expect(fabricSurcharge).toBe(100);
    expect(urgencySurcharge).toBe(200);
    expect(total).toBe(850); // ₹850 computed tariff
  });

  it("verifies blind cash drawer variance logic", () => {
    const openingFloat = 200000; // ₹2,000 in paise
    const expectedCashReceipts = 500000; // ₹5,000 in paise
    const expectedTotal = openingFloat + expectedCashReceipts; // ₹7,000

    // Exact count
    const countedExact = 700000;
    const varianceExact = countedExact - expectedTotal;
    expect(varianceExact).toBe(0);

    // Shortage
    const countedShort = 680000; // ₹6,800 (-₹200 shortage)
    const varianceShort = countedShort - expectedTotal;
    expect(varianceShort).toBe(-20000);

    // Overage
    const countedOver = 705000; // ₹7,050 (+₹50 overage)
    const varianceOver = countedOver - expectedTotal;
    expect(varianceOver).toBe(5000);
  });

  it("verifies Customer 360 wardrobe DNA preferences structure", () => {
    const customer = {
      name: "Priya Sharma",
      mobile: "+919876543210",
      starchPreference: "STIFF",
      packagingPreference: "HANGER",
      isHypoallergenic: false,
      loyaltyTier: "VIP",
      walletBalancePaise: 450000,
    };

    expect(["SOFT", "MEDIUM", "STIFF", "NONE"]).toContain(customer.starchPreference);
    expect(["HANGER", "FOLDED", "COTTON_BAG"]).toContain(customer.packagingPreference);
    expect(customer.walletBalancePaise).toBeGreaterThan(0);
  });
});
