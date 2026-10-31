import { describe, expect, it } from "vitest";
import {
  accessibleLocationIds,
  assertLocationAccess,
  canAccessLocation,
  ForbiddenError,
  scopeWhere,
  type Actor,
  type Grant,
} from "@/lib/scope";

const past = new Date(Date.now() - 86_400_000);
const future = new Date(Date.now() + 86_400_000);

const grant = (over: Partial<Grant>): Grant => ({
  locationId: "A",
  allLocations: false,
  permissions: ["order.read"],
  startDate: past,
  endDate: null,
  ...over,
});
const actor = (...grants: Grant[]): Actor => ({ userId: "u1", organizationId: "o1", grants });

describe("location scoping", () => {
  it("user assigned to A is denied B (-> 403)", () => {
    const a = actor(grant({ locationId: "A" }));
    expect(canAccessLocation(a, "order.read", "A")).toBe(true);
    expect(canAccessLocation(a, "order.read", "B")).toBe(false);
    expect(() => assertLocationAccess(a, "order.read", "B")).toThrow(ForbiddenError);
    expect(new ForbiddenError().status).toBe(403);
  });

  it("all-location roles see every location, including future ones", () => {
    const a = actor(grant({ locationId: null, allLocations: true }));
    expect(accessibleLocationIds(a, "order.read")).toBe("ALL");
    expect(canAccessLocation(a, "order.read", "brand-new-fifth-location")).toBe(true);
    expect(scopeWhere(a, "order.read")).toEqual({});
  });

  it("different roles at different locations are kept separate", () => {
    const a = actor(
      grant({ locationId: "A", permissions: ["order.read", "order.create"] }),
      grant({ locationId: "B", permissions: ["order.read"] })
    );
    expect(canAccessLocation(a, "order.create", "A")).toBe(true);
    expect(canAccessLocation(a, "order.create", "B")).toBe(false);
    expect(canAccessLocation(a, "order.read", "B")).toBe(true);
  });

  it("expired or not-yet-started assignments grant nothing", () => {
    const expired = actor(grant({ endDate: past }));
    const notStarted = actor(grant({ startDate: future }));
    expect(canAccessLocation(expired, "order.read", "A")).toBe(false);
    expect(canAccessLocation(notStarted, "order.read", "A")).toBe(false);
  });

  it("scopeWhere restricts queries to assigned locations", () => {
    const a = actor(grant({ locationId: "A" }), grant({ locationId: "C" }));
    expect(scopeWhere(a, "order.read")).toEqual({ locationId: { in: ["A", "C"] } });
    expect(scopeWhere(a, "order.read", "originLocationId")).toEqual({ originLocationId: { in: ["A", "C"] } });
  });

  it("missing permission yields empty scope", () => {
    const a = actor(grant({ permissions: ["order.read"] }));
    expect(accessibleLocationIds(a, "payroll.manage")).toEqual([]);
  });
});
