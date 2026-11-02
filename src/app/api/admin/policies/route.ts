import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { POLICIES_REGISTRY, LEGAL_ENTERPRISE_INFO, ALL_POLICIES_LIST } from "@/lib/policies";

/**
 * GET /api/admin/policies
 * Returns standard statutory policies, active enterprise details, and customized overrides.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgConfig = await db.organizationConfig.findUnique({
    where: { organizationId: actor.organizationId },
    select: {
      legalName: true,
      address: true,
      phone: true,
      email: true,
      gstin: true,
      customOrderFields: true,
    },
  });

  const customData = (orgConfig?.customOrderFields as any) || {};
  const policyOverrides = customData.policyOverrides || {};
  const grievanceOfficerOverride = customData.grievanceOfficer || null;

  return NextResponse.json({
    policies: ALL_POLICIES_LIST.map((p) => {
      const reg = POLICIES_REGISTRY[p.slug];
      const override = policyOverrides[p.slug];
      return {
        ...p,
        badgeLabel: reg?.badgeLabel || "",
        version: override?.version || reg?.version || "v1.0",
        lastUpdated: override?.lastUpdated || reg?.lastUpdated || "November 2, 2026",
        summary: override?.summary || reg?.summary || p.description,
        isCustomized: !!override,
        sectionCount: override?.sections ? override.sections.length : reg?.sections.length || 0,
      };
    }),
    enterprise: {
      ...LEGAL_ENTERPRISE_INFO,
      legalName: orgConfig?.legalName || LEGAL_ENTERPRISE_INFO.legalName,
      address: orgConfig?.address || LEGAL_ENTERPRISE_INFO.address,
      supportEmail: orgConfig?.email || LEGAL_ENTERPRISE_INFO.supportEmail,
      supportPhone: orgConfig?.phone || LEGAL_ENTERPRISE_INFO.supportPhone,
      gstin: orgConfig?.gstin || LEGAL_ENTERPRISE_INFO.gstin,
      grievanceOfficer: grievanceOfficerOverride || LEGAL_ENTERPRISE_INFO.grievanceOfficer,
    },
  });
});

/**
 * POST /api/admin/policies
 * Allows compliance managers / super admins to update policy clauses, version, and grievance officer details.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const body = await req.json();
  const { action, slug, version, summary, sections, grievanceOfficer, legalName, address, phone, email, gstin } = body;

  const currentConfig = await db.organizationConfig.findUnique({
    where: { organizationId: actor.organizationId },
  });

  const existingCustom = (currentConfig?.customOrderFields as any) || {};
  const currentOverrides = existingCustom.policyOverrides || {};

  if (action === "update_policy" && slug) {
    if (!POLICIES_REGISTRY[slug]) {
      return NextResponse.json({ error: "Invalid policy slug" }, { status: 400 });
    }

    currentOverrides[slug] = {
      version: version || "v2.5",
      lastUpdated: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
      summary: summary || POLICIES_REGISTRY[slug].summary,
      sections: sections || POLICIES_REGISTRY[slug].sections,
      updatedBy: actor.userId,
      updatedAt: new Date().toISOString(),
    };

    await db.organizationConfig.upsert({
      where: { organizationId: actor.organizationId },
      create: {
        organizationId: actor.organizationId,
        customOrderFields: {
          ...existingCustom,
          policyOverrides: currentOverrides,
        },
      },
      update: {
        customOrderFields: {
          ...existingCustom,
          policyOverrides: currentOverrides,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: `Policy ${slug} successfully updated to version ${currentOverrides[slug].version}.`,
    });
  }

  if (action === "update_statutory_details") {
    const updatedCustom = {
      ...existingCustom,
      ...(grievanceOfficer ? { grievanceOfficer } : {}),
    };

    await db.organizationConfig.upsert({
      where: { organizationId: actor.organizationId },
      create: {
        organizationId: actor.organizationId,
        legalName: legalName || LEGAL_ENTERPRISE_INFO.legalName,
        address: address || LEGAL_ENTERPRISE_INFO.address,
        phone: phone || LEGAL_ENTERPRISE_INFO.supportPhone,
        email: email || LEGAL_ENTERPRISE_INFO.supportEmail,
        gstin: gstin || LEGAL_ENTERPRISE_INFO.gstin,
        customOrderFields: updatedCustom,
      },
      update: {
        ...(legalName ? { legalName } : {}),
        ...(address ? { address } : {}),
        ...(phone ? { phone } : {}),
        ...(email ? { email } : {}),
        ...(gstin ? { gstin } : {}),
        customOrderFields: updatedCustom,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Statutory enterprise details and Grievance Officer information updated.",
    });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
});
