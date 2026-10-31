import { describe, expect, it } from "vitest";
import {
  computeCashVariance,
  computeDenominationTotal,
} from "@/lib/finance/cash-drawer";

describe("Cash Denomination Calculation", () => {
  it("calculates exact paise total from physical cash counts", () => {
    const totalPaise = computeDenominationTotal({
      "500": 4, // ₹2,000 = 200,000 paise
      "200": 5, // ₹1,000 = 100,000 paise
      "100": 10, // ₹1,000 = 100,000 paise
      "50": 6, // ₹300   = 30,000 paise
      "20": 5, // ₹100   = 10,000 paise
      "10": 10, // ₹100   = 10,000 paise
      coins: 45, // ₹45    = 4,500 paise
    });

    // 200000 + 100000 + 100000 + 30000 + 10000 + 10000 + 4500 = 454500 paise (₹4,545.00)
    expect(totalPaise).toBe(454500);
  });

  it("handles empty and zero counts safely", () => {
    const totalPaise = computeDenominationTotal({
      "500": 0,
      "200": undefined,
      coins: 0,
    });
    expect(totalPaise).toBe(0);
  });
});

describe("Cash Variance & Reconciliation", () => {
  it("detects perfectly balanced cash drawer", () => {
    // Opening float = ₹2,000 (200,000 paise)
    // Collected cash = ₹8,500 (850,000 paise)
    // Counted cash = ₹10,500 (1,050,000 paise)
    const result = computeCashVariance(200000, 850000, 1050000);

    expect(result.isBalanced).toBe(true);
    expect(result.variancePaise).toBe(0);
    expect(result.type).toBe("BALANCED");
    expect(result.expectedInDrawerPaise).toBe(1050000);
  });

  it("detects cash shortage when physical cash is less than expected", () => {
    // Opening float = ₹2,000 (200,000 paise)
    // Collected cash = ₹5,000 (500,000 paise)
    // Expected in drawer = ₹7,000 (700,000 paise)
    // Actual counted = ₹6,800 (680,000 paise) -> ₹200 shortage
    const result = computeCashVariance(200000, 500000, 680000);

    expect(result.isBalanced).toBe(false);
    expect(result.variancePaise).toBe(-20000); // -₹200
    expect(result.type).toBe("SHORTAGE");
  });

  it("detects cash excess when physical cash is more than expected", () => {
    // Opening float = ₹2,000 (200,000 paise)
    // Collected cash = ₹5,000 (500,000 paise)
    // Actual counted = ₹7,150 (715,000 paise) -> ₹150 excess
    const result = computeCashVariance(200000, 500000, 715000);

    expect(result.isBalanced).toBe(false);
    expect(result.variancePaise).toBe(15000); // +₹150
    expect(result.type).toBe("EXCESS");
  });
});
