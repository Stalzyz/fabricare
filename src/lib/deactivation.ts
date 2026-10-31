// A location cannot be deactivated while it has open orders, pending manifests
// or uncollected garments. Later phases register their checkers here, so this
// module needs no change when Orders / Logistics are built.

export interface Blocker {
  key: string;
  label: string;
  count: number;
}

export type BlockerChecker = (locationId: string) => Promise<Blocker | null>;

const checkers: BlockerChecker[] = [];

export function registerDeactivationChecker(fn: BlockerChecker) {
  checkers.push(fn);
}

export async function getDeactivationBlockers(locationId: string): Promise<Blocker[]> {
  const results = await Promise.all(checkers.map((c) => c(locationId)));
  return results.filter((r): r is Blocker => !!r && r.count > 0);
}

// Phase 2 / 3 example (do not enable until the models exist):
// registerDeactivationChecker(async (id) => ({
//   key: "open_orders", label: "Open orders",
//   count: await db.order.count({ where: { locationId: id, status: { notIn: ["COLLECTED", "CANCELLED"] } } }),
// }));
