// Seed data only: 4 pickup points, 1 factory, 1 SuperAdmin. Nothing here is
// referenced by application code; new locations are created from the admin UI.
import { PrismaClient } from "@prisma/client";
import { DEFAULT_ROLES, PERMISSIONS } from "../src/lib/permissions";

const db = new PrismaClient();

async function main() {
  const org =
    (await db.organization.findFirst()) ??
    (await db.organization.create({ data: { name: "Grekam Dry Cleaners" } }));

  for (const [key, label] of Object.entries(PERMISSIONS)) {
    await db.permission.upsert({ where: { key }, create: { key, label }, update: { label } });
  }
  const allPerms = await db.permission.findMany();

  for (const r of DEFAULT_ROLES) {
    const role = await db.role.upsert({
      where: { organizationId_key: { organizationId: org.id, key: r.key } },
      create: { organizationId: org.id, key: r.key, name: r.name, allLocations: r.allLocations },
      update: { name: r.name, allLocations: r.allLocations },
    });
    const wanted = r.permissions === "ALL" ? allPerms : allPerms.filter((p) => (r.permissions as string[]).includes(p.key));
    await db.rolePermission.deleteMany({ where: { roleId: role.id } });
    await db.rolePermission.createMany({
      data: wanted.map((p) => ({ roleId: role.id, permissionId: p.id })),
    });
  }

  const seedLocations = [
    { locationType: "FACTORY" as const, code: "FA-CBE-01", name: "Central Factory", pincodes: [] as string[] },
    { locationType: "PICKUP_POINT" as const, code: "PP-CBE-01", name: "Pickup Point 1", pincodes: ["641001"] },
    { locationType: "PICKUP_POINT" as const, code: "PP-CBE-02", name: "Pickup Point 2", pincodes: ["641002"] },
    { locationType: "PICKUP_POINT" as const, code: "PP-CBE-03", name: "Pickup Point 3", pincodes: ["641003"] },
    { locationType: "PICKUP_POINT" as const, code: "PP-CBE-04", name: "Pickup Point 4", pincodes: ["641004"] },
  ];
  for (const l of seedLocations) {
    await db.location.upsert({
      where: { organizationId_code: { organizationId: org.id, code: l.code } },
      create: { organizationId: org.id, ...l },
      update: {},
    });
  }

  // Services and a sample default price list (prices in paise). Edit freely; counters
  // can also override per location with a PriceList that has a locationId.
  const services = [
    { key: "DRY_CLEAN", name: "Dry clean" },
    { key: "WASH_IRON", name: "Wash & iron" },
    { key: "STEAM", name: "Steam press" },
  ];
  for (const s of services) {
    await db.service.upsert({
      where: { organizationId_key: { organizationId: org.id, key: s.key } },
      create: { organizationId: org.id, ...s },
      update: {},
    });
  }
  let defaultList = await db.priceList.findFirst({ where: { organizationId: org.id, locationId: null } });
  if (!defaultList) defaultList = await db.priceList.create({ data: { organizationId: org.id, name: "Default" } });
  const svc = await db.service.findMany({ where: { organizationId: org.id } });
  const sample: Record<string, Record<string, number>> = {
    DRY_CLEAN: { SHIRT: 12000, TROUSER: 12000, SUIT: 40000, SAREE: 30000 },
    WASH_IRON: { SHIRT: 4000, TROUSER: 5000, SUIT: 15000, SAREE: 10000 },
    STEAM: { SHIRT: 2000, TROUSER: 2500, SUIT: 8000, SAREE: 5000 },
  };
  for (const s of svc) {
    for (const [garmentType, pricePaise] of Object.entries(sample[s.key] ?? {})) {
      await db.priceListItem.upsert({
        where: { priceListId_serviceId_garmentType: { priceListId: defaultList.id, serviceId: s.id, garmentType } },
        create: { priceListId: defaultList.id, serviceId: s.id, garmentType, pricePaise },
        update: {},
      });
    }
  }

  const mobile = process.env.SEED_ADMIN_MOBILE ?? "+919999999999";
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@fc.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "Fab2026@";
  const { hashPassword } = await import("../src/lib/auth");
  const passwordHash = hashPassword(adminPassword);

  const admin = await db.user.upsert({
    where: { mobile },
    create: { organizationId: org.id, name: "Super Admin", mobile, email, passwordHash },
    update: { email, passwordHash },
  });
  const superRole = await db.role.findFirstOrThrow({ where: { organizationId: org.id, key: "SUPER_ADMIN" } });
  const has = await db.userLocation.findFirst({ where: { userId: admin.id, roleId: superRole.id } });
  if (!has) await db.userLocation.create({ data: { userId: admin.id, roleId: superRole.id, locationId: null } });

  console.log(`Seeded. SuperAdmin email: ${email}, mobile: ${mobile}`);
}

main().finally(() => db.$disconnect());
