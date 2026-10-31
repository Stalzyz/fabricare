import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";

/**
 * GET /api/finance/reports
 * Generates Revenue Analytics or GST GSTR-1 Sales Registers.
 * Supports ?type=revenue | gst and ?format=json | csv.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "pricing.manage");

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "revenue";
  const format = searchParams.get("format") || "json";
  const locationId = searchParams.get("locationId");
  const startDateStr = searchParams.get("startDate");
  const endDateStr = searchParams.get("endDate");

  const dateFilter: any = {};
  if (startDateStr) dateFilter.gte = new Date(startDateStr);
  if (endDateStr) {
    const end = new Date(endDateStr);
    end.setHours(23, 59, 59, 999);
    dateFilter.lte = end;
  }

  // 1. GSTR-1 GST Tax Sales Register
  if (type === "gst") {
    const invoices = await db.invoice.findMany({
      where: {
        ...(locationId ? { locationId } : {}),
        ...(startDateStr || endDateStr ? { createdAt: dateFilter } : {}),
        order: { organizationId: actor.organizationId, deletedAt: null },
      },
      include: {
        order: {
          include: {
            customer: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const locations = await db.location.findMany({
      where: { organizationId: actor.organizationId },
      select: { id: true, code: true, name: true },
    });
    const locMap = new Map(locations.map((l) => [l.id, l]));

    const rows = invoices.map((inv) => {
      const loc = locMap.get(inv.locationId);
      const taxablePaise = Math.max(0, inv.totalPaise - inv.taxPaise);
      const cgstPaise = Math.round(inv.taxPaise / 2);
      const sgstPaise = inv.taxPaise - cgstPaise;

      return {
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.createdAt.toISOString().split("T")[0],
        locationCode: loc?.code || "PP-CBE-01",
        locationName: loc?.name || "Main Branch",
        customerName: inv.order.customer.name,
        customerMobile: inv.order.customer.mobile,
        placeOfSupply: "33-Tamil Nadu",
        taxableRupees: (taxablePaise / 100).toFixed(2),
        cgstRupees: (cgstPaise / 100).toFixed(2),
        sgstRupees: (sgstPaise / 100).toFixed(2),
        totalTaxRupees: (inv.taxPaise / 100).toFixed(2),
        invoiceTotalRupees: (inv.totalPaise / 100).toFixed(2),
      };
    });

    if (format === "csv") {
      const headers = [
        "Invoice Number",
        "Invoice Date",
        "Location Code",
        "Location Name",
        "Customer Name",
        "Customer Mobile",
        "Place of Supply",
        "Taxable Value (INR)",
        "CGST (INR)",
        "SGST (INR)",
        "Total GST (INR)",
        "Invoice Total (INR)",
      ];

      const csvLines = [
        headers.join(","),
        ...rows.map((r) =>
          [
            `"${r.invoiceNumber}"`,
            `"${r.invoiceDate}"`,
            `"${r.locationCode}"`,
            `"${r.locationName}"`,
            `"${r.customerName.replace(/"/g, '""')}"`,
            `"${r.customerMobile}"`,
            `"${r.placeOfSupply}"`,
            r.taxableRupees,
            r.cgstRupees,
            r.sgstRupees,
            r.totalTaxRupees,
            r.invoiceTotalRupees,
          ].join(",")
        ),
      ];

      const csvContent = csvLines.join("\n");
      const filename = `GSTR-1_Fabricare_${new Date().toISOString().split("T")[0]}.csv`;

      return new Response(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    return NextResponse.json({
      reportType: "GSTR-1 B2C Register",
      totalInvoices: rows.length,
      records: rows,
    });
  }

  // 2. Revenue & Payment Method Analytics
  const payments = await db.payment.findMany({
    where: {
      ...(locationId ? { paymentLocationId: locationId } : {}),
      ...(startDateStr || endDateStr ? { createdAt: dateFilter } : {}),
      order: { organizationId: actor.organizationId, deletedAt: null },
    },
    include: {
      order: { select: { orderNumber: true, totalPaise: true, discountPaise: true } },
    },
  });

  const totalCollectedPaise = payments.reduce((acc, p) => acc + p.amountPaise, 0);

  // Group by payment method
  const methodTotals = new Map<string, number>();
  for (const p of payments) {
    methodTotals.set(p.method, (methodTotals.get(p.method) || 0) + p.amountPaise);
  }

  return NextResponse.json({
    totalCollectedPaise,
    totalTransactions: payments.length,
    byMethod: Array.from(methodTotals.entries()).map(([method, amountPaise]) => ({
      method,
      amountPaise,
      formatted: `₹${(amountPaise / 100).toFixed(2)}`,
    })),
  });
});
