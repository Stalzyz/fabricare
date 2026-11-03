import { describe, expect, it } from "vitest";
import {
  canTransitionStage,
  evaluateQc,
  isReadyForDispatch,
  orderStatusFromStages,
  validateStageTransition,
} from "@/lib/factory/pure";

describe("factory production stages", () => {
  it("enforces allowed forward progression", () => {
    expect(canTransitionStage("RECEIVED", "IN_PROCESSING")).toBe(true);
    expect(canTransitionStage("IN_PROCESSING", "QUALITY_CHECK")).toBe(true);
    expect(canTransitionStage("QUALITY_CHECK", "PACKED")).toBe(true);
    // Cannot skip stages
    expect(canTransitionStage("RECEIVED", "PACKED")).toBe(false);
    expect(canTransitionStage("RECEIVED", "QUALITY_CHECK")).toBe(false);
  });

  it("permits rework loop from QUALITY_CHECK back to IN_PROCESSING", () => {
    expect(canTransitionStage("QUALITY_CHECK", "IN_PROCESSING")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransitionStage("IN_PROCESSING", "RECEIVED")).toBe(false);
    expect(canTransitionStage("PACKED", "IN_PROCESSING")).toBe(false);
  });

  it("validates that garment must have AT_FACTORY custody", () => {
    expect(
      validateStageTransition(
        { id: "g1", custodyState: "AT_PICKUP", productionStage: "RECEIVED" },
        "IN_PROCESSING"
      ).ok
    ).toBe(false);

    expect(
      validateStageTransition(
        { id: "g2", custodyState: "AT_FACTORY", productionStage: "RECEIVED" },
        "IN_PROCESSING"
      ).ok
    ).toBe(true);
  });
});

describe("quality check evaluations", () => {
  it("passes garment to PACKED", () => {
    const res = evaluateQc("QUALITY_CHECK", { decision: "PASS" });
    expect(res.ok).toBe(true);
    expect(res.nextStage).toBe("PACKED");
  });

  it("requires a reason when flagging for rework", () => {
    const withoutReason = evaluateQc("QUALITY_CHECK", { decision: "REWORK" });
    expect(withoutReason.ok).toBe(false);
    expect(withoutReason.reason).toMatch(/reason is required/);

    const withReason = evaluateQc("QUALITY_CHECK", {
      decision: "REWORK",
      reason: "STAIN_NOT_REMOVED",
      note: "Collar has grease mark",
    });
    expect(withReason.ok).toBe(true);
    expect(withReason.nextStage).toBe("IN_PROCESSING");
  });

  it("blocks QC evaluation if garment is not in QUALITY_CHECK", () => {
    const res = evaluateQc("IN_PROCESSING", { decision: "PASS" });
    expect(res.ok).toBe(false);
  });
});

describe("order status derivation from garment stages", () => {
  it("moves order to IN_PROCESSING when garments enter processing", () => {
    expect(orderStatusFromStages(["IN_PROCESSING", "RECEIVED"], "AT_FACTORY")).toBe("IN_PROCESSING");
  });

  it("moves order to QUALITY_CHECK when all garments reach QC or packed", () => {
    expect(orderStatusFromStages(["QUALITY_CHECK", "QUALITY_CHECK"], "IN_PROCESSING")).toBe("QUALITY_CHECK");
    expect(orderStatusFromStages(["QUALITY_CHECK", "PACKED"], "IN_PROCESSING")).toBe("QUALITY_CHECK");
  });

  it("moves order to PACKED only when all garments are PACKED", () => {
    expect(orderStatusFromStages(["PACKED", "QUALITY_CHECK"], "QUALITY_CHECK")).toBeNull();
    expect(orderStatusFromStages(["PACKED", "PACKED"], "QUALITY_CHECK")).toBe("PACKED");
  });

  it("does not regress order status if already packed", () => {
    expect(orderStatusFromStages(["PACKED", "PACKED"], "PACKED")).toBeNull();
  });
});

describe("dispatch readiness", () => {
  it("only allows AT_FACTORY garments that are PACKED", () => {
    expect(isReadyForDispatch({ custodyState: "AT_FACTORY", productionStage: "PACKED" })).toBe(true);
    expect(isReadyForDispatch({ custodyState: "AT_FACTORY", productionStage: "QUALITY_CHECK" })).toBe(false);
    expect(isReadyForDispatch({ custodyState: "AT_PICKUP", productionStage: "PACKED" })).toBe(false);
  });
});

describe("pickup store delivery notification", () => {
  it("compiles text and email notifications when all garments are packed", async () => {
    const { compileWhatsAppText, compileEmailHtml } = await import("@/lib/notifications/pure");
    const event = {
      name: "store.order_ready_for_delivery" as const,
      data: {
        orderId: "ord_100",
        orderNumber: "ORD-9999",
        organizationId: "org_1",
        customerName: "Rahul Sharma",
        customerMobile: "+919876543210",
        storeName: "Central Store",
        storeCode: "CS01",
        storeEmail: "store.cs01@fabricare.in",
        garmentCount: 2,
        garments: [
          { tagCode: "TAG-001", garmentType: "Shirt", serviceKey: "DRY_CLEAN", colour: "Blue" },
          { tagCode: "TAG-002", garmentType: "Trouser", serviceKey: "STEAM_PRESS", colour: "Black" },
        ],
        finishedAt: new Date().toISOString(),
      },
    };

    const text = compileWhatsAppText(event);
    expect(text).toContain("ORD-9999");
    expect(text).toContain("Central Store");
    expect(text).toContain("All 2 garments have completed processing");

    const email = compileEmailHtml(event);
    expect(email.subject).toContain("ORD-9999");
    expect(email.html).toContain("ORD-9999");
    expect(email.html).toContain("Rahul Sharma");
    expect(email.html).toContain("TAG-001");
    expect(email.html).toContain("TAG-002");
    expect(email.html).toContain("Order Ready for Store Delivery");
  });
});
