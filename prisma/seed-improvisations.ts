import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Fabricare Enterprise Improvisations...");

  const org = await prisma.organization.findFirst();
  if (!org) throw new Error("No organization found");
  const orgId = org.id;

  // 1. Seed Consumable Inventory Items
  const inventoryItems = [
    {
      name: "Sensene Modified Alcohol Eco-Solvent",
      category: "SOLVENT",
      currentStock: 240.0,
      unit: "Liters",
      minimumThreshold: 80.0,
      costPerUnitPaise: 42000, // ₹420/L
      consumptionRate: "1.8 L / 100 kg washed",
      batchNumber: "SNS-2026-B81",
    },
    {
      name: "K-Solv Ultra Hydrocarbon Solvent",
      category: "SOLVENT",
      currentStock: 45.0, // Alert: Low Stock (< 50L)
      unit: "Liters",
      minimumThreshold: 50.0,
      costPerUnitPaise: 38000, // ₹380/L
      consumptionRate: "2.1 L / 100 kg washed",
      batchNumber: "HYD-2026-X12",
    },
    {
      name: "Enzyme Protein Spotting Agent (Blood & Dairy)",
      category: "CHEMICAL",
      currentStock: 12.0,
      unit: "Bottles (1L)",
      minimumThreshold: 4.0,
      costPerUnitPaise: 125000, // ₹1,250/bottle
      consumptionRate: "50 mL / stained item",
      batchNumber: "SPT-PRT-402",
    },
    {
      name: "Tannin & Wine Spotter Solution",
      category: "CHEMICAL",
      currentStock: 8.0,
      unit: "Bottles (1L)",
      minimumThreshold: 3.0,
      costPerUnitPaise: 140000, // ₹1,400/bottle
      consumptionRate: "40 mL / stained item",
      batchNumber: "SPT-TAN-901",
    },
    {
      name: "Rust & Mineral Descaler Fluid",
      category: "CHEMICAL",
      currentStock: 5.0,
      unit: "Bottles (500mL)",
      minimumThreshold: 2.0,
      costPerUnitPaise: 95000, // ₹950/bottle
      consumptionRate: "25 mL / spot",
      batchNumber: "RST-2026-03",
    },
    {
      name: "Natural Cedarwood Suit Hangers",
      category: "PACKAGING",
      currentStock: 350.0,
      unit: "Pieces",
      minimumThreshold: 100.0,
      costPerUnitPaise: 6500, // ₹65/hanger
      consumptionRate: "1 per premium suit",
      batchNumber: "HNG-WD-2026",
    },
    {
      name: "Galvanized Strut Wire Hangers (13-Gauge)",
      category: "PACKAGING",
      currentStock: 1800.0,
      unit: "Pieces",
      minimumThreshold: 500.0,
      costPerUnitPaise: 650, // ₹6.50/hanger
      consumptionRate: "1 per shirt/trouser",
      batchNumber: "HNG-WR-550",
    },
    {
      name: "Breathable Non-Woven Poly Garment Bags (Roll of 500)",
      category: "PACKAGING",
      currentStock: 6.0,
      unit: "Rolls",
      minimumThreshold: 2.0,
      costPerUnitPaise: 320000, // ₹3,200/roll
      consumptionRate: "1 bag per consolidated order",
      batchNumber: "BAG-NW-801",
    },
    {
      name: "Direct Thermal Tag Rolls (50x25mm, 1000 Tags/Roll)",
      category: "HARDWARE",
      currentStock: 14.0,
      unit: "Rolls",
      minimumThreshold: 5.0,
      costPerUnitPaise: 45000, // ₹450/roll
      consumptionRate: "1 tag per garment intake",
      batchNumber: "TAG-TH-1000",
    },
  ];

  for (const item of inventoryItems) {
    const existing = await prisma.consumableInventory.findFirst({
      where: { organizationId: orgId, name: item.name },
    });
    if (existing) {
      await prisma.consumableInventory.update({
        where: { id: existing.id },
        data: item,
      });
    } else {
      await prisma.consumableInventory.create({
        data: { ...item, organizationId: orgId },
      });
    }
  }
  console.log("Seeded Consumable Inventory Items:", inventoryItems.length);

  // 2. Ensure some garments have sample stain approval flags & assembly slots
  const garments = await prisma.garment.findMany({ take: 10, include: { order: true } });
  if (garments.length >= 2) {
    // Flag garment 0 with pending stain consent
    await prisma.garment.update({
      where: { id: garments[0].id },
      data: {
        stainApprovalStatus: "PENDING_APPROVAL",
        stainExtraPaise: 15000, // ₹150 specialty stain fee
        declaredDamage: "Deep red wine stain on front left lapel. Specialty ultrasonic enzyme spotting required.",
        stainPhotoUrl: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=600&auto=format&fit=crop&q=80",
        assemblySlot: "SLOT-A04",
        isAssembled: false,
      },
    });

    // Garment 1 in assembly slot A04 (ready)
    await prisma.garment.update({
      where: { id: garments[1].id },
      data: {
        assemblySlot: "SLOT-A04",
        isAssembled: true,
        assembledAt: new Date(),
      },
    });
    console.log("Updated sample garments for Stain Consent & Assembly Bin demo");
  }

  console.log("Enterprise improvisations seed complete!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
