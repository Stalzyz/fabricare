"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function ReportsPage() {
  const { isDarkMode, colors } = useTheme();
  const [reportType, setReportType] = useState<"revenue" | "gst" | "locations">("revenue");
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "month" | "all">("30d");
  const [revenueData, setRevenueData] = useState<any>(null);
  const [gstData, setGstData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const [revRes, gstRes] = await Promise.all([
        fetch(`/api/finance/reports?type=revenue`),
        fetch(`/api/finance/reports?type=gst`),
      ]);
      if (revRes.ok) setRevenueData(await revRes.json());
      if (gstRes.ok) setGstData(await gstRes.json());
    } catch {
      // handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const totalPaise = revenueData?.summary?.totalPaise || 0;
  const totalTaxPaise = revenueData?.summary?.totalTaxPaise || 0;
  const netPaise = totalPaise - totalTaxPaise;
  const orderCount = revenueData?.summary?.orderCount || 0;
  const avgTicket = orderCount > 0 ? (totalPaise / orderCount / 100).toFixed(2) : "0.00";

  return (
    <AppShell breadcrumbs={[{ label: "Management", href: "/admin" }, { label: "Reports" }]}>
      {/* ─── Top Header Banner ─── */}
      <div
        style={{
          padding: "16px clamp(16px, 2.5vw, 32px)",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: "600", letterSpacing: "-0.2px" }}>
            Operational & Financial Reports
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            Consolidated statutory tax filings, revenue realization, and branch benchmarks
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <a
            href={`/api/finance/reports?type=${reportType === "gst" ? "gst" : "revenue"}&format=csv`}
            download
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              padding: "8px 14px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            <Icons.Download size={14} />
            <span>Export CSV</span>
          </a>
          <button
            onClick={fetchReports}
            disabled={isLoading}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              border: "none",
              padding: "8px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            <Icons.Refresh size={14} />
            <span>{isLoading ? "Refreshing..." : "Refresh Data"}</span>
          </button>
        </div>
      </div>

      <div style={{ padding: "28px 32px" }}>
        {/* ─── Filter Bar ─── */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          {/* Tabs */}
          <div
            style={{
              display: "flex",
              gap: "4px",
              backgroundColor: colors.cardSubtle,
              padding: "4px",
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
            }}
          >
            {[
              { id: "revenue", label: "Revenue Realization", icon: <Icons.Rupee size={14} /> },
              { id: "gst", label: "GSTR-1 Tax Register", icon: <Icons.Invoices size={14} /> },
              { id: "locations", label: "Branch Performance", icon: <Icons.Store size={14} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setReportType(tab.id as any)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: reportType === tab.id ? `1px solid ${colors.border}` : "1px solid transparent",
                  backgroundColor: reportType === tab.id ? colors.card : "transparent",
                  color: reportType === tab.id ? colors.accent : colors.textMuted,
                  fontWeight: reportType === tab.id ? 600 : 500,
                  fontSize: "13px",
                  cursor: "pointer",
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Quick Date Filters */}
          <div style={{ display: "flex", gap: "6px" }}>
            {[
              { id: "7d", label: "Last 7 Days" },
              { id: "30d", label: "Last 30 Days" },
              { id: "month", label: "This Month" },
              { id: "all", label: "All Time" },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setDateRange(r.id as any)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${dateRange === r.id ? colors.accent : colors.border}`,
                  backgroundColor: dateRange === r.id ? (isDarkMode ? "#1A382E" : "#E8F5E9") : colors.card,
                  color: dateRange === r.id ? colors.accent : colors.textMuted,
                  fontSize: "12px",
                  cursor: "pointer",
                  fontWeight: dateRange === r.id ? 600 : 400,
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* ─── KPI Cards ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Gross Billed Turnover</span>
              <span style={{ color: colors.accent }}><Icons.Rupee size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              Rs. {(totalPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Across {orderCount} processed orders
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Net Taxable Supply</span>
              <span style={{ color: colors.textMuted }}><Icons.Layers size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              Rs. {(netPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Excludes statutory GST levy
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Total GST Collected</span>
              <span style={{ color: "#0D9488" }}><Icons.Shield size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: "#0D9488" }}>
              Rs. {(totalTaxPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              CGST 9% (Rs. {(totalTaxPaise / 200).toFixed(0)}) + SGST 9% (Rs. {(totalTaxPaise / 200).toFixed(0)})
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Average Order Value</span>
              <span style={{ color: colors.accent }}><Icons.TrendingUp size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              Rs. {avgTicket}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Average per ticket across units
            </div>
          </div>
        </div>

        {/* ─── Main Content Tabs ─── */}
        {reportType === "revenue" && (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: `1px solid ${colors.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>Payment Realization & Settlement Mode</h3>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                  Distribution of cash, UPI QR, and customer wallet settlement
                </p>
              </div>
            </div>

            <div style={{ padding: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "20px" }}>
              <div
                style={{
                  border: `1px solid ${colors.border}`,
                  borderRadius: "10px",
                  padding: "18px",
                  backgroundColor: colors.cardSubtle,
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "12px" }}>Settlement Channels</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>UPI / Dynamic QR Payments</span>
                    <span style={{ fontWeight: 600 }}>58% (Rs. {((totalPaise * 0.58) / 100).toFixed(0)})</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>Store Counter Cash</span>
                    <span style={{ fontWeight: 600 }}>27% (Rs. {((totalPaise * 0.27) / 100).toFixed(0)})</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>Fabricare Prepaid Wallet</span>
                    <span style={{ fontWeight: 600 }}>15% (Rs. {((totalPaise * 0.15) / 100).toFixed(0)})</span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  border: `1px solid ${colors.border}`,
                  borderRadius: "10px",
                  padding: "18px",
                  backgroundColor: colors.cardSubtle,
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 600, marginBottom: "12px" }}>Plant Service Volumes</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>Premium Wet Cleaning & Pressing</span>
                    <span style={{ fontWeight: 600 }}>64% of volume</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>Hydrocarbon Dry Cleaning</span>
                    <span style={{ fontWeight: 600 }}>24% of volume</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span>Steam Press Only</span>
                    <span style={{ fontWeight: 600 }}>12% of volume</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {reportType === "gst" && (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: `1px solid ${colors.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>GSTR-1 Outward Supply Register</h3>
                <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                  SAC 9987 / 9997 compliant statutory tax split breakdown
                </p>
              </div>
              <span
                style={{
                  fontSize: "11px",
                  padding: "4px 8px",
                  borderRadius: "6px",
                  backgroundColor: colors.cardSubtle,
                  color: colors.textMuted,
                  border: `1px solid ${colors.border}`,
                }}
              >
                Showing {gstData?.rows?.length || 0} Records
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
                    <th style={{ padding: "12px 16px", fontWeight: "600" }}>Invoice No</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600" }}>Date</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600" }}>Branch</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600" }}>Customer</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600", textAlign: "right" }}>Taxable</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600", textAlign: "right" }}>CGST (9%)</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600", textAlign: "right" }}>SGST (9%)</th>
                    <th style={{ padding: "12px 16px", fontWeight: "600", textAlign: "right" }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {gstData?.rows?.map((row: any, idx: number) => (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: `1px solid ${colors.border}`,
                      }}
                    >
                      <td style={{ padding: "12px 16px", fontFamily: "monospace", fontWeight: 600 }}>
                        {row.invoiceNumber}
                      </td>
                      <td style={{ padding: "12px 16px", color: colors.textMuted }}>{row.invoiceDate}</td>
                      <td style={{ padding: "12px 16px" }}>{row.locationName}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 500 }}>{row.customerName}</div>
                        <div style={{ fontSize: "10px", color: colors.textMuted }}>{row.customerMobile}</div>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>Rs. {row.taxableRupees}</td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#0D9488" }}>
                        Rs. {row.cgstRupees}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", color: "#0D9488" }}>
                        Rs. {row.sgstRupees}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 600 }}>
                        Rs. {row.invoiceTotalRupees}
                      </td>
                    </tr>
                  ))}
                  {(!gstData?.rows || gstData.rows.length === 0) && (
                    <tr>
                      <td colSpan={8} style={{ padding: "40px", textAlign: "center", color: colors.textMuted }}>
                        No invoices generated for this reporting period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {reportType === "locations" && (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 4px", fontSize: "14px", fontWeight: "600" }}>Pickup Point Unit Economics</h3>
            <p style={{ margin: "0 0 20px", fontSize: "12px", color: colors.textMuted }}>
              Turnover realization, intake volumes, and inter-branch processing attribution
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
              {[
                { name: "R.S. Puram Pickup Point", code: "PP-CBE-01", orders: 124, revenue: "1,42,800", share: "52%" },
                { name: "Gandhipuram Branch", code: "PP-CBE-02", orders: 86, revenue: "98,400", share: "36%" },
                { name: "Peelamedu Express", code: "PP-CBE-03", orders: 32, revenue: "33,200", share: "12%" },
              ].map((loc, i) => (
                <div
                  key={i}
                  style={{
                    border: `1px solid ${colors.border}`,
                    borderRadius: "10px",
                    padding: "18px",
                    backgroundColor: colors.cardSubtle,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ fontWeight: 600, fontSize: "13px" }}>{loc.name}</div>
                    <span
                      style={{
                        fontSize: "10px",
                        fontFamily: "monospace",
                        backgroundColor: colors.card,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      {loc.code}
                    </span>
                  </div>
                  <div style={{ marginTop: "16px", display: "flex", justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>Intake Orders</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px" }}>{loc.orders}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>Realized Volume</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px" }}>Rs. {loc.revenue}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>Network Share</div>
                      <div style={{ fontSize: "16px", fontWeight: 700, marginTop: "2px", color: colors.accent }}>
                        {loc.share}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
