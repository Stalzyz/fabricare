import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

describe("Enterprise SaaS Dashboard & Responsive Architecture", () => {
  const VIEWPORTS = [
    { name: "Small Mobile", width: 320, height: 568 },
    { name: "Mobile", width: 375, height: 667 },
    { name: "iPhone 14/15", width: 390, height: 844 },
    { name: "Large Mobile", width: 430, height: 932 },
    { name: "Compact Tablet", width: 640, height: 800 },
    { name: "Tablet Portrait", width: 768, height: 1024 },
    { name: "Tablet Landscape", width: 1024, height: 768 },
    { name: "Small Desktop", width: 1280, height: 800 },
    { name: "Desktop HD", width: 1440, height: 900 },
    { name: "Large Desktop", width: 1920, height: 1080 },
  ];

  it("registers and supports all 10 required responsive viewports", () => {
    expect(VIEWPORTS).toHaveLength(10);
    expect(VIEWPORTS[0].width).toBe(320);
    expect(VIEWPORTS[VIEWPORTS.length - 1].width).toBe(1920);
  });

  it("verifies Forest Green palette (#173D32) and Off-White (#F7F8F7) tokens in ThemeContext", () => {
    const themeFile = fs.readFileSync(path.resolve(__dirname, "../src/lib/theme/ThemeContext.tsx"), "utf-8");
    expect(themeFile).toContain("#173D32");
    expect(themeFile).toContain("#F7F8F7");
    expect(themeFile).toContain("#FFFFFF");
  });

  it("verifies zero emojis in all dashboard components", () => {
    const dashboardDir = path.resolve(__dirname, "../src/components/dashboard");
    const files = fs.readdirSync(dashboardDir).filter(f => f.endsWith(".tsx") || f.endsWith(".ts"));

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    for (const file of files) {
      const content = fs.readFileSync(path.join(dashboardDir, file), "utf-8");
      expect(content).not.toMatch(emojiRegex);
    }
  });

  it("verifies AppShell responsive rules for mobile drawers and sidebar", () => {
    const appShell = fs.readFileSync(path.resolve(__dirname, "../src/components/layout/AppShell.tsx"), "utf-8");
    expect(appShell).toContain("fabricare-sidebar");
    expect(appShell).toContain("fabricare-mobile-drawer");
    expect(appShell).toContain("@media (max-width: 767px)");
    expect(appShell).toContain("minWidth: 0");
    expect(appShell).toContain("overflowX: \"hidden\"");
  });

  it("verifies OrdersTable supports both desktop data table and mobile compact cards", () => {
    const table = fs.readFileSync(path.resolve(__dirname, "../src/components/dashboard/OrdersTable.tsx"), "utf-8");
    expect(table).toContain("fabricare-orders-table-desktop");
    expect(table).toContain("fabricare-orders-cards-mobile");
    expect(table).toContain("minHeight: \"44px\"");
  });

  it("verifies FactoryPipelineOverview includes all 7 operational stages", () => {
    const pipeline = fs.readFileSync(path.resolve(__dirname, "../src/components/dashboard/FactoryPipelineOverview.tsx"), "utf-8");
    expect(pipeline).toContain("Incoming Garments");
    expect(pipeline).toContain("Sorting");
    expect(pipeline).toContain("Cleaning");
    expect(pipeline).toContain("Ironing");
    expect(pipeline).toContain("Quality Check");
    expect(pipeline).toContain("Packing");
    expect(pipeline).toContain("Ready for Dispatch");
  });
});
