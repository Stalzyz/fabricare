// Pure factory floor domain rules (no DB) for testability.

export type ProductionStage = "RECEIVED" | "IN_PROCESSING" | "QUALITY_CHECK" | "PACKED";

export type QcDecision = "PASS" | "REWORK";

export type ReworkReason =
  | "STAIN_NOT_REMOVED"
  | "WRINKLE_FINISH"
  | "ODOR_PERSISTS"
  | "LINT_HAIR"
  | "BUTTON_DAMAGE"
  | "OTHER";

export const STAGE_FLOW: Record<ProductionStage, ProductionStage[]> = {
  RECEIVED: ["IN_PROCESSING"],
  IN_PROCESSING: ["QUALITY_CHECK"],
  QUALITY_CHECK: ["PACKED", "IN_PROCESSING"], // PACKED on pass, IN_PROCESSING on rework
  PACKED: ["QUALITY_CHECK"],                   // Re-inspection if needed before dispatch
};

export function canTransitionStage(from: ProductionStage | null | undefined, to: ProductionStage): boolean {
  if (!from) return to === "RECEIVED" || to === "IN_PROCESSING";
  return STAGE_FLOW[from]?.includes(to) ?? false;
}

export interface GarmentStageState {
  id: string;
  custodyState: string;
  productionStage?: ProductionStage | null;
}

/** Validates that a garment is eligible for stage progression on the factory floor */
export function validateStageTransition(
  garment: GarmentStageState,
  targetStage: ProductionStage
): { ok: boolean; reason?: string } {
  if (garment.custodyState !== "AT_FACTORY") {
    return {
      ok: false,
      reason: `Garment ${garment.id} is in custody state ${garment.custodyState}, not AT_FACTORY`,
    };
  }

  const current = garment.productionStage ?? "RECEIVED";
  if (!canTransitionStage(current, targetStage)) {
    return {
      ok: false,
      reason: `Cannot move garment from ${current} to ${targetStage}`,
    };
  }

  return { ok: true };
}

export interface QcEvaluation {
  decision: QcDecision;
  reason?: ReworkReason;
  note?: string;
}

export function evaluateQc(
  currentStage: ProductionStage | null | undefined,
  evalData: QcEvaluation
): { ok: boolean; nextStage?: ProductionStage; reason?: string } {
  const stage = currentStage ?? "RECEIVED";
  if (stage !== "QUALITY_CHECK" && stage !== "PACKED") {
    return {
      ok: false,
      reason: `Garment must be in QUALITY_CHECK or PACKED stage for inspection, currently in ${stage}`,
    };
  }

  if (evalData.decision === "REWORK") {
    if (!evalData.reason) {
      return { ok: false, reason: "A rework reason is required when flagging for rework" };
    }
    return { ok: true, nextStage: "IN_PROCESSING" };
  }

  return { ok: true, nextStage: "PACKED" };
}

/**
 * Determines new OrderStatus based on garments' factory stages.
 * Returns null if no transition should occur.
 */
export function orderStatusFromStages(
  stages: (ProductionStage | null | undefined)[],
  currentOrderStatus: string
): string | null {
  if (stages.length === 0) return null;

  // Normalized stages
  const normalized = stages.map((s) => s ?? "RECEIVED");

  // All packed -> order is PACKED
  if (normalized.every((s) => s === "PACKED")) {
    return currentOrderStatus !== "PACKED" ? "PACKED" : null;
  }

  // All reached at least QUALITY_CHECK or PACKED -> order is QUALITY_CHECK
  if (normalized.every((s) => s === "QUALITY_CHECK" || s === "PACKED")) {
    return currentOrderStatus !== "QUALITY_CHECK" && currentOrderStatus !== "PACKED"
      ? "QUALITY_CHECK"
      : null;
  }

  // Any in IN_PROCESSING or beyond -> order is IN_PROCESSING
  if (normalized.some((s) => s === "IN_PROCESSING" || s === "QUALITY_CHECK" || s === "PACKED")) {
    return currentOrderStatus === "AT_FACTORY" ? "IN_PROCESSING" : null;
  }

  return null;
}

/** Check if garment is ready to be included in a DISPATCH manifest from factory */
export function isReadyForDispatch(garment: { custodyState: string; productionStage?: ProductionStage | null }): boolean {
  return garment.custodyState === "AT_FACTORY" && garment.productionStage === "PACKED";
}
