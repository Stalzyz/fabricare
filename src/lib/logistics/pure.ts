// Pure logistics rules (no DB): manifest state machine, custody transitions,
// reconciliation, and validation. Unit-tested without a database.

export type ManifestType = "COLLECTION" | "DISPATCH";
export type ManifestStatus = "CREATED" | "PACKED" | "IN_TRANSIT" | "RECEIVED" | "CLOSED" | "DISCREPANCY";
export type CustodyState =
  | "AT_PICKUP" | "IN_TRANSIT_TO_FACTORY" | "AT_FACTORY"
  | "IN_TRANSIT_TO_PICKUP" | "READY_AT_PICKUP" | "HANDED_TO_CUSTOMER" | "MISSING";
export type DiscrepancyKind = "MISSING" | "DAMAGED" | "EXTRA";
export type LocationKind = "PICKUP_POINT" | "FACTORY";

const MANIFEST_TRANSITIONS: Record<ManifestStatus, ManifestStatus[]> = {
  CREATED: ["PACKED"],
  PACKED: ["IN_TRANSIT"],
  IN_TRANSIT: ["RECEIVED", "DISCREPANCY"],
  RECEIVED: ["CLOSED", "DISCREPANCY"], // damage can still be reported before closing
  DISCREPANCY: ["RECEIVED"],            // only once every discrepancy is resolved
  CLOSED: [],
};

export function canTransitionManifest(from: ManifestStatus, to: ManifestStatus): boolean {
  return MANIFEST_TRANSITIONS[from].includes(to);
}

const GARMENT_TRANSITIONS: Record<CustodyState, CustodyState[]> = {
  AT_PICKUP: ["IN_TRANSIT_TO_FACTORY"],
  IN_TRANSIT_TO_FACTORY: ["AT_FACTORY", "MISSING"],
  AT_FACTORY: ["IN_TRANSIT_TO_PICKUP"],
  IN_TRANSIT_TO_PICKUP: ["READY_AT_PICKUP", "MISSING"],
  READY_AT_PICKUP: ["HANDED_TO_CUSTOMER"],
  HANDED_TO_CUSTOMER: [],
  MISSING: ["AT_FACTORY", "READY_AT_PICKUP"], // only via "found" resolution
};

export function canMoveGarment(from: CustodyState, to: CustodyState): boolean {
  return GARMENT_TRANSITIONS[from].includes(to);
}

export const departState = (t: ManifestType): CustodyState => (t === "COLLECTION" ? "AT_PICKUP" : "AT_FACTORY");
export const transitState = (t: ManifestType): CustodyState => (t === "COLLECTION" ? "IN_TRANSIT_TO_FACTORY" : "IN_TRANSIT_TO_PICKUP");
export const arrivalState = (t: ManifestType): CustodyState => (t === "COLLECTION" ? "AT_FACTORY" : "READY_AT_PICKUP");

export interface GarmentForManifest {
  id: string;
  originLocationId: string;
  custodyState: CustodyState;
  custodyLocationId: string | null;
  productionStage?: string | null;
}

/** Returns a list of human-readable problems; empty means the manifest may be created. */
export function validateManifestGarments(
  type: ManifestType,
  from: { id: string; kind: LocationKind },
  to: { id: string; kind: LocationKind },
  garments: GarmentForManifest[]
): string[] {
  const errors: string[] = [];
  const wantFrom: LocationKind = type === "COLLECTION" ? "PICKUP_POINT" : "FACTORY";
  const wantTo: LocationKind = type === "COLLECTION" ? "FACTORY" : "PICKUP_POINT";
  if (from.kind !== wantFrom) errors.push(`${type} manifests must leave from a ${wantFrom}`);
  if (to.kind !== wantTo) errors.push(`${type} manifests must go to a ${wantTo}`);
  if (garments.length === 0) errors.push("A manifest needs at least one garment");

  for (const g of garments) {
    if (g.custodyState !== departState(type)) {
      errors.push(`Garment ${g.id} is ${g.custodyState}, expected ${departState(type)}`);
    }
    // A garment is only ever dispatched back to the pickup point it came from.
    if (type === "DISPATCH" && g.originLocationId !== to.id) {
      errors.push(`Garment ${g.id} belongs to a different pickup point`);
    }
    if (type === "DISPATCH" && g.productionStage && g.productionStage !== "PACKED") {
      errors.push(`Garment ${g.id} is in stage ${g.productionStage}, must be PACKED before dispatch`);
    }
    if (type === "COLLECTION" && (g.originLocationId !== from.id || (g.custodyLocationId ?? g.originLocationId) !== from.id)) {
      errors.push(`Garment ${g.id} is not held at this pickup point`);
    }
  }
  return errors;
}

export interface Reconciliation {
  matched: string[];
  missing: string[]; // expected but not scanned
  extra: string[];   // scanned but not on the manifest
}

export function reconcile(expected: string[], scanned: string[]): Reconciliation {
  const exp = new Set(expected);
  const got = new Set(scanned);
  return {
    matched: expected.filter((x) => got.has(x)),
    missing: expected.filter((x) => !got.has(x)),
    extra: [...got].filter((x) => !exp.has(x)),
  };
}

export function canClose(status: ManifestStatus, openDiscrepancies: number): { ok: boolean; reason?: string } {
  if (openDiscrepancies > 0) return { ok: false, reason: `${openDiscrepancies} unresolved discrepancy(ies)` };
  if (status !== "RECEIVED") return { ok: false, reason: `Manifest is ${status}; only a RECEIVED manifest can be closed` };
  return { ok: true };
}

export function allowedResolutions(kind: DiscrepancyKind): string[] {
  switch (kind) {
    case "MISSING": return ["FOUND", "WRITTEN_OFF"];
    case "DAMAGED": return ["ACCEPTED"];
    case "EXTRA": return ["ACCEPTED"];
  }
}

export const resolutionNeedsNote = (r: string) => r !== "FOUND";

/** Accepts a raw tag code or the full QR payload and returns the tag code. */
export function tagCodeFromScan(scan: string): string {
  const parts = scan.trim().split("|");
  return parts.length === 5 && parts[0] === "DC1" ? parts[4] : scan.trim();
}

/** Order status implied by its garments' custody, or null to leave it unchanged. */
export function orderStatusForGarments(states: CustodyState[], current: string): string | null {
  if (states.length === 0 || new Set(states).size !== 1) return null;
  const s = states[0];
  let next: string | null = null;
  switch (s) {
    case "IN_TRANSIT_TO_FACTORY": next = "IN_COLLECTION_MANIFEST"; break;
    case "AT_FACTORY": next = current === "IN_COLLECTION_MANIFEST" ? "AT_FACTORY" : null; break;
    case "IN_TRANSIT_TO_PICKUP": next = "IN_DISPATCH_MANIFEST"; break;
    case "READY_AT_PICKUP": next = "READY_AT_PICKUP"; break;
    case "HANDED_TO_CUSTOMER": next = "COLLECTED"; break;
    default: next = null;
  }
  return next && next !== current ? next : null;
}
