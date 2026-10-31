import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Staff Suite: Tasks, Field Sales Geo-Visits, and Geofenced Attendance...");

  const org = await prisma.organization.findFirst();
  if (!org) throw new Error("No organization found");
  const orgId = org.id;

  const users = await prisma.user.findMany({ where: { organizationId: orgId }, take: 5 });
  const locations = await prisma.location.findMany({ where: { organizationId: orgId } });
  const factory = locations.find((l) => l.locationType === "FACTORY") || locations[0];
  const branch1 = locations.find((l) => l.code === "PP-CBE-01") || locations[1];
  const branch2 = locations.find((l) => l.code === "PP-CBE-02") || locations[2];

  const primaryUser = users[0];
  const secondUser = users[1] || primaryUser;

  // 1. Seed Employee Tasks
  const tasksData = [
    {
      title: "Store Morning Opening SOP & Float Verification",
      description: "Perform cash drawer blind count, verify POS receipt roll, sweep intake counter, check hanger stocks.",
      category: "SOP_OPENING",
      priority: "HIGH",
      status: "COMPLETED",
      dueDate: new Date(Date.now() - 2 * 3600 * 1000), // 2 hours ago
      completedAt: new Date(Date.now() - 1.5 * 3600 * 1000),
      proofPhotoUrl: "https://images.unsplash.com/photo-1556742049-0a67c55c2f7b?w=600",
      locationId: branch1.id,
      assignedToId: primaryUser.id,
    },
    {
      title: "Hydrocarbon Boiler Blowdown & Pressure Filter Inspection",
      description: "Check solvent distillation pressure, purge lint trap screen, record gauge in plant logs.",
      category: "MAINTENANCE",
      priority: "CRITICAL",
      status: "IN_PROGRESS",
      dueDate: new Date(Date.now() + 4 * 3600 * 1000),
      locationId: factory.id,
      assignedToId: secondUser.id,
    },
    {
      title: "VIP Bridal Lehenga Ultrasonic Spotting Follow-Up",
      description: "Examine red wine stain removal outcome under optical light before final packing.",
      category: "DISPUTE_REWORK",
      priority: "HIGH",
      status: "PENDING",
      dueDate: new Date(Date.now() + 6 * 3600 * 1000),
      locationId: factory.id,
      assignedToId: primaryUser.id,
    },
    {
      title: "Weekly Store Poly-Bag & Cedar Hanger Replenishment",
      description: "Transfer 50 cedarwood hangers and 2 poly rolls from Central Factory warehouse to R.S. Puram.",
      category: "GENERAL",
      priority: "MEDIUM",
      status: "PENDING",
      dueDate: new Date(Date.now() + 24 * 3600 * 1000),
      locationId: branch1.id,
      assignedToId: primaryUser.id,
    },
  ];

  for (const t of tasksData) {
    await prisma.employeeTask.create({
      data: {
        ...t,
        organizationId: orgId,
      },
    });
  }
  console.log("Seeded Employee Tasks:", tasksData.length);

  // 2. Seed Sales Client Visits with Geo-Tracking
  const salesVisitsData = [
    {
      clientName: "Taj Vivanta Executive Spa & Suites",
      contactPerson: "Rajesh Menon (Housekeeping Director)",
      contactPhone: "+91 98941 77221",
      clientCategory: "HOTEL",
      latitude: 11.0168,
      longitude: 76.9558,
      geofenceRadiusM: 200,
      checkInTime: new Date(Date.now() - 4 * 3600 * 1000),
      checkOutTime: new Date(Date.now() - 3 * 3600 * 1000),
      visitOutcome: "TRIAL_REQUESTED",
      dealValuePaise: 8500000, // ₹85,000/mo corporate retainer
      visitNotes: "Demonstrated eco-friendly hydrocarbon wash for luxury linen & chef coats. Handed over 10 trial bed runner sets.",
      salesRepId: primaryUser.id,
    },
    {
      clientName: "Sabyasachi Heritage Bridal Partner Studio",
      contactPerson: "Ananya Sundaram (Boutique Lead)",
      contactPhone: "+91 94432 55102",
      clientCategory: "BRIDAL_COUTURE",
      latitude: 11.0085,
      longitude: 76.9612,
      geofenceRadiusM: 150,
      checkInTime: new Date(Date.now() - 1.5 * 3600 * 1000),
      checkOutTime: null, // Currently checked-in live!
      visitOutcome: "PROPOSAL_SENT",
      dealValuePaise: 12000000, // ₹1,20,000/mo bridal restoration contract
      visitNotes: "Presented luxury couture preservation boxes and anti-tarnish tissue wrapping. Meeting ongoing with design head.",
      salesRepId: primaryUser.id,
    },
    {
      clientName: "Club Mahindra Aliyar Guest Resort",
      contactPerson: "S. K. Murugan (Procurement GM)",
      contactPhone: "+91 98430 88290",
      clientCategory: "HOTEL",
      latitude: 10.9852,
      longitude: 76.9801,
      geofenceRadiusM: 250,
      checkInTime: new Date(Date.now() - 26 * 3600 * 1000),
      checkOutTime: new Date(Date.now() - 25 * 3600 * 1000),
      visitOutcome: "DEAL_CLOSED",
      dealValuePaise: 6500000, // ₹65,000/mo
      visitNotes: "Signed annual agreement for weekly banquet drapery dry cleaning & steam press turnaround.",
      salesRepId: secondUser.id,
    },
  ];

  for (const v of salesVisitsData) {
    await prisma.salesClientVisit.create({
      data: {
        ...v,
        organizationId: orgId,
      },
    });
  }
  console.log("Seeded Sales Geo-Visits:", salesVisitsData.length);

  // 3. Seed Employee Attendance Records
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const attendanceData = [
    {
      userId: primaryUser.id,
      locationId: branch1.id,
      date: today,
      checkInTime: new Date(Date.now() - 7.5 * 3600 * 1000), // Checked in at 09:20 AM
      checkOutTime: null, // Currently on shift
      checkInLat: 11.0112,
      checkInLng: 76.9534,
      isWithinGeofence: true,
      distanceMeters: 42.5, // 42m from store counter
      shiftType: "GENERAL",
      status: "PRESENT",
      workMinutes: 450,
      overtimeMinutes: 0,
      notes: "Punched via Mobile Geofence (42m from R.S. Puram store)",
    },
    {
      userId: secondUser.id,
      locationId: factory.id,
      date: today,
      checkInTime: new Date(Date.now() - 8 * 3600 * 1000), // Checked in at 07:48 AM (Late arrival for 07:30 shift)
      checkOutTime: null,
      checkInLat: 11.0289,
      checkInLng: 77.0123,
      isWithinGeofence: true,
      distanceMeters: 18.0,
      shiftType: "MORNING",
      status: "LATE",
      workMinutes: 480,
      overtimeMinutes: 30,
      notes: "Late check-in by 18 mins (07:48 AM)",
    },
  ];

  for (const a of attendanceData) {
    await prisma.employeeAttendance.create({
      data: {
        ...a,
        organizationId: orgId,
      },
    });
  }
  console.log("Seeded Employee Attendance:", attendanceData.length);
  console.log("Staff Suite seeding complete!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
