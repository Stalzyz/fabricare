import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Fabricare Configuration Centre...");

  const org = await prisma.organization.findFirst();
  if (!org) {
    throw new Error("No organization found. Run primary seed first.");
  }
  const orgId = org.id;

  // 1. Seed or Upsert OrganizationConfig
  const config = await prisma.organizationConfig.upsert({
    where: { organizationId: orgId },
    update: {},
    create: {
      organizationId: orgId,
      businessName: "Grekam Premium Dry Cleaners",
      legalName: "Grekam Cleaners & Textile Care Pvt Ltd",
      logoUrl: "/brand/grekam-logo.svg",
      faviconUrl: "/brand/favicon.ico",
      phone: "+91 98422 12345",
      email: "care@grekam.in",
      website: "https://grekam.in",
      address: "104, Avinashi Road, Civil Aerodrome Post, Coimbatore, Tamil Nadu 641014",
      gstin: "33AAAAA0000A1Z5",
      businessRegNumber: "U74999TZ2024PTC034123",
      businessDescription: "Coimbatore premier eco-friendly dry cleaning and artisanal textile restoration service with centralized automated processing plant.",
      currency: "INR",
      currencySymbol: "₹",
      timezone: "Asia/Kolkata",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12h",
      language: "en",
      operatingHours: "08:30 - 21:00",
      primaryColor: "#173D32", // Forest green primary accent
      secondaryColor: "#245648",
      accentColor: "#2DD4BF",
      sidebarTheme: "default",
      defaultTheme: "light",
      loginBrandingText: "Welcome to Grekam Textile Care Cloud Platform",
      emailBrandingText: "Handled with care at Grekam Central Laundry Plant",
      orderPrefix: "FAB",
      orderSequenceStart: 1001,
      invoicePrefix: "INV-CBE",
      invoiceSequenceStart: 1001,
      defaultDeliveryHours: 72,
      expressTurnaroundHours: 24,
      expressSurchargePercent: 50.0,
      minOrderAmountPaise: 20000, // ₹200 min order
      advancePaymentRequired: false,
      partialPaymentAllowed: true,
      taxRatePercent: 18.0,
      isTaxInclusive: false,
      cgstRate: 9.0,
      sgstRate: 9.0,
      igstRate: 18.0,
      bankName: "HDFC Bank Ltd",
      accountNumber: "50200067891234",
      ifscCode: "HDFC0000269",
      upiId: "grekamtextiles@hdfcbank",
      invoiceTerms: "1. All disputes subject to Coimbatore jurisdiction.\n2. Goods not collected within 30 days are subject to demurrage.\n3. Maximum liability in event of unavoidable damage is limited to 10x the service charge.",
      invoiceFooter: "Thank you for trusting Grekam with your wardrobe. Eco-washed using non-toxic hydrocarbon solvents.",
      invoicePaperSize: "A4",
      showGstBreakdown: true,
      showDiscounts: true,
      showPaymentInfo: true,
      garmentTagFormat: "QR_CODE",
      tagDimensions: "50x25mm",
      showLogoOnTags: true,
      showCustomerOnTags: true,
      showOrderOnTags: true,
      showServiceOnTags: true,
      mandatoryFactoryScan: true,
      mandatoryDispatchScan: true,
      maintenanceMode: false,
      customOrderFields: [
        { key: "fabric_type", label: "Fabric Type", type: "SELECT", options: ["Cotton", "Silk", "Raw Linen", "Wool / Cashmere", "Velvet", "Synthetics / Poly"], isRequired: true },
        { key: "designer_brand", label: "Designer / Brand", type: "TEXT", isRequired: false },
        { key: "stain_notes", label: "Stain Spotting Details", type: "TEXT", isRequired: false },
        { key: "special_handling", label: "Special Handling Instruction", type: "SELECT", options: ["None", "Gentle Hydro-wash Only", "Do Not Tumbler Dry", "Soft Starch Only", "Hang Only - No Folding"], isRequired: false },
      ],
      productionStages: [
        { id: "stg-1", order: 1, key: "RECEIVED", name: "Intake & Bag Triage", department: "Inward", turnaroundMins: 30, mandatoryQc: false, isActive: true },
        { id: "stg-2", order: 2, key: "SORTING", name: "Color & Fiber Sorting", department: "Sorting", turnaroundMins: 45, mandatoryQc: false, isActive: true },
        { id: "stg-3", order: 3, key: "CLEANING", name: "Hydrocarbon Dry Clean / Wash", department: "Washing", turnaroundMins: 120, mandatoryQc: false, isActive: true },
        { id: "stg-4", order: 4, key: "DRYING", name: "Moisture Extraction & Tumbler Drying", department: "Washing", turnaroundMins: 60, mandatoryQc: false, isActive: true },
        { id: "stg-5", order: 5, key: "IRONING", name: "Steam Finishing & Form Pressing", department: "Pressing", turnaroundMins: 45, mandatoryQc: false, isActive: true },
        { id: "stg-6", order: 6, key: "FINISHING", name: "Spotting & Final Brush Up", department: "Finishing", turnaroundMins: 30, mandatoryQc: false, isActive: true },
        { id: "stg-7", order: 7, key: "QUALITY_CHECK", name: "Laser / Optical Quality Audit", department: "QC", turnaroundMins: 20, mandatoryQc: true, isActive: true },
        { id: "stg-8", order: 8, key: "PACKING", name: "Breathable Bagging & Hanger Mount", department: "Packing", turnaroundMins: 20, mandatoryQc: false, isActive: true },
        { id: "stg-9", order: 9, key: "READY_DISPATCH", name: "Staged for Branch Van Dispatch", department: "Logistics", turnaroundMins: 15, mandatoryQc: false, isActive: true },
      ],
      logisticsSchedules: [
        { locationCode: "PP-CBE-01", name: "R.S. Puram Store", morningCutoff: "11:30", eveningCutoff: "18:00", assignedVan: "TN-37-BY-8001", qrMandatory: true },
        { locationCode: "PP-CBE-02", name: "Race Course Hub", morningCutoff: "12:00", eveningCutoff: "18:30", assignedVan: "TN-37-BY-8001", qrMandatory: true },
        { locationCode: "PP-CBE-03", name: "Gandhipuram Branch", morningCutoff: "10:30", eveningCutoff: "17:30", assignedVan: "TN-38-BZ-4102", qrMandatory: true },
        { locationCode: "PP-CBE-04", name: "Saibaba Colony Dropoff", morningCutoff: "11:00", eveningCutoff: "17:00", assignedVan: "TN-38-BZ-4102", qrMandatory: true },
        { locationCode: "PP-CBE-05", name: "Peelamedu Express", morningCutoff: "12:30", eveningCutoff: "19:00", assignedVan: "TN-38-BZ-4102", qrMandatory: true },
      ],
      hrmConfig: {
        departments: ["Counter Sales", "Plant Washing", "Pressing & Steam", "Logistics Fleet", "Quality Assurance", "Finance & Accounts", "Plant Leadership"],
        designations: ["Store Cashier", "Store Manager", "Washing Specialist", "Finisher", "Van Driver", "QC Inspector", "Accountant", "Plant GM"],
        shifts: [
          { name: "Morning Plant Shift", start: "07:30", end: "16:00", graceMins: 15 },
          { name: "Store General Shift", start: "09:30", end: "19:00", graceMins: 15 },
          { name: "Evening Dispatch Shift", start: "14:00", end: "22:00", graceMins: 15 },
        ],
        weeklyOffs: ["Sunday"],
        leaveTypes: ["Casual Leave (12/yr)", "Sick Leave (8/yr)", "Earned Privilege Leave (15/yr)"],
      },
      payrollConfig: {
        salaryComponents: [
          { name: "Basic Salary", type: "EARNING", isTaxable: true, defaultPercentageOfGross: 50 },
          { name: "House Rent Allowance (HRA)", type: "EARNING", isTaxable: true, defaultPercentageOfGross: 25 },
          { name: "Conveyance & Fuel Allowance", type: "EARNING", isTaxable: false, fixedPaise: 250000 },
          { name: "Washing & Hazard Allowance", type: "EARNING", isTaxable: false, fixedPaise: 150000 },
          { name: "Employee Provident Fund (EPF)", type: "DEDUCTION", isTaxable: false, percentage: 12.0 },
          { name: "Employee State Insurance (ESI)", type: "DEDUCTION", isTaxable: false, percentage: 0.75 },
        ],
        payrollCycleDay: 1, // 1st of every month
        salaryPayoutDay: 5,
      },
      rolePermissionsMatrix: {
        SUPER_ADMIN: { viewAllLocations: true, createOrders: true, updateGarments: true, manageStaff: true, managePayroll: true, manageInvoices: true, viewFinance: true, manageSettings: true, exportData: true },
        LOCATION_MANAGER: { viewAllLocations: false, createOrders: true, updateGarments: true, manageStaff: true, managePayroll: false, manageInvoices: true, viewFinance: true, manageSettings: false, exportData: true },
        FACTORY_MANAGER: { viewAllLocations: true, createOrders: false, updateGarments: true, manageStaff: true, managePayroll: false, manageInvoices: false, viewFinance: false, manageSettings: false, exportData: false },
        COUNTER_CASHIER: { viewAllLocations: false, createOrders: true, updateGarments: false, manageStaff: false, managePayroll: false, manageInvoices: true, viewFinance: false, manageSettings: false, exportData: false },
        LOGISTICS_DRIVER: { viewAllLocations: false, createOrders: false, updateGarments: true, manageStaff: false, managePayroll: false, manageInvoices: false, viewFinance: false, manageSettings: false, exportData: false },
        ACCOUNTANT: { viewAllLocations: true, createOrders: false, updateGarments: false, manageStaff: false, managePayroll: true, manageInvoices: true, viewFinance: true, manageSettings: false, exportData: true },
      },
      notificationTemplates: [
        {
          trigger: "ORDER_CREATED",
          channel: "WHATSAPP",
          template: "Hello {{customer_name}}, thank you for choosing Grekam! Your order #{{order_number}} with {{item_count}} garments has been booked at {{pickup_point}}. Promised delivery date: {{delivery_date}}. Track your order at https://grekam.in/track/{{order_number}}",
          isActive: true,
        },
        {
          trigger: "FACTORY_RECEIVED",
          channel: "IN_APP",
          template: "Order #{{order_number}} garments successfully scanned and checked-in at Central Laundry Factory.",
          isActive: true,
        },
        {
          trigger: "READY_FOR_COLLECTION",
          channel: "WHATSAPP",
          template: "Great news {{customer_name}}! Your garments for Order #{{order_number}} are fresh, pressed and ready for collection at {{pickup_point}}. Payable amount: {{amount}}. See you soon!",
          isActive: true,
        },
        {
          trigger: "QC_FAILED",
          channel: "IN_APP",
          template: "Quality alert: Garment #{{garment_tag}} failed final audit. Re-routed to Spotting stage for complimentary rework.",
          isActive: true,
        },
      ],
      automationRules: [
        { id: "auto-1", name: "Instant WhatsApp on Ready for Pickup", trigger: "ORDER_STATUS_READY_AT_PICKUP", condition: "payment_status == 'PAID' || payment_status == 'PARTIAL'", action: "SEND_WHATSAPP_NOTIFICATION", isActive: true },
        { id: "auto-2", name: "Complimentary Rework on QC Failure", trigger: "QC_REJECTED", condition: "claim_severity >= 1", action: "CREATE_FACTORY_REWORK_TASK", isActive: true },
        { id: "auto-3", name: "Delayed Order Escalation", trigger: "ORDER_PAST_PROMISED_DATE", condition: "hours_overdue > 6", action: "NOTIFY_BRANCH_AND_PLANT_MANAGERS", isActive: true },
        { id: "auto-4", name: "High Cash Drawer Variance Lock", trigger: "CASH_DRAWER_BLIND_TALLY", condition: "abs(variance_paise) > 50000", action: "REQUIRE_SUPER_ADMIN_SIGN_OFF", isActive: true },
      ],
      dashboardPreferences: {
        visibleWidgets: ["TOTAL_ORDERS", "TODAYS_ORDERS", "IN_PROCESSING", "READY_COLLECTION", "REVENUE_TODAY", "BRANCH_PERFORMANCE", "FACTORY_PIPELINE", "ATTENDANCE_SUMMARY"],
        defaultDateRange: "7d",
      },
    },
  });

  console.log("Upserted OrganizationConfig:", config.businessName);

  // 2. Seed Garment Categories
  const garmentCategoriesData = [
    { key: "SHIRT", name: "Shirts & Polos", iconKey: "Shirt", sortOrder: 1 },
    { key: "TROUSER", name: "Trousers & Chinos", iconKey: "Trouser", sortOrder: 2 },
    { key: "JEANS", name: "Denim & Jeans", iconKey: "Trouser", sortOrder: 3 },
    { key: "SAREE", name: "Silk Sarees & Lehengas", iconKey: "Saree", sortOrder: 4 },
    { key: "SUIT", name: "2-Pc & 3-Pc Suits", iconKey: "Suit", sortOrder: 5 },
    { key: "BLAZER", name: "Blazers & Jackets", iconKey: "Suit", sortOrder: 6 },
    { key: "DRESS", name: "Gowns & Designer Dresses", iconKey: "Saree", sortOrder: 7 },
    { key: "CURTAIN", name: "Drapes & Curtains (Per Panel)", iconKey: "Quilt", sortOrder: 8 },
    { key: "BEDSHEET", name: "King/Queen Bedsheets", iconKey: "Quilt", sortOrder: 9 },
    { key: "BLANKET", name: "Comforters & Heavy Quilts", iconKey: "Quilt", sortOrder: 10 },
    { key: "SHOE", name: "Sneakers & Leather Shoes", iconKey: "Shoe", sortOrder: 11 },
    { key: "LEATHER", name: "Leather & Suede Jackets", iconKey: "Suit", sortOrder: 12 },
  ];

  for (const gc of garmentCategoriesData) {
    await prisma.garmentCategory.upsert({
      where: { organizationId_key: { organizationId: orgId, key: gc.key } },
      update: { name: gc.name, iconKey: gc.iconKey, sortOrder: gc.sortOrder, isActive: true },
      create: { organizationId: orgId, key: gc.key, name: gc.name, iconKey: gc.iconKey, sortOrder: gc.sortOrder, isActive: true },
    });
  }
  console.log("Seeded Garment Categories:", garmentCategoriesData.length);

  // 3. Upsert Rich Services
  const servicesData = [
    { key: "DRY_CLEAN", name: "Dry Cleaning", description: "Hydrocarbon eco-solvent wash for delicate fabrics, suits, silks and woolens.", turnaroundHours: 48, minQty: 1, tax: 18.0, sortOrder: 1 },
    { key: "STEAM_PRESS", name: "Steam Ironing", description: "High-pressure industrial form finishing with zero shine marks.", turnaroundHours: 24, minQty: 1, tax: 18.0, sortOrder: 2 },
    { key: "WASH_IRON", name: "Wash & Iron", description: "Automated gentle detergent wash followed by steam crisp ironing.", turnaroundHours: 48, minQty: 2, tax: 18.0, sortOrder: 3 },
    { key: "WASH_FOLD", name: "Wash & Fold", description: "Daily wear tumble wash and neat folding packaging.", turnaroundHours: 48, minQty: 3, tax: 18.0, sortOrder: 4 },
    { key: "PREMIUM_LAUNDRY", name: "Premium Laundry", description: "Individual garment cycle with enzyme stain spotting and conditioning.", turnaroundHours: 72, minQty: 1, tax: 18.0, sortOrder: 5 },
    { key: "STAIN_REMOVAL", name: "Spotting & Stain Removal", description: "Specialized protein, tannin, and chemical stain treatment without fabric damage.", turnaroundHours: 24, minQty: 1, tax: 18.0, sortOrder: 6 },
    { key: "SHOE_CLEANING", name: "Artisanal Shoe Restoration", description: "Deep ultrasonic cleaning, sole whitening, and deodorization for sneakers & formals.", turnaroundHours: 72, minQty: 1, tax: 18.0, sortOrder: 7 },
    { key: "LEATHER_CARE", name: "Leather & Suede Conditioning", description: "Solvent conditioning, natural wax feeding, and protective water-repellent coating.", turnaroundHours: 96, minQty: 1, tax: 18.0, sortOrder: 8 },
    { key: "ALTERATIONS", name: "Tailoring & Minor Alterations", description: "Hemming, button replacement, zip repair, and waist adjustment.", turnaroundHours: 48, minQty: 1, tax: 18.0, sortOrder: 9 },
    { key: "EXPRESS_6H", name: "Emergency 6-Hour Express", description: "Priority production bypass with dedicated van dispatch.", turnaroundHours: 6, minQty: 1, tax: 18.0, sortOrder: 10 },
  ];

  for (const s of servicesData) {
    await prisma.service.upsert({
      where: { organizationId_key: { organizationId: orgId, key: s.key } },
      update: {
        name: s.name,
        description: s.description,
        defaultTurnaroundHours: s.turnaroundHours,
        minQuantity: s.minQty,
        taxPercent: s.tax,
        sortOrder: s.sortOrder,
        isActive: true,
      },
      create: {
        organizationId: orgId,
        key: s.key,
        name: s.name,
        description: s.description,
        defaultTurnaroundHours: s.turnaroundHours,
        minQuantity: s.minQty,
        taxPercent: s.tax,
        sortOrder: s.sortOrder,
        isActive: true,
      },
    });
  }
  console.log("Seeded Services:", servicesData.length);

  // 4. Ensure Central PriceList exists and has comprehensive Rate Card Items
  let priceList = await prisma.priceList.findFirst({
    where: { organizationId: orgId, locationId: null },
  });
  if (!priceList) {
    priceList = await prisma.priceList.create({
      data: {
        organizationId: orgId,
        name: "Standard Central Tariff",
        isActive: true,
      },
    });
  }

  // Populate Rate Card Matrix: Garments x Services
  const rateCardMatrix: Array<{ garment: string; service: string; pricePaise: number }> = [
    // Shirt
    { garment: "SHIRT", service: "DRY_CLEAN", pricePaise: 9000 }, // ₹90
    { garment: "SHIRT", service: "STEAM_PRESS", pricePaise: 3000 }, // ₹30
    { garment: "SHIRT", service: "WASH_IRON", pricePaise: 6500 }, // ₹65
    { garment: "SHIRT", service: "WASH_FOLD", pricePaise: 4500 }, // ₹45

    // Trouser
    { garment: "TROUSER", service: "DRY_CLEAN", pricePaise: 11000 }, // ₹110
    { garment: "TROUSER", service: "STEAM_PRESS", pricePaise: 3500 }, // ₹35
    { garment: "TROUSER", service: "WASH_IRON", pricePaise: 7500 }, // ₹75

    // Jeans
    { garment: "JEANS", service: "DRY_CLEAN", pricePaise: 12000 }, // ₹120
    { garment: "JEANS", service: "STEAM_PRESS", pricePaise: 4000 }, // ₹40
    { garment: "JEANS", service: "WASH_IRON", pricePaise: 8000 }, // ₹80

    // Saree
    { garment: "SAREE", service: "DRY_CLEAN", pricePaise: 28000 }, // ₹280
    { garment: "SAREE", service: "STEAM_PRESS", pricePaise: 9000 }, // ₹90
    { garment: "SAREE", service: "PREMIUM_LAUNDRY", pricePaise: 35000 }, // ₹350

    // Suit (2-Pc)
    { garment: "SUIT", service: "DRY_CLEAN", pricePaise: 45000 }, // ₹450
    { garment: "SUIT", service: "STEAM_PRESS", pricePaise: 15000 }, // ₹150

    // Blazer
    { garment: "BLAZER", service: "DRY_CLEAN", pricePaise: 24000 }, // ₹240
    { garment: "BLAZER", service: "STEAM_PRESS", pricePaise: 8000 }, // ₹80

    // Dress / Gown
    { garment: "DRESS", service: "DRY_CLEAN", pricePaise: 32000 }, // ₹320
    { garment: "DRESS", service: "STEAM_PRESS", pricePaise: 11000 }, // ₹110

    // Blanket / Quilt
    { garment: "BLANKET", service: "DRY_CLEAN", pricePaise: 39000 }, // ₹390
    { garment: "BLANKET", service: "WASH_IRON", pricePaise: 25000 }, // ₹250

    // Bedsheet
    { garment: "BEDSHEET", service: "DRY_CLEAN", pricePaise: 18000 }, // ₹180
    { garment: "BEDSHEET", service: "WASH_IRON", pricePaise: 12000 }, // ₹120

    // Shoes
    { garment: "SHOE", service: "SHOE_CLEANING", pricePaise: 40000 }, // ₹400

    // Leather
    { garment: "LEATHER", service: "LEATHER_CARE", pricePaise: 85000 }, // ₹850
  ];

  const allServices = await prisma.service.findMany({ where: { organizationId: orgId } });
  const serviceKeyToId = Object.fromEntries(allServices.map((s) => [s.key, s.id]));

  for (const item of rateCardMatrix) {
    const serviceId = serviceKeyToId[item.service];
    if (serviceId) {
      await prisma.priceListItem.upsert({
        where: {
          priceListId_serviceId_garmentType: {
            priceListId: priceList.id,
            serviceId,
            garmentType: item.garment,
          },
        },
        update: { pricePaise: item.pricePaise },
        create: {
          priceListId: priceList.id,
          serviceId,
          garmentType: item.garment,
          pricePaise: item.pricePaise,
        },
      });
    }
  }

  console.log("Populated Rate Card Items:", rateCardMatrix.length);

  // 5. Add an initial Audit Log for Configuration Centre Initialization
  await prisma.auditLog.create({
    data: {
      organizationId: orgId,
      action: "INIT_CONFIG_CENTRE",
      entity: "OrganizationConfig",
      entityId: config.id,
      after: {
        businessName: config.businessName,
        servicesCount: servicesData.length,
        categoriesCount: garmentCategoriesData.length,
        timestamp: new Date().toISOString(),
      },
    },
  });

  console.log("Configuration Centre seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
