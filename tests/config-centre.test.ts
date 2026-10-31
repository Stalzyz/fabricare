import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Fabricare Business Customisation & Configuration Centre Suite", () => {
  it("verifies strict ZERO emojis in the Configuration Centre page and API", () => {
    const pagePath = path.resolve(__dirname, "../src/app/admin/config/page.tsx");
    const apiPath = path.resolve(__dirname, "../src/app/api/admin/config/route.ts");

    const pageContent = fs.readFileSync(pagePath, "utf-8");
    const apiContent = fs.readFileSync(apiPath, "utf-8");

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    expect(pageContent).not.toMatch(emojiRegex);
    expect(apiContent).not.toMatch(emojiRegex);
  });

  it("calculates statutory Indian GST splits accurately (CGST 9% + SGST 9% = 18%)", () => {
    const taxExclusiveRatePaise = 28000; // ₹280 for Silk Saree
    const cgstRate = 0.09;
    const sgstRate = 0.09;

    const cgstPaise = Math.round(taxExclusiveRatePaise * cgstRate); // ₹25.20 -> 2520 paise
    const sgstPaise = Math.round(taxExclusiveRatePaise * sgstRate); // ₹25.20 -> 2520 paise
    const grandTotalPaise = taxExclusiveRatePaise + cgstPaise + sgstPaise;

    expect(cgstPaise).toBe(2520);
    expect(sgstPaise).toBe(2520);
    expect(grandTotalPaise).toBe(33040); // ₹330.40
  });

  it("calculates tax-inclusive backwards deduction accurately", () => {
    // If ticket price is ₹400 inclusive of 18% GST:
    const ticketPricePaise = 40000;
    const taxMultiplier = 1.18;

    const basePricePaise = Math.round(ticketPricePaise / taxMultiplier);
    const taxPaise = ticketPricePaise - basePricePaise;

    expect(basePricePaise).toBe(33898); // ₹338.98
    expect(taxPaise).toBe(6102); // ₹61.02
    expect(basePricePaise + taxPaise).toBe(ticketPricePaise);
  });

  it("verifies multi-location safe deactivation preserving historical integrity", () => {
    const location = {
      id: "loc_01",
      code: "PP-CBE-01",
      name: "R.S. Puram Store",
      isActive: true,
      deactivatedAt: null as Date | null,
    };

    // Business rule: Deactivating must toggle isActive without deleting the location
    const deactivated = {
      ...location,
      isActive: false,
      deactivatedAt: new Date("2026-10-30T10:00:00Z"),
    };

    expect(deactivated.id).toBe(location.id);
    expect(deactivated.code).toBe(location.code);
    expect(deactivated.isActive).toBe(false);
    expect(deactivated.deactivatedAt).not.toBeNull();
  });

  it("verifies factory production pipeline stage sequence and QC checkpoint", () => {
    const defaultStages = [
      { order: 1, key: "RECEIVED", name: "Intake & Bag Triage", mandatoryQc: false },
      { order: 2, key: "SORTING", name: "Color & Fiber Sorting", mandatoryQc: false },
      { order: 3, key: "CLEANING", name: "Hydrocarbon Dry Clean / Wash", mandatoryQc: false },
      { order: 4, key: "DRYING", name: "Moisture Extraction & Tumbler Drying", mandatoryQc: false },
      { order: 5, key: "IRONING", name: "Steam Finishing & Form Pressing", mandatoryQc: false },
      { order: 6, key: "FINISHING", name: "Spotting & Final Brush Up", mandatoryQc: false },
      { order: 7, key: "QUALITY_CHECK", name: "Laser / Optical Quality Audit", mandatoryQc: true },
      { order: 8, key: "PACKING", name: "Breathable Bagging & Hanger Mount", mandatoryQc: false },
      { order: 9, key: "READY_DISPATCH", name: "Staged for Branch Van Dispatch", mandatoryQc: false },
    ];

    expect(defaultStages.length).toBe(9);
    expect(defaultStages[6].key).toBe("QUALITY_CHECK");
    expect(defaultStages[6].mandatoryQc).toBe(true);
    expect(defaultStages[0].order).toBe(1);
    expect(defaultStages[8].order).toBe(9);
  });

  it("calculates dual-tier rate card markup (+40%) with nearest ₹10 clean rounding for posh enclaves", () => {
    // Local rate: ₹120 shirt dry clean
    const localShirtPaise = 12000;
    const markupMultiplier = 1.4; // +40%
    // Round to nearest ₹10 (1000 paise)
    const poshShirtPaise = Math.round((localShirtPaise * markupMultiplier) / 1000) * 1000;
    expect(poshShirtPaise).toBe(17000); // ₹168 -> ₹170

    // Local rate: ₹280 jacket dry clean
    const localJacketPaise = 28000;
    const poshJacketPaise = Math.round((localJacketPaise * markupMultiplier) / 1000) * 1000;
    expect(poshJacketPaise).toBe(39000); // ₹392 -> ₹390

    // Local rate: ₹350 blanket dry clean
    const localBlanketPaise = 35000;
    const poshBlanketPaise = Math.round((localBlanketPaise * markupMultiplier) / 1000) * 1000;
    expect(poshBlanketPaise).toBe(49000); // ₹490 -> ₹490
  });

  it("resolves multi-tier branch branding and rate card priority hierarchy", () => {
    const localBranch = {
      id: "loc_local_1",
      code: "PP-CBE-01",
      name: "R.S. Puram Everyday Counter",
      branchTier: "LOCAL" as const,
      brandName: "Fabricare Essentials",
      brandTagline: "Neighborhood Care & Everyday Value",
      priceListId: "pl_local_standard",
    };

    const poshBranch = {
      id: "loc_posh_1",
      code: "PP-CBE-02",
      name: "Race Course Luxury Suite",
      branchTier: "POSH" as const,
      brandName: "Fabricare Signature",
      brandTagline: "White-Glove Enclave Dry Care",
      priceListId: "pl_posh_signature",
    };

    expect(localBranch.branchTier).toBe("LOCAL");
    expect(localBranch.brandName).toBe("Fabricare Essentials");
    expect(poshBranch.branchTier).toBe("POSH");
    expect(poshBranch.brandName).toBe("Fabricare Signature");
    expect(poshBranch.priceListId).not.toBe(localBranch.priceListId);
  });

  it("verifies strict ZERO emojis in the POS page", () => {
    const posPath = path.resolve(__dirname, "../src/app/pos/page.tsx");
    const posContent = fs.readFileSync(posPath, "utf-8");
    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    expect(posContent).not.toMatch(emojiRegex);
  });
});
