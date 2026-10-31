"use client";

import React, { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface SalesVisit {
  id: string;
  clientName: string;
  contactPerson: string | null;
  contactPhone: string | null;
  clientCategory: string;
  latitude: number | null;
  longitude: number | null;
  geofenceRadiusM: number;
  checkInTime: string;
  checkOutTime: string | null;
  visitOutcome: "WON" | "PIPELINE" | "LOST" | "FOLLOW_UP_REQUIRED";
  dealValuePaise: number;
  visitNotes: string | null;
  salesRep: { id: string; name: string; email: string; phone: string | null } | null;
}

interface SalesRepOption {
  id: string;
  name: string;
  email: string | null;
}

export default function MarketingSalesPage() {
  const { colors, isDarkMode } = useTheme();

  const [visits, setVisits] = useState<SalesVisit[]>([]);
  const [salesReps, setSalesReps] = useState<SalesRepOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Filters
  const [selectedRep, setSelectedRep] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [selectedOutcome, setSelectedOutcome] = useState("ALL");

  // Modal: Log Visit
  const [showLogModal, setShowLogModal] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newContactPerson, setNewContactPerson] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [newCategory, setNewCategory] = useState("HOTEL_LUXURY");
  const [newLatitude, setNewLatitude] = useState("11.0183");
  const [newLongitude, setNewLongitude] = useState("76.9644");
  const [newDealValue, setNewDealValue] = useState("120000");
  const [newNotes, setNewNotes] = useState("");
  const [newRepId, setNewRepId] = useState("");

  // Modal: Outcome Update
  const [selectedVisitForCheckout, setSelectedVisitForCheckout] = useState<SalesVisit | null>(null);
  const [checkoutOutcome, setCheckoutOutcome] = useState<"WON" | "PIPELINE" | "LOST" | "FOLLOW_UP_REQUIRED">("WON");
  const [checkoutDealValue, setCheckoutDealValue] = useState("");
  const [checkoutNotes, setCheckoutNotes] = useState("");

  const fetchVisits = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedRep !== "ALL") params.append("salesRepId", selectedRep);
      if (selectedCategory !== "ALL") params.append("category", selectedCategory);
      if (selectedOutcome !== "ALL") params.append("outcome", selectedOutcome);

      const res = await fetch(`/api/admin/marketing?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setVisits(data.visits || []);
        setSalesReps(data.salesReps || []);
      }
    } catch (err) {
      console.error("Failed to load sales visits:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVisits();
  }, [selectedRep, selectedCategory, selectedOutcome]);

  const handleLogVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim()) return;

    try {
      setActionLoading(true);
      const dealPaise = Math.round(parseFloat(newDealValue || "0") * 100);

      const res = await fetch("/api/admin/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "log_visit",
          clientName: newClientName,
          contactPerson: newContactPerson,
          contactPhone: newContactPhone,
          clientCategory: newCategory,
          latitude: newLatitude,
          longitude: newLongitude,
          dealValuePaise: dealPaise,
          visitNotes: newNotes,
          salesRepId: newRepId || undefined,
        }),
      });

      if (res.ok) {
        setShowLogModal(false);
        setNewClientName("");
        setNewContactPerson("");
        setNewContactPhone("");
        setNewNotes("");
        await fetchVisits();
      }
    } catch (err) {
      console.error("Failed to log visit:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVisitForCheckout) return;

    try {
      setActionLoading(true);
      const dealPaise = checkoutDealValue ? Math.round(parseFloat(checkoutDealValue) * 100) : undefined;

      const res = await fetch("/api/admin/marketing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "check_out_visit",
          visitId: selectedVisitForCheckout.id,
          visitOutcome: checkoutOutcome,
          dealValuePaise: dealPaise,
          visitNotes: checkoutNotes,
        }),
      });

      if (res.ok) {
        setSelectedVisitForCheckout(null);
        await fetchVisits();
      }
    } catch (err) {
      console.error("Failed to checkout visit:", err);
    } finally {
      setActionLoading(false);
    }
  };

  // Helper for GPS simulation
  const handleCaptureLiveGps = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setNewLatitude(pos.coords.latitude.toFixed(4));
          setNewLongitude(pos.coords.longitude.toFixed(4));
        },
        () => {
          // Default Coimbatore GPS coordinates
          setNewLatitude("11.0183");
          setNewLongitude("76.9644");
        }
      );
    }
  };

  const totalVisits = visits.length;
  const wonDeals = visits.filter((v) => v.visitOutcome === "WON");
  const totalPipelinePaise = visits.reduce((acc, v) => acc + (v.dealValuePaise || 0), 0);
  const wonValuePaise = wonDeals.reduce((acc, v) => acc + (v.dealValuePaise || 0), 0);

  const formatRupees = (paise: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(paise / 100);
  };

  const getOutcomeStyle = (outcome: string) => {
    switch (outcome) {
      case "WON":
        return {
          bg: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ECFDF5",
          color: isDarkMode ? "#6EE7B7" : "#047857",
          border: isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#A7F3D0",
        };
      case "PIPELINE":
        return {
          bg: isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#EFF6FF",
          color: isDarkMode ? "#93C5FD" : "#1D4ED8",
          border: isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#BFDBFE",
        };
      case "FOLLOW_UP_REQUIRED":
        return {
          bg: isDarkMode ? "rgba(245, 158, 11, 0.15)" : "#FEF3C7",
          color: isDarkMode ? "#FCD34D" : "#B45309",
          border: isDarkMode ? "rgba(245, 158, 11, 0.3)" : "#FDE68A",
        };
      default:
        return {
          bg: isDarkMode ? "rgba(239, 68, 68, 0.15)" : "#FEE2E2",
          color: isDarkMode ? "#FCA5A5" : "#B91C1C",
          border: isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#FCA5A5",
        };
    }
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: "Operations", href: "/admin" },
        { label: "Workforce", href: "/admin/tasks" },
        { label: "Field Sales & Geo-Tracking" },
      ]}
      headerActions={
        <button
          onClick={() => {
            setShowLogModal(true);
            handleCaptureLiveGps();
          }}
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
          <Icons.Navigation size={16} />
          Log Field Visit
        </button>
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
            Field Sales & Institutional Client Geo-Tracking
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            GPS-verified client check-ins for luxury hotels, designer bridal boutiques, and enterprise contracts.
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
              Total Visits Logged
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {totalVisits}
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
              Pipeline Value
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#2563EB",
                marginTop: "6px",
              }}
            >
              {formatRupees(totalPipelinePaise)}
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
              Closed Won Revenue
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {formatRupees(wonValuePaise)}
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
              Deals Won Ratio
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {totalVisits > 0 ? `${Math.round((wonDeals.length / totalVisits) * 100)}%` : "0%"}
            </div>
          </div>
        </div>

        {/* Live Geo-Tracking Radar Map Strip */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.borderSubtle}`,
            borderRadius: "8px",
            padding: "20px",
            marginBottom: "24px",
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
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Icons.Radar size={18} style={{ color: "#059669" }} />
              <span style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary }}>
                Active GPS Geofence Radar — Coimbatore Territory
              </span>
            </div>
            <span
              style={{
                fontSize: "12px",
                color: "#059669",
                backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#ECFDF5",
                padding: "4px 8px",
                borderRadius: "4px",
                border: "1px solid rgba(16, 185, 129, 0.25)",
              }}
            >
              Live Coordinates Verified
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "12px",
            }}
          >
            {visits.slice(0, 3).map((v) => (
              <div
                key={v.id}
                style={{
                  backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "6px",
                  padding: "12px 14px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {v.clientName}
                  </span>
                  <span
                    style={{
                      fontSize: "10px",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      backgroundColor: isDarkMode ? "#334155" : "#E2E8F0",
                      color: colors.textSecondary,
                    }}
                  >
                    {v.clientCategory.replace("_", " ")}
                  </span>
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: colors.textSecondary,
                    marginTop: "6px",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.MapPin size={12} style={{ color: "#059669" }} />
                  {v.latitude ? `${v.latitude}° N, ${v.longitude}° E` : "Pending GPS"}
                </div>

                <div
                  style={{
                    fontSize: "11px",
                    color: colors.textMuted,
                    marginTop: "4px",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>Radius: {v.geofenceRadiusM}m verified</span>
                  <span>{v.salesRep?.name || "Field Rep"}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Filter Controls Bar */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.borderSubtle}`,
            borderRadius: "8px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            flexWrap: "wrap",
            gap: "14px",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: colors.textSecondary, fontWeight: 500 }}>
              Filter:
            </span>

            {/* Rep Selector */}
            <select
              value={selectedRep}
              onChange={(e) => setSelectedRep(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Sales Representatives</option>
              {salesReps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            {/* Category Selector */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Client Categories</option>
              <option value="HOTEL_LUXURY">Luxury Hotel & Resort</option>
              <option value="BRIDAL_STUDIO">Bridal Designer Boutique</option>
              <option value="CORPORATE">Corporate IT / Apparel</option>
              <option value="SPA_RESORT">Wellness Spa & Club</option>
            </select>

            {/* Outcome Selector */}
            <select
              value={selectedOutcome}
              onChange={(e) => setSelectedOutcome(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Outcomes</option>
              <option value="WON">Deal Won</option>
              <option value="PIPELINE">Active Pipeline</option>
              <option value="FOLLOW_UP_REQUIRED">Follow-up Required</option>
              <option value="LOST">Lost</option>
            </select>
          </div>

          <button
            onClick={() => {
              setSelectedRep("ALL");
              setSelectedCategory("ALL");
              setSelectedOutcome("ALL");
            }}
            style={{
              backgroundColor: "transparent",
              color: colors.textSecondary,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "6px",
              padding: "6px 12px",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            Reset Filters
          </button>
        </div>

        {/* Visits Table */}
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
            Loading field sales visits...
          </div>
        ) : visits.length === 0 ? (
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
              <Icons.Briefcase size={36} style={{ opacity: 0.5 }} />
            </div>
            <div style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary }}>
              No sales visits logged
            </div>
            <div style={{ fontSize: "13px", marginTop: "4px" }}>
              Click &quot;Log Field Visit&quot; to register institutional B2B client visits.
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
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Client & Category</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Contact Details</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>GPS Geofence</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Outcome</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Deal Value</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600 }}>Sales Rep</th>
                  <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visits.map((visit) => {
                  const oStyle = getOutcomeStyle(visit.visitOutcome);

                  return (
                    <tr
                      key={visit.id}
                      style={{
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        fontSize: "13px",
                      }}
                    >
                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ fontWeight: 600, color: colors.textPrimary }}>
                          {visit.clientName}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          {visit.clientCategory.replace("_", " ")}
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div style={{ color: colors.textPrimary }}>
                          {visit.contactPerson || "Primary Contact"}
                        </div>
                        {visit.contactPhone && (
                          <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                            {visit.contactPhone}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <div
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            color: "#059669",
                            fontSize: "12px",
                          }}
                        >
                          <Icons.MapPin size={14} />
                          {visit.latitude ? `${visit.latitude}°, ${visit.longitude}°` : "N/A"}
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          Radius: {visit.geofenceRadiusM}m
                        </div>
                      </td>

                      <td style={{ padding: "14px 18px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: oStyle.bg,
                            color: oStyle.color,
                            border: `1px solid ${oStyle.border}`,
                          }}
                        >
                          {visit.visitOutcome.replace("_", " ")}
                        </span>
                      </td>

                      <td style={{ padding: "14px 18px", fontWeight: 600, color: colors.textPrimary }}>
                        {formatRupees(visit.dealValuePaise)}
                      </td>

                      <td style={{ padding: "14px 18px", color: colors.textSecondary }}>
                        {visit.salesRep?.name || "Direct Sales"}
                      </td>

                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <button
                          onClick={() => {
                            setSelectedVisitForCheckout(visit);
                            setCheckoutOutcome(visit.visitOutcome);
                            setCheckoutDealValue(String(visit.dealValuePaise / 100));
                            setCheckoutNotes(visit.visitNotes || "");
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
                          Update Status
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal: Log Field Visit */}
        {showLogModal && (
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
                maxWidth: "520px",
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
                  Log Institutional Field Visit
                </h2>
                <button
                  onClick={() => setShowLogModal(false)}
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

              <form onSubmit={handleLogVisit}>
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
                    Client / Organization Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    placeholder="e.g. Taj Vivanta Coimbatore"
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

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Contact Person
                    </label>
                    <input
                      type="text"
                      value={newContactPerson}
                      onChange={(e) => setNewContactPerson(e.target.value)}
                      placeholder="e.g. Mr. Rajesh Kumar"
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

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={newContactPhone}
                      onChange={(e) => setNewContactPhone(e.target.value)}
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
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Category
                    </label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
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
                    >
                      <option value="HOTEL_LUXURY">Luxury Hotel & Resort</option>
                      <option value="BRIDAL_STUDIO">Designer Bridal Boutique</option>
                      <option value="CORPORATE">Corporate Apparel</option>
                      <option value="SPA_RESORT">Wellness Spa & Club</option>
                    </select>
                  </div>

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      Annual Deal Value (INR)
                    </label>
                    <input
                      type="number"
                      value={newDealValue}
                      onChange={(e) => setNewDealValue(e.target.value)}
                      placeholder="e.g. 150000"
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
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                    marginBottom: "14px",
                  }}
                >
                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      GPS Latitude
                    </label>
                    <input
                      type="text"
                      value={newLatitude}
                      onChange={(e) => setNewLatitude(e.target.value)}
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

                  <div>
                    <label
                      style={{
                        display: "block",
                        fontSize: "12px",
                        fontWeight: 500,
                        color: colors.textSecondary,
                        marginBottom: "6px",
                      }}
                    >
                      GPS Longitude
                    </label>
                    <input
                      type="text"
                      value={newLongitude}
                      onChange={(e) => setNewLongitude(e.target.value)}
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
                    Assign Field Executive
                  </label>
                  <select
                    value={newRepId}
                    onChange={(e) => setNewRepId(e.target.value)}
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
                  >
                    <option value="">Current Authenticated User</option>
                    {salesReps.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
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
                    Visit Notes & Linen Specifications
                  </label>
                  <textarea
                    rows={3}
                    value={newNotes}
                    onChange={(e) => setNewNotes(e.target.value)}
                    placeholder="e.g. Daily linen pickup required, 50 bedsheets and bathrobes..."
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
                    onClick={() => setShowLogModal(false)}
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
                    {actionLoading ? "Logging..." : "Confirm Check-In"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Update Outcome */}
        {selectedVisitForCheckout && (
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
                  Update Visit Outcome
                </h2>
                <button
                  onClick={() => setSelectedVisitForCheckout(null)}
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

              <form onSubmit={handleCheckoutSubmit}>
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
                    Outcome Status
                  </label>
                  <select
                    value={checkoutOutcome}
                    onChange={(e) =>
                      setCheckoutOutcome(
                        e.target.value as "WON" | "PIPELINE" | "LOST" | "FOLLOW_UP_REQUIRED"
                      )
                    }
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
                  >
                    <option value="WON">Deal Won (Contract Signed)</option>
                    <option value="PIPELINE">Active Proposal Under Review</option>
                    <option value="FOLLOW_UP_REQUIRED">Follow-up Meeting Required</option>
                    <option value="LOST">Deal Lost</option>
                  </select>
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
                    Annual Contract Value (INR)
                  </label>
                  <input
                    type="number"
                    value={checkoutDealValue}
                    onChange={(e) => setCheckoutDealValue(e.target.value)}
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
                    Outcome Summary & Follow-up Actions
                  </label>
                  <textarea
                    rows={3}
                    value={checkoutNotes}
                    onChange={(e) => setCheckoutNotes(e.target.value)}
                    placeholder="Notes regarding agreed pricing, delivery schedule..."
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
                    onClick={() => setSelectedVisitForCheckout(null)}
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
                    Save Outcome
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
