"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface CustomerRecord {
  id: string;
  name: string;
  mobile: string;
  alternateMobile?: string | null;
  email: string | null;
  isB2B?: boolean;
  companyName?: string | null;
  gstin?: string | null;
  companyAddress?: string | null;
  creditDays?: number | null;
  loyaltyTier: string | null;
  walletBalancePaise: number;
  starchPreference: string | null;
  isHypoallergenic: boolean;
  createdAt: string;
  _count?: { orders: number };
}

export default function CustomersManagementPage() {
  const { colors, isDarkMode } = useTheme();

  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [clientView, setClientView] = useState<"ALL" | "B2C" | "B2B">("ALL");
  const [showAddModal, setShowAddModal] = useState(false);
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // New Retail Customer Form State
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [newEmail, setNewEmail] = useState("");

  // New Corporate B2B Form State
  const [companyForm, setCompanyForm] = useState({
    companyName: "",
    gstin: "",
    contactPerson: "",
    mobile: "",
    email: "",
    companyAddress: "",
    creditDays: 30,
  });

  const fetchCustomers = async (query = "") => {
    try {
      setLoading(true);
      const url = query ? `/api/customers?q=${encodeURIComponent(query)}` : `/api/customers`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
      }
    } catch (err) {
      console.error("Failed to load customers:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers(searchQuery);
  }, [searchQuery]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newMobile.trim()) return;

    try {
      setActionLoading(true);
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          mobile: newMobile,
          email: newEmail || undefined,
          isB2B: false,
        }),
      });

      if (res.ok) {
        setShowAddModal(false);
        setNewName("");
        setNewMobile("");
        setNewEmail("");
        await fetchCustomers();
      } else {
        const err = await res.json();
        alert(err.error || "Failed to create customer");
      }
    } catch (err) {
      console.error("Failed to create customer:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyForm.companyName.trim() || !companyForm.mobile.trim()) {
      alert("Company Name and Contact Mobile are required");
      return;
    }

    try {
      setActionLoading(true);
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyForm.contactPerson.trim() || companyForm.companyName.trim(),
          mobile: companyForm.mobile.trim(),
          email: companyForm.email.trim() || undefined,
          isB2B: true,
          companyName: companyForm.companyName.trim(),
          gstin: companyForm.gstin.trim() || undefined,
          companyAddress: companyForm.companyAddress.trim() || undefined,
          creditDays: Number(companyForm.creditDays) || 30,
          confirmDuplicate: true,
        }),
      });

      if (res.ok) {
        setShowAddCompanyModal(false);
        setCompanyForm({
          companyName: "",
          gstin: "",
          contactPerson: "",
          mobile: "",
          email: "",
          companyAddress: "",
          creditDays: 30,
        });
        setClientView("B2B");
        await fetchCustomers();
      } else {
        const err = await res.json();
        alert(err.error || err.warning || "Failed to create corporate company");
      }
    } catch (err) {
      console.error("Failed to create company:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const formatRupees = (paise: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format((paise || 0) / 100);
  };

  const getTierStyle = (tier: string | null) => {
    switch (tier) {
      case "VIP":
        return {
          bg: isDarkMode ? "rgba(168, 85, 247, 0.15)" : "#F3E8FF",
          color: isDarkMode ? "#C084FC" : "#7E22CE",
          border: isDarkMode ? "rgba(168, 85, 247, 0.3)" : "#E9D5FF",
        };
      case "GOLD":
        return {
          bg: isDarkMode ? "rgba(245, 158, 11, 0.15)" : "#FEF3C7",
          color: isDarkMode ? "#FCD34D" : "#B45309",
          border: isDarkMode ? "rgba(245, 158, 11, 0.3)" : "#FDE68A",
        };
      case "SILVER":
        return {
          bg: isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF",
          color: isDarkMode ? "#93C5FD" : "#1D4ED8",
          border: isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#BFDBFE",
        };
      default:
        return {
          bg: isDarkMode ? "rgba(107, 114, 128, 0.15)" : "#F3F4F6",
          color: isDarkMode ? "#9CA3AF" : "#4B5563",
          border: isDarkMode ? "rgba(107, 114, 128, 0.3)" : "#E5E7EB",
        };
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Customer Directory" }]}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      headerActions={
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <button
            onClick={() => setShowAddCompanyModal(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: isDarkMode ? "#0F766E" : "#0D9488",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Icons.Plus size={16} />
            + Add Company (B2B)
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              backgroundColor: "#173D32",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <Icons.Plus size={16} />
            Add Customer
          </button>
        </div>
      }
    >
      <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "40px" }}>
        {/* Header Title */}
        <div style={{ marginBottom: "24px" }}>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 600,
              color: colors.textPrimary,
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Customer Profiles & Unified CRM
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            Unified multi-store customer directory, order histories, VIP loyalty tiers, and garment preferences.
          </p>
        </div>

        {/* Top KPI Metrics Bar */}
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
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Total Active Customers
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {customers.length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              VIP & Gold Tier Clients
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#7E22CE",
                marginTop: "6px",
              }}
            >
              {customers.filter((c) => c.loyaltyTier === "VIP" || c.loyaltyTier === "GOLD").length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Repeat Customers
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {customers.filter((c) => (c._count?.orders || 0) > 1).length}
            </div>
          </div>

          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "16px 20px",
            }}
          >
            <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
              Hypoallergenic Profiles
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#2563EB",
                marginTop: "6px",
              }}
            >
              {customers.filter((c) => c.isHypoallergenic).length}
            </div>
          </div>
        </div>

        {/* Customer Search & Filter Bar */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.borderSubtle}`,
            borderRadius: "8px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, maxWidth: "400px" }}>
            <Icons.Search size={16} style={{ color: colors.textMuted }} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, mobile (+91), or code..."
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                outline: "none",
                fontSize: "13px",
                color: colors.textPrimary,
              }}
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              {(["ALL", "B2C", "B2B"] as const).map((view) => {
                const isSel = clientView === view;
                const count =
                  view === "ALL"
                    ? customers.length
                    : view === "B2C"
                    ? customers.filter((c) => !c.isB2B).length
                    : customers.filter((c) => c.isB2B).length;
                const label =
                  view === "ALL"
                    ? `All Profiles (${count})`
                    : view === "B2C"
                    ? `Retail B2C (${count})`
                    : `Corporate B2B (${count})`;
                return (
                  <button
                    key={view}
                    onClick={() => setClientView(view)}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: 600,
                      border: `1px solid ${isSel ? colors.accent : colors.borderSubtle}`,
                      backgroundColor: isSel ? (isDarkMode ? "#1A2E26" : "#E8F5E9") : colors.card,
                      color: isSel ? (isDarkMode ? "#34D399" : "#0D9488") : colors.textSecondary,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => fetchCustomers(searchQuery)}
              style={{
                backgroundColor: "transparent",
                color: colors.textSecondary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icons.Refresh size={14} />
              Refresh
            </button>
          </div>
        </div>

        {/* Customers Table */}
        {loading ? (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "48px",
              textAlign: "center",
              color: colors.textSecondary,
              fontSize: "14px",
            }}
          >
            Loading customer profiles...
          </div>
        ) : customers.length === 0 ? (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              padding: "48px",
              textAlign: "center",
              color: colors.textSecondary,
            }}
          >
            <div style={{ marginBottom: "12px", display: "inline-block" }}>
              <Icons.Customers size={36} style={{ opacity: 0.5 }} />
            </div>
            <div style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary }}>
              No customers found
            </div>
            <div style={{ fontSize: "13px", marginTop: "4px" }}>
              Try a different search query or click &quot;Add Customer&quot; to create a new profile.
            </div>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderBottom: `1px solid ${colors.borderSubtle}`,
                    fontSize: "12px",
                    color: colors.textSecondary,
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Client / Company Name</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Contact Number</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Client Type / Tier</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Total Orders</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Wallet Balance</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Billing Terms</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers
                  .filter((c) => {
                    if (clientView === "B2B") return Boolean(c.isB2B);
                    if (clientView === "B2C") return !c.isB2B;
                    return true;
                  })
                  .map((c) => {
                  const tStyle = getTierStyle(c.loyaltyTier);

                  return (
                    <tr
                      key={c.id}
                      style={{
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        fontSize: "13px",
                      }}
                    >
                      <td style={{ padding: "14px 18px" }}>
                        {c.isB2B ? (
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <span
                                style={{
                                  fontSize: "9px",
                                  fontWeight: 800,
                                  padding: "2px 6px",
                                  borderRadius: "3px",
                                  backgroundColor: isDarkMode ? "#134E4A" : "#CCFBF1",
                                  color: isDarkMode ? "#2DD4BF" : "#0F766E",
                                  letterSpacing: "0.5px",
                                }}
                              >
                                B2B COMPANY
                              </span>
                              <span style={{ fontWeight: 700, color: colors.textPrimary, fontSize: "14px" }}>
                                {c.companyName || c.name}
                              </span>
                            </div>
                            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                              Rep: {c.name} {c.email ? `• ${c.email}` : ""}
                            </div>
                            {c.gstin && (
                              <div style={{ fontSize: "11px", color: colors.accent, fontFamily: "monospace", marginTop: "2px", fontWeight: 600 }}>
                                GSTIN: {c.gstin} {c.creditDays ? `• Net ${c.creditDays}d Credit` : ""}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontWeight: 600, color: colors.textPrimary }}>{c.name}</div>
                            {c.email && (
                              <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>{c.email}</div>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", color: colors.textPrimary }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                          <Icons.Phone size={13} style={{ color: colors.textMuted }} />
                          {c.mobile}
                        </span>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        {c.isB2B ? (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor: isDarkMode ? "#134E4A" : "#E6FFFA",
                              color: isDarkMode ? "#2DD4BF" : "#0D9488",
                              border: `1px solid ${colors.accent}`,
                            }}
                          >
                            CORPORATE
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor: tStyle.bg,
                              color: tStyle.color,
                              border: `1px solid ${tStyle.border}`,
                            }}
                          >
                            {c.loyaltyTier || "STANDARD"}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", fontWeight: 600, color: colors.textPrimary }}>
                        {c._count?.orders ?? 0} orders
                      </td>

                      <td style={{ padding: "14px 18px", fontWeight: 500, color: colors.textPrimary }}>
                        {formatRupees(c.walletBalancePaise)}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        {c.isB2B ? (
                          <span style={{ fontSize: "11px", fontWeight: 600, padding: "2px 8px", borderRadius: "4px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}`, color: colors.textSecondary }}>
                            Net {c.creditDays || 30} Days
                          </span>
                        ) : (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                            {c.starchPreference && (
                              <span
                                style={{
                                  fontSize: "11px",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
                                  color: colors.textSecondary,
                                }}
                              >
                                Starch: {c.starchPreference}
                              </span>
                            )}
                            {c.isHypoallergenic && (
                              <span
                                style={{
                                  fontSize: "11px",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                  backgroundColor: isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF",
                                  color: isDarkMode ? "#93C5FD" : "#1D4ED8",
                                }}
                              >
                                Hypoallergenic
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                          {c.isB2B && (
                            <a
                              href={`/pos?customerId=${c.id}&b2b=true`}
                              style={{
                                backgroundColor: isDarkMode ? "#0F766E" : "#0D9488",
                                color: "#FFFFFF",
                                borderRadius: "6px",
                                padding: "5px 10px",
                                fontSize: "11px",
                                fontWeight: 600,
                                textDecoration: "none",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Icons.Invoices size={12} />
                              Bill GST Invoice
                            </a>
                          )}
                          <button
                            onClick={() => {
                              setSearchQuery(c.mobile);
                            }}
                            style={{
                              backgroundColor: "transparent",
                              color: "#2563EB",
                              border: `1px solid #BFDBFE`,
                              borderRadius: "6px",
                              padding: "5px 10px",
                              fontSize: "12px",
                              cursor: "pointer",
                            }}
                          >
                            View Orders
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal: Add Corporate B2B Company */}
        {showAddCompanyModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 100,
              padding: "20px",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                width: "100%",
                maxWidth: "540px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Register Corporate Account / Company (B2B)
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textSecondary }}>
                    Enable GST tax invoicing, corporate credit terms, and separate B2B ledger billing.
                  </p>
                </div>
                <button onClick={() => setShowAddCompanyModal(false)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}>
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateCompany}>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Company Legal Name *
                    </label>
                    <input
                      required
                      value={companyForm.companyName}
                      onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                      placeholder="e.g. Le Méridien Hotel & Resorts"
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        GSTIN (15 Digits) *
                      </label>
                      <input
                        required
                        maxLength={15}
                        value={companyForm.gstin}
                        onChange={(e) => setCompanyForm({ ...companyForm, gstin: e.target.value.toUpperCase() })}
                        placeholder="33AAAAA0000A1Z5"
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box", fontFamily: "monospace" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Payment Terms (Credit Days)
                      </label>
                      <select
                        value={companyForm.creditDays}
                        onChange={(e) => setCompanyForm({ ...companyForm, creditDays: Number(e.target.value) })}
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px" }}
                      >
                        <option value={7}>Net 7 Days</option>
                        <option value={15}>Net 15 Days</option>
                        <option value={30}>Net 30 Days</option>
                        <option value={45}>Net 45 Days</option>
                        <option value={60}>Net 60 Days</option>
                        <option value={0}>Immediate (Pay on Delivery)</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Contact Person Name
                      </label>
                      <input
                        value={companyForm.contactPerson}
                        onChange={(e) => setCompanyForm({ ...companyForm, contactPerson: e.target.value })}
                        placeholder="e.g. Purchase Manager"
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Contact Mobile *
                      </label>
                      <input
                        required
                        value={companyForm.mobile}
                        onChange={(e) => setCompanyForm({ ...companyForm, mobile: e.target.value })}
                        placeholder="+91 98430 55555"
                        style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Billing & Accounts Email
                    </label>
                    <input
                      type="email"
                      value={companyForm.email}
                      onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                      placeholder="accounts@lemeridien.com"
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Corporate Registered Address
                    </label>
                    <input
                      value={companyForm.companyAddress}
                      onChange={(e) => setCompanyForm({ ...companyForm, companyAddress: e.target.value })}
                      placeholder="e.g. 762 Avinashi Road, Coimbatore, Tamil Nadu 641018"
                      style={{ width: "100%", padding: "8px 12px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", marginTop: "4px", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowAddCompanyModal(false)}
                    style={{ padding: "8px 14px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontSize: "13px", cursor: "pointer" }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{ padding: "8px 18px", borderRadius: "6px", backgroundColor: isDarkMode ? "#0F766E" : "#0D9488", color: "#FFFFFF", border: "none", fontSize: "13px", fontWeight: 600, cursor: "pointer" }}
                  >
                    {actionLoading ? "Registering..." : "+ Register Corporate Company"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Add Customer */}
        {showAddModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.5)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 999,
              padding: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "460px",
                padding: "24px",
                boxShadow: "0 10px 25px rgba(0, 0, 0, 0.1)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "16px",
                }}
              >
                <h2
                  style={{
                    fontSize: "18px",
                    fontWeight: 600,
                    color: colors.textPrimary,
                    margin: 0,
                  }}
                >
                  Register Customer Profile
                </h2>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    color: colors.textMuted,
                    cursor: "pointer",
                    padding: "4px",
                  }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateCustomer}>
                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Customer Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Ramesh Krishnan"
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "14px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Mobile Number (+91 E.164) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value)}
                    placeholder="+91 98420 12345"
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <label
                    style={{
                      display: "block",
                      fontSize: "12px",
                      fontWeight: 500,
                      color: colors.textSecondary,
                      marginBottom: "6px",
                    }}
                  >
                    Email Address (Optional)
                  </label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="ramesh@example.com"
                    style={{
                      width: "100%",
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 12px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    style={{
                      backgroundColor: "transparent",
                      color: colors.textSecondary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "8px 16px",
                      fontSize: "13px",
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={actionLoading}
                    style={{
                      backgroundColor: "#173D32",
                      color: "#FFFFFF",
                      border: "none",
                      borderRadius: "6px",
                      padding: "8px 18px",
                      fontSize: "13px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    {actionLoading ? "Registering..." : "Save Customer"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
