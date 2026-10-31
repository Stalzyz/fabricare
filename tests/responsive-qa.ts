import { chromium } from "playwright";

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

async function runResponsiveQA() {
  console.log("=== Starting Fabricare Responsive QA Matrix ===");
  const browser = await chromium.launch({ headless: true });

  let allPassed = true;

  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    try {
      await page.goto("http://localhost:3080/admin", { waitUntil: "networkidle", timeout: 15000 });

      // 1. Verify No Horizontal Page Overflow
      const overflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > window.innerWidth;
      });

      if (overflow) {
        console.error(`❌ [${vp.name} ${vp.width}x${vp.height}] FAILED: Page has horizontal overflow!`);
        allPassed = false;
      } else {
        console.log(`✅ [${vp.name} ${vp.width}x${vp.height}] Zero horizontal overflow.`);
      }

      // 2. Verify Key Sections Exist
      const hasGreeting = await page.locator("text=Good morning").isVisible();
      const hasKpis = (await page.locator("text=Total Orders").count()) > 0;
      const hasRecentOrders = (await page.locator("text=Network Orders").count()) > 0;
      const hasPickupPoints = (await page.locator("text=Active Pickup Points").count()) > 0;
      const hasFactory = (await page.locator("text=Central Plant Production Pipeline").count()) > 0;

      if (!hasGreeting || !hasKpis || !hasRecentOrders || !hasPickupPoints || !hasFactory) {
        console.error(`❌ [${vp.name}] FAILED: Missing core dashboard widgets!`);
        allPassed = false;
      }

      // 3. Mobile vs Desktop Navigation behavior
      if (vp.width < 768) {
        // Mobile: Hamburger button should be visible, desktop sidebar should be hidden
        const hamburgerVisible = await page.locator(".fabricare-hamburger-btn").isVisible();
        const sidebarVisible = await page.locator(".fabricare-sidebar").isVisible();
        if (!hamburgerVisible || sidebarVisible) {
          console.error(`❌ [${vp.name}] FAILED: Mobile navigation structure mismatch.`);
          allPassed = false;
        }

        // Test Hamburger click
        await page.locator(".fabricare-hamburger-btn").click();
        await page.waitForTimeout(300);
        const drawerOpen = await page.locator(".fabricare-mobile-drawer").isVisible();
        if (!drawerOpen) {
          console.error(`❌ [${vp.name}] FAILED: Mobile drawer failed to slide in.`);
          allPassed = false;
        }

        // Close drawer
        await page.locator("button[aria-label='Close navigation']").click();
        await page.waitForTimeout(300);
      } else {
        // Desktop / Tablet: Sidebar should be rendered
        const sidebarVisible = await page.locator(".fabricare-sidebar").isVisible();
        if (!sidebarVisible) {
          console.error(`❌ [${vp.name}] FAILED: Desktop sidebar not visible.`);
          allPassed = false;
        }
      }

      // 4. Test New Order Drawer on this viewport
      const newOrderBtn = page.locator("button:has-text('New Order')");
      if (await newOrderBtn.isVisible()) {
        await newOrderBtn.click();
        await page.waitForTimeout(300);
        const drawerVisible = await page.locator("text=Create New Order").isVisible();
        if (!drawerVisible) {
          console.error(`❌ [${vp.name}] FAILED: New Order drawer did not open.`);
          allPassed = false;
        }
        await page.locator("button:has-text('Cancel')").click();
        await page.waitForTimeout(300);
      }
    } catch (err: any) {
      console.error(`❌ [${vp.name}] Error during test execution:`, err.message);
      allPassed = false;
    } finally {
      await context.close();
    }
  }

  await browser.close();

  if (allPassed) {
    console.log("=== All 10 Viewport Breakpoints PASSED Responsiveness Matrix! ===");
    process.exit(0);
  } else {
    console.error("=== Some viewports FAILED responsive testing! ===");
    process.exit(1);
  }
}

runResponsiveQA();
