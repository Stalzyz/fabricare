import { describe, expect, it } from "vitest";
import { calculateOfferDiscount, validateOfferRules } from "@/lib/offers/engine";

describe("Offer Discount Calculation Engine", () => {
  it("calculates percentage discount accurately", () => {
    const offer = {
      type: "PERCENTAGE" as const,
      value: 20, // 20%
      minOrderPaise: 0,
      maxDiscountPaise: null,
    };

    const res = calculateOfferDiscount(offer, 50000); // ₹500
    expect(res.eligible).toBe(true);
    expect(res.discountPaise).toBe(10000); // ₹100
  });

  it("applies max discount cap on percentage offers", () => {
    const offer = {
      type: "PERCENTAGE" as const,
      value: 50, // 50%
      minOrderPaise: 0,
      maxDiscountPaise: 15000, // Max ₹150 cap
    };

    const res = calculateOfferDiscount(offer, 60000); // 50% of ₹600 = ₹300, capped at ₹150
    expect(res.eligible).toBe(true);
    expect(res.discountPaise).toBe(15000);
  });

  it("calculates flat discount up to subtotal", () => {
    const offer = {
      type: "FLAT_DISCOUNT" as const,
      value: 7500, // ₹75
      minOrderPaise: 20000, // Min ₹200
      maxDiscountPaise: null,
    };

    // Subtotal meets requirement
    const res1 = calculateOfferDiscount(offer, 30000); // ₹300
    expect(res1.eligible).toBe(true);
    expect(res1.discountPaise).toBe(7500);

    // Subtotal below requirement
    const res2 = calculateOfferDiscount(offer, 15000); // ₹150
    expect(res2.eligible).toBe(false);
    expect(res2.discountPaise).toBe(0);
    expect(res2.reason).toContain("Minimum order value");
  });

  it("caps flat discount so order total never becomes negative", () => {
    const offer = {
      type: "FLAT_DISCOUNT" as const,
      value: 10000, // ₹100
      minOrderPaise: 0,
      maxDiscountPaise: null,
    };

    const res = calculateOfferDiscount(offer, 8000); // ₹80 order
    expect(res.eligible).toBe(true);
    expect(res.discountPaise).toBe(8000); // Max ₹80 discount
  });
});

describe("Offer Eligibility Rules Validation", () => {
  const baseOffer = {
    id: "off_1",
    code: "WELCOME20",
    title: "Welcome 20%",
    type: "PERCENTAGE" as const,
    value: 20,
    isActive: true,
    startDate: new Date("2026-01-01T00:00:00Z"),
    endDate: new Date("2026-12-31T23:59:59Z"),
    minOrderPaise: 25000, // ₹250
    maxDiscountPaise: 20000,
    usageLimit: 500,
    perCustomerLimit: 1,
    locationIds: ["loc_cbe_01", "loc_cbe_02"],
  };

  it("allows valid offer usage within limits", () => {
    const res = validateOfferRules(baseOffer, {
      locationId: "loc_cbe_01",
      subtotalPaise: 30000,
      currentGlobalUsages: 10,
      customerUsages: 0,
      now: new Date("2026-06-01T12:00:00Z"),
    });

    expect(res.valid).toBe(true);
  });

  it("rejects inactive offer", () => {
    const res = validateOfferRules(
      { ...baseOffer, isActive: false },
      {
        locationId: "loc_cbe_01",
        subtotalPaise: 30000,
      }
    );
    expect(res.valid).toBe(false);
    expect(res.error).toContain("inactive");
  });

  it("rejects expired offer", () => {
    const res = validateOfferRules(baseOffer, {
      locationId: "loc_cbe_01",
      subtotalPaise: 30000,
      now: new Date("2027-01-01T00:00:00Z"),
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("expired");
  });

  it("rejects offer used at wrong branch location", () => {
    const res = validateOfferRules(baseOffer, {
      locationId: "loc_other_99",
      subtotalPaise: 30000,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("not valid at this store location");
  });

  it("rejects offer when customer usage limit reached", () => {
    const res = validateOfferRules(baseOffer, {
      locationId: "loc_cbe_01",
      subtotalPaise: 30000,
      customerUsages: 1,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("already reached the usage limit");
  });

  it("rejects offer when global usage limit reached", () => {
    const res = validateOfferRules(baseOffer, {
      locationId: "loc_cbe_01",
      subtotalPaise: 30000,
      currentGlobalUsages: 500,
      customerUsages: 0,
    });
    expect(res.valid).toBe(false);
    expect(res.error).toContain("maximum usage limit reached");
  });
});
