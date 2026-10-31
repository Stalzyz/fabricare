import { describe, expect, it } from "vitest";
import { citySlug, nextLocationCode } from "@/lib/location-code";
import { normalizeMobile } from "@/lib/mobile";

describe("location codes", () => {
  it("builds PP-CBE-01 style codes", () => {
    expect(citySlug("Coimbatore")).toBe("COI");
    expect(nextLocationCode("PICKUP_POINT", "CBE", [])).toBe("PP-CBE-01");
  });

  it("increments past the highest existing sequence", () => {
    expect(nextLocationCode("PICKUP_POINT", "CBE", ["PP-CBE-01", "PP-CBE-04", "FA-CBE-01"])).toBe("PP-CBE-05");
  });

  it("keeps factory and pickup sequences separate", () => {
    expect(nextLocationCode("FACTORY", "CBE", ["PP-CBE-01"])).toBe("FA-CBE-01");
  });
});

describe("mobile normalization", () => {
  it("normalizes to E.164", () => {
    expect(normalizeMobile("98765 43210")).toBe("+919876543210");
    expect(normalizeMobile("+91 98765-43210")).toBe("+919876543210");
    expect(normalizeMobile("919876543210")).toBe("+919876543210");
    expect(normalizeMobile("123")).toBeNull();
  });
});
