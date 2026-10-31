import { describe, expect, it } from "vitest";

function computeGstBreakdown(totalPaise: number, taxPaise: number) {
  const taxablePaise = Math.max(0, totalPaise - taxPaise);
  const cgstPaise = Math.round(taxPaise / 2);
  const sgstPaise = taxPaise - cgstPaise;

  return {
    taxableRupees: (taxablePaise / 100).toFixed(2),
    cgstRupees: (cgstPaise / 100).toFixed(2),
    sgstRupees: (sgstPaise / 100).toFixed(2),
    totalTaxRupees: (taxPaise / 100).toFixed(2),
    totalRupees: (totalPaise / 100).toFixed(2),
  };
}

function resolvePairwiseSettlement(
  entries: Array<{ fromLocationId: string; toLocationId: string; amountPaise: number }>
) {
  const map = new Map<string, number>();

  for (const e of entries) {
    const key = `${e.fromLocationId}->${e.toLocationId}`;
    map.set(key, (map.get(key) || 0) + e.amountPaise);
  }

  return Array.from(map.entries()).map(([pair, amountPaise]) => {
    const [from, to] = pair.split("->");
    return { from, to, amountPaise };
  });
}

describe("GST GSTR-1 Sales Register Arithmetic", () => {
  it("splits total GST 50/50 between CGST and SGST accurately", () => {
    // Total: ₹1,180 (118000 paise), Tax (18%): ₹180 (18000 paise), Taxable: ₹1,000 (100000 paise)
    const breakdown = computeGstBreakdown(118000, 18000);

    expect(breakdown.taxableRupees).toBe("1000.00");
    expect(breakdown.cgstRupees).toBe("90.00");
    expect(breakdown.sgstRupees).toBe("90.00");
    expect(breakdown.totalTaxRupees).toBe("180.00");
    expect(breakdown.totalRupees).toBe("1180.00");
  });

  it("handles odd paise tax splits without loss of 1 paisa", () => {
    // Total: ₹59 (5900 paise), Tax: ₹9.01 (901 paise) -> CGST 4.51, SGST 4.50
    const breakdown = computeGstBreakdown(5900, 901);

    expect(Number(breakdown.cgstRupees) + Number(breakdown.sgstRupees)).toBe(9.01);
  });
});

describe("Inter-Branch Settlement Aggregation", () => {
  it("aggregates multiple cross-store payments between branch pairs", () => {
    const entries = [
      { fromLocationId: "PP-CBE-01", toLocationId: "PP-CBE-02", amountPaise: 45000 },
      { fromLocationId: "PP-CBE-01", toLocationId: "PP-CBE-02", amountPaise: 35000 },
      { fromLocationId: "PP-CBE-02", toLocationId: "PP-CBE-01", amountPaise: 20000 },
    ];

    const pairs = resolvePairwiseSettlement(entries);

    const owedTo02 = pairs.find((p) => p.from === "PP-CBE-01" && p.to === "PP-CBE-02");
    const owedTo01 = pairs.find((p) => p.from === "PP-CBE-02" && p.to === "PP-CBE-01");

    expect(owedTo02?.amountPaise).toBe(80000); // ₹800
    expect(owedTo01?.amountPaise).toBe(20000); // ₹200
  });
});
