"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function MasterControlsPage() {
  const { isDarkMode, colors } = useTheme();

  const [activeTab, setActiveTab] = useState<"pricing" | "customer360" | "claims" | "drawer">("pricing");
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [walletModalCust, setWalletModalCust] = useState<any>(null);
  const [walletCreditAmount, setWalletCreditAmount] = useState("500");
  const [walletCreditDesc, setWalletCreditDesc] = useState("Loyalty Passbook Bonus");
  const [isSubmittingWallet, setIsSubmittingWallet] = useState(false);

  // Claim modal
  const [selectedClaim, setSelectedClaim] = useState<any>(null);
  const [claimCompAmount, setClaimCompAmount] = useState("500");
  const [claimCompNotes, setClaimCompNotes] = useState("");
  const [isSubmittingClaim, setIsSubmittingClaim] = useState(false);

  // Drawer Reconcile state
  const [selectedDrawerSession, setSelectedDrawerSession] = useState<any>(null);
  const [actualCashInput, setActualCashInput] = useState("");
  const [drawerNotes, setDrawerNotes] = useState("");
  const [isSubmittingDrawer, setIsSubmittingDrawer] = useState(false);

  // Live Calculator Simulator State
  const [calcBasePrice, setCalcBasePrice] = useState(400); // ₹400 for suit
  const [calcFabric, setCalcFabric] = useState("SILK"); // +25%
  const [calcUrgency, setCalcUrgency] = useState("RUSH_24H"); // +50%
  const [calcStain, setCalcStain] = useState(true); // +₹150

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/master-controls");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {
      console.error("Master controls fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  // Quick Action Handlers
  const handleToggleModifier = async (mod: any) => {
    try {
      const res = await fetch("/api/admin/master-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_modifier",
          id: mod.id,
          isActive: !mod.isActive,
        }),
      });
      if (res.ok) {
        loadData();
      }
    } catch {}
  };

  const handleUpdateModifierPercentage = async (id: string, newPct: number) => {
    try {
      await fetch("/api/admin/master-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_modifier",
          id,
          percentageMultiplier: newPct,
        }),
      });
      loadData();
    } catch {}
  };

  const handleCreditWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletModalCust) return;
    setIsSubmittingWallet(true);
    try {
      const paise = Math.round(parseFloat(walletCreditAmount) * 100);
      const res = await fetch("/api/admin/master-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "wallet_credit",
          customerId: walletModalCust.id,
          amountPaise: paise,
          description: walletCreditDesc,
        }),
      });
      if (res.ok) {
        setWalletModalCust(null);
        loadData();
      }
    } finally {
      setIsSubmittingWallet(false);
    }
  };

  const handleResolveClaim = async (status: string, settlementType: string) => {
    if (!selectedClaim) return;
    setIsSubmittingClaim(true);
    try {
      const paise = Math.round(parseFloat(claimCompAmount) * 100);
      const res = await fetch("/api/admin/master-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resolve_claim",
          claimId: selectedClaim.id,
          status,
          compensationAmountPaise: status === "APPROVED" ? paise : 0,
          settlementType: status === "APPROVED" ? settlementType : undefined,
          notes: claimCompNotes,
        }),
      });
      if (res.ok) {
        setSelectedClaim(null);
        loadData();
      }
    } finally {
      setIsSubmittingClaim(false);
    }
  };

  const handleReconcileDrawer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrawerSession) return;
    setIsSubmittingDrawer(true);
    try {
      const paise = Math.round(parseFloat(actualCashInput) * 100);
      const res = await fetch("/api/admin/master-controls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "blind_reconcile_drawer",
          sessionId: selectedDrawerSession.id,
          actualCashPaise: paise,
          notes: drawerNotes,
        }),
      });
      if (res.ok) {
        setSelectedDrawerSession(null);
        setActualCashInput("");
        loadData();
      }
    } finally {
      setIsSubmittingDrawer(false);
    }
  };

  // Live Calculator computation
  const calcBreakdown = (() => {
    const base = calcBasePrice;
    const fabricMod = data?.modifiers?.find((m: any) => m.key === calcFabric);
    const urgencyMod = data?.modifiers?.find((m: any) => m.key === calcUrgency);
    const stainMod = data?.modifiers?.find((m: any) => m.key === "HEAVY_STAIN");

    const fabricAdd = fabricMod && fabricMod.isActive ? base * fabricMod.percentageMultiplier : 0;
    const urgencyAdd = urgencyMod && urgencyMod.isActive ? base * urgencyMod.percentageMultiplier : 0;
    const stainAdd = calcStain && stainMod && stainMod.isActive ? (stainMod.fixedPaise / 100) : 0;

    const total = base + fabricAdd + urgencyAdd + stainAdd;
    return { base, fabricAdd, urgencyAdd, stainAdd, total };
  })();

  const modifiers = data?.modifiers || [];
  const customers = data?.customers || [];
  const claims = data?.claims || [];
  const cashDrawers = data?.cashDrawers || [];

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Master Controls" }]}
      locations={data?.locations || []}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* Header */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ color: isDarkMode ? "#2DD4BF" : colors.accent }}>
              <Icons.Sliders size={22} />
            </span>
            <h1
              style={{
                fontSize: "clamp(20px, 2.5vw, 24px)",
                fontWeight: 700,
                color: colors.textPrimary,
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              Enterprise Master Controls & Governance
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: colors.textSecondary, margin: "4px 0 0 0" }}>
            Centralized policy configuration: dynamic pricing matrix, customer wardrobe DNA, quality claims, and shift cash auditing.
          </p>
        </div>

        {/* Tab Controls Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: colors.cardSubtle,
            border: `1px solid ${colors.border}`,
            borderRadius: "8px",
            padding: "4px",
            overflowX: "auto",
            maxWidth: "100%",
          }}
        >
          {[
            { id: "pricing", label: "Dynamic Pricing & Surcharges", icon: <Icons.Rupee size={15} /> },
            { id: "customer360", label: "Customer 360 & Wallets", icon: <Icons.Customers size={15} /> },
            { id: "claims", label: "Quality Claims & Disputes", icon: <Icons.Shield size={15} /> },
            { id: "drawer", label: "Blind Cash Drawer Auditing", icon: <Icons.CheckCircle size={15} /> },
          ].map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "7px 14px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: isSelected ? colors.card : "transparent",
                  color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  boxShadow: isSelected ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                  transition: "all 0.15s ease",
                }}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ─── TAB 1: DYNAMIC PRICING MATRIX ─── */}
        {activeTab === "pricing" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))", gap: "16px" }}>
            {/* Left: Active Modifiers Table */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "10px",
                border: `1px solid ${colors.border}`,
                padding: "20px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                    Surcharge Modifiers & Multipliers ({modifiers.length})
                  </div>
                  <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                    Applied dynamically to garment line items at counter POS and kiosks
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {modifiers.map((mod: any) => (
                  <div
                    key={mod.id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "12px 14px",
                      backgroundColor: mod.isActive ? colors.card : colors.cardSubtle,
                      opacity: mod.isActive ? 1 : 0.6,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>
                          {mod.name}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 600,
                            padding: "1px 5px",
                            borderRadius: "4px",
                            backgroundColor: colors.cardSubtle,
                            color: colors.textMuted,
                          }}
                        >
                          {mod.modifierType}
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                        Key: <span style={{ fontFamily: "monospace" }}>{mod.key}</span>
                        {mod.fixedPaise > 0 ? ` • Fixed Fee: ${formatRupees(mod.fixedPaise)}` : ""}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      {mod.percentageMultiplier > 0 && (
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <span style={{ fontSize: "12px", fontWeight: 700, color: colors.accent }}>
                            +{(mod.percentageMultiplier * 100).toFixed(0)}%
                          </span>
                        </div>
                      )}

                      <button
                        onClick={() => handleToggleModifier(mod)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "4px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: mod.isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.cardSubtle,
                          color: mod.isActive ? "#ffffff" : colors.textMuted,
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {mod.isActive ? "ACTIVE" : "DISABLED"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Live Interactive Price Breakdown Simulator */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "10px",
                border: `1px solid ${colors.border}`,
                padding: "20px",
                boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                  Live Tariff Calculation Engine
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px", marginBottom: "16px" }}>
                  Verify how dynamic modifiers compound on customer billing tickets
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Base Service & Garment
                    </label>
                    <select
                      value={calcBasePrice}
                      onChange={(e) => setCalcBasePrice(Number(e.target.value))}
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
                      <option value={400}>Dry Clean Suit (Base: ₹400)</option>
                      <option value={300}>Dry Clean Saree (Base: ₹300)</option>
                      <option value={120}>Dry Clean Shirt (Base: ₹120)</option>
                      <option value={800}>Bridal Lehenga (Base: ₹800)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Fabric Classification
                    </label>
                    <select
                      value={calcFabric}
                      onChange={(e) => setCalcFabric(e.target.value)}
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
                      <option value="SILK">Pure Silk / Kanchipuram (+25%)</option>
                      <option value="LINEN">Raw Linen (+15%)</option>
                      <option value="VELVET">Heavy Velvet (+30%)</option>
                      <option value="STANDARD">Standard Cotton / Wool (0%)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Turnaround Rush Multiplier
                    </label>
                    <select
                      value={calcUrgency}
                      onChange={(e) => setCalcUrgency(e.target.value)}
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
                      <option value="STANDARD">Standard 48–72h (+0%)</option>
                      <option value="RUSH_24H">Express 24-Hour (+50%)</option>
                      <option value="RUSH_6H">Emergency 6-Hour (+100% + ₹100)</option>
                    </select>
                  </div>

                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "13px", marginTop: "4px" }}>
                    <input
                      type="checkbox"
                      checked={calcStain}
                      onChange={(e) => setCalcStain(e.target.checked)}
                      style={{ width: "16px", height: "16px", accentColor: colors.accent }}
                    />
                    <span style={{ fontWeight: 500, color: colors.textPrimary }}>
                      Heavy Oil / Wine Solvent Pre-spotting (+₹150 fee)
                    </span>
                  </label>
                </div>
              </div>

              {/* Total Calculation Output */}
              <div
                style={{
                  backgroundColor: colors.cardSubtle,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "8px",
                  padding: "16px",
                  marginTop: "20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                  <span>Base Tariff:</span>
                  <span>₹{calcBreakdown.base.toFixed(0)}</span>
                </div>
                {calcBreakdown.fabricAdd > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                    <span>Fabric Surcharge:</span>
                    <span>+₹{calcBreakdown.fabricAdd.toFixed(0)}</span>
                  </div>
                )}
                {calcBreakdown.urgencyAdd > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                    <span>Turnaround Rush:</span>
                    <span>+₹{calcBreakdown.urgencyAdd.toFixed(0)}</span>
                  </div>
                )}
                {calcBreakdown.stainAdd > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                    <span>Solvent Spotting Fee:</span>
                    <span>+₹{calcBreakdown.stainAdd.toFixed(0)}</span>
                  </div>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "16px",
                    fontWeight: 700,
                    color: isDarkMode ? "#2DD4BF" : colors.accent,
                    paddingTop: "8px",
                    borderTop: `1px solid ${colors.border}`,
                    marginTop: "6px",
                  }}
                >
                  <span>Computed Tariff:</span>
                  <span>₹{calcBreakdown.total.toFixed(0)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: CUSTOMER 360 & PREPAID WALLET PASSBOOKS ─── */}
        {activeTab === "customer360" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
              padding: "20px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                  Customer 360 Wardrobe Profiles & Prepaid Passbooks ({customers.length})
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                  Starch, packaging preferences, hypoallergenic tags, and real-time passbook ledger balances
                </div>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>CUSTOMER</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>TIER</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>WARDROBE DNA</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>WALLET BALANCE</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary, textAlign: "right" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c: any) => (
                    <tr key={c.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: colors.textPrimary }}>{c.name}</div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>{c.mobile}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            padding: "2px 7px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 700,
                            backgroundColor: c.loyaltyTier === "VIP" ? "#FEF3C7" : colors.cardSubtle,
                            color: c.loyaltyTier === "VIP" ? "#B45309" : colors.textSecondary,
                          }}
                        >
                          {c.loyaltyTier || "STANDARD"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          {c.starchPreference && (
                            <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "4px", backgroundColor: colors.cardSubtle, color: colors.textSecondary }}>
                              Starch: {c.starchPreference}
                            </span>
                          )}
                          {c.packagingPreference && (
                            <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "4px", backgroundColor: colors.cardSubtle, color: colors.textSecondary }}>
                              Pack: {c.packagingPreference}
                            </span>
                          )}
                          {c.isHypoallergenic && (
                            <span style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "4px", backgroundColor: "#EFF6FF", color: "#1D4ED8", fontWeight: 600 }}>
                              Eco Baby-Care
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: c.walletBalancePaise > 0 ? colors.success : colors.textPrimary, fontSize: "14px" }}>
                          {formatRupees(c.walletBalancePaise)}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>
                          {c._count?.orders || 0} lifetime orders
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <button
                          onClick={() => setWalletModalCust(c)}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "6px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.card,
                            color: isDarkMode ? "#2DD4BF" : colors.accent,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                          }}
                        >
                          <Icons.Plus size={13} />
                          <span>Recharge Passbook</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ─── TAB 3: QUALITY CLAIMS & DISPUTES ─── */}
        {activeTab === "claims" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
              padding: "20px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                  Quality Inspection Escalations & Damage Claims ({claims.length})
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                  Garment defect audit, photo proof verification, and tiered settlement voucher authority
                </div>
              </div>
            </div>

            {claims.length === 0 ? (
              <div style={{ padding: "30px", textAlign: "center", color: colors.textMuted }}>
                No active quality defect claims reported across network stores.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {claims.map((claim: any) => (
                  <div
                    key={claim.id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "16px",
                      backgroundColor: colors.card,
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <div>
                        <span style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                          Claim #{claim.id.slice(-6)} • {claim.claimType.replace(/_/g, " ")}
                        </span>
                        <div style={{ fontSize: "12px", color: colors.textMuted, marginTop: "2px" }}>
                          Customer: <span style={{ color: colors.textPrimary, fontWeight: 500 }}>{claim.customer?.name}</span> ({claim.customer?.mobile}) • Garment: {claim.garment?.tagCode} ({claim.garment?.garmentType})
                        </div>
                      </div>

                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: claim.status === "APPROVED" ? colors.successLight : colors.warningLight,
                          color: claim.status === "APPROVED" ? colors.success : colors.warning,
                        }}
                      >
                        {claim.status}
                      </span>
                    </div>

                    <div style={{ fontSize: "13px", color: colors.textSecondary, backgroundColor: colors.cardSubtle, padding: "10px", borderRadius: "6px" }}>
                      {claim.notes || "Defect notes submitted by plant inspector / counter agent."}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", paddingTop: "8px", borderTop: `1px solid ${colors.border}` }}>
                      <div style={{ fontSize: "12px", color: colors.textMuted }}>
                        Settlement: <span style={{ fontWeight: 600, color: colors.textPrimary }}>{claim.settlementType || "Under Audit"}</span> • Approved by: {claim.approvedBy || "Pending"}
                      </div>

                      {claim.status === "PENDING" && (
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            onClick={() => setSelectedClaim(claim)}
                            style={{
                              padding: "6px 12px",
                              borderRadius: "6px",
                              border: "none",
                              backgroundColor: colors.accent,
                              color: "#ffffff",
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Resolve & Settle Claim
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── TAB 4: BLIND CASH DRAWER RECONCILIATION ─── */}
        {activeTab === "drawer" && (
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "10px",
              border: `1px solid ${colors.border}`,
              padding: "20px",
              boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                  Shift-End Blind Cash Drawer Audits ({cashDrawers.length})
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                  Staff counts actual drawer cash without knowing system expected total; prevents skimming & cross-location shortages
                </div>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>LOCATION</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>STATUS</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>OPENING FLOAT</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>ACTUAL COUNTED</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary }}>VARIANCE</th>
                    <th style={{ padding: "10px 14px", fontWeight: 600, color: colors.textSecondary, textAlign: "right" }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {cashDrawers.map((s: any) => (
                    <tr key={s.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: colors.textPrimary }}>{s.location?.name}</div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>{s.location?.code}</div>
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            padding: "2px 7px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: 700,
                            backgroundColor: s.status === "RECONCILED" ? colors.successLight : colors.warningLight,
                            color: s.status === "RECONCILED" ? colors.success : colors.warning,
                          }}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px", color: colors.textSecondary }}>
                        {formatRupees(s.openingFloatPaise)}
                      </td>
                      <td style={{ padding: "12px 14px", fontWeight: 600, color: colors.textPrimary }}>
                        {s.actualCashPaise !== null ? formatRupees(s.actualCashPaise) : "Uncounted"}
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        {s.variancePaise !== null ? (
                          <span style={{ fontWeight: 700, color: s.variancePaise === 0 ? colors.success : colors.danger }}>
                            {s.variancePaise === 0 ? "Exact 0 Tally" : `${s.variancePaise > 0 ? "+" : ""}${formatRupees(s.variancePaise)}`}
                          </span>
                        ) : (
                          <span style={{ color: colors.textMuted }}>Pending count</span>
                        )}
                      </td>
                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        {s.status !== "RECONCILED" && (
                          <button
                            onClick={() => setSelectedDrawerSession(s)}
                            style={{
                              padding: "5px 10px",
                              borderRadius: "6px",
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              color: isDarkMode ? "#2DD4BF" : colors.accent,
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Blind Close
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ─── MODAL 1: RECHARGE CUSTOMER PASSBOOK WALLET ─── */}
      {walletModalCust && (
        <div style={{ position: "fixed", inset: 0, zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={() => setWalletModalCust(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)" }} />
          <div style={{ position: "relative", backgroundColor: colors.card, borderRadius: "10px", border: `1px solid ${colors.border}`, width: "90%", maxWidth: "420px", padding: "20px", zIndex: 100000 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary, marginBottom: "4px" }}>
              Recharge Customer Passbook
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "16px" }}>
              {walletModalCust.name} ({walletModalCust.mobile}) • Current: {formatRupees(walletModalCust.walletBalancePaise)}
            </div>

            <form onSubmit={handleCreditWallet} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Credit Amount (₹)
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  value={walletCreditAmount}
                  onChange={(e) => setWalletCreditAmount(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Description / Passbook Package
                </label>
                <input
                  type="text"
                  required
                  value={walletCreditDesc}
                  onChange={(e) => setWalletCreditDesc(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setWalletModalCust(null)}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontWeight: 600, fontSize: "13px", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWallet}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "none", backgroundColor: colors.accent, color: "#ffffff", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}
                >
                  {isSubmittingWallet ? "Crediting..." : "Confirm Credit"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── MODAL 2: RESOLVE QUALITY CLAIM ─── */}
      {selectedClaim && (
        <div style={{ position: "fixed", inset: 0, zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={() => setSelectedClaim(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)" }} />
          <div style={{ position: "relative", backgroundColor: colors.card, borderRadius: "10px", border: `1px solid ${colors.border}`, width: "90%", maxWidth: "460px", padding: "20px", zIndex: 100000 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary, marginBottom: "4px" }}>
              Resolve Quality Defect Claim
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "16px" }}>
              Claim #{selectedClaim.id.slice(-6)} • {selectedClaim.customer?.name}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Compensation Voucher Amount (₹)
                </label>
                <input
                  type="number"
                  value={claimCompAmount}
                  onChange={(e) => setClaimCompAmount(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "14px", boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Resolution Notes
                </label>
                <textarea
                  rows={2}
                  value={claimCompNotes}
                  onChange={(e) => setClaimCompNotes(e.target.value)}
                  placeholder="Reason for approval or complimentary rework instructions..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => handleResolveClaim("REJECTED", "NONE")}
                  disabled={isSubmittingClaim}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.dangerLight, color: colors.danger, fontWeight: 600, fontSize: "12px", cursor: "pointer" }}
                >
                  Reject Claim
                </button>
                <button
                  type="button"
                  onClick={() => handleResolveClaim("APPROVED", "WALLET_CREDIT")}
                  disabled={isSubmittingClaim}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "none", backgroundColor: colors.accent, color: "#ffffff", fontWeight: 600, fontSize: "12px", cursor: "pointer" }}
                >
                  Approve Wallet Voucher
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── MODAL 3: BLIND CASH DRAWER CLOSE ─── */}
      {selectedDrawerSession && (
        <div style={{ position: "fixed", inset: 0, zIndex: 99999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div onClick={() => setSelectedDrawerSession(null)} style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", backdropFilter: "blur(2px)" }} />
          <div style={{ position: "relative", backgroundColor: colors.card, borderRadius: "10px", border: `1px solid ${colors.border}`, width: "90%", maxWidth: "420px", padding: "20px", zIndex: 100000 }}>
            <div style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary, marginBottom: "4px" }}>
              Blind Register Shift Close
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "16px" }}>
              Location: {selectedDrawerSession.location?.name} • Enter actual physical cash counted.
            </div>

            <form onSubmit={handleReconcileDrawer} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Physical Cash Counted (₹)
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 5200"
                  value={actualCashInput}
                  onChange={(e) => setActualCashInput(e.target.value)}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "15px", fontWeight: 700, boxSizing: "border-box" }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                  Closing Notes (Optional)
                </label>
                <input
                  type="text"
                  value={drawerNotes}
                  onChange={(e) => setDrawerNotes(e.target.value)}
                  placeholder="Shift notes..."
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg, color: colors.textPrimary, fontSize: "13px", boxSizing: "border-box" }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setSelectedDrawerSession(null)}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: `1px solid ${colors.border}`, backgroundColor: colors.card, color: colors.textSecondary, fontWeight: 600, fontSize: "13px", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDrawer}
                  style={{ flex: 1, padding: "8px", borderRadius: "6px", border: "none", backgroundColor: colors.accent, color: "#ffffff", fontWeight: 600, fontSize: "13px", cursor: "pointer" }}
                >
                  {isSubmittingDrawer ? "Calculating..." : "Submit Blind Close"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
