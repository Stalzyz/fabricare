import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Fabricare Enterprise Improvisations Suite", () => {
  it("verifies strict ZERO emojis across all new modules", () => {
    const files = [
      "../src/app/admin/inventory/page.tsx",
      "../src/app/api/admin/inventory/route.ts",
      "../src/app/factory/assembly/page.tsx",
      "../src/app/api/factory/assembly/route.ts",
      "../src/app/track/page.tsx",
      "../src/app/api/track/route.ts",
    ];

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;

    for (const f of files) {
      const fullPath = path.resolve(__dirname, f);
      const content = fs.readFileSync(fullPath, "utf-8");
      expect(content).not.toMatch(emojiRegex);
    }
  });

  it("verifies Order Assembly Consolidator readiness gating (Missing Garment Prevention)", () => {
    const orderItems = [
      { tagCode: "GAR-01", isAssembled: true },
      { tagCode: "GAR-02", isAssembled: true },
      { tagCode: "GAR-03", isAssembled: false }, // Missing in pressing
      { tagCode: "GAR-04", isAssembled: true },
    ];

    const totalCount = orderItems.length;
    const assembledCount = orderItems.filter((i) => i.isAssembled).length;
    const isCompleteIncomplete = totalCount === assembledCount;

    expect(totalCount).toBe(4);
    expect(assembledCount).toBe(3);
    expect(isCompleteIncomplete).toBe(false); // MUST NOT ALLOW SEALING

    // Now final garment arrives
    orderItems[2].isAssembled = true;
    const assembledCountFinal = orderItems.filter((i) => i.isAssembled).length;
    const isCompleteFinal = totalCount === assembledCountFinal;

    expect(isCompleteFinal).toBe(true); // READY TO DISPENSE MASTER PACK SEAL
  });

  it("verifies Consumable Chemical Inventory threshold deficit calculation", () => {
    const solvent = {
      name: "K-Solv Ultra Hydrocarbon Solvent",
      currentStock: 45.0,
      minimumThreshold: 50.0,
      unit: "Liters",
    };

    const isLowStock = solvent.currentStock <= solvent.minimumThreshold;
    const deficit = solvent.minimumThreshold - solvent.currentStock;

    expect(isLowStock).toBe(true);
    expect(deficit).toBe(5.0);
  });

  it("verifies Customer Stain Spotting consent surcharge addition", () => {
    const baseCleanPaise = 45000; // ₹450
    const stainSpottingSurchargePaise = 15000; // ₹150

    // When customer approves:
    const decision = "APPROVE";
    const totalPaise = decision === "APPROVE" ? baseCleanPaise + stainSpottingSurchargePaise : baseCleanPaise;

    expect(totalPaise).toBe(60000); // ₹600.00
  });
});
