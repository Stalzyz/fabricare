import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { assertPermission } from "@/lib/scope";

const DEFAULT_CATEGORIES = [
  {
    key: "SHIRT",
    name: "Shirt / T-Shirt",
    iconKey: "Shirt",
    sortOrder: 1,
    minTurnaroundHours: 24,
    defectPresets: [
      "Missing Button",
      "Collar Fraying",
      "Underarm Stain",
      "Ink / Pen Mark",
      "Food / Oil Stain",
      "Torn Seam",
    ],
    carePresets: ["Starch Normal", "No Starch", "Low Heat Press", "Hang On Hanger"],
  },
  {
    key: "TROUSER",
    name: "Trouser / Jeans",
    iconKey: "Trousers",
    sortOrder: 2,
    minTurnaroundHours: 24,
    defectPresets: [
      "Cuff Fraying",
      "Pocket Tear",
      "Zipper Stuck",
      "Knee Fabric Thinning",
      "Grease Stain",
      "Waist Alteration Mark",
    ],
    carePresets: ["Sharp Crease", "Flat Front", "Standard Steam"],
  },
  {
    key: "SUIT",
    name: "Suit (2-Piece)",
    iconKey: "Suit",
    sortOrder: 3,
    minTurnaroundHours: 48,
    defectPresets: [
      "Lapel Shine",
      "Lining Tear",
      "Cracked Button",
      "Moth Damage Risk",
      "Perspiration Mark",
      "Pocket Sagging",
    ],
    carePresets: ["Gentle Steam Only", "Rolled Lapel Finish", "Suit Cover Packing"],
  },
  {
    key: "SAREE",
    name: "Silk Saree",
    iconKey: "Saree",
    sortOrder: 4,
    minTurnaroundHours: 48,
    defectPresets: [
      "Zari Tarnish",
      "Color Bleed Risk",
      "Border Pulled Thread",
      "Watermark / Stain",
      "Fall / Pico Loose",
      "Pin Mark on Pallu",
    ],
    carePresets: ["Pure Silk Dry Clean", "Delicate Rolling", "No Direct Steam On Zari"],
  },
  {
    key: "KURTA",
    name: "Kurta / Pyjama",
    iconKey: "Kurta",
    sortOrder: 5,
    minTurnaroundHours: 24,
    defectPresets: [
      "Loose Embroidery",
      "Color Fading",
      "Neckline Tear",
      "Food Stains",
      "Missing Tassel",
    ],
    carePresets: ["Soft Starch", "Hand Press Only", "Hang On Hanger"],
  },
  {
    key: "JACKET",
    name: "Blazer / Jacket",
    iconKey: "Jacket",
    sortOrder: 6,
    minTurnaroundHours: 48,
    defectPresets: [
      "Elbow Wear",
      "Lining Separation",
      "Stiff Collar",
      "Pocket Stretched",
      "Cuff Scuff",
    ],
    carePresets: ["Padded Shoulder Press", "Dry Clean Cycle", "Breathable Garment Bag"],
  },
  {
    key: "BLANKET",
    name: "Quilt / Blanket",
    iconKey: "Blanket",
    sortOrder: 7,
    minTurnaroundHours: 72,
    defectPresets: [
      "Batting Clumping",
      "Edge Binding Torn",
      "Pet Hair / Odor",
      "Old Liquid Stains",
      "Surface Pilling",
    ],
    carePresets: ["Anti-bacterial Sanitization", "Vacuum Compressed Packing"],
  },
];

const DEFAULT_SERVICES = [
  { key: "DRY_CLEAN", name: "Dry Clean", defaultTurnaroundHours: 48, taxPercent: 18.0, sortOrder: 1 },
  { key: "WASH_IRON", name: "Wash & Iron", defaultTurnaroundHours: 48, taxPercent: 18.0, sortOrder: 2 },
  { key: "STEAM", name: "Steam Press", defaultTurnaroundHours: 24, taxPercent: 18.0, sortOrder: 3 },
];

export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");
  const orgId = actor.organizationId;

  // 1. Fetch active garment categories
  let categories = await db.garmentCategory.findMany({
    where: { organizationId: orgId, isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  // Auto-seed defaults if table is empty for this organization
  if (categories.length === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.garmentCategory.upsert({
        where: { organizationId_key: { organizationId: orgId, key: cat.key } },
        update: {
          name: cat.name,
          iconKey: cat.iconKey,
          defectPresets: cat.defectPresets,
          carePresets: cat.carePresets,
          minTurnaroundHours: cat.minTurnaroundHours,
          isActive: true,
        },
        create: {
          organizationId: orgId,
          key: cat.key,
          name: cat.name,
          iconKey: cat.iconKey,
          defectPresets: cat.defectPresets,
          carePresets: cat.carePresets,
          minTurnaroundHours: cat.minTurnaroundHours,
          sortOrder: cat.sortOrder,
          isActive: true,
        },
      });
    }
    categories = await db.garmentCategory.findMany({
      where: { organizationId: orgId, isActive: true },
      orderBy: { sortOrder: "asc" },
    });
  }

  // 2. Fetch active services
  let services = await db.service.findMany({
    where: { organizationId: orgId, isActive: true, deletedAt: null },
    orderBy: { sortOrder: "asc" },
  });

  if (services.length === 0) {
    for (const s of DEFAULT_SERVICES) {
      await db.service.upsert({
        where: { organizationId_key: { organizationId: orgId, key: s.key } },
        update: { name: s.name, isActive: true },
        create: {
          organizationId: orgId,
          key: s.key,
          name: s.name,
          defaultTurnaroundHours: s.defaultTurnaroundHours,
          taxPercent: s.taxPercent,
          sortOrder: s.sortOrder,
          isActive: true,
        },
      });
    }
    services = await db.service.findMany({
      where: { organizationId: orgId, isActive: true, deletedAt: null },
      orderBy: { sortOrder: "asc" },
    });
  }

  const defaultLookup = new Map(DEFAULT_CATEGORIES.map((c) => [c.key, c]));

  return NextResponse.json({
    categories: categories.map((c) => {
      const fallback = defaultLookup.get(c.key);
      return {
        id: c.id,
        key: c.key,
        name: c.name,
        iconKey: c.iconKey,
        sortOrder: c.sortOrder,
        minTurnaroundHours: c.minTurnaroundHours || fallback?.minTurnaroundHours || 24,
        defectPresets: (c.defectPresets as string[]) || fallback?.defectPresets || [
          "Color Bleed Risk",
          "Pre-existing Stains",
          "Torn Hem",
          "Missing Button",
        ],
        carePresets: (c.carePresets as string[]) || fallback?.carePresets || [
          "Delicate Wash",
          "Low Heat Press",
          "Hang On Hanger",
        ],
      };
    }),
    services: services.map((s) => ({
      id: s.id,
      key: s.key,
      name: s.name,
      turnaroundHours: s.defaultTurnaroundHours,
      taxPercent: s.taxPercent,
    })),
  });
});

const categorySchema = z.object({
  id: z.string().optional(),
  key: z.string().min(2),
  name: z.string().min(2),
  iconKey: z.string().optional().default("Shirt"),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
  defaultRatePaise: z.number().int().optional().default(10000), // Default ₹100
  minTurnaroundHours: z.number().int().optional().default(24),
  defectPresets: z.array(z.string()).optional(),
  carePresets: z.array(z.string()).optional(),
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "config.write");
  const orgId = actor.organizationId;
  const input = categorySchema.parse(await req.json());

  const keyClean = input.key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");

  let cat;
  if (input.id) {
    cat = await db.garmentCategory.update({
      where: { id: input.id },
      data: {
        name: input.name.trim(),
        iconKey: input.iconKey,
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        minTurnaroundHours: input.minTurnaroundHours,
        defectPresets: input.defectPresets ?? undefined,
        carePresets: input.carePresets ?? undefined,
      },
    });
  } else {
    cat = await db.garmentCategory.upsert({
      where: { organizationId_key: { organizationId: orgId, key: keyClean } },
      update: {
        name: input.name.trim(),
        iconKey: input.iconKey,
        sortOrder: input.sortOrder,
        isActive: true,
        minTurnaroundHours: input.minTurnaroundHours,
        defectPresets: input.defectPresets ?? undefined,
        carePresets: input.carePresets ?? undefined,
      },
      create: {
        organizationId: orgId,
        key: keyClean,
        name: input.name.trim(),
        iconKey: input.iconKey || "Shirt",
        sortOrder: input.sortOrder || 0,
        isActive: true,
        minTurnaroundHours: input.minTurnaroundHours,
        defectPresets: input.defectPresets ?? undefined,
        carePresets: input.carePresets ?? undefined,
      },
    });
  }

  // Ensure price list items exist across all price lists for all active services
  const priceLists = await db.priceList.findMany({
    where: { organizationId: orgId, deletedAt: null },
  });
  const services = await db.service.findMany({
    where: { organizationId: orgId, deletedAt: null },
  });

  const baseRate = input.defaultRatePaise || 10000;

  for (const pl of priceLists) {
    for (const srv of services) {
      const multiplier = pl.tierType === "POSH" ? 1.4 : 1.0;
      const ratePaise = Math.round((baseRate * multiplier) / 1000) * 1000;

      await db.priceListItem.upsert({
        where: {
          priceListId_serviceId_garmentType: {
            priceListId: pl.id,
            serviceId: srv.id,
            garmentType: cat.key,
          },
        },
        update: {},
        create: {
          priceListId: pl.id,
          serviceId: srv.id,
          garmentType: cat.key,
          pricePaise: ratePaise,
        },
      });
    }
  }

  await audit({
    organizationId: orgId,
    userId: actor.userId,
    action: input.id ? "UPDATE_GARMENT_CATEGORY" : "CREATE_GARMENT_CATEGORY",
    entity: "GarmentCategory",
    entityId: cat.id,
    after: cat,
  });

  return NextResponse.json({ success: true, category: cat }, { status: 201 });
});
