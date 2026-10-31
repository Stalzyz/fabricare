// Central location-scoping layer. Every location-dependent query goes through
// here, so a missed check in one endpoint cannot leak another location's data.

export interface Grant {
  locationId: string | null; // null => all-location role
  allLocations: boolean;
  permissions: string[]; // role permissions + extras - revoked
  startDate: Date;
  endDate: Date | null;
}

export interface Actor {
  userId: string;
  organizationId: string;
  name?: string;
  mobile?: string;
  roleKey?: string;
  grants: Grant[];
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "Forbidden") {
    super(message);
  }
}

function isActive(g: Grant, now: Date) {
  return g.startDate <= now && (!g.endDate || g.endDate > now);
}

/** Grants that give `permission`, within their validity window. */
export function grantsFor(actor: Actor, permission: string, now = new Date()): Grant[] {
  return actor.grants.filter((g) => isActive(g, now) && g.permissions.includes(permission));
}

/** "ALL" if the actor has the permission org-wide, else the explicit location ids. */
export function accessibleLocationIds(
  actor: Actor,
  permission: string,
  now = new Date()
): "ALL" | string[] {
  const gs = grantsFor(actor, permission, now);
  if (gs.some((g) => g.allLocations)) return "ALL";
  return [...new Set(gs.map((g) => g.locationId).filter((x): x is string => !!x))];
}

export function canAccessLocation(
  actor: Actor,
  permission: string,
  locationId: string,
  now = new Date()
): boolean {
  const scope = accessibleLocationIds(actor, permission, now);
  return scope === "ALL" || scope.includes(locationId);
}

/** Throws ForbiddenError (-> HTTP 403) when the actor may not act on this location. */
export function assertLocationAccess(actor: Actor, permission: string, locationId: string) {
  if (!canAccessLocation(actor, permission, locationId)) {
    throw new ForbiddenError(`No ${permission} access to location ${locationId}`);
  }
}

/** Throws unless the actor holds the permission at some location (or org-wide). */
export function assertPermission(actor: Actor, permission: string) {
  if (grantsFor(actor, permission).length === 0) throw new ForbiddenError(`Missing ${permission}`);
}

/**
 * Prisma `where` fragment restricting a location-dependent model to what the
 * actor may see. Use as: db.order.findMany({ where: { ...scopeWhere(actor, "order.read") } })
 */
export function scopeWhere(
  actor: Actor,
  permission: string,
  field = "locationId"
): Record<string, unknown> {
  const scope = accessibleLocationIds(actor, permission);
  if (scope === "ALL") return {};
  return { [field]: { in: scope } };
}
