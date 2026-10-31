import { db } from "./db";
import { registerDeactivationChecker } from "./deactivation";

// A location cannot be deactivated while it has open orders, pending manifests
// or uncollected garments.
let registered = false;

export function registerDeactivationChecks() {
  if (registered) return;
  registered = true;

  registerDeactivationChecker(async (id) => ({
    key: "open_orders",
    label: "Open orders",
    count: await db.order.count({
      where: { originLocationId: id, deletedAt: null, status: { notIn: ["COLLECTED", "CANCELLED"] } },
    }),
  }));

  registerDeactivationChecker(async (id) => ({
    key: "pending_manifests",
    label: "Manifests not yet closed",
    count: await db.manifest.count({
      where: { OR: [{ fromLocationId: id }, { toLocationId: id }], status: { not: "CLOSED" } },
    }),
  }));

  registerDeactivationChecker(async (id) => ({
    key: "uncollected_garments",
    label: "Garments still held here",
    count: await db.garment.count({
      where: { custodyLocationId: id, custodyState: { not: "HANDED_TO_CUSTOMER" } },
    }),
  }));
}
