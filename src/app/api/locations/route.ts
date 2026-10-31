import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { accessibleLocationIds, assertPermission } from "@/lib/scope";
import { nextLocationCode } from "@/lib/location-code";

const createSchema = z.object({
  locationType: z.enum(["PICKUP_POINT", "FACTORY"]).default("PICKUP_POINT"),
  name: z.string().min(2),
  city: z.string().min(2), // used for the generated code only
  address: z.string().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  phones: z.array(z.string()).default([]),
  pincodes: z.array(z.string().regex(/^\d{6}$/)).default([]),
  openingHours: z.record(z.string()).optional(),
  holidays: z.array(z.string()).optional(),
  colorCode: z.string().optional(),
  invoicePrefix: z.string().optional(),
  invoiceNextNumber: z.number().optional(),
  receiptHeader: z.string().optional(),
  receiptFooter: z.string().optional(),
  upiId: z.string().optional(),
  branchTier: z.enum(["LOCAL", "POSH"]).default("LOCAL"),
  brandName: z.string().optional(),
  brandTagline: z.string().optional(),
  brandColor: z.string().optional(),
  priceListId: z.string().optional(),
  settings: z.record(z.unknown()).default({}), // invoice_prefix, gst_number, ...
  managerUserId: z.string().optional(),
});

export const GET = route(async (req, actor) => {
  const scope = accessibleLocationIds(actor, "location.read");
  const includeInactive = new URL(req.url).searchParams.get("includeInactive") === "true";
  const [locations, tierPriceLists] = await Promise.all([
    db.location.findMany({
      where: {
        organizationId: actor.organizationId,
        deletedAt: null,
        ...(includeInactive ? {} : { isActive: true }),
        ...(scope === "ALL" ? {} : { id: { in: scope } }),
      },
      include: {
        priceList: {
          select: {
            id: true,
            name: true,
            tierType: true,
            items: {
              select: {
                garmentType: true,
                pricePaise: true,
                service: { select: { key: true } },
              },
            },
          },
        },
      },
      orderBy: [{ locationType: "asc" }, { code: "asc" }],
    }),
    db.priceList.findMany({
      where: {
        organizationId: actor.organizationId,
        isActive: true,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        tierType: true,
        isDefault: true,
        items: {
          select: {
            garmentType: true,
            pricePaise: true,
            service: { select: { key: true } },
          },
        },
      },
    }),
  ]);

  const enhancedLocations = locations.map((loc) => {
    const effectivePriceList =
      loc.priceList ||
      tierPriceLists.find((pl) => pl.tierType === loc.branchTier) ||
      tierPriceLists.find((pl) => pl.isDefault) ||
      tierPriceLists[0] ||
      null;

    return {
      ...loc,
      effectivePriceList,
    };
  });

  return NextResponse.json({ locations: enhancedLocations });
});

export const POST = route(async (req, actor) => {
  assertPermission(actor, "location.create");
  const input = createSchema.parse(await req.json());

  const location = await db.$transaction(async (tx) => {
    // Lock-free uniqueness: unique(org, code) + retry on conflict.
    const existing = await tx.location.findMany({
      where: { organizationId: actor.organizationId, locationType: input.locationType },
      select: { code: true },
    });
    const code = nextLocationCode(input.locationType, input.city, existing.map((e) => e.code));

    // Resolve PriceList for branch tier if not explicitly specified
    let targetPriceListId = input.priceListId;
    if (!targetPriceListId) {
      const matchedList = await tx.priceList.findFirst({
        where: {
          organizationId: actor.organizationId,
          tierType: input.branchTier,
          deletedAt: null,
          isActive: true,
        },
      });
      if (matchedList) {
        targetPriceListId = matchedList.id;
      }
    }

    const defaultBrandName = input.brandName || (input.branchTier === "POSH" ? "Fabricare Signature" : "Fabricare Essentials");
    const defaultTagline = input.brandTagline || (input.branchTier === "POSH" ? "Artisan White-Glove Couture Care" : "Everyday Quality Garment Care");
    const defaultBrandColor = input.brandColor || (input.branchTier === "POSH" ? "#B45309" : "#059669");

    const loc = await tx.location.create({
      data: {
        organizationId: actor.organizationId,
        locationType: input.locationType,
        code,
        name: input.name,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        phones: input.phones,
        pincodes: input.pincodes,
        openingHours: input.openingHours,
        holidays: input.holidays,
        colorCode: input.colorCode || defaultBrandColor,
        invoicePrefix: input.invoicePrefix || `${code}-`,
        invoiceNextNumber: input.invoiceNextNumber || 1001,
        receiptHeader: input.receiptHeader || `Welcome to ${defaultBrandName}`,
        receiptFooter: input.receiptFooter || "Thank you for choosing eco-friendly garment care.",
        upiId: input.upiId || "",
        branchTier: input.branchTier,
        brandName: defaultBrandName,
        brandTagline: defaultTagline,
        brandColor: defaultBrandColor,
        priceListId: targetPriceListId || undefined,
        createdBy: actor.userId,
        settings: {
          create: Object.entries(input.settings).map(([key, value]) => ({
            key,
            value: value as any,
            updatedBy: actor.userId,
          })),
        },
      },
    });

    if (input.managerUserId) {
      const role = await tx.role.findFirstOrThrow({
        where: { organizationId: actor.organizationId, key: "LOCATION_MANAGER" },
      });
      await tx.userLocation.create({
        data: { userId: input.managerUserId, locationId: loc.id, roleId: role.id, createdBy: actor.userId },
      });
    }

    await audit(
      { organizationId: actor.organizationId, userId: actor.userId, locationId: loc.id, action: "CREATE", entity: "Location", entityId: loc.id, after: loc, ip: req.headers.get("x-forwarded-for") },
      tx
    );
    return loc;
  });

  return NextResponse.json({ location }, { status: 201 });
});
