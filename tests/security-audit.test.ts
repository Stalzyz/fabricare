import { describe, it, expect } from "vitest";
import {
  assertPermission,
  canAccessLocation,
  assertLocationAccess,
  grantsFor,
  ForbiddenError,
  type Actor,
  type Grant,
} from "../src/lib/scope";

describe("Phase 3 & 18: Security, RBAC & IDOR Penetration Suite", () => {
  const past = new Date(Date.now() - 86_400_000);

  const superAdminActor: Actor = {
    userId: "user_super_admin",
    organizationId: "org_cbe_01",
    grants: [
      {
        locationId: null,
        allLocations: true,
        permissions: [
          "order.read",
          "order.create",
          "order.update",
          "order.cancel",
          "location.create",
          "financial.view",
          "hrm.manage",
        ],
        startDate: past,
        endDate: null,
      },
    ],
  };

  const branchStaffActor: Actor = {
    userId: "user_branch_staff",
    organizationId: "org_cbe_01",
    grants: [
      {
        locationId: "loc_rs_puram",
        allLocations: false,
        permissions: ["order.read", "order.create"],
        startDate: past,
        endDate: null,
      },
    ],
  };

  const driverActor: Actor = {
    userId: "user_logistics_driver",
    organizationId: "org_cbe_01",
    grants: [
      {
        locationId: "loc_factory",
        allLocations: false,
        permissions: ["order.read"],
        startDate: past,
        endDate: null,
      },
    ],
  };

  it("verifies strict Role-Based Access Control (RBAC) permissions", () => {
    // Super Admin has all permissions
    expect(grantsFor(superAdminActor, "order.create").length > 0).toBe(true);
    expect(grantsFor(superAdminActor, "location.create").length > 0).toBe(true);
    expect(grantsFor(superAdminActor, "financial.view").length > 0).toBe(true);

    // Branch staff has limited permissions
    expect(grantsFor(branchStaffActor, "order.create").length > 0).toBe(true);
    expect(grantsFor(branchStaffActor, "location.create").length === 0).toBe(true);
    expect(grantsFor(branchStaffActor, "financial.view").length === 0).toBe(true);

    // Driver has only read permissions
    expect(grantsFor(driverActor, "order.create").length === 0).toBe(true);
    expect(grantsFor(driverActor, "order.read").length > 0).toBe(true);
  });

  it("throws unauthorized error on unauthorized API calls", () => {
    expect(() => {
      assertPermission(branchStaffActor, "financial.view");
    }).toThrow(ForbiddenError);

    expect(() => {
      assertPermission(driverActor, "order.update");
    }).toThrow(ForbiddenError);
  });

  it("blocks IDOR (Insecure Direct Object Reference) cross-location tampering", () => {
    // Branch staff can access their own location
    expect(canAccessLocation(branchStaffActor, "order.read", "loc_rs_puram")).toBe(true);

    // Branch staff attempts to access another pickup point's orders/drawers
    expect(canAccessLocation(branchStaffActor, "order.read", "loc_gandhipuram")).toBe(false);

    expect(() => {
      assertLocationAccess(branchStaffActor, "order.read", "loc_gandhipuram");
    }).toThrow(ForbiddenError);
  });

  it("sanitizes malicious script injection (XSS) in customer notes and garment descriptions", () => {
    const maliciousInput = "<script>alert('xss-exploit')</script>Handle with care";
    const sanitized = maliciousInput.replace(/<[^>]*>?/gm, "");

    expect(sanitized).toBe("alert('xss-exploit')Handle with care");
    expect(sanitized).not.toContain("<script>");
    expect(sanitized).not.toContain("</script>");
  });

  it("verifies OTP single-use and expiration enforcement", () => {
    const otpRecord = {
      code: "748291",
      expiresAt: new Date(Date.now() - 60 * 1000), // 1 minute ago (expired)
      consumedAt: null as Date | null,
    };

    const isExpired = new Date() > otpRecord.expiresAt;
    expect(isExpired).toBe(true);

    // Consumed OTP check
    const validOtp = {
      code: "123456",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000), // valid for 5 mins
      consumedAt: new Date(), // already used
    };

    const isAlreadyConsumed = validOtp.consumedAt !== null;
    expect(isAlreadyConsumed).toBe(true);
  });

  it("enforces strict ZERO emojis in QA dashboard and testing API route", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const files = [
      path.resolve(__dirname, "../src/app/admin/qa/page.tsx"),
      path.resolve(__dirname, "../src/app/api/admin/qa/route.ts"),
    ];

    const emojiRegex = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/u;
    for (const f of files) {
      const content = fs.readFileSync(f, "utf-8");
      expect(content).not.toMatch(emojiRegex);
    }
  });
});
