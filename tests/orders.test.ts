import { describe, expect, it } from "vitest";
import {
  computeTotals, decodeTag, encodeTag, formatOrderNumber, garmentTagCode,
  makePriceLookup, periodOf, PriceMissingError, settlementFor,
} from "@/lib/orders/pure";
import { findPossibleDuplicates, nameSimilarity } from "@/lib/customers-pure";

const base = new Map([["DRY_CLEAN|SHIRT", 12000], ["DRY_CLEAN|SUIT", 40000]]);

describe("order numbers and tags", () => {
  it("formats {LOCATION_CODE}-{YYMM}-{SEQ}", () => {
    const d = new Date(Date.UTC(2026, 9, 30));
    expect(formatOrderNumber("PP-CBE-01", d, 7)).toBe("PP-CBE-01-2610-0007");
    expect(periodOf(d)).toBe("2610");
  });

  it("garment tags round-trip through the QR payload", () => {
    const t = garmentTagCode("PP-CBE-01-2610-0007", 3);
    expect(t).toBe("PP-CBE-01-2610-0007-G03");
    const p = { o: "ord1", g: "gar1", l: "loc1", t };
    expect(decodeTag(encodeTag(p))).toEqual(p);
    expect(decodeTag("garbage")).toBeNull();
  });
});

describe("pricing", () => {
  const lookup = makePriceLookup(new Map([["DRY_CLEAN|SHIRT", 15000]]), base);

  it("location override beats the default list", () => {
    expect(lookup("DRY_CLEAN", "SHIRT")).toBe(15000);
    expect(lookup("DRY_CLEAN", "SUIT")).toBe(40000);
  });

  it("computes express surcharge, discount and GST in paise", () => {
    const t = computeTotals(
      [{ serviceKey: "DRY_CLEAN", garmentType: "SHIRT", quantity: 2 }],
      makePriceLookup(undefined, base),
      { express: true, expressPercent: 50, discountPaise: 4000, gstPercent: 18 }
    );
    expect(t.subtotalPaise).toBe(24000);
    expect(t.expressSurchargePaise).toBe(12000);
    expect(t.discountPaise).toBe(4000);
    expect(t.taxPaise).toBe(Math.round(32000 * 0.18));
    expect(t.totalPaise).toBe(32000 + t.taxPaise);
  });

  it("rejects unpriced items instead of guessing", () => {
    expect(() =>
      computeTotals([{ serviceKey: "STEAM", garmentType: "SAREE", quantity: 1 }], makePriceLookup(undefined, base))
    ).toThrow(PriceMissingError);
  });

  it("caps discount at the order value", () => {
    const t = computeTotals([{ serviceKey: "DRY_CLEAN", garmentType: "SHIRT", quantity: 1 }], makePriceLookup(undefined, base), { discountPaise: 999999 });
    expect(t.totalPaise).toBe(0);
  });
});

describe("payments", () => {
  it("no settlement when paid at the origin location", () => {
    expect(settlementFor("A", "A", 5000)).toBeNull();
  });
  it("settlement owed to origin when paid elsewhere", () => {
    expect(settlementFor("B", "A", 5000)).toEqual({ fromLocationId: "B", toLocationId: "A", amountPaise: 5000 });
  });
});

describe("duplicate customers", () => {
  const existing = [
    { id: "1", name: "Ramesh Kumar", mobile: "+919000000001", alternateMobile: "+919000000009" },
    { id: "2", name: "Priya S", mobile: "+919000000002" },
  ];
  it("similar name triggers a warning", () => {
    expect(nameSimilarity("Ramesh Kumar", "Ramesh Kumaar")).toBeGreaterThan(0.8);
    const d = findPossibleDuplicates({ name: "Ramesh Kumaar", mobile: "+919111111111" }, existing);
    expect(d.map((x) => x.id)).toEqual(["1"]);
  });
  it("shared alternate number triggers a warning", () => {
    const d = findPossibleDuplicates({ name: "Someone Else", mobile: "+919222222222", alternateMobile: "+919000000009" }, existing);
    expect(d.map((x) => x.id)).toEqual(["1"]);
  });
  it("unrelated customers do not", () => {
    expect(findPossibleDuplicates({ name: "Anita Raj", mobile: "+919333333333" }, existing)).toEqual([]);
  });
});
