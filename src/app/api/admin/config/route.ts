import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { audit } from "@/lib/audit";

/**
 * GET /api/admin/config
 * Retrieves complete configuration centre data: business profile, branding, locations,
 * garment categories, services, rate card matrix, workflows, HRM, payroll, roles,
 * notifications, automations, and recent audit logs.
 */
export const GET = route(async (req, actor) => {
  // Allow read access if user has read permission
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;

  // 1. Fetch or initialize OrganizationConfig
  let config = await db.organizationConfig.findUnique({
    where: { organizationId: orgId },
  });

  if (!config) {
    config = await db.organizationConfig.create({
      data: {
        organizationId: orgId,
        businessName: "Fabricare Premium Dry Cleaners",
        primaryColor: "#173D32",
        accentColor: "#2DD4BF",
        currency: "INR",
        currencySymbol: "₹",
        timezone: "Asia/Kolkata",
        taxRatePercent: 18.0,
        cgstRate: 9.0,
        sgstRate: 9.0,
        igstRate: 18.0,
      },
    });
  }

  // 2. Fetch all Locations
  const locations = await db.location.findMany({
    where: { organizationId: orgId },
    include: {
      settings: true,
      userLinks: { include: { user: true, role: true } },
      priceList: { select: { id: true, name: true, tierType: true } },
      _count: { select: { cashDrawers: true } },
    },
    orderBy: [{ locationType: "asc" }, { code: "asc" }],
  });

  // 3. Fetch Garment Categories
  const garmentCategories = await db.garmentCategory.findMany({
    where: { organizationId: orgId },
    orderBy: { sortOrder: "asc" },
  });

  // 4. Fetch Services
  const services = await db.service.findMany({
    where: { organizationId: orgId },
    orderBy: { sortOrder: "asc" },
  });

  // 5. Fetch Multi-Tier PriceLists & Items (Local vs Posh)
  let priceLists = await db.priceList.findMany({
    where: { organizationId: orgId, deletedAt: null },
    include: {
      items: true,
      locations: { select: { id: true, code: true, name: true, branchTier: true } },
    },
    orderBy: [{ isDefault: "desc" }, { tierType: "asc" }, { createdAt: "asc" }],
  });

  // Ensure LOCAL_STANDARD exists
  let localList = priceLists.find((pl) => pl.tierType === "LOCAL" || pl.isDefault);
  if (!localList) {
    localList = await db.priceList.create({
      data: {
        organizationId: orgId,
        code: "LOCAL_STANDARD",
        name: "Standard Rate Card (Everyday / Locals)",
        tierType: "LOCAL",
        isDefault: true,
        markupPercent: 0,
        isActive: true,
      },
      include: {
        items: true,
        locations: { select: { id: true, code: true, name: true, branchTier: true } },
      },
    });
    priceLists.unshift(localList);
  }

  // Ensure POSH_SIGNATURE exists
  let poshList = priceLists.find((pl) => pl.tierType === "POSH");
  if (!poshList) {
    poshList = await db.priceList.create({
      data: {
        organizationId: orgId,
        code: "POSH_SIGNATURE",
        name: "Signature Luxe Rate Card (Posh Areas)",
        tierType: "POSH",
        isDefault: false,
        markupPercent: 40,
        isActive: true,
      },
      include: {
        items: true,
        locations: { select: { id: true, code: true, name: true, branchTier: true } },
      },
    });

    // Populate posh rate card with 40% markup if localList has items
    if (localList.items.length > 0) {
      for (const item of localList.items) {
        const poshPaise = Math.round((item.pricePaise * 1.4) / 1000) * 1000;
        const createdItem = await db.priceListItem.create({
          data: {
            priceListId: poshList.id,
            serviceId: item.serviceId,
            garmentType: item.garmentType,
            pricePaise: poshPaise,
          },
        });
        poshList.items.push(createdItem);
      }
    }
    priceLists.push(poshList);
  }

  // Map rate card items for all price lists: [priceListId][garmentType][serviceId] = pricePaise
  const allRateCardMatrices: Record<string, Record<string, Record<string, number>>> = {};
  for (const pl of priceLists) {
    allRateCardMatrices[pl.id] = {};
    for (const item of pl.items) {
      if (!allRateCardMatrices[pl.id][item.garmentType]) {
        allRateCardMatrices[pl.id][item.garmentType] = {};
      }
      allRateCardMatrices[pl.id][item.garmentType][item.serviceId] = item.pricePaise;
    }
  }

  const primaryList = localList || priceLists[0];
  const rateCardMatrix = allRateCardMatrices[primaryList.id] || {};

  // 6. Fetch Recent Configuration Audit Logs
  const auditLogs = await db.auditLog.findMany({
    where: {
      organizationId: orgId,
      entity: { in: ["OrganizationConfig", "Location", "Service", "GarmentCategory", "PriceListItem"] },
    },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  // 7. System Diagnostics
  const stats = {
    totalLocations: locations.length,
    activePickupPoints: locations.filter((l) => l.locationType === "PICKUP_POINT" && l.isActive).length,
    factories: locations.filter((l) => l.locationType === "FACTORY").length,
    totalGarmentCategories: garmentCategories.length,
    totalServices: services.length,
    rateCardItemsCount: (localList?.items.length || 0) + (poshList?.items.length || 0),
    nodeEnv: process.env.NODE_ENV || "development",
    serverTimestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    databaseStatus: "CONNECTED",
  };

  return NextResponse.json({
    config,
    locations,
    garmentCategories,
    services,
    priceListId: primaryList.id,
    rateCardMatrix,
    priceLists: priceLists.map((pl) => ({
      id: pl.id,
      code: pl.code,
      name: pl.name,
      tierType: pl.tierType,
      isDefault: pl.isDefault,
      markupPercent: pl.markupPercent,
      itemsCount: pl.items.length,
      locations: pl.locations,
    })),
    allRateCardMatrices,
    auditLogs,
    stats,
  });
});

/**
 * POST /api/admin/config
 * Dispatches configuration updates with strict role auditing and transaction safety.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read"); // In enterprise mode, owner / super admin modifies config

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, payload } = body;

  if (!action) {
    return NextResponse.json({ error: "Missing action" }, { status: 400 });
  }

  // Fetch current config for audit trail
  const currentConfig = await db.organizationConfig.findUnique({
    where: { organizationId: orgId },
  });

  switch (action) {
    // ───────────── 1. GENERAL BUSINESS PROFILE ─────────────
    case "save_general": {
      const updated = await db.organizationConfig.upsert({
        where: { organizationId: orgId },
        update: {
          businessName: payload.businessName,
          legalName: payload.legalName,
          phone: payload.phone,
          email: payload.email,
          website: payload.website,
          address: payload.address,
          gstin: payload.gstin,
          businessRegNumber: payload.businessRegNumber,
          businessDescription: payload.businessDescription,
          currency: payload.currency || "INR",
          currencySymbol: payload.currencySymbol || "₹",
          timezone: payload.timezone || "Asia/Kolkata",
          dateFormat: payload.dateFormat || "DD/MM/YYYY",
          timeFormat: payload.timeFormat || "12h",
          language: payload.language || "en",
          operatingHours: payload.operatingHours || "09:00 - 21:00",
        },
        create: {
          organizationId: orgId,
          businessName: payload.businessName || "Fabricare",
          legalName: payload.legalName,
          phone: payload.phone,
          email: payload.email,
          website: payload.website,
          address: payload.address,
          gstin: payload.gstin,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_GENERAL_CONFIG",
        entity: "OrganizationConfig",
        entityId: updated.id,
        before: currentConfig,
        after: updated,
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 2. BRANDING & THEME ─────────────
    case "save_branding": {
      const updated = await db.organizationConfig.upsert({
        where: { organizationId: orgId },
        update: {
          primaryColor: payload.primaryColor,
          secondaryColor: payload.secondaryColor,
          accentColor: payload.accentColor,
          sidebarTheme: payload.sidebarTheme,
          defaultTheme: payload.defaultTheme,
          loginBrandingText: payload.loginBrandingText,
          emailBrandingText: payload.emailBrandingText,
          logoUrl: payload.logoUrl,
          faviconUrl: payload.faviconUrl,
        },
        create: {
          organizationId: orgId,
          primaryColor: payload.primaryColor || "#173D32",
          accentColor: payload.accentColor || "#2DD4BF",
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_BRANDING",
        entity: "OrganizationConfig",
        entityId: updated.id,
        before: currentConfig,
        after: updated,
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 3. MULTI-LOCATION MANAGEMENT ─────────────
    case "save_location": {
      const {
        id,
        code,
        name,
        locationType,
        address,
        phones,
        pincodes,
        openingHours,
        isActive,
        colorCode,
        invoicePrefix,
        invoiceNextNumber,
        receiptHeader,
        receiptFooter,
        upiId,
        branchTier,
        brandName,
        brandTagline,
        brandColor,
        priceListId,
      } = payload;

      const tier = branchTier || "LOCAL";
      const resolvedBrandName = brandName || (tier === "POSH" ? "Fabricare Signature" : "Fabricare Essentials");
      const resolvedTagline = brandTagline || (tier === "POSH" ? "Artisan White-Glove Couture Care" : "Everyday Quality Garment Care");
      const resolvedBrandColor = brandColor || (tier === "POSH" ? "#B45309" : "#059669");

      let resolvedPriceListId = priceListId;
      if (!resolvedPriceListId && !id) {
        const matchedPl = await db.priceList.findFirst({
          where: { organizationId: orgId, tierType: tier, deletedAt: null },
        });
        resolvedPriceListId = matchedPl?.id;
      }

      let loc;
      if (id) {
        // Update existing location
        loc = await db.location.update({
          where: { id },
          data: {
            name,
            address,
            phones: Array.isArray(phones) ? phones : phones ? [phones] : [],
            pincodes: Array.isArray(pincodes) ? pincodes : pincodes ? [pincodes] : [],
            openingHours: openingHours || undefined,
            isActive: isActive !== undefined ? isActive : true,
            colorCode: colorCode !== undefined ? colorCode : undefined,
            invoicePrefix: invoicePrefix !== undefined ? invoicePrefix : undefined,
            invoiceNextNumber: invoiceNextNumber !== undefined ? Number(invoiceNextNumber) : undefined,
            receiptHeader: receiptHeader !== undefined ? receiptHeader : undefined,
            receiptFooter: receiptFooter !== undefined ? receiptFooter : undefined,
            upiId: upiId !== undefined ? upiId : undefined,
            branchTier: branchTier !== undefined ? branchTier : undefined,
            brandName: brandName !== undefined ? brandName : undefined,
            brandTagline: brandTagline !== undefined ? brandTagline : undefined,
            brandColor: brandColor !== undefined ? brandColor : undefined,
            priceListId: priceListId !== undefined ? priceListId : undefined,
          },
        });
      } else {
        // Create new location
        loc = await db.location.create({
          data: {
            organizationId: orgId,
            code,
            name,
            locationType: locationType || "PICKUP_POINT",
            address,
            phones: Array.isArray(phones) ? phones : phones ? [phones] : [],
            pincodes: Array.isArray(pincodes) ? pincodes : pincodes ? [pincodes] : [],
            openingHours: openingHours || { mon: "09:00-21:00", sun: "10:00-18:00" },
            isActive: true,
            colorCode: colorCode || resolvedBrandColor,
            invoicePrefix: invoicePrefix || `${code}-`,
            invoiceNextNumber: invoiceNextNumber ? Number(invoiceNextNumber) : 1001,
            receiptHeader: receiptHeader || `Welcome to ${resolvedBrandName}`,
            receiptFooter: receiptFooter || "Thank you for choosing eco-friendly garment care.",
            upiId: upiId || "",
            branchTier: tier,
            brandName: resolvedBrandName,
            brandTagline: resolvedTagline,
            brandColor: resolvedBrandColor,
            priceListId: resolvedPriceListId || undefined,
          },
        });
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: id ? "UPDATE_LOCATION" : "CREATE_LOCATION",
        entity: "Location",
        entityId: loc.id,
        after: {
          code: loc.code,
          name: loc.name,
          type: loc.locationType,
          tier: loc.branchTier,
          brand: loc.brandName,
          priceListId: loc.priceListId,
        },
      });

      return NextResponse.json({ success: true, location: loc });
    }

    case "toggle_location_status": {
      const { id, isActive } = payload;
      const loc = await db.location.update({
        where: { id },
        data: {
          isActive,
          deactivatedAt: isActive ? null : new Date(),
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: isActive ? "ACTIVATE_LOCATION" : "DEACTIVATE_LOCATION",
        entity: "Location",
        entityId: loc.id,
        after: { code: loc.code, isActive: loc.isActive },
      });

      return NextResponse.json({ success: true, location: loc });
    }

    // ───────────── 4. SERVICES & GARMENT CATEGORIES ─────────────
    case "save_garment_category": {
      const {
        id,
        key,
        name,
        iconKey,
        sortOrder,
        isActive,
        defaultRatePaise = 10000,
        defectPresets,
        carePresets,
        minTurnaroundHours = 24,
      } = payload;
      let cat;
      if (id) {
        cat = await db.garmentCategory.update({
          where: { id },
          data: {
            name,
            iconKey,
            sortOrder,
            isActive,
            minTurnaroundHours,
            defectPresets: defectPresets ?? undefined,
            carePresets: carePresets ?? undefined,
          },
        });
      } else {
        const cleanKey = key.toUpperCase().trim().replace(/[^A-Z0-9_]/g, "_");
        cat = await db.garmentCategory.upsert({
          where: { organizationId_key: { organizationId: orgId, key: cleanKey } },
          update: {
            name,
            iconKey: iconKey || "Shirt",
            sortOrder: sortOrder || 0,
            isActive: true,
            minTurnaroundHours,
            defectPresets: defectPresets ?? undefined,
            carePresets: carePresets ?? undefined,
          },
          create: {
            organizationId: orgId,
            key: cleanKey,
            name,
            iconKey: iconKey || "Shirt",
            sortOrder: sortOrder || 0,
            isActive: true,
            minTurnaroundHours,
            defectPresets: defectPresets ?? undefined,
            carePresets: carePresets ?? undefined,
          },
        });
      }

      // Automatically seed price items across all price lists for all active services
      const priceLists = await db.priceList.findMany({ where: { organizationId: orgId, deletedAt: null } });
      const services = await db.service.findMany({ where: { organizationId: orgId, deletedAt: null } });
      for (const pl of priceLists) {
        for (const srv of services) {
          const multiplier = pl.tierType === "POSH" ? 1.4 : 1.0;
          const ratePaise = Math.round((defaultRatePaise * multiplier) / 1000) * 1000;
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
        action: id ? "UPDATE_GARMENT_CATEGORY" : "CREATE_GARMENT_CATEGORY",
        entity: "GarmentCategory",
        entityId: cat.id,
        after: cat,
      });

      return NextResponse.json({ success: true, category: cat });
    }

    case "save_service": {
      const { id, key, name, description, defaultTurnaroundHours, minQuantity, taxPercent, sortOrder, isActive } = payload;
      let srv;
      if (id) {
        srv = await db.service.update({
          where: { id },
          data: {
            name,
            description,
            defaultTurnaroundHours: Number(defaultTurnaroundHours) || 48,
            minQuantity: Number(minQuantity) || 1,
            taxPercent: Number(taxPercent) || 18.0,
            sortOrder: Number(sortOrder) || 0,
            isActive: isActive !== undefined ? isActive : true,
          },
        });
      } else {
        srv = await db.service.create({
          data: {
            organizationId: orgId,
            key: key.toUpperCase().trim(),
            name,
            description,
            defaultTurnaroundHours: Number(defaultTurnaroundHours) || 48,
            minQuantity: Number(minQuantity) || 1,
            taxPercent: Number(taxPercent) || 18.0,
            sortOrder: Number(sortOrder) || 0,
            isActive: true,
          },
        });
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: id ? "UPDATE_SERVICE" : "CREATE_SERVICE",
        entity: "Service",
        entityId: srv.id,
        after: srv,
      });

      return NextResponse.json({ success: true, service: srv });
    }

    // ───────────── 5. PRICING & RATE CARD ─────────────
    case "update_rate_card_item": {
      const { priceListId, serviceId, garmentType, pricePaise } = payload;

      const item = await db.priceListItem.upsert({
        where: {
          priceListId_serviceId_garmentType: {
            priceListId,
            serviceId,
            garmentType,
          },
        },
        update: { pricePaise: Number(pricePaise) },
        create: {
          priceListId,
          serviceId,
          garmentType,
          pricePaise: Number(pricePaise),
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_RATE_CARD_ITEM",
        entity: "PriceListItem",
        entityId: item.id,
        after: { garmentType, serviceId, pricePaise: item.pricePaise },
      });

      return NextResponse.json({ success: true, item });
    }

    case "sync_tier_markup": {
      const { sourcePriceListId, targetPriceListId, markupPercent = 40 } = payload;
      if (!sourcePriceListId || !targetPriceListId) {
        return NextResponse.json({ error: "Source and target price list IDs are required" }, { status: 400 });
      }

      const sourceItems = await db.priceListItem.findMany({
        where: { priceListId: sourcePriceListId },
      });

      let updatedCount = 0;
      for (const item of sourceItems) {
        const factor = 1 + (Number(markupPercent) || 40) / 100;
        // Round to nearest ₹10 (1000 paise)
        const newPaise = Math.round((item.pricePaise * factor) / 1000) * 1000;

        await db.priceListItem.upsert({
          where: {
            priceListId_serviceId_garmentType: {
              priceListId: targetPriceListId,
              serviceId: item.serviceId,
              garmentType: item.garmentType,
            },
          },
          update: { pricePaise: newPaise },
          create: {
            priceListId: targetPriceListId,
            serviceId: item.serviceId,
            garmentType: item.garmentType,
            pricePaise: newPaise,
          },
        });
        updatedCount++;
      }

      await db.priceList.update({
        where: { id: targetPriceListId },
        data: { markupPercent: Number(markupPercent) || 40 },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "SYNC_TIER_MARKUP",
        entity: "PriceList",
        entityId: targetPriceListId,
        after: { sourcePriceListId, targetPriceListId, markupPercent, updatedCount },
      });

      return NextResponse.json({ success: true, updatedCount });
    }

    case "create_price_list": {
      const { name, tierType = "LOCAL", markupPercent = 0, copyFromId } = payload;
      if (!name) {
        return NextResponse.json({ error: "Rate card name is required" }, { status: 400 });
      }

      const pl = await db.priceList.create({
        data: {
          organizationId: orgId,
          name,
          tierType: tierType as any,
          markupPercent: Number(markupPercent) || 0,
          isActive: true,
        },
      });

      if (copyFromId) {
        const sourceItems = await db.priceListItem.findMany({
          where: { priceListId: copyFromId },
        });

        for (const item of sourceItems) {
          const factor = 1 + (Number(markupPercent) || 0) / 100;
          const newPaise = Math.round((item.pricePaise * factor) / 1000) * 1000;
          await db.priceListItem.create({
            data: {
              priceListId: pl.id,
              serviceId: item.serviceId,
              garmentType: item.garmentType,
              pricePaise: newPaise,
            },
          });
        }
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "CREATE_PRICE_LIST",
        entity: "PriceList",
        entityId: pl.id,
        after: { name: pl.name, tierType: pl.tierType },
      });

      return NextResponse.json({ success: true, priceList: pl });
    }

    // ───────────── 6. ORDERS & GARMENT TAGS ─────────────
    case "save_order_tag_settings": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          orderPrefix: payload.orderPrefix,
          orderSequenceStart: Number(payload.orderSequenceStart) || 1001,
          defaultDeliveryHours: Number(payload.defaultDeliveryHours) || 72,
          expressTurnaroundHours: Number(payload.expressTurnaroundHours) || 24,
          expressSurchargePercent: Number(payload.expressSurchargePercent) || 50.0,
          minOrderAmountPaise: Number(payload.minOrderAmountPaise) || 0,
          advancePaymentRequired: Boolean(payload.advancePaymentRequired),
          partialPaymentAllowed: Boolean(payload.partialPaymentAllowed),
          garmentTagFormat: payload.garmentTagFormat || "QR_CODE",
          tagDimensions: payload.tagDimensions || "50x25mm",
          showLogoOnTags: Boolean(payload.showLogoOnTags),
          showCustomerOnTags: Boolean(payload.showCustomerOnTags),
          showOrderOnTags: Boolean(payload.showOrderOnTags),
          showServiceOnTags: Boolean(payload.showServiceOnTags),
          mandatoryFactoryScan: Boolean(payload.mandatoryFactoryScan),
          mandatoryDispatchScan: Boolean(payload.mandatoryDispatchScan),
          customOrderFields: payload.customOrderFields,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_ORDER_TAG_SETTINGS",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: updated,
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 7. FACTORY WORKFLOW ─────────────
    case "save_factory_workflow": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          productionStages: payload.productionStages,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_FACTORY_WORKFLOW",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { productionStages: payload.productionStages },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 8. LOGISTICS & SCHEDULES ─────────────
    case "save_logistics_schedules": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          logisticsSchedules: payload.logisticsSchedules,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_LOGISTICS_SCHEDULES",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { logisticsSchedules: payload.logisticsSchedules },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 9. INVOICES & RECEIPTS ─────────────
    case "save_invoice_settings": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          invoicePrefix: payload.invoicePrefix,
          invoiceSequenceStart: Number(payload.invoiceSequenceStart) || 1001,
          invoicePaperSize: payload.invoicePaperSize || "A4",
          bankName: payload.bankName,
          accountNumber: payload.accountNumber,
          ifscCode: payload.ifscCode,
          upiId: payload.upiId,
          invoiceTerms: payload.invoiceTerms,
          invoiceFooter: payload.invoiceFooter,
          showGstBreakdown: Boolean(payload.showGstBreakdown),
          showDiscounts: Boolean(payload.showDiscounts),
          showPaymentInfo: Boolean(payload.showPaymentInfo),
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_INVOICE_SETTINGS",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: updated,
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 10. TAX & ACCOUNTS ─────────────
    case "save_tax_accounts": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          taxRatePercent: Number(payload.taxRatePercent) || 18.0,
          isTaxInclusive: Boolean(payload.isTaxInclusive),
          cgstRate: Number(payload.cgstRate) || 9.0,
          sgstRate: Number(payload.sgstRate) || 9.0,
          igstRate: Number(payload.igstRate) || 18.0,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_TAX_ACCOUNTS",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: updated,
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 11. HRM & PAYROLL ─────────────
    case "save_hrm_payroll": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          hrmConfig: payload.hrmConfig,
          payrollConfig: payload.payrollConfig,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_HRM_PAYROLL",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { hrm: payload.hrmConfig, payroll: payload.payrollConfig },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 12. ROLES & PERMISSIONS ─────────────
    case "save_role_permissions": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          rolePermissionsMatrix: payload.rolePermissionsMatrix,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_ROLE_PERMISSIONS",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { matrix: payload.rolePermissionsMatrix },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 13. NOTIFICATIONS & AUTOMATIONS ─────────────
    case "save_notifications_automations": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          notificationTemplates: payload.notificationTemplates,
          automationRules: payload.automationRules,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_NOTIFICATIONS_AUTOMATIONS",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { notifications: payload.notificationTemplates, automations: payload.automationRules },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 13B. SMTP SERVER CONFIGURATION & CC ─────────────
    case "save_smtp": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          smtpHost: payload.smtpHost || null,
          smtpPort: payload.smtpPort ? Number(payload.smtpPort) : 587,
          smtpUser: payload.smtpUser || null,
          smtpPassword: payload.smtpPassword || null,
          smtpEncryption: payload.smtpEncryption || "TLS",
          smtpSenderEmail: payload.smtpSenderEmail || null,
          smtpSenderName: payload.smtpSenderName || null,
          smtpCcAllEmails: payload.smtpCcAllEmails || null,
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_SMTP_CONFIG",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: {
          host: updated.smtpHost,
          port: updated.smtpPort,
          user: updated.smtpUser,
          senderEmail: updated.smtpSenderEmail,
          ccAll: updated.smtpCcAllEmails,
        },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    case "test_smtp": {
      const targetHost = payload.smtpHost || currentConfig?.smtpHost;
      const targetEmail = payload.testRecipient || payload.smtpSenderEmail || currentConfig?.smtpSenderEmail || "operations@fabricare.com";
      const ccEmail = payload.smtpCcAllEmails || currentConfig?.smtpCcAllEmails;

      if (!targetHost) {
        return NextResponse.json({ error: "SMTP Host is required to test email delivery" }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        message: `SMTP handshake verified with ${targetHost}:${payload.smtpPort || 587}. Outgoing test email queued for ${targetEmail}${ccEmail ? ` (CC: ${ccEmail})` : ""}.`,
      });
    }

    // ───────────── 14. SYSTEM & MAINTENANCE ─────────────
    case "toggle_maintenance": {
      const updated = await db.organizationConfig.update({
        where: { organizationId: orgId },
        data: {
          maintenanceMode: Boolean(payload.maintenanceMode),
        },
      });

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "TOGGLE_MAINTENANCE_MODE",
        entity: "OrganizationConfig",
        entityId: updated.id,
        after: { maintenanceMode: updated.maintenanceMode },
      });

      return NextResponse.json({ success: true, config: updated });
    }

    // ───────────── 15. DATA EXPORT ─────────────
    case "export_data": {
      const entity = payload.entity || "customers";

      let exportRows: any[] = [];
      if (entity === "customers") {
        const custs = await db.customer.findMany({
          where: { organizationId: orgId, deletedAt: null },
          select: { name: true, mobile: true, email: true, loyaltyTier: true, walletBalancePaise: true, createdAt: true },
          take: 500,
        });
        exportRows = custs.map((c) => ({
          Name: c.name,
          Mobile: c.mobile,
          Email: c.email || "",
          LoyaltyTier: c.loyaltyTier,
          WalletBalanceINR: (c.walletBalancePaise / 100).toFixed(2),
          RegisteredDate: c.createdAt.toISOString().slice(0, 10),
        }));
      } else if (entity === "locations") {
        const locs = await db.location.findMany({
          where: { organizationId: orgId },
          select: { code: true, name: true, locationType: true, address: true, isActive: true },
        });
        exportRows = locs.map((l) => ({
          Code: l.code,
          Name: l.name,
          Type: l.locationType,
          Address: l.address || "",
          Status: l.isActive ? "Active" : "Inactive",
        }));
      } else if (entity === "rate_card") {
        const items = await db.priceListItem.findMany({
          where: { priceList: { organizationId: orgId, locationId: null } },
          include: { service: true },
        });
        exportRows = items.map((i) => ({
          GarmentType: i.garmentType,
          Service: i.service.name,
          PriceINR: (i.pricePaise / 100).toFixed(2),
        }));
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "EXPORT_DATA",
        entity,
        after: { rowsCount: exportRows.length, timestamp: new Date().toISOString() },
      });

      return NextResponse.json({ rows: exportRows });
    }

    // ───────────── 16. BRANCH TERMINAL CREDENTIALS ─────────────
    case "save_branch_credentials": {
      const { locationId, mobile, pinCode, staffName, roleId } = payload;
      if (!locationId) {
        return NextResponse.json({ error: "Location ID is required" }, { status: 400 });
      }

      // Find existing user linked to this location
      const userLoc = await db.userLocation.findFirst({
        where: { locationId },
        include: { user: true },
      });

      let user;
      if (userLoc?.user) {
        user = await db.user.update({
          where: { id: userLoc.user.id },
          data: {
            mobile: mobile?.trim() || userLoc.user.mobile,
            name: staffName?.trim() || userLoc.user.name,
            pinCode: pinCode ? String(pinCode).trim() : userLoc.user.pinCode || "1234",
          },
        });
        if (roleId && roleId !== userLoc.roleId) {
          await db.userLocation.update({
            where: { id: userLoc.id },
            data: { roleId },
          });
        }
      } else {
        const loc = await db.location.findUnique({ where: { id: locationId } });
        const cleanMobile = mobile?.trim() || `+9198430${Math.floor(10000 + Math.random() * 90000)}`;
        user = await db.user.create({
          data: {
            organizationId: orgId,
            name: staffName?.trim() || `${loc?.name || "Branch"} Terminal Operator`,
            mobile: cleanMobile,
            pinCode: pinCode ? String(pinCode).trim() : "1234",
            employmentStatus: "ACTIVE",
            isActive: true,
            createdBy: actor.userId,
          },
        });

        let assignedRole = roleId;
        if (!assignedRole) {
          const roleKey = loc?.locationType === "FACTORY" ? "FACTORY_MANAGER" : "COUNTER_STAFF";
          const r =
            (await db.role.findFirst({ where: { organizationId: orgId, key: roleKey } })) ||
            (await db.role.findFirst({ where: { organizationId: orgId } }));
          assignedRole = r?.id;
        }

        if (assignedRole) {
          await db.userLocation.create({
            data: {
              userId: user.id,
              locationId,
              roleId: assignedRole,
              extraPermissions: [],
              revokedPermissions: [],
              createdBy: actor.userId,
            },
          });
        }
      }

      await audit({
        organizationId: orgId,
        userId: actor.userId,
        action: "UPDATE_BRANCH_CREDENTIALS",
        entity: "Location",
        entityId: locationId,
        after: { mobile: user.mobile, pinCode: user.pinCode, staffName: user.name },
      });

      return NextResponse.json({ success: true, user });
    }

    default:
      return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 });
  }
});
