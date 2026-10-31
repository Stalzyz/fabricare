// Permission catalog and default role definitions. Used by the seed only;
// at runtime everything is read from the Role / Permission / RolePermission tables.

export const PERMISSIONS: Record<string, string> = {
  "location.read": "View locations",
  "location.create": "Create pickup points",
  "location.update": "Edit location details and settings",
  "location.deactivate": "Activate / deactivate locations",
  "staff.read": "View staff",
  "staff.manage": "Add, deactivate and assign staff",
  "staff.transfer": "Transfer staff between locations",
  "order.read": "View orders",
  "order.create": "Create orders",
  "payment.take": "Take payments",
  "order.discount": "Apply discounts to orders",
  "report.read": "View reports",
  "report.cross_location": "View comparative reports",
  "finance.write": "Accounting write access",
  "factory.manage": "Production, QC, dispatch",
  "factory.scan": "Stage updates and scanning",
  "manifest.handle": "Handle assigned manifests (drivers)",
  "manifest.manage": "Create, pack, receive and close manifests",
  "discrepancy.resolve": "Resolve manifest discrepancies",
  "order.handover": "Hand garments over to customers",
  "audit.read": "View audit logs",
  "pricing.manage": "Manage pricing",
  "payroll.manage": "Manage payroll",
  "cross_location.grant": "Grant cross-location access",
};

export interface RoleDef {
  key: string;
  name: string;
  allLocations: boolean;
  permissions: string[] | "ALL";
}

export const DEFAULT_ROLES: RoleDef[] = [
  { key: "SUPER_ADMIN", name: "SuperAdmin", allLocations: true, permissions: "ALL" },
  {
    key: "FINANCE_ADMIN",
    name: "Finance Admin",
    allLocations: true,
    permissions: ["location.read", "order.read", "report.read", "report.cross_location", "finance.write", "payment.take"],
  },
  {
    key: "FACTORY_MANAGER",
    name: "Factory Manager",
    allLocations: false,
    permissions: ["location.read", "order.read", "factory.manage", "factory.scan", "manifest.handle", "manifest.manage", "discrepancy.resolve", "staff.read", "report.read"],
  },
  { key: "FACTORY_STAFF", name: "Factory Staff", allLocations: false, permissions: ["order.read", "factory.scan"] },
  {
    key: "LOCATION_MANAGER",
    name: "Location Manager",
    allLocations: false,
    permissions: ["location.read", "location.update", "staff.read", "staff.manage", "order.read", "order.create", "order.discount", "order.handover", "payment.take", "report.read", "manifest.handle", "manifest.manage"],
  },
  { key: "COUNTER_STAFF", name: "Counter Staff", allLocations: false, permissions: ["order.read", "order.create", "order.handover", "payment.take"] },
  { key: "DRIVER", name: "Driver", allLocations: false, permissions: ["manifest.handle"] },
];
