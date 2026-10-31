"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function AffiliatesPage() {
  const { isDarkMode, colors } = useTheme();

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"partners" | "ledger" | "clients">("partners");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Modals
  const [isPartnerModalOpen, setIsPartnerModalOpen] = useState(false);
  const [partnerForm, setPartnerForm] = useState<any>({
    code: "",
    name: "",
    contactPerson: "",
    mobile: "",
    email: "",
    partnerType: "HOTEL_CONCIERGE",
    commissionModel: "TRAILING_REV_SHARE",
    commissionRate: 5.0,
    trailingMonths: 12,
    panNumber: "",
    gstin: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
    preferCredits: false,
  });

  const [isBindModalOpen, setIsBindModalOpen] = useState(false);
  const [bindForm, setBindForm] = useState({ customerId: "", partnerId: "" });

  const [isAccrueModalOpen, setIsAccrueModalOpen] = useState(false);
  const [accrueForm, setAccrueForm] = useState({
    partnerId: "",
    customerId: "",
    amountRupees: 50000,
    itemCount: 100,
    invoiceId: "",
    notes: "",
  });

  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [selectedCommissions, setSelectedCommissions] = useState<string[]>([]);
  const [payoutForm, setPayoutForm] = useState({
    payoutMethod: "NEFT",
    paymentReference: "",
    notes: "",
  });

  // Load Data
  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/affiliates");
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Affiliate fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const postAction = async (action: string, payload: any) => {
    setIsSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/admin/affiliates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const json = await res.json();
      if (res.ok) {
        setStatusMsg({ text: json.message || "Action processed successfully", error: false });
        await loadData();
        return true;
      } else {
        setStatusMsg({ text: json.error || "Failed to process request", error: true });
        return false;
      }
    } catch (err: any) {
      setStatusMsg({ text: `Network error: ${err.message}`, error: true });
      return false;
    } finally {
      setIsSaving(false);
      setTimeout(() => setStatusMsg(null), 4000);
    }
  };

  const partners = data?.partners || [];
  const metrics = data?.metrics || {};
  const recentCommissions = data?.recentCommissions || [];
  const b2bCustomers = data?.b2bCustomers || [];

  const filteredPartners = partners.filter((p: any) => {
    const matchesType = typeFilter === "ALL" || p.partnerType === typeFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.contactPerson.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesQuery;
  });

  const pendingCommissions = recentCommissions.filter((c: any) => c.status === "PENDING" || c.status === "APPROVED");

  const PARTNER_TYPE_LABELS: Record<string, string> = {
    HOTEL_CONCIERGE: "Hotel & Homestay Concierge",
    BRIDAL_DESIGNER: "Bridal Boutique & Studio",
    CORPORATE_FACILITY: "Corporate Park & Facility",
    UNIFORM_SUPPLIER: "Uniform & Scrub Distributor",
    INDEPENDENT_AGENT: "Independent Aggregator",
  };

  const MODEL_LABELS: Record<string, string> = {
    TRAILING_REV_SHARE: "Trailing Rev-Share",
    FIXED_BOUNTY: "Fixed Onboarding Bounty",
    UNIT_VOLUME_KICKBACK: "Per-Item Kickback",
  };

  return (
    <AppShell breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "B2B Affiliate Marketing" }]}>
      <div style={{ padding: "clamp(16px, 2.5vw, 32px)", maxWidth: "1440px", margin: "0 auto" }}>
        {/* Header Banner */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h1 style={{ margin: 0, fontSize: "22px", fontWeight: 700, color: colors.textPrimary }}>
                B2B Affiliate & Referral Control Desk
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  padding: "3px 8px",
                  borderRadius: "4px",
                  backgroundColor: isDarkMode ? "#374151" : "#E5E7EB",
                  color: colors.textSecondary,
                }}
              >
                Statutory TDS 5% Enforced
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: colors.textMuted }}>
              Manage corporate concierge partners, client account binding, commission realization, and quarterly tax ledgers.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              onClick={() => {
                setBindForm({ customerId: b2bCustomers[0]?.id || "", partnerId: partners[0]?.id || "" });
                setIsBindModalOpen(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Icons.Building size={15} />
              Bind Corporate Client
            </button>

            <button
              onClick={() => {
                setAccrueForm({
                  partnerId: partners[0]?.id || "",
                  customerId: b2bCustomers[0]?.id || "",
                  amountRupees: 50000,
                  itemCount: 100,
                  invoiceId: `INV-B2B-${Date.now().toString().slice(-4)}`,
                  notes: "",
                });
                setIsAccrueModalOpen(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Icons.Zap size={15} />
              Accrue Realized Business
            </button>

            <button
              onClick={() => {
                setSelectedCommissions(pendingCommissions.map((c: any) => c.id));
                setIsPayoutModalOpen(true);
              }}
              disabled={pendingCommissions.length === 0}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                backgroundColor: isDarkMode ? "#FBBF24" : "#D97706",
                color: isDarkMode ? "#0B100E" : "#FFFFFF",
                border: "none",
                fontSize: "13px",
                fontWeight: 600,
                cursor: pendingCommissions.length === 0 ? "not-allowed" : "pointer",
                opacity: pendingCommissions.length === 0 ? 0.6 : 1,
              }}
            >
              <Icons.Rupee size={15} />
              Disburse Payouts ({pendingCommissions.length})
            </button>

            <button
              onClick={() => {
                setPartnerForm({
                  code: "",
                  name: "",
                  contactPerson: "",
                  mobile: "",
                  email: "",
                  partnerType: "HOTEL_CONCIERGE",
                  commissionModel: "TRAILING_REV_SHARE",
                  commissionRate: 5.0,
                  trailingMonths: 12,
                  panNumber: "",
                  gstin: "",
                  bankName: "",
                  accountNumber: "",
                  ifscCode: "",
                  upiId: "",
                  preferCredits: false,
                });
                setIsPartnerModalOpen(true);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 16px",
                borderRadius: "8px",
                backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                color: isDarkMode ? "#0B100E" : "#FFFFFF",
                border: "none",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Icons.Plus size={15} />
              New Affiliate Partner
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {statusMsg && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              backgroundColor: statusMsg.error ? (isDarkMode ? "#7F1D1D" : "#FEE2E2") : (isDarkMode ? "#064E3B" : "#ECFDF5"),
              color: statusMsg.error ? (isDarkMode ? "#FCA5A5" : "#991B1B") : (isDarkMode ? "#A7F3D0" : "#065F46"),
              border: `1px solid ${statusMsg.error ? "#EF4444" : "#10B981"}`,
              marginBottom: "20px",
              fontSize: "13px",
              fontWeight: 500,
            }}
          >
            {statusMsg.text}
          </div>
        )}

        {/* ─── Metric KPI Cards ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "10px",
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: colors.textMuted, fontWeight: 500 }}>Active B2B Partners</span>
              <Icons.Users size={16} style={{ color: colors.accent }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: colors.textPrimary, marginTop: "8px" }}>
              {metrics.activePartners || 0}
            </div>
            <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "4px" }}>
              {metrics.totalPartners || 0} registered in directory
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              borderRadius: "10px",
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: colors.textMuted, fontWeight: 500 }}>Bound Corporate Accounts</span>
              <Icons.Building size={16} style={{ color: "#3B82F6" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: colors.textPrimary, marginTop: "8px" }}>
              {metrics.totalReferredClients || 0}
            </div>
            <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "4px" }}>
              Attributed hotels & companies
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              borderRadius: "10px",
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: colors.textMuted, fontWeight: 500 }}>Pending Net Commissions</span>
              <Icons.Rupee size={16} style={{ color: isDarkMode ? "#FBBF24" : "#D97706" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: isDarkMode ? "#FBBF24" : "#D97706", marginTop: "8px" }}>
              ₹{((metrics.totalNetPendingPaise || 0) / 100).toFixed(2)}
            </div>
            <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "4px" }}>
              Statutory TDS withheld: ₹{((metrics.totalTdsPaise || 0) / 100).toFixed(2)}
            </div>
          </div>

          <div
            style={{
              padding: "16px 20px",
              borderRadius: "10px",
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", color: colors.textMuted, fontWeight: 500 }}>Disbursed Net Payouts</span>
              <Icons.CheckCircle size={16} style={{ color: "#059669" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: 700, color: "#059669", marginTop: "8px" }}>
              ₹{((metrics.totalNetPaidPaise || 0) / 100).toFixed(2)}
            </div>
            <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "4px" }}>
              Via NEFT, UPI & Barter Credits
            </div>
          </div>
        </div>

        {/* ─── Navigation Tabs ─── */}
        <div
          style={{
            display: "flex",
            borderBottom: `1px solid ${colors.border}`,
            marginBottom: "20px",
            gap: "8px",
          }}
        >
          <button
            onClick={() => setActiveTab("partners")}
            style={{
              padding: "10px 18px",
              border: "none",
              background: "none",
              borderBottom: activeTab === "partners" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
              color: activeTab === "partners" ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
              fontWeight: activeTab === "partners" ? 600 : 500,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Partner Directory ({partners.length})
          </button>

          <button
            onClick={() => setActiveTab("ledger")}
            style={{
              padding: "10px 18px",
              border: "none",
              background: "none",
              borderBottom: activeTab === "ledger" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
              color: activeTab === "ledger" ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
              fontWeight: activeTab === "ledger" ? 600 : 500,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Commission Ledger &amp; TDS ({recentCommissions.length})
          </button>

          <button
            onClick={() => setActiveTab("clients")}
            style={{
              padding: "10px 18px",
              border: "none",
              background: "none",
              borderBottom: activeTab === "clients" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
              color: activeTab === "clients" ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
              fontWeight: activeTab === "clients" ? 600 : 500,
              fontSize: "14px",
              cursor: "pointer",
            }}
          >
            Bound Corporate Accounts ({b2bCustomers.length})
          </button>
        </div>

        {/* ─── TAB 1: PARTNER DIRECTORY ─── */}
        {activeTab === "partners" && (
          <div>
            {/* Filter and Search Bar */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {["ALL", "HOTEL_CONCIERGE", "BRIDAL_DESIGNER", "CORPORATE_FACILITY", "UNIFORM_SUPPLIER", "INDEPENDENT_AGENT"].map((t) => (
                  <button
                    key={t}
                    onClick={() => setTypeFilter(t)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "6px",
                      border: `1px solid ${typeFilter === t ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                      backgroundColor: typeFilter === t ? (isDarkMode ? "rgba(45, 212, 191, 0.15)" : "#ECFDF5") : colors.card,
                      color: typeFilter === t ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {t === "ALL" ? "All Categories" : PARTNER_TYPE_LABELS[t] || t}
                  </button>
                ))}
              </div>

              <div style={{ position: "relative", minWidth: "260px" }}>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search partner by name or code..."
                  style={{
                    width: "100%",
                    padding: "7px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                  }}
                />
              </div>
            </div>

            {/* Partners Table */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "10px",
                border: `1px solid ${colors.border}`,
                overflowX: "auto",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textSecondary }}>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Partner &amp; Code</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Category</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Commission Model</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Bound Accounts</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Realized Volume</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Pending Commission</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPartners.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "32px", textAlign: "center", color: colors.textMuted }}>
                        No B2B affiliate partners found matching the filter. Click &ldquo;New Affiliate Partner&rdquo; to register one.
                      </td>
                    </tr>
                  ) : (
                    filteredPartners.map((p: any) => (
                      <tr key={p.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{p.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted, display: "flex", gap: "6px", alignItems: "center" }}>
                            <span style={{ fontWeight: 700, color: isDarkMode ? "#2DD4BF" : colors.accent }}>{p.code}</span>
                            <span>&bull;</span>
                            <span>{p.contactPerson} ({p.mobile})</span>
                          </div>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor: colors.cardSubtle,
                              border: `1px solid ${colors.border}`,
                              color: colors.textSecondary,
                            }}
                          >
                            {PARTNER_TYPE_LABELS[p.partnerType] || p.partnerType}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600 }}>
                            {p.commissionModel === "TRAILING_REV_SHARE" && `${p.commissionRate}% Rev-Share (${p.trailingMonths}mo)`}
                            {p.commissionModel === "FIXED_BOUNTY" && `₹${p.commissionRate} Bounty`}
                            {p.commissionModel === "UNIT_VOLUME_KICKBACK" && `₹${p.commissionRate}/garment`}
                          </div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>
                            {p.preferCredits ? "Store Credit Preference" : "Direct Bank Payout"}
                          </div>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                            {p.metrics?.clientCount || 0} clients
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                            ₹{((p.metrics?.totalClientRevenuePaise || 0) / 100).toFixed(2)}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              fontWeight: 700,
                              color: (p.metrics?.netPendingPaise || 0) > 0 ? (isDarkMode ? "#FBBF24" : "#D97706") : colors.textMuted,
                            }}
                          >
                            ₹{((p.metrics?.netPendingPaise || 0) / 100).toFixed(2)}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: p.isActive ? (isDarkMode ? "#064E3B" : "#ECFDF5") : (isDarkMode ? "#374151" : "#F3F4F6"),
                              color: p.isActive ? (isDarkMode ? "#A7F3D0" : "#065F46") : colors.textMuted,
                              fontWeight: 600,
                            }}
                          >
                            {p.isActive ? "ACTIVE" : "INACTIVE"}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px", textAlign: "right" }}>
                          <div style={{ display: "flex", justifyContent: "flex-end", gap: "6px" }}>
                            <button
                              onClick={() => {
                                setBindForm({ customerId: b2bCustomers[0]?.id || "", partnerId: p.id });
                                setIsBindModalOpen(true);
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontSize: "11px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Bind Account
                            </button>

                            <button
                              onClick={() => {
                                setPartnerForm({ ...p });
                                setIsPartnerModalOpen(true);
                              }}
                              style={{
                                padding: "5px 10px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontSize: "11px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB 2: COMMISSION LEDGER & TDS ─── */}
        {activeTab === "ledger" && (
          <div>
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "10px",
                border: `1px solid ${colors.border}`,
                overflowX: "auto",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textSecondary }}>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Date</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Partner</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Referred Corporate Client</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Gross Commission</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>TDS (5% 194H)</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Net Payable</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Status</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Payout Info</th>
                  </tr>
                </thead>
                <tbody>
                  {recentCommissions.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "32px", textAlign: "center", color: colors.textMuted }}>
                        No commission transactions accrued yet. Realize an invoice or click &ldquo;Accrue Realized Business&rdquo; to simulate.
                      </td>
                    </tr>
                  ) : (
                    recentCommissions.map((c: any) => (
                      <tr key={c.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "14px 16px", color: colors.textMuted, fontSize: "12px" }}>
                          {new Date(c.createdAt).toLocaleDateString()}
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{c.partner?.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{c.partner?.code}</div>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>
                            {c.customer?.companyName || c.customer?.name}
                          </div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{c.customer?.mobile}</div>
                        </td>

                        <td style={{ padding: "14px 16px", fontWeight: 600 }}>
                          ₹{(c.grossAmountPaise / 100).toFixed(2)}
                        </td>

                        <td style={{ padding: "14px 16px", color: "#DC2626", fontWeight: 600 }}>
                          -₹{(c.tdsDeductedPaise / 100).toFixed(2)}
                        </td>

                        <td style={{ padding: "14px 16px", fontWeight: 700, color: "#059669" }}>
                          ₹{(c.netPayablePaise / 100).toFixed(2)}
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor:
                                c.status === "PAID"
                                  ? isDarkMode ? "#064E3B" : "#ECFDF5"
                                  : isDarkMode ? "#78350F" : "#FEF3C7",
                              color:
                                c.status === "PAID"
                                  ? isDarkMode ? "#A7F3D0" : "#065F46"
                                  : isDarkMode ? "#FDE68A" : "#92400E",
                              fontWeight: 600,
                            }}
                          >
                            {c.status}
                          </span>
                        </td>

                        <td style={{ padding: "14px 16px", fontSize: "12px", color: colors.textMuted }}>
                          {c.status === "PAID" ? (
                            <div>
                              <div>{c.payoutMethod || "NEFT"}</div>
                              <div style={{ fontSize: "10px" }}>{c.paymentReference}</div>
                            </div>
                          ) : (
                            <span>Awaiting Disbursal</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB 3: BOUND CORPORATE ACCOUNTS ─── */}
        {activeTab === "clients" && (
          <div>
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "10px",
                border: `1px solid ${colors.border}`,
                overflowX: "auto",
              }}
            >
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px", textAlign: "left" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}`, color: colors.textSecondary }}>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Company Name</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Contact Person &amp; Phone</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>GSTIN</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600 }}>Attributed Affiliate Partner</th>
                    <th style={{ padding: "12px 16px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {b2bCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ padding: "32px", textAlign: "center", color: colors.textMuted }}>
                        No B2B accounts registered in the system yet.
                      </td>
                    </tr>
                  ) : (
                    b2bCustomers.map((cust: any) => (
                      <tr key={cust.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "14px 16px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>
                            {cust.companyName || cust.name}
                          </div>
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          <div>{cust.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{cust.mobile}</div>
                        </td>

                        <td style={{ padding: "14px 16px", color: colors.textMuted, fontSize: "12px" }}>
                          {cust.gstin || "Unregistered"}
                        </td>

                        <td style={{ padding: "14px 16px" }}>
                          {cust.affiliatePartner ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "4px 8px",
                                borderRadius: "4px",
                                backgroundColor: isDarkMode ? "#064E3B" : "#ECFDF5",
                                color: isDarkMode ? "#A7F3D0" : "#065F46",
                                fontWeight: 600,
                                fontSize: "12px",
                              }}
                            >
                              <Icons.CheckCircle size={13} />
                              {cust.affiliatePartner.name} ({cust.affiliatePartner.code})
                            </span>
                          ) : (
                            <span style={{ color: colors.textMuted, fontSize: "12px" }}>
                              Direct (No Affiliate)
                            </span>
                          )}
                        </td>

                        <td style={{ padding: "14px 16px", textAlign: "right" }}>
                          <button
                            onClick={() => {
                              setBindForm({ customerId: cust.id, partnerId: cust.affiliatePartnerId || partners[0]?.id || "" });
                              setIsBindModalOpen(true);
                            }}
                            style={{
                              padding: "5px 12px",
                              borderRadius: "4px",
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              color: colors.textPrimary,
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {cust.affiliatePartner ? "Change Partner" : "Bind Partner"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ───────────── MODAL 1: NEW / EDIT PARTNER ───────────── */}
        {isPartnerModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "600px",
                maxHeight: "90vh",
                overflowY: "auto",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: colors.textPrimary }}>
                  {partnerForm.id ? "Edit Affiliate Partner" : "Register New B2B Referral Partner"}
                </h3>
                <button
                  onClick={() => setIsPartnerModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Partner / Entity Name</label>
                    <input
                      value={partnerForm.name}
                      onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                      placeholder="e.g. Radisson Blu Coimbatore"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Referral Code (Uppercase)</label>
                    <input
                      value={partnerForm.code}
                      disabled={!!partnerForm.id}
                      onChange={(e) => setPartnerForm({ ...partnerForm, code: e.target.value })}
                      placeholder="e.g. RADISSON-CBE"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: partnerForm.id ? colors.cardSubtle : colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Contact Person</label>
                    <input
                      value={partnerForm.contactPerson}
                      onChange={(e) => setPartnerForm({ ...partnerForm, contactPerson: e.target.value })}
                      placeholder="e.g. Rajesh Kumar (Head Concierge)"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Mobile Phone</label>
                    <input
                      value={partnerForm.mobile}
                      onChange={(e) => setPartnerForm({ ...partnerForm, mobile: e.target.value })}
                      placeholder="e.g. 9842100000"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Partner Category</label>
                    <select
                      value={partnerForm.partnerType}
                      onChange={(e) => setPartnerForm({ ...partnerForm, partnerType: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="HOTEL_CONCIERGE">Hotel &amp; Homestay Concierge</option>
                      <option value="BRIDAL_DESIGNER">Bridal Boutique &amp; Studio</option>
                      <option value="CORPORATE_FACILITY">Corporate Facility &amp; HR</option>
                      <option value="UNIFORM_SUPPLIER">Uniform &amp; Scrubs Distributor</option>
                      <option value="INDEPENDENT_AGENT">Independent Aggregator</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Commission Model</label>
                    <select
                      value={partnerForm.commissionModel}
                      onChange={(e) => setPartnerForm({ ...partnerForm, commissionModel: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="TRAILING_REV_SHARE">Trailing Rev-Share (% of Monthly Realized)</option>
                      <option value="FIXED_BOUNTY">Fixed Onboarding Bounty (One-Time)</option>
                      <option value="UNIT_VOLUME_KICKBACK">Per-Garment Volume Kickback (₹/item)</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      {partnerForm.commissionModel === "TRAILING_REV_SHARE" ? "Commission Rate (%)" : "Bounty / Kickback Rate (₹)"}
                    </label>
                    <input
                      type="number"
                      value={partnerForm.commissionRate}
                      onChange={(e) => setPartnerForm({ ...partnerForm, commissionRate: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  {partnerForm.commissionModel === "TRAILING_REV_SHARE" && (
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Lifespan (Months)</label>
                      <input
                        type="number"
                        value={partnerForm.trailingMonths}
                        onChange={(e) => setPartnerForm({ ...partnerForm, trailingMonths: Number(e.target.value) })}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>
                  )}
                </div>

                {/* Tax & Banking Section */}
                <div style={{ borderTop: `1px solid ${colors.border}`, paddingTop: "12px" }}>
                  <div style={{ fontSize: "12px", fontWeight: 700, color: colors.textPrimary, marginBottom: "8px" }}>
                    Tax &amp; Settlement Details (Section 194H 5% TDS)
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>PAN Number</label>
                      <input
                        value={partnerForm.panNumber || ""}
                        onChange={(e) => setPartnerForm({ ...partnerForm, panNumber: e.target.value })}
                        placeholder="e.g. ABCDE1234F"
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "2px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>UPI VPA ID</label>
                      <input
                        value={partnerForm.upiId || ""}
                        onChange={(e) => setPartnerForm({ ...partnerForm, upiId: e.target.value })}
                        placeholder="e.g. radisson@icici"
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "2px",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginTop: "8px" }}>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>Bank Name</label>
                      <input
                        value={partnerForm.bankName || ""}
                        onChange={(e) => setPartnerForm({ ...partnerForm, bankName: e.target.value })}
                        placeholder="HDFC Bank"
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "2px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>Account Number</label>
                      <input
                        value={partnerForm.accountNumber || ""}
                        onChange={(e) => setPartnerForm({ ...partnerForm, accountNumber: e.target.value })}
                        placeholder="50100234567890"
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "2px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>IFSC Code</label>
                      <input
                        value={partnerForm.ifscCode || ""}
                        onChange={(e) => setPartnerForm({ ...partnerForm, ifscCode: e.target.value })}
                        placeholder="HDFC0001234"
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "2px",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: "12px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={partnerForm.preferCredits}
                        onChange={(e) => setPartnerForm({ ...partnerForm, preferCredits: e.target.checked })}
                      />
                      <span>Prefer Barter Store Credits (Dry cleaning wallet credits with +20% bonus instead of cash)</span>
                    </label>
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsPartnerModalOpen(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={isSaving}
                  onClick={async () => {
                    const action = partnerForm.id ? "update_partner" : "create_partner";
                    const ok = await postAction(action, partnerForm);
                    if (ok) setIsPartnerModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                  }}
                >
                  {isSaving ? "Saving..." : partnerForm.id ? "Update Partner" : "Register Partner"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── MODAL 2: BIND CLIENT TO PARTNER ───────────── */}
        {isBindModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Bind Corporate Client to Partner
                </h3>
                <button
                  onClick={() => setIsBindModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Corporate Account</label>
                  <select
                    value={bindForm.customerId}
                    onChange={(e) => setBindForm({ ...bindForm, customerId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    {b2bCustomers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName || c.name} ({c.mobile})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Attributed Affiliate Partner</label>
                  <select
                    value={bindForm.partnerId}
                    onChange={(e) => setBindForm({ ...bindForm, partnerId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    <option value="">Direct (Remove Attribution)</option>
                    {partners.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.code}) • {PARTNER_TYPE_LABELS[p.partnerType] || p.partnerType}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsBindModalOpen(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={isSaving}
                  onClick={async () => {
                    const ok = await postAction("bind_customer", bindForm);
                    if (ok) setIsBindModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                  }}
                >
                  {isSaving ? "Binding..." : "Save Attribution"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── MODAL 3: ACCRUE REALIZED COMMISSION ───────────── */}
        {isAccrueModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "480px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Accrue Realized B2B Commission
                </h3>
                <button
                  onClick={() => setIsAccrueModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Affiliate Partner</label>
                  <select
                    value={accrueForm.partnerId}
                    onChange={(e) => setAccrueForm({ ...accrueForm, partnerId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    {partners.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.code}) • {p.commissionRate}% {MODEL_LABELS[p.commissionModel]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Referred Corporate Client</label>
                  <select
                    value={accrueForm.customerId}
                    onChange={(e) => setAccrueForm({ ...accrueForm, customerId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    {b2bCustomers.map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName || c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Realized Invoice (₹)</label>
                    <input
                      type="number"
                      value={accrueForm.amountRupees}
                      onChange={(e) => setAccrueForm({ ...accrueForm, amountRupees: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Invoice / Contract ID</label>
                    <input
                      value={accrueForm.invoiceId}
                      onChange={(e) => setAccrueForm({ ...accrueForm, invoiceId: e.target.value })}
                      placeholder="e.g. INV-B2B-1001"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                {/* Calculation Preview */}
                {(() => {
                  const selPartner = partners.find((p: any) => p.id === accrueForm.partnerId);
                  const rate = selPartner?.commissionRate || 5;
                  const gross = Math.round(accrueForm.amountRupees * (rate / 100));
                  const tds = Math.round(gross * 0.05);
                  const net = gross - tds;
                  return (
                    <div
                      style={{
                        padding: "12px",
                        borderRadius: "8px",
                        backgroundColor: colors.cardSubtle,
                        border: `1px solid ${colors.border}`,
                        fontSize: "12px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <span>Gross Commission ({rate}%):</span>
                        <strong>₹{gross.toFixed(2)}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", color: "#DC2626" }}>
                        <span>Statutory TDS (5% Sec 194H):</span>
                        <strong>-₹{tds.toFixed(2)}</strong>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", borderTop: `1px dashed ${colors.border}`, paddingTop: "4px", color: "#059669" }}>
                        <span style={{ fontWeight: 700 }}>Net Payable to Partner:</span>
                        <span style={{ fontWeight: 700 }}>₹{net.toFixed(2)}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsAccrueModalOpen(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={isSaving}
                  onClick={async () => {
                    const ok = await postAction("accrue_commission", {
                      partnerId: accrueForm.partnerId,
                      customerId: accrueForm.customerId,
                      amountPaise: Math.round(accrueForm.amountRupees * 100),
                      invoiceId: accrueForm.invoiceId,
                      itemCount: accrueForm.itemCount,
                    });
                    if (ok) setIsAccrueModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                  }}
                >
                  {isSaving ? "Accruing..." : "Confirm Accrual"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── MODAL 4: DISBURSE PAYOUT BATCH ───────────── */}
        {isPayoutModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "500px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Disburse Commission Settlement Batch
                </h3>
                <button
                  onClick={() => setIsPayoutModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div
                  style={{
                    padding: "12px",
                    borderRadius: "8px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    fontSize: "13px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                    <span>Selected Transactions:</span>
                    <strong>{selectedCommissions.length}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#059669", fontWeight: 700 }}>
                    <span>Total Net Disbursal:</span>
                    <span>
                      ₹
                      {(
                        pendingCommissions
                          .filter((c: any) => selectedCommissions.includes(c.id))
                          .reduce((sum: number, c: any) => sum + c.netPayablePaise, 0) / 100
                      ).toFixed(2)}
                    </span>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Payout Method</label>
                  <select
                    value={payoutForm.payoutMethod}
                    onChange={(e) => setPayoutForm({ ...payoutForm, payoutMethod: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    <option value="NEFT">Bank Transfer (NEFT / RTGS)</option>
                    <option value="UPI">Instant UPI VPA Transfer</option>
                    <option value="STORE_CREDIT">Fabricare Store Credits (Barter)</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Bank UTR / Reference Number
                  </label>
                  <input
                    value={payoutForm.paymentReference}
                    onChange={(e) => setPayoutForm({ ...payoutForm, paymentReference: e.target.value })}
                    placeholder="e.g. UTR-20261031-HDFC-998811"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsPayoutModalOpen(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={isSaving || selectedCommissions.length === 0}
                  onClick={async () => {
                    const ok = await postAction("process_payout", {
                      commissionIds: selectedCommissions,
                      payoutMethod: payoutForm.payoutMethod,
                      paymentReference: payoutForm.paymentReference,
                    });
                    if (ok) setIsPayoutModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#FBBF24" : "#D97706",
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                  }}
                >
                  {isSaving ? "Processing..." : "Disburse Settlement"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
