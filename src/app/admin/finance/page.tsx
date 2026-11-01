"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function FinanceDashboardPage() {
  const { isDarkMode, colors } = useTheme();
  const [activeTab, setActiveTab] = useState<"SETTLEMENTS" | "GST" | "REVENUE">("SETTLEMENTS");
  const [settlementData, setSettlementData] = useState<any>(null);
  const [gstData, setGstData] = useState<any>(null);
  const [revenueData, setRevenueData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [settleRes, gstRes, revRes] = await Promise.all([
        fetch("/api/finance/settlements"),
        fetch("/api/finance/reports?type=gst"),
        fetch("/api/finance/reports?type=revenue"),
      ]);

      if (settleRes.ok) setSettlementData(await settleRes.json());
      if (gstRes.ok) setGstData(await gstRes.json());
      if (revRes.ok) setRevenueData(await revRes.json());
    } catch {} finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClearSettlement = async (debtorId: string, creditorId: string) => {
    try {
      const res = await fetch("/api/finance/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromLocationId: debtorId,
          toLocationId: creditorId,
          notes: "Settled via finance dashboard",
        }),
      });

      if (res.ok) {
        setStatusMessage("Inter-branch settlement successfully cleared.");
        loadData();
        setTimeout(() => setStatusMessage(""), 4000);
      }
    } catch {}
  };

  return (
    <AppShell>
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
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "17px", fontWeight: "600", letterSpacing: "-0.2px" }}>
              Finance & Inter-Branch Clearing
            </h1>
            <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
              Multi-location treasury, automated cross-branch balances & tax reporting
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={() => loadData()}
            disabled={isLoading}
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
              fontSize: "13px",
              fontWeight: "500",
              fontFamily: "inherit",
            }}
          >
            <Icons.Refresh size={15} />
            <span>Refresh</span>
          </button>

          <a
            href="/api/finance/reports?type=gst&format=csv"
            download
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#ffffff",
              textDecoration: "none",
              padding: "8px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: "500",
              fontFamily: "inherit",
            }}
          >
            <Icons.Download size={15} />
            <span>Export GSTR-1 CSV</span>
          </a>
        </div>
      </div>

      {/* ─── Main Content ─── */}
      <main style={{ maxWidth: "1280px", margin: "28px auto", padding: "0 32px", width: "100%", boxSizing: "border-box" }}>
        {statusMessage && (
          <div
            style={{
              backgroundColor: colors.successLight,
              border: `1px solid ${colors.success}`,
              color: colors.success,
              padding: "12px 16px",
              borderRadius: "8px",
              marginBottom: "24px",
              fontSize: "13px",
              fontWeight: "500",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Icons.Check size={16} />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* 4 Metric Summary Cards (Flat, no gradients) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "16px", marginBottom: "28px" }}>
          <div
            style={{
              backgroundColor: colors.card,
              padding: "20px",
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textMuted, fontWeight: "500", marginBottom: "6px" }}>
              Total Payments Collected
            </div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: colors.textPrimary, letterSpacing: "-0.5px" }}>
              ₹{((revenueData?.totalCollectedPaise || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              {revenueData?.totalTransactions || 0} Transactions across all modes
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              padding: "20px",
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textMuted, fontWeight: "500", marginBottom: "6px" }}>
              Pending Inter-Store Balances
            </div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: "#f59e0b", letterSpacing: "-0.5px" }}>
              ₹{((settlementData?.totalPendingPaise || 0) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              {settlementData?.pendingEntriesCount || 0} Cross-Store Collections
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              padding: "20px",
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textMuted, fontWeight: "500", marginBottom: "6px" }}>
              B2C Invoices Generated
            </div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: colors.success, letterSpacing: "-0.5px" }}>
              {gstData?.totalInvoices || 0}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              GSTR-1 compliant tax invoices
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              padding: "20px",
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textMuted, fontWeight: "500", marginBottom: "6px" }}>
              Primary Payment Channel
            </div>
            <div style={{ fontSize: "24px", fontWeight: "600", color: colors.accent, letterSpacing: "-0.5px" }}>
              {revenueData?.byMethod?.[0]?.method || "UPI"}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              Top collection velocity
            </div>
          </div>
        </div>

        {/* Minimal Tab Switcher */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            borderBottom: `1px solid ${colors.border}`,
            paddingBottom: "12px",
            marginBottom: "24px",
          }}
        >
          {[
            { key: "SETTLEMENTS", label: "Inter-Branch Settlements Matrix", icon: <Icons.Layers size={16} /> },
            { key: "GST", label: "GST GSTR-1 Sales Register", icon: <Icons.FileText size={16} /> },
            { key: "REVENUE", label: "Payment Channel Breakdown", icon: <Icons.BarChart size={16} /> },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as any)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: activeTab === t.key ? colors.cardSubtle : "transparent",
                color: activeTab === t.key ? colors.accent : colors.textSecondary,
                border: `1px solid ${activeTab === t.key ? colors.border : "transparent"}`,
                padding: "8px 16px",
                borderRadius: "8px",
                fontWeight: activeTab === t.key ? "600" : "500",
                fontSize: "13px",
                cursor: "pointer",
                fontFamily: "inherit",
                transition: "all 0.15s ease",
              }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px" }}>
            <Link
              href="/admin/invoices"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: colors.cardSubtle,
                color: colors.textSecondary,
                border: `1px solid ${colors.border}`,
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "500",
                textDecoration: "none",
              }}
            >
              <Icons.Invoices size={15} />
              <span>Invoices Register</span>
            </Link>
            <Link
              href="/admin/reports"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: colors.cardSubtle,
                color: colors.textSecondary,
                border: `1px solid ${colors.border}`,
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "500",
                textDecoration: "none",
              }}
            >
              <Icons.Reports size={15} />
              <span>Full Analytics Reports</span>
            </Link>
          </div>
        </div>

        {/* TAB 1: SETTLEMENTS */}
        {activeTab === "SETTLEMENTS" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              padding: "24px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ marginBottom: "20px" }}>
              <h3 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "600" }}>
                Pairwise Inter-Store Clearing Balances
              </h3>
              <p style={{ color: colors.textMuted, fontSize: "13px", margin: 0 }}>
                When customers drop garments at Branch A but pay at Branch B, Branch B holds funds owed to Branch A. Clear these balances weekly or monthly.
              </p>
            </div>

            {(!settlementData?.settlementMatrix || settlementData.settlementMatrix.length === 0) ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "48px 24px",
                  backgroundColor: colors.cardSubtle,
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                  color: colors.success,
                  fontWeight: "500",
                  fontSize: "14px",
                }}
              >
                All inter-branch revenue accounts are currently fully settled.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "16px" }}>
                {settlementData.settlementMatrix.map((pair: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "18px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span style={{ color: colors.danger, fontWeight: "600", fontSize: "14px" }}>
                          {pair.debtorLocation.name}
                        </span>
                        <span style={{ color: colors.textMuted, display: "inline-flex" }}>
                          <Icons.ArrowRight size={14} />
                        </span>
                        <span style={{ color: colors.success, fontWeight: "600", fontSize: "14px" }}>
                          {pair.creditorLocation.name}
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: colors.textMuted }}>
                        {pair.pendingCount} Cross-store orders pending clearing
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "18px", fontWeight: "700", color: "#f59e0b", marginBottom: "8px" }}>
                        ₹{(pair.grossOwedPaise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleClearSettlement(pair.debtorLocation.id, pair.creditorLocation.id)}
                        style={{
                          backgroundColor: colors.accent,
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "6px",
                          padding: "6px 12px",
                          minHeight: "36px",
                          fontSize: "12px",
                          fontWeight: "500",
                          cursor: "pointer",
                          fontFamily: "inherit",
                        }}
                      >
                        Mark Settled
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: GST GSTR-1 */}
        {activeTab === "GST" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              padding: "24px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
              <div>
                <h3 style={{ margin: "0 0 4px", fontSize: "16px", fontWeight: "600" }}>GSTR-1 B2C Sales Register</h3>
                <span style={{ color: colors.textMuted, fontSize: "12px" }}>Tax jurisdiction: State 33 - Tamil Nadu (CGST 2.5% + SGST 2.5%)</span>
              </div>
              <span
                style={{
                  color: colors.accent,
                  fontSize: "12px",
                  fontWeight: "600",
                  backgroundColor: colors.accentBg,
                  padding: "4px 10px",
                  borderRadius: "6px",
                }}
              >
                {gstData?.records?.length || 0} Invoices Ready
              </span>
            </div>

            <div className="fabricare-table-scroll" style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${colors.border}`, color: colors.textMuted }}>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Invoice #</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Date</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Store</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Customer</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Taxable (₹)</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>CGST (₹)</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>SGST (₹)</th>
                    <th scope="col" style={{ padding: "10px 8px", fontWeight: "500" }}>Total (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {gstData?.records?.map((r: any, idx: number) => (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: `1px solid ${colors.border}`,
                        transition: "background-color 0.1s",
                      }}
                    >
                      <td style={{ padding: "12px 8px", fontWeight: "600", color: colors.accent }}>{r.invoiceNumber}</td>
                      <td style={{ padding: "12px 8px", color: colors.textMuted }}>{r.invoiceDate}</td>
                      <td style={{ padding: "12px 8px" }}>{r.locationCode}</td>
                      <td style={{ padding: "12px 8px" }}>{r.customerName}</td>
                      <td style={{ padding: "12px 8px" }}>₹{r.taxableRupees}</td>
                      <td style={{ padding: "12px 8px", color: colors.textSecondary }}>₹{r.cgstRupees}</td>
                      <td style={{ padding: "12px 8px", color: colors.textSecondary }}>₹{r.sgstRupees}</td>
                      <td style={{ padding: "12px 8px", fontWeight: "600", color: colors.success }}>
                        ₹{r.invoiceTotalRupees}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REVENUE */}
        {activeTab === "REVENUE" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              padding: "24px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: "600" }}>Payment Channel Velocity</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "16px" }}>
              {revenueData?.byMethod?.map((m: any, idx: number) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    padding: "18px",
                  }}
                >
                  <div style={{ color: colors.textMuted, fontSize: "12px", marginBottom: "4px" }}>
                    {m.method} Collections
                  </div>
                  <div style={{ fontSize: "22px", fontWeight: "700", color: colors.accent, letterSpacing: "-0.5px" }}>
                    {m.formatted}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </AppShell>
  );
}
