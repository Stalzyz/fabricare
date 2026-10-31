import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const org = await db.organization.findFirstOrThrow();

  // 1. Seed Dynamic Pricing Modifiers
  const modifiers = [
    // Fabrics
    { modifierType: "FABRIC", key: "SILK", name: "Pure Silk / Kanchipuram", percentageMultiplier: 0.25, fixedPaise: 0 },
    { modifierType: "FABRIC", key: "LINEN", name: "Raw Linen", percentageMultiplier: 0.15, fixedPaise: 0 },
    { modifierType: "FABRIC", key: "VELVET", name: "Heavy Velvet & Suede", percentageMultiplier: 0.30, fixedPaise: 0 },
    { modifierType: "FABRIC", key: "LEATHER", name: "Genuine Leather Finish", percentageMultiplier: 0.50, fixedPaise: 50000 },
    // Turnaround Urgency
    { modifierType: "URGENCY", key: "STANDARD", name: "Standard (48–72h)", percentageMultiplier: 0.0, fixedPaise: 0 },
    { modifierType: "URGENCY", key: "RUSH_24H", name: "Express 24-Hour Rush", percentageMultiplier: 0.50, fixedPaise: 0 },
    { modifierType: "URGENCY", key: "RUSH_6H", name: "Emergency 6-Hour Express", percentageMultiplier: 1.0, fixedPaise: 10000 },
    // Brand & Couture Protection
    { modifierType: "BRAND_TIER", key: "DESIGNER", name: "Designer / Bridal Couture (Multi-Photo Intake)", percentageMultiplier: 0.35, fixedPaise: 25000 },
    // Stain Complexity Spotting Fees
    { modifierType: "STAIN_COMPLEXITY", key: "HEAVY_STAIN", name: "Specialized Solvent Pre-spotting (Wine/Grease/Ink)", percentageMultiplier: 0.0, fixedPaise: 15000 },
  ];

  for (const m of modifiers) {
    await db.pricingModifier.upsert({
      where: {
        organizationId_modifierType_key: {
          organizationId: org.id,
          modifierType: m.modifierType,
          key: m.key,
        },
      },
      create: {
        organizationId: org.id,
        ...m,
        isActive: true,
      },
      update: {
        name: m.name,
        percentageMultiplier: m.percentageMultiplier,
        fixedPaise: m.fixedPaise,
        isActive: true,
      },
    });
  }

  // 2. Update Customers with Wardrobe DNA & Prepaid Wallet Credits
  const customers = await db.customer.findMany({ where: { organizationId: org.id } });
  const preferences = [
    { starch: "STIFF", packaging: "HANGER", hypoallergenic: false, tier: "VIP", wallet: 450000 },
    { starch: "MEDIUM", packaging: "FOLDED", hypoallergenic: false, tier: "GOLD", wallet: 220000 },
    { starch: "SOFT", packaging: "COTTON_BAG", hypoallergenic: true, tier: "SILVER", wallet: 150000 },
    { starch: "NONE", packaging: "HANGER", hypoallergenic: false, tier: "STANDARD", wallet: 0 },
  ];

  for (let i = 0; i < customers.length; i++) {
    const cust = customers[i];
    const pref = preferences[i % preferences.length];

    await db.customer.update({
      where: { id: cust.id },
      data: {
        starchPreference: pref.starch,
        packagingPreference: pref.packaging,
        isHypoallergenic: pref.hypoallergenic,
        loyaltyTier: pref.tier,
        walletBalancePaise: pref.wallet,
      },
    });

    // Create a wallet recharge transaction if positive balance
    if (pref.wallet > 0) {
      await db.customerWalletTransaction.create({
        data: {
          organizationId: org.id,
          customerId: cust.id,
          amountPaise: pref.wallet,
          balanceAfterPaise: pref.wallet,
          description: `Prepaid Executive Passbook Recharge (${pref.tier} Tier)`,
          reference: `WAL-${Date.now().toString().slice(-6)}-${i + 1}`,
        },
      });
    }
  }

  // 3. Seed Sample Garment Damage Claim & Quality Rework Ticket
  const sampleOrder = await db.order.findFirst({
    include: { garments: true, customer: true },
  });

  if (sampleOrder && sampleOrder.garments.length > 0) {
    const garment = sampleOrder.garments[0];
    await db.garmentClaim.create({
      data: {
        organizationId: org.id,
        orderId: sampleOrder.id,
        garmentId: garment.id,
        customerId: sampleOrder.customerId,
        claimType: "STAIN_PERSISTED",
        status: "APPROVED",
        compensationAmountPaise: 50000,
        settlementType: "WALLET_CREDIT",
        notes: "Collar oil spot persisted post steam; granted complimentary re-processing and ₹500 store credit voucher.",
        preWashPhotoUrls: ["https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400"],
        postWashPhotoUrls: ["https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=400"],
        approvedBy: "Store Manager",
        approvedAt: new Date(),
      },
    });
  }

  console.log(`Seeded ${modifiers.length} pricing modifiers, updated ${customers.length} customer profiles, and created sample claim audit.`);
}

main().finally(() => db.$disconnect());
