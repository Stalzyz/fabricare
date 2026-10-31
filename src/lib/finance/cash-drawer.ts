export interface DenominationsInput {
  "500"?: number;
  "200"?: number;
  "100"?: number;
  "50"?: number;
  "20"?: number;
  "10"?: number;
  coins?: number;
  [key: string]: number | undefined;
}

/**
 * Calculates total cash value in paise from a physical cash denomination count.
 */
export function computeDenominationTotal(denominations: DenominationsInput): number {
  let totalPaise = 0;

  for (const [key, count] of Object.entries(denominations)) {
    if (!count || count <= 0) continue;

    if (key === "coins") {
      // Coins entered in Rupees or count of ₹1/₹2/₹5
      totalPaise += Math.round(count * 100);
      continue;
    }

    const noteValue = parseInt(key, 10);
    if (!isNaN(noteValue) && noteValue > 0) {
      totalPaise += noteValue * count * 100;
    }
  }

  return totalPaise;
}

/**
 * Computes variance between counted drawer cash and expected cash balance.
 * Returns variance in paise:
 *  - 0: Balanced
 *  - negative: Shortage in drawer
 *  - positive: Excess in drawer
 */
export function computeCashVariance(
  openingFloatPaise: number,
  collectedCashPaise: number,
  actualCashPaise: number
): {
  expectedInDrawerPaise: number;
  variancePaise: number;
  isBalanced: boolean;
  type: "BALANCED" | "SHORTAGE" | "EXCESS";
} {
  const expectedInDrawerPaise = openingFloatPaise + collectedCashPaise;
  const variancePaise = actualCashPaise - expectedInDrawerPaise;

  let type: "BALANCED" | "SHORTAGE" | "EXCESS" = "BALANCED";
  if (variancePaise < 0) {
    type = "SHORTAGE";
  } else if (variancePaise > 0) {
    type = "EXCESS";
  }

  return {
    expectedInDrawerPaise,
    variancePaise,
    isBalanced: variancePaise === 0,
    type,
  };
}
