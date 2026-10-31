import { PrismaClient, LocationType, OrderStatus, CustodyState, ProductionStage, PaymentMethod } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const org = await db.organization.findFirstOrThrow();

  // 1. Update/Add Pickup Points with realistic store names
  const branches = [
    { code: "PP-CBE-01", name: "R.S. Puram Store", address: "DB Road, RS Puram, Coimbatore", pincodes: ["641002"] },
    { code: "PP-CBE-02", name: "Race Course Hub", address: "Race Course Road, Coimbatore", pincodes: ["641018"] },
    { code: "PP-CBE-03", name: "Gandhipuram Branch", address: "Cross Cut Road, Gandhipuram, Coimbatore", pincodes: ["641012"] },
    { code: "PP-CBE-04", name: "Saibaba Colony Dropoff", address: "NSR Road, Saibaba Colony, Coimbatore", pincodes: ["641011"] },
    { code: "PP-CBE-05", name: "Peelamedu Express", address: "Avinashi Road, Peelamedu, Coimbatore", pincodes: ["641004"] },
  ];

  for (const b of branches) {
    await db.location.upsert({
      where: { organizationId_code: { organizationId: org.id, code: b.code } },
      create: {
        organizationId: org.id,
        locationType: LocationType.PICKUP_POINT,
        code: b.code,
        name: b.name,
        address: b.address,
        pincodes: b.pincodes,
        isActive: true,
      },
      update: {
        name: b.name,
        address: b.address,
        isActive: true,
      },
    });
  }

  // 2. Seed realistic Customers
  const customerData = [
    { name: "Priya Sharma", mobile: "+919876543210", email: "priya.s@example.com" },
    { name: "Rajesh Kumar", mobile: "+919876543211", email: "rajesh.k@example.com" },
    { name: "Ananya Iyer", mobile: "+919876543212", email: "ananya.i@example.com" },
    { name: "Vikram Malhotra", mobile: "+919876543213", email: "vikram.m@example.com" },
    { name: "Sneha Patel", mobile: "+919876543214", email: "sneha.p@example.com" },
    { name: "Karthik Raman", mobile: "+919876543215", email: "karthik.r@example.com" },
    { name: "Divya Natarajan", mobile: "+919876543216", email: "divya.n@example.com" },
    { name: "Arjun Menon", mobile: "+919876543217", email: "arjun.m@example.com" },
  ];

  const customers: any[] = [];
  for (const c of customerData) {
    const cust = await db.customer.upsert({
      where: { organizationId_mobile: { organizationId: org.id, mobile: c.mobile } },
      create: { organizationId: org.id, name: c.name, mobile: c.mobile, email: c.email },
      update: { name: c.name },
    });
    customers.push(cust);
  }

  const allPickupPoints = await db.location.findMany({
    where: { organizationId: org.id, locationType: LocationType.PICKUP_POINT, isActive: true },
  });
  const factory = await db.location.findFirst({
    where: { organizationId: org.id, locationType: LocationType.FACTORY },
  });

  // 3. Clear existing demo orders to re-seed clean realistic status distribution
  await db.payment.deleteMany({});
  await db.garment.deleteMany({});
  await db.orderItem.deleteMany({});
  await db.orderStatusHistory.deleteMany({});
  await db.order.deleteMany({});

  const now = new Date();
  const todayStr = now.toISOString().slice(2, 4) + String(now.getMonth() + 1).padStart(2, "0");

  const sampleOrders = [
    {
      locIndex: 0,
      custIndex: 0,
      status: OrderStatus.RECEIVED_AT_PICKUP,
      isExpress: true,
      subtotal: 120000,
      paid: 120000,
      garments: [
        { type: "SUIT", svc: "DRY_CLEAN", color: "Navy Blue", brand: "Raymond", stage: null, custody: CustodyState.AT_PICKUP },
        { type: "SHIRT", svc: "STEAM", color: "White", brand: "Arrow", stage: null, custody: CustodyState.AT_PICKUP },
      ],
      hoursAgo: 2,
    },
    {
      locIndex: 1,
      custIndex: 1,
      status: OrderStatus.IN_COLLECTION_MANIFEST,
      isExpress: false,
      subtotal: 85000,
      paid: 0,
      garments: [
        { type: "SAREE", svc: "DRY_CLEAN", color: "Crimson Red", brand: "Kanchipuram Silk", stage: null, custody: CustodyState.IN_TRANSIT_TO_FACTORY },
      ],
      hoursAgo: 4,
    },
    {
      locIndex: 2,
      custIndex: 2,
      status: OrderStatus.AT_FACTORY,
      isExpress: false,
      subtotal: 95000,
      paid: 95000,
      garments: [
        { type: "TROUSER", svc: "WASH_IRON", color: "Black", brand: "Van Heusen", stage: ProductionStage.RECEIVED, custody: CustodyState.AT_FACTORY },
        { type: "SHIRT", svc: "WASH_IRON", color: "Light Blue", brand: "Peter England", stage: ProductionStage.RECEIVED, custody: CustodyState.AT_FACTORY },
      ],
      hoursAgo: 6,
    },
    {
      locIndex: 0,
      custIndex: 3,
      status: OrderStatus.IN_PROCESSING,
      isExpress: true,
      subtotal: 160000,
      paid: 160000,
      garments: [
        { type: "SUIT", svc: "DRY_CLEAN", color: "Charcoal Grey", brand: "Zara", stage: ProductionStage.IN_PROCESSING, custody: CustodyState.AT_FACTORY },
        { type: "SAREE", svc: "STEAM", color: "Emerald Green", brand: "Fabindia", stage: ProductionStage.IN_PROCESSING, custody: CustodyState.AT_FACTORY },
      ],
      hoursAgo: 8,
    },
    {
      locIndex: 3,
      custIndex: 4,
      status: OrderStatus.QUALITY_CHECK,
      isExpress: false,
      subtotal: 72000,
      paid: 72000,
      garments: [
        { type: "SHIRT", svc: "DRY_CLEAN", color: "Pink", brand: "Louis Philippe", stage: ProductionStage.QUALITY_CHECK, custody: CustodyState.AT_FACTORY },
      ],
      hoursAgo: 10,
    },
    {
      locIndex: 4,
      custIndex: 5,
      status: OrderStatus.PACKED,
      isExpress: false,
      subtotal: 110000,
      paid: 110000,
      garments: [
        { type: "SUIT", svc: "DRY_CLEAN", color: "Midnight Blue", brand: "Blackberrys", stage: ProductionStage.PACKED, custody: CustodyState.AT_FACTORY },
      ],
      hoursAgo: 12,
    },
    {
      locIndex: 1,
      custIndex: 6,
      status: OrderStatus.READY_AT_PICKUP,
      isExpress: false,
      subtotal: 65000,
      paid: 65000,
      garments: [
        { type: "SAREE", svc: "WASH_IRON", color: "Mustard Gold", brand: "Nalli", stage: null, custody: CustodyState.READY_AT_PICKUP },
      ],
      hoursAgo: 16,
    },
    {
      locIndex: 2,
      custIndex: 7,
      status: OrderStatus.READY_AT_PICKUP,
      isExpress: true,
      subtotal: 130000,
      paid: 130000,
      garments: [
        { type: "SUIT", svc: "DRY_CLEAN", color: "Beige", brand: "Raymond", stage: null, custody: CustodyState.READY_AT_PICKUP },
      ],
      hoursAgo: 18,
    },
    {
      locIndex: 0,
      custIndex: 1,
      status: OrderStatus.COLLECTED,
      isExpress: false,
      subtotal: 54000,
      paid: 54000,
      garments: [
        { type: "SHIRT", svc: "STEAM", color: "Olive", brand: "Rare Rabbit", stage: null, custody: CustodyState.HANDED_TO_CUSTOMER },
      ],
      hoursAgo: 24,
    },
    {
      locIndex: 3,
      custIndex: 2,
      status: OrderStatus.COLLECTED,
      isExpress: false,
      subtotal: 145000,
      paid: 145000,
      garments: [
        { type: "SAREE", svc: "DRY_CLEAN", color: "Royal Purple", brand: "Pothys", stage: null, custody: CustodyState.HANDED_TO_CUSTOMER },
      ],
      hoursAgo: 30,
    },
    {
      locIndex: 4,
      custIndex: 0,
      status: OrderStatus.IN_PROCESSING,
      isExpress: false,
      subtotal: 80000,
      paid: 80000,
      garments: [
        { type: "TROUSER", svc: "DRY_CLEAN", color: "Khaki", brand: "Dockers", stage: ProductionStage.IN_PROCESSING, custody: CustodyState.AT_FACTORY },
      ],
      hoursAgo: 5,
    },
    {
      locIndex: 1,
      custIndex: 3,
      status: OrderStatus.RECEIVED_AT_PICKUP,
      isExpress: false,
      subtotal: 45000,
      paid: 0,
      garments: [
        { type: "SHIRT", svc: "WASH_IRON", color: "Sky Blue", brand: "ColorPlus", stage: null, custody: CustodyState.AT_PICKUP },
      ],
      hoursAgo: 1,
    },
  ];

  let seq = 100;
  for (const s of sampleOrders) {
    seq += 1;
    const loc = allPickupPoints[s.locIndex % allPickupPoints.length];
    const cust = customers[s.custIndex % customers.length];
    const createdAt = new Date(Date.now() - s.hoursAgo * 3600 * 1000);
    const promisedAt = new Date(createdAt.getTime() + (s.isExpress ? 24 : 48) * 3600 * 1000);
    const orderNumber = `${loc.code}-${todayStr}-${String(seq).padStart(3, "0")}`;

    const order = await db.order.create({
      data: {
        organizationId: org.id,
        orderNumber,
        originLocationId: loc.id,
        currentLocationId: s.status === OrderStatus.READY_AT_PICKUP || s.status === OrderStatus.RECEIVED_AT_PICKUP || s.status === OrderStatus.COLLECTED ? loc.id : (factory?.id ?? loc.id),
        customerId: cust.id,
        status: s.status,
        isExpress: s.isExpress,
        subtotalPaise: s.subtotal,
        totalPaise: s.subtotal,
        paidPaise: s.paid,
        promisedAt,
        createdAt,
        updatedAt: createdAt,
      },
    });

    // Create Garments
    let tagIdx = 1;
    for (const g of s.garments) {
      const tagCode = `${order.orderNumber}-G${tagIdx++}`;
      await db.garment.create({
        data: {
          orderId: order.id,
          originLocationId: loc.id,
          tagCode,
          garmentType: g.type,
          serviceKey: g.svc,
          colour: g.color,
          brand: g.brand,
          custodyState: g.custody,
          custodyLocationId: g.custody === CustodyState.AT_PICKUP || g.custody === CustodyState.READY_AT_PICKUP ? loc.id : (factory?.id ?? null),
          productionStage: g.stage,
          createdAt,
        },
      });

      await db.orderItem.create({
        data: {
          orderId: order.id,
          serviceKey: g.svc,
          garmentType: g.type,
          quantity: 1,
          unitPaise: Math.round(s.subtotal / s.garments.length),
          totalPaise: Math.round(s.subtotal / s.garments.length),
        },
      });
    }

    // Payment if paid
    if (s.paid > 0) {
      await db.payment.create({
        data: {
          orderId: order.id,
          idempotencyKey: `pay-${order.id}`,
          amountPaise: s.paid,
          method: seq % 2 === 0 ? PaymentMethod.UPI : PaymentMethod.CASH,
          paymentLocationId: loc.id,
          originLocationId: loc.id,
          createdAt,
        },
      });
    }
  }

  console.log(`Seeded ${sampleOrders.length} sample demo orders across ${allPickupPoints.length} pickup points.`);
}

main().finally(() => db.$disconnect());
