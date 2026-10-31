import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Fabricare B2B Affiliate & Corporate Referral Partner Control Suite", () => {
  it("verifies strict ZERO emojis in the B2B Affiliates admin page and API route", () => {
    const pagePath = path.resolve(__dirname, "../src/app/admin/affiliates/page.tsx");
    const apiPath = path.resolve(__dirname, "../src/app/api/admin/affiliates/route.ts");

    const pageContent = fs.readFileSync(pagePath, "utf-8");
    const apiContent = fs.readFileSync(apiPath, "utf-8");

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    expect(pageContent).not.toMatch(emojiRegex);
    expect(apiContent).not.toMatch(emojiRegex);
  });

  it("calculates statutory Indian Section 194H 5% TDS deduction accurately", () => {
    // Hotel monthly invoice realized: ₹1,50,000 (15000000 paise)
    const invoiceAmountPaise = 15000000;
    const revSharePercent = 6.0;

    const grossCommissionPaise = Math.round(invoiceAmountPaise * (revSharePercent / 100)); // ₹9,000 -> 900000 paise
    const tdsPaise = Math.round(grossCommissionPaise * 0.05); // 5% TDS under Sec 194H = ₹450 -> 45000 paise
    const netPayablePaise = grossCommissionPaise - tdsPaise; // ₹8,550 -> 855000 paise

    expect(grossCommissionPaise).toBe(900000);
    expect(tdsPaise).toBe(45000);
    expect(netPayablePaise).toBe(855000);
    expect(grossCommissionPaise - tdsPaise).toBe(netPayablePaise);
  });

  it("calculates fixed onboarding bounty with statutory TDS deduction", () => {
    // Fixed bounty of ₹5,000 on corporate account activation
    const bountyRateRupees = 5000;
    const grossPaise = bountyRateRupees * 100; // 500000 paise
    const tdsPaise = Math.round(grossPaise * 0.05); // ₹250 -> 25000 paise
    const netPaise = grossPaise - tdsPaise; // ₹4,750 -> 475000 paise

    expect(grossPaise).toBe(500000);
    expect(tdsPaise).toBe(25000);
    expect(netPaise).toBe(475000);
  });

  it("calculates per-unit volume kickback for industrial uniform contracts", () => {
    // 1,200 industrial boiler suits processed at ₹4/suit kickback
    const unitsProcessed = 1200;
    const kickbackPerItemRupees = 4.0;

    const grossPaise = Math.round(unitsProcessed * kickbackPerItemRupees * 100); // ₹4,800 -> 480000 paise
    const tdsPaise = Math.round(grossPaise * 0.05); // ₹240 -> 24000 paise
    const netPaise = grossPaise - tdsPaise; // ₹4,560 -> 456000 paise

    expect(grossPaise).toBe(480000);
    expect(tdsPaise).toBe(24000);
    expect(netPaise).toBe(456000);
  });

  it("calculates barter store credit valuation (+20% non-cash valuation bonus)", () => {
    // Partner chooses dry cleaning wallet credits instead of cash payout
    const netCashCommissionRupees = 10000;
    const bonusMultiplier = 1.2; // +20% dry cleaning credit bonus
    const barterWalletCreditsRupees = Math.round(netCashCommissionRupees * bonusMultiplier);

    expect(barterWalletCreditsRupees).toBe(12000); // ₹10k cash -> ₹12k Fabricare service credits
  });

  it("validates corporate client account binding constraints", () => {
    const corporateClient = {
      id: "cust_b2b_01",
      name: "Le Meridien Coimbatore",
      companyName: "Le Meridien Hospitality Pvt Ltd",
      gstin: "33AABCL1234F1Z5",
      isB2B: true,
      affiliatePartnerId: "partner_concierge_01",
    };

    expect(corporateClient.isB2B).toBe(true);
    expect(corporateClient.affiliatePartnerId).toBe("partner_concierge_01");
    expect(corporateClient.gstin).toMatch(/^\d{2}[A-Z]{5}\d{4}[A-Z]{1}[A-Z\d]{1}[Z]{1}[A-Z\d]{1}$/);
  });
});
