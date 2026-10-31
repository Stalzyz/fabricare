import { describe, expect, it } from "vitest";
import {
  allowedResolutions, canClose, canMoveGarment, canTransitionManifest, orderStatusForGarments,
  reconcile, tagCodeFromScan, validateManifestGarments, type CustodyState,
} from "@/lib/logistics/pure";
import { hashOtp, verifyProof } from "@/lib/logistics/proof";

const g = (id: string, origin: string, state: CustodyState = "AT_PICKUP", at: string | null = origin) => ({
  id, originLocationId: origin, custodyState: state, custodyLocationId: at,
});
const pickup = (id: string) => ({ id, kind: "PICKUP_POINT" as const });
const factory = { id: "F", kind: "FACTORY" as const };

describe("manifest state machine", () => {
  it("follows Created -> Packed -> In Transit -> Received -> Closed", () => {
    expect(canTransitionManifest("CREATED", "PACKED")).toBe(true);
    expect(canTransitionManifest("PACKED", "IN_TRANSIT")).toBe(true);
    expect(canTransitionManifest("IN_TRANSIT", "RECEIVED")).toBe(true);
    expect(canTransitionManifest("RECEIVED", "CLOSED")).toBe(true);
  });
  it("cannot skip steps or reopen", () => {
    expect(canTransitionManifest("CREATED", "IN_TRANSIT")).toBe(false);
    expect(canTransitionManifest("PACKED", "CLOSED")).toBe(false);
    expect(canTransitionManifest("CLOSED", "RECEIVED")).toBe(false);
  });
  it("a discrepancy can never go straight to closed", () => {
    expect(canTransitionManifest("DISCREPANCY", "CLOSED")).toBe(false);
    expect(canTransitionManifest("IN_TRANSIT", "DISCREPANCY")).toBe(true);
  });
});

describe("closing a manifest", () => {
  it("is blocked while a discrepancy is open", () => {
    const r = canClose("RECEIVED", 1);
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/unresolved/);
  });
  it("is blocked unless the manifest is RECEIVED", () => {
    expect(canClose("DISCREPANCY", 0).ok).toBe(false);
    expect(canClose("IN_TRANSIT", 0).ok).toBe(false);
    expect(canClose("RECEIVED", 0).ok).toBe(true);
  });
});

describe("garment custody", () => {
  it("only allows the defined route", () => {
    expect(canMoveGarment("AT_PICKUP", "IN_TRANSIT_TO_FACTORY")).toBe(true);
    expect(canMoveGarment("AT_PICKUP", "AT_FACTORY")).toBe(false);
    expect(canMoveGarment("AT_FACTORY", "READY_AT_PICKUP")).toBe(false);
    expect(canMoveGarment("HANDED_TO_CUSTOMER", "AT_PICKUP")).toBe(false);
  });
  it("a missing garment can only return through a resolution", () => {
    expect(canMoveGarment("IN_TRANSIT_TO_FACTORY", "MISSING")).toBe(true);
    expect(canMoveGarment("MISSING", "AT_FACTORY")).toBe(true);
    expect(canMoveGarment("MISSING", "HANDED_TO_CUSTOMER")).toBe(false);
  });
});

describe("manifest validation", () => {
  it("accepts a collection of garments held at the sending pickup point", () => {
    expect(validateManifestGarments("COLLECTION", pickup("A"), factory, [g("1", "A"), g("2", "A")])).toEqual([]);
  });
  it("rejects another pickup point's garments in a collection", () => {
    const errs = validateManifestGarments("COLLECTION", pickup("A"), factory, [g("1", "B")]);
    expect(errs.length).toBeGreaterThan(0);
  });
  it("rejects garments already in transit", () => {
    expect(validateManifestGarments("COLLECTION", pickup("A"), factory, [g("1", "A", "IN_TRANSIT_TO_FACTORY", null)]).length).toBe(1);
  });
  it("dispatch goes only back to each garment's origin pickup point", () => {
    expect(validateManifestGarments("DISPATCH", factory, pickup("A"), [g("1", "A", "AT_FACTORY", "F")])).toEqual([]);
    expect(validateManifestGarments("DISPATCH", factory, pickup("A"), [g("1", "B", "AT_FACTORY", "F")]).length).toBe(1);
  });
  it("enforces location kinds and non-empty manifests", () => {
    expect(validateManifestGarments("COLLECTION", factory, pickup("A"), []).length).toBe(3);
  });
});

describe("reconciliation (sent vs received)", () => {
  it("flags missing and extra tags", () => {
    expect(reconcile(["a", "b", "c"], ["a", "c", "z"])).toEqual({ matched: ["a", "c"], missing: ["b"], extra: ["z"] });
  });
  it("a clean receipt has no differences", () => {
    const r = reconcile(["a", "b"], ["b", "a"]);
    expect(r.missing).toEqual([]);
    expect(r.extra).toEqual([]);
  });
  it("a missing garment forces a discrepancy that blocks closing", () => {
    const r = reconcile(["a", "b"], ["a"]);
    expect(r.missing).toHaveLength(1);
    expect(canClose("RECEIVED", r.missing.length).ok).toBe(false);
  });
});

describe("resolutions", () => {
  it("limits what each discrepancy kind can be resolved as", () => {
    expect(allowedResolutions("MISSING")).toEqual(["FOUND", "WRITTEN_OFF"]);
    expect(allowedResolutions("DAMAGED")).toEqual(["ACCEPTED"]);
  });
});

describe("scanning and proofs", () => {
  it("accepts a raw tag or the full QR payload", () => {
    expect(tagCodeFromScan("PP-CBE-01-2610-0007-G01")).toBe("PP-CBE-01-2610-0007-G01");
    expect(tagCodeFromScan("DC1|o|g|l|PP-CBE-01-2610-0007-G01")).toBe("PP-CBE-01-2610-0007-G01");
  });
  it("verifies OTP, scan and signature handover proofs", () => {
    const h = hashOtp("123456");
    expect(verifyProof({ method: "OTP", otp: "123456" }, h, "CM-1")).toBe(true);
    expect(verifyProof({ method: "OTP", otp: "000000" }, h, "CM-1")).toBe(false);
    expect(verifyProof({ method: "OTP", otp: "123456" }, null, "CM-1")).toBe(false);
    expect(verifyProof({ method: "SCAN", manifestNumber: "CM-1" }, null, "CM-1")).toBe(true);
    expect(verifyProof({ method: "SCAN", manifestNumber: "CM-2" }, null, "CM-1")).toBe(false);
    expect(verifyProof({ method: "SIGNATURE", signatureUrl: "https://x.test/s.png" }, null, "CM-1")).toBe(true);
  });
});

describe("order status from garments", () => {
  it("moves only when every garment agrees", () => {
    expect(orderStatusForGarments(["IN_TRANSIT_TO_FACTORY", "IN_TRANSIT_TO_FACTORY"], "RECEIVED_AT_PICKUP")).toBe("IN_COLLECTION_MANIFEST");
    expect(orderStatusForGarments(["AT_FACTORY", "IN_TRANSIT_TO_FACTORY"], "IN_COLLECTION_MANIFEST")).toBeNull();
  });
  it("does not pull an order back from later production stages", () => {
    expect(orderStatusForGarments(["AT_FACTORY"], "PACKED")).toBeNull();
    expect(orderStatusForGarments(["AT_FACTORY"], "IN_COLLECTION_MANIFEST")).toBe("AT_FACTORY");
  });
  it("completes the loop to collected", () => {
    expect(orderStatusForGarments(["READY_AT_PICKUP"], "IN_DISPATCH_MANIFEST")).toBe("READY_AT_PICKUP");
    expect(orderStatusForGarments(["HANDED_TO_CUSTOMER"], "READY_AT_PICKUP")).toBe("COLLECTED");
  });
  it("leaves orders with missing garments alone", () => {
    expect(orderStatusForGarments(["MISSING", "MISSING"], "IN_COLLECTION_MANIFEST")).toBeNull();
  });
});
