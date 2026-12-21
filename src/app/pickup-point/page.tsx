"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";
import { EodCloseCard } from "@/components/finance/EodCloseCard";

export default function PickupPointDashboard() {
  const { isDarkMode, colors } = useTheme();
  const [locations, setLocations] = useState<any[]>([]);
  const [selectedLocId, setSelectedLocId] = useState<string>("");
  const [assignedBranchName, setAssignedBranchName] = useState<string>("");
  const [staffName, setStaffName] = useState<string>("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hasOpenShift, setHasOpenShift] = useState(false);
  const [activeTab, setActiveTab] = useState<"READY" | "INTAKES" | "EOD">("READY");
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [handoverModalOrder, setHandoverModalOrder] = useState<any | null>(null);
  const [paymentCollectMethod, setPaymentCollectMethod] = useState<"CASH" | "UPI" | "CARD">("UPI");
  const [handoverSuccessMsg, setHandoverSuccessMsg] = useState<string | null>(null);
  const [isSubmittingHandover, setIsSubmittingHandover] = useState(false);

  // Load Pickup Points & Staff Assigned Branch
  useEffect(() => {
    Promise.all([
      fetch("/api/auth/me").then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/locations").then((r) => r.json()).catch(() => ({ locations: [] })),
    ]).then(([meData, locData]) => {
      const pps = (locData.locations || []).filter((l: any) => l.locationType === "PICKUP_POINT");
      setLocations(pps);
      const userLocId = meData?.user?.locationId;
      const userLocName = meData?.user?.locationName;
      if (meData?.user?.name) setStaffName(meData.user.name);
      if (userLocId) {
        setSelectedLocId(userLocId);
        setAssignedBranchName(userLocName || pps.find((l: any) => l.id === userLocId)?.name || "Assigned Branch");
      } else if (pps.length > 0) {
        setSelectedLocId(pps[0].id);
        setAssignedBranchName(pps[0].name || pps[0].code || "Pickup Point");
      }
    });
  }, []);

  // Live login/shift timer
  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Check if shift drawer is open for EOD reminder
  useEffect(() => {
    if (!selectedLocId) return;
    fetch(`/api/finance/cash-drawer?locationId=${selectedLocId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setHasOpenShift(Boolean(d.hasActiveSession));
      })
      .catch(() => {});
  }, [selectedLocId]);

  // Fetch Pickup Point Data
  const loadBranchData = async (locId: string) => {
    if (!locId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/pickup-point?locationId=${locId}`);
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLocId) {
      loadBranchData(selectedLocId);
    }
  }, [selectedLocId]);

  const handleConfirmHandover = async () => {
    if (!handoverModalOrder) return;
    setIsSubmittingHandover(true);
    try {
      const res = await fetch("/api/pickup-point", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "handover",
          orderId: handoverModalOrder.id,
          locationId: selectedLocId,
          paymentMethod: paymentCollectMethod,
          amountPaidPaise: handoverModalOrder.duePaise,
        }),
      });

      const resData = await res.json();
      if (res.ok) {
        setHandoverSuccessMsg(resData.message || "Order handed over successfully!");
        loadBranchData(selectedLocId);
        setTimeout(() => {
          setHandoverModalOrder(null);
          setHandoverSuccessMsg(null);
        }, 1800);
      } else {
        setHandoverSuccessMsg(`Error: ${resData.error || "Failed to handover"}`);
      }
    } catch {
      setHandoverSuccessMsg("Network error confirming handover.");
    } finally {
      setIsSubmittingHandover(false);
    }
  };

  const filteredReadyOrders = (data?.readyOrders || []).filter((o: any) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.orderNumber.toLowerCase().includes(q) ||
      o.customer.name.toLowerCase().includes(q) ||
      o.customer.mobile.includes(q)
    );
  });

  const stats = data?.stats || {
    bookedOrdersCount: 0,
    bookedGarmentsCount: 0,
    totalRevenuePaise: 0,
    readyOrdersCount: 0,
    awaitingDispatchCount: 0,
    overdueCount: 0,
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <AppShell breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Pickup Point Terminal" }]}>
      {staffName && (
        <div style={{ marginBottom: "12px", fontSize: "18px", fontWeight: 700, color: colors.textPrimary }}>
          {greeting}, {staffName}
        </div>
      )}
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
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "17px", fontWeight: "600", letterSpacing: "-0.2px" }}>
              Pickup Point Counter Station
            </h1>
            <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
              Customer intake, collection verification, hamper logistics & cash drawer till
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 600,
            }}
          >
            <span style={{ color: colors.textMuted, fontWeight: 500 }}>Branch:</span>
            <span>{assignedBranchName || locations.find((l) => l.id === selectedLocId)?.name || "Loading..."}</span>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              border: `1px solid ${colors.border}`,
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
            }}
            title="Active session duration"
          >
            <span>Shift Timer:</span>
            <span style={{ color: colors.textPrimary }}>
              {String(Math.floor(elapsedSeconds / 3600)).padStart(2, "0")}:
              {String(Math.floor((elapsedSeconds % 3600) / 60)).padStart(2, "0")}:
              {String(elapsedSeconds % 60).padStart(2, "0")}
            </span>
          </div>

          {hasOpenShift && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                border: `1px solid ${colors.accent}`,
                color: colors.accent,
                padding: "8px 12px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <span>EOD Reminder: Close shift drawer before sign out</span>
            </div>
          )}

          <Link
            href={`/pos?locationId=${selectedLocId}`}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              padding: "8px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <Icons.POS size={16} />
            <span>Open POS Register</span>
          </Link>
        </div>
      </div>

      <div style={{ padding: "28px 32px" }}>
        {/* ─── Metric KPI Cards ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          {/* Today's Booked Orders */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Today's Counter Intake</span>
              <span style={{ color: colors.accent }}><Icons.Orders size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              {stats.bookedOrdersCount} Orders
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              {stats.bookedGarmentsCount} garments · Rs. {(stats.totalRevenuePaise / 100).toLocaleString("en-IN")}
            </div>
          </div>

          {/* Ready for Customer Collection */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Ready for Collection</span>
              <span style={{ color: "#0D9488" }}><Icons.CheckCircle size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: "#0D9488" }}>
              {stats.readyOrdersCount} Orders
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Arrived from plant, collection OTP issued
            </div>
          </div>

          {/* Awaiting Van Dispatch to Plant */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Pending Van Dispatch</span>
              <span style={{ color: colors.accent }}><Icons.Truck size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              {stats.awaitingDispatchCount} Garments
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              At counter awaiting van hamper pickup
            </div>
          </div>

          {/* Overdue Unclaimed Orders */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Overdue Collections</span>
              <span style={{ color: stats.overdueCount > 0 ? "#DC2626" : colors.textMuted }}>
                <Icons.AlertTriangle size={16} />
              </span>
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: "700",
                marginTop: "10px",
                color: stats.overdueCount > 0 ? "#DC2626" : colors.textPrimary,
              }}
            >
              {stats.overdueCount} Orders
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Ready &gt; 5 days without pickup
            </div>
          </div>

          {/* Register Till Balance */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Cash Drawer Status</span>
              <span style={{ color: colors.accent }}><Icons.Rupee size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              {data?.cashDrawer ? "Active Session" : "Till Reconciled"}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              {data?.cashDrawer
                ? `Opening: Rs. ${(data.cashDrawer.openingCashPaise / 100).toFixed(0)}`
                : "Register balanced & closed"}
            </div>
          </div>
        </div>

        {/* ─── Main Two Column Grid ─── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "20px", alignItems: "start" }}>
          {/* ─── 3-Tab Navigation ─── */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
            {[
              { id: "READY" as const, label: `Ready for Pickup (${filteredReadyOrders.length})` },
              { id: "INTAKES" as const, label: `Recent Intakes (${(data?.recentOrders || []).length})` },
              { id: "EOD" as const, label: "EOD & Shift Close" },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: `1px solid ${isActive ? colors.accent : colors.border}`,
                    backgroundColor: isActive ? colors.accent : colors.card,
                    color: isActive ? "#FFFFFF" : colors.textPrimary,
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ─── LEFT COLUMN: Ready for Customer Collection ─── */}
          <div>
            {activeTab === "READY" && (
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "24px",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: `1px solid ${colors.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: "15px", fontWeight: "600" }}>
                    Customer Pickup Queue ({filteredReadyOrders.length})
                  </h2>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                    Verify collection, receive outstanding balance, and handover garments
                  </p>
                </div>

                {/* Search in Ready Queue */}
                <div style={{ position: "relative", width: "220px" }}>
                  <input
                    type="text"
                    placeholder="Search order or mobile..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px 8px 30px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      fontSize: "12px",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                  <span style={{ position: "absolute", left: "9px", top: "9px", color: colors.textMuted }}>
                    <Icons.Search size={14} />
                  </span>
                </div>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                  <thead>
                    <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
                      <th style={{ padding: "12px 16px", fontWeight: "600" }}>Order #</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600" }}>Customer</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600" }}>Items</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600" }}>Due Balance</th>
                      <th style={{ padding: "12px 16px", fontWeight: "600", textAlign: "right" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReadyOrders.map((ord: any) => (
                      <tr key={ord.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ fontWeight: 600, fontFamily: "monospace", color: colors.accent }}>
                            {ord.orderNumber}
                          </div>
                          {ord.isExpress && (
                            <span
                              style={{
                                fontSize: "9px",
                                fontWeight: 700,
                                backgroundColor: "#FEF3C7",
                                color: "#B45309",
                                padding: "1px 5px",
                                borderRadius: "3px",
                              }}
                            >
                              EXPRESS
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ fontWeight: 600 }}>{ord.customer?.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>{ord.customer?.mobile}</div>
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ fontWeight: 500 }}>{ord.itemCount} Garment(s)</div>
                          <div style={{ display: "flex", gap: "4px", marginTop: "3px", flexWrap: "wrap" }}>
                            {ord.garments?.slice(0, 3).map((g: any) => (
                              <span
                                key={g.id}
                                style={{
                                  fontSize: "10px",
                                  padding: "1px 5px",
                                  borderRadius: "3px",
                                  backgroundColor: colors.cardSubtle,
                                  border: `1px solid ${colors.border}`,
                                  fontFamily: "monospace",
                                }}
                              >
                                {g.tagCode}
                              </span>
                            ))}
                            {ord.garments?.length > 3 && (
                              <span style={{ fontSize: "10px", color: colors.textMuted }}>
                                +{ord.garments.length - 3} more
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          {ord.duePaise > 0 ? (
                            <div>
                              <div style={{ fontWeight: 700, color: "#DC2626" }}>
                                Rs. {(ord.duePaise / 100).toFixed(2)}
                              </div>
                              <span style={{ fontSize: "10px", color: colors.textMuted }}>Collect at Counter</span>
                            </div>
                          ) : (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 600,
                                padding: "2px 6px",
                                borderRadius: "4px",
                                backgroundColor: "#DCFCE7",
                                color: "#166534",
                              }}
                            >
                              PAID IN FULL
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px", textAlign: "right" }}>
                          <button
                            onClick={() => setHandoverModalOrder(ord)}
                            style={{
                              backgroundColor: colors.accent,
                              color: "#FFFFFF",
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              cursor: "pointer",
                              fontSize: "12px",
                              fontWeight: 600,
                            }}
                          >
                            Collect & Handover
                          </button>
                        </td>
                      </tr>
                    ))}
                    {filteredReadyOrders.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ padding: "36px", textAlign: "center", color: colors.textMuted }}>
                          {searchQuery
                            ? "No matching ready orders found."
                            : "All arrived garments have been collected by customers. Queue is clear!"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            )}

            {/* ─── Recent Intake Orders ─── */}
            {activeTab === "INTAKES" && (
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
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>Recent Counter Intakes</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "11px", color: colors.textMuted }}>
                    Recently booked customer jobs at {data?.location?.name || "this location"}
                  </p>
                </div>
                <Link
                  href="/admin/orders"
                  style={{ fontSize: "12px", color: colors.accent, fontWeight: 500, textDecoration: "none" }}
                >
                  View All Orders
                </Link>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
                  <thead>
                    <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
                      <th style={{ padding: "10px 16px", fontWeight: "600" }}>Order #</th>
                      <th style={{ padding: "10px 16px", fontWeight: "600" }}>Customer</th>
                      <th style={{ padding: "10px 16px", fontWeight: "600" }}>Items</th>
                      <th style={{ padding: "10px 16px", fontWeight: "600" }}>Total</th>
                      <th style={{ padding: "10px 16px", fontWeight: "600", textAlign: "right" }}>Stage</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data?.recentIntake || []).map((o: any) => (
                      <tr key={o.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                        <td style={{ padding: "10px 16px", fontFamily: "monospace", fontWeight: 600 }}>
                          {o.orderNumber}
                        </td>
                        <td style={{ padding: "10px 16px" }}>{o.customer?.name}</td>
                        <td style={{ padding: "10px 16px" }}>{o.itemCount} pcs</td>
                        <td style={{ padding: "10px 16px", fontWeight: 600 }}>
                          Rs. {(o.totalPaise / 100).toFixed(2)}
                        </td>
                        <td style={{ padding: "10px 16px", textAlign: "right" }}>
                          <span
                            style={{
                              fontSize: "10px",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: colors.cardSubtle,
                              color: colors.textSecondary,
                              border: `1px solid ${colors.border}`,
                            }}
                          >
                            {o.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            {activeTab === "EOD" && selectedLocId && (
              <div style={{ marginBottom: "24px" }}>
                <EodCloseCard locationId={selectedLocId} />
              </div>
            )}
          </div>

          {/* ─── RIGHT COLUMN: Branch Operations ─── */}
          <div>
            {/* Branch Details Card */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                padding: "20px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>{data?.location?.name}</h3>
                  <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                    Branch Code: {data?.location?.code}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "#DCFCE7",
                    color: "#166534",
                  }}
                >
                  COUNTER OPEN
                </span>
              </div>

              <div style={{ marginTop: "14px", fontSize: "12px", color: colors.textSecondary }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                  <Icons.Store size={14} />
                  <span>{data?.location?.address || "R.S. Puram West, Coimbatore"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Icons.Clock size={14} />
                  <span>{data?.location?.operatingHours || "08:30 AM - 08:30 PM (Daily)"}</span>
                </div>
              </div>
            </div>

            {/* Inbound & Outbound Van Manifests */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "20px",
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
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>Fleet Transit & Van Manifests</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "11px", color: colors.textMuted }}>
                    Central Plant shuttles & inter-branch custody
                  </p>
                </div>
                <Link
                  href="/driver"
                  style={{ fontSize: "11px", color: colors.accent, fontWeight: 500, textDecoration: "none" }}
                >
                  Fleet View
                </Link>
              </div>

              <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                {(data?.manifests || []).map((m: any) => (
                  <div
                    key={m.id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "12px",
                      backgroundColor: colors.cardSubtle,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 600, fontFamily: "monospace", fontSize: "12px" }}>{m.number}</span>
                        <span
                          style={{
                            fontSize: "9px",
                            fontWeight: 600,
                            padding: "1px 5px",
                            borderRadius: "3px",
                            backgroundColor: m.isIncoming ? "#E0E7FF" : "#FEF3C7",
                            color: m.isIncoming ? "#3730A3" : "#B45309",
                          }}
                        >
                          {m.isIncoming ? "FROM PLANT" : "TO PLANT"}
                        </span>
                      </div>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: m.status === "IN_TRANSIT" ? "#FEF3C7" : colors.card,
                          color: m.status === "IN_TRANSIT" ? "#B45309" : colors.textMuted,
                          border: `1px solid ${colors.border}`,
                        }}
                      >
                        {m.status}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "11px",
                        color: colors.textMuted,
                        marginTop: "8px",
                      }}
                    >
                      <div>
                        Driver: <strong style={{ color: colors.textPrimary }}>{m.driverName}</strong>
                      </div>
                      <div>
                        Van: <strong style={{ color: colors.textPrimary }}>{m.vehiclePlate}</strong>
                      </div>
                      <div>
                        Qty: <strong style={{ color: colors.textPrimary }}>{m.expectedCount} pcs</strong>
                      </div>
                    </div>
                  </div>
                ))}
                {(!data?.manifests || data.manifests.length === 0) && (
                  <div style={{ padding: "20px", textAlign: "center", color: colors.textMuted, fontSize: "12px" }}>
                    No active van transfers scheduled right now.
                  </div>
                )}
              </div>
            </div>

            {/* Quick Terminal Action Buttons */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: "14px", fontWeight: 600 }}>Quick Station Actions</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <Link
                  href={`/pos?locationId=${selectedLocId}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Tag size={16} />
                    <span>Customer Intake & Tag Printing</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>

                <Link
                  href="/driver"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Truck size={16} />
                    <span>Receive Van Hamper from Plant</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>

                <Link
                  href="/admin/finance"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Rupee size={16} />
                    <span>EOD Cash Till & Reconciliation</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Handover Confirmation Modal ─── */}
      {handoverModalOrder && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 100,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Verify Customer Handover"
            style={{
              backgroundColor: colors.card,
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
              padding: "24px",
              width: "100%",
              maxWidth: "440px",
              margin: "16px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Verify Customer Handover</h3>
                <div style={{ fontSize: "12px", color: colors.textMuted }}>
                  Order #{handoverModalOrder.orderNumber}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setHandoverModalOrder(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted, minWidth: "36px", minHeight: "36px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
              >
                <Icons.Close size={18} />
              </button>
            </div>

            <div
              style={{
                backgroundColor: colors.cardSubtle,
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                padding: "12px",
                marginBottom: "16px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span>Customer:</span>
                <strong>{handoverModalOrder.customer?.name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginTop: "4px" }}>
                <span>Mobile:</span>
                <strong>{handoverModalOrder.customer?.mobile}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginTop: "4px" }}>
                <span>Garment Count:</span>
                <strong>{handoverModalOrder.itemCount} pcs</strong>
              </div>
            </div>

            {/* Due Balance Section */}
            {handoverModalOrder.duePaise > 0 ? (
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 500 }}>Balance Due to Collect:</span>
                  <span style={{ fontSize: "18px", fontWeight: 700, color: "#DC2626" }}>
                    Rs. {(handoverModalOrder.duePaise / 100).toFixed(2)}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  {(["UPI", "CASH", "CARD"] as const).map((method) => (
                    <button
                      key={method}
                      onClick={() => setPaymentCollectMethod(method)}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "6px",
                        border: `1px solid ${paymentCollectMethod === method ? colors.accent : colors.border}`,
                        backgroundColor: paymentCollectMethod === method ? (isDarkMode ? "#1A382E" : "#E8F5E9") : colors.card,
                        color: paymentCollectMethod === method ? colors.accent : colors.textMuted,
                        fontSize: "12px",
                        fontWeight: paymentCollectMethod === method ? 600 : 400,
                        cursor: "pointer",
                      }}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: "10px",
                  borderRadius: "6px",
                  backgroundColor: "#DCFCE7",
                  color: "#166534",
                  fontSize: "12px",
                  fontWeight: 600,
                  marginBottom: "16px",
                  textAlign: "center",
                }}
              >
                All dues settled. Zero counter balance.
              </div>
            )}

            {handoverSuccessMsg && (
              <div
                style={{
                  padding: "10px",
                  borderRadius: "6px",
                  backgroundColor: colors.cardSubtle,
                  fontSize: "12px",
                  marginBottom: "16px",
                  color: colors.accent,
                  fontWeight: 500,
                  textAlign: "center",
                }}
              >
                {handoverSuccessMsg}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                onClick={() => setHandoverModalOrder(null)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.card,
                  color: colors.textPrimary,
                  cursor: "pointer",
                  fontSize: "12px",
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmHandover}
                disabled={isSubmittingHandover}
                style={{
                  padding: "8px 18px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: 600,
                }}
              >
                {isSubmittingHandover ? "Updating..." : "Complete Handover"}
              </button>
            </div>
          </div>
        </div>
      )}
      {selectedLocId && (
        <div style={{ marginTop: "24px" }}>
          <EodCloseCard locationId={selectedLocId} />
        </div>
      )}
    </AppShell>
  );
}
