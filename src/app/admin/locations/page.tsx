"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface LocationItem {
  id: string;
  code: string;
  name: string;
  locationType: "PICKUP_POINT" | "FACTORY" | "HYBRID" | "KIOSK";
  address: string | null;
  phones: string[];
  pincodes: string[];
  colorCode?: string | null;
  invoicePrefix?: string | null;
  invoiceNextNumber?: number | null;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
  upiId?: string | null;
  isActive: boolean;
  deactivatedAt: string | null;
  _count?: { cashDrawers?: number };
}

export default function LocationsManagementPage() {
  const { colors, isDarkMode } = useTheme();

  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [editingLoc, setEditingLoc] = useState<LocationItem | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/locations");
      if (res.ok) {
        const data = await res.json();
        setLocations(data.locations || []);
      }
    } catch (err) {
      console.error("Failed to load locations:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  const handleToggleActive = async (loc: LocationItem) => {
    const actionName = loc.isActive ? "deactivate" : "reactivate";
    if (!confirm(`Are you sure you want to ${actionName} ${loc.name}?`)) return;

    try {
      setActionLoading(true);
      const res = await fetch(`/api/locations/${loc.id}/deactivate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: `Administrative ${actionName}` }),
      });

      if (res.ok) {
        await fetchLocations();
      }
    } catch (err) {
      console.error("Failed to toggle location status:", err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenEdit = (loc: LocationItem) => {
    setEditingLoc(loc);
    setEditForm({
      name: loc.name,
      address: loc.address || "",
      colorCode: loc.colorCode || (loc.locationType === "FACTORY" ? "#173D32" : "#0D9488"),
      invoicePrefix: loc.invoicePrefix || `${loc.code}-`,
      invoiceNextNumber: loc.invoiceNextNumber || 1001,
      receiptHeader: loc.receiptHeader || `Fabricare Cleaners - ${loc.name}`,
      receiptFooter: loc.receiptFooter || "Quality Dry Cleaning. Pickup within 15 days.",
      upiId: loc.upiId || "",
    });
    setSaveStatus(null);
  };

  const handleSaveCustomizations = async () => {
    if (!editingLoc) return;
    setActionLoading(true);
    setSaveStatus("Saving changes...");
    try {
      const res = await fetch(`/api/locations/${editingLoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editForm.name,
          address: editForm.address,
          colorCode: editForm.colorCode,
          invoicePrefix: editForm.invoicePrefix,
          invoiceNextNumber: Number(editForm.invoiceNextNumber) || 1001,
          receiptHeader: editForm.receiptHeader,
          receiptFooter: editForm.receiptFooter,
          upiId: editForm.upiId,
        }),
      });
      if (res.ok) {
        setSaveStatus("Customizations saved successfully!");
        await fetchLocations();
        setTimeout(() => {
          setEditingLoc(null);
          setSaveStatus(null);
        }, 1200);
      } else {
        const err = await res.json();
        setSaveStatus(`Failed: ${err.error || "Save error"}`);
      }
    } catch (e: any) {
      setSaveStatus(`Error: ${e.message}`);
    } finally {
      setActionLoading(false);
    }
  };

  const PRESET_COLORS = [
    { label: "Teal", hex: "#0D9488" },
    { label: "Emerald", hex: "#059669" },
    { label: "Forest", hex: "#173D32" },
    { label: "Blue", hex: "#2563EB" },
    { label: "Indigo", hex: "#4F46E5" },
    { label: "Purple", hex: "#7C3AED" },
    { label: "Amber", hex: "#D97706" },
    { label: "Rose", hex: "#E11D48" },
  ];

  const pickupCount = locations.filter((l) => l.locationType === "PICKUP_POINT").length;
  const factoryCount = locations.filter((l) => l.locationType === "FACTORY").length;
  const activeCount = locations.filter((l) => l.isActive).length;

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Pickup Points & Plant" }]}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <Link
            href="/admin/locations/new?type=FACTORY"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              borderRadius: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            <Icons.Plus size={15} />
            <span>+ Factory</span>
          </Link>
          <Link
            href="/admin/locations/new?type=PICKUP_POINT"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: 500,
              textDecoration: "none",
            }}
          >
            <Icons.Plus size={15} />
            <span>+ Store</span>
          </Link>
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
            Multi-Location Network: Pickup Points & Plant
          </h1>
          <p
            style={{
              fontSize: "14px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            Manage intake counters, central processing factory, operating hours, and cash drawer sessions.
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
              Total Network Units
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: colors.textPrimary,
                marginTop: "6px",
              }}
            >
              {locations.length}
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
              Active Pickup Points
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#2563EB",
                marginTop: "6px",
              }}
            >
              {pickupCount}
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
              Central Processing Plant
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {factoryCount}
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
              Operational Status
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: 600,
                color: "#059669",
                marginTop: "6px",
              }}
            >
              {activeCount} Active
            </div>
          </div>
        </div>

        {/* Locations Grid */}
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
            Loading location network...
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
              gap: "16px",
            }}
          >
            {locations.map((loc) => {
              const isFactory = loc.locationType === "FACTORY";

              return (
                <div
                  key={loc.id}
                  style={{
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.borderSubtle}`,
                    borderTop: `4px solid ${loc.colorCode || (isFactory ? "#173D32" : "#0D9488")}`,
                    borderRadius: "8px",
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "16px",
                  }}
                >
                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        gap: "10px",
                      }}
                    >
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 700,
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor: isFactory
                                ? isDarkMode
                                  ? "rgba(245, 158, 11, 0.15)"
                                  : "#FEF3C7"
                                : isDarkMode
                                ? "rgba(59, 130, 246, 0.15)"
                                : "#EFF6FF",
                              color: isFactory
                                ? isDarkMode
                                  ? "#FCD34D"
                                  : "#B45309"
                                : isDarkMode
                                ? "#93C5FD"
                                : "#1D4ED8",
                              letterSpacing: "0.05em",
                            }}
                          >
                            {loc.code}
                          </span>

                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "2px 8px",
                              borderRadius: "4px",
                              backgroundColor: colors.bg,
                              border: `1px solid ${colors.border}`,
                              color: colors.textSecondary,
                            }}
                          >
                            <span
                              style={{
                                width: "8px",
                                height: "8px",
                                borderRadius: "50%",
                                backgroundColor: loc.colorCode || (isFactory ? "#173D32" : "#0D9488"),
                              }}
                            />
                            {loc.colorCode || (isFactory ? "#173D32" : "#0D9488")}
                          </span>
                        </div>

                        <h2
                          style={{
                            fontSize: "17px",
                            fontWeight: 600,
                            color: colors.textPrimary,
                            margin: "8px 0 4px 0",
                          }}
                        >
                          {loc.name}
                        </h2>
                      </div>

                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 600,
                          padding: "3px 8px",
                          borderRadius: "4px",
                          backgroundColor: loc.isActive
                            ? isDarkMode
                              ? "rgba(16, 185, 129, 0.15)"
                              : "#ECFDF5"
                            : isDarkMode
                            ? "rgba(239, 68, 68, 0.15)"
                            : "#FEE2E2",
                          color: loc.isActive
                            ? isDarkMode
                              ? "#6EE7B7"
                              : "#047857"
                            : isDarkMode
                            ? "#FCA5A5"
                            : "#B91C1C",
                          border: `1px solid ${
                            loc.isActive ? "rgba(16, 185, 129, 0.3)" : "rgba(239, 68, 68, 0.3)"
                          }`,
                        }}
                      >
                        {loc.isActive ? "ACTIVE" : "DEACTIVATED"}
                      </span>
                    </div>

                    <div style={{ fontSize: "13px", color: colors.textSecondary, marginTop: "8px" }}>
                      {loc.address || "Coimbatore, Tamil Nadu, India"}
                    </div>

                    {/* Invoice & UPI Badges */}
                    <div
                      style={{
                        marginTop: "12px",
                        padding: "10px 12px",
                        borderRadius: "6px",
                        backgroundColor: colors.bg,
                        border: `1px solid ${colors.borderSubtle}`,
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span style={{ color: colors.textMuted }}>Invoice Series:</span>
                        <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                          {loc.invoicePrefix || `${loc.code}-`}{loc.invoiceNextNumber || 1001}
                        </span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span style={{ color: colors.textMuted }}>Counter UPI ID:</span>
                        <span style={{ fontWeight: 500, color: colors.textSecondary }}>
                          {loc.upiId || "Central Account"}
                        </span>
                      </div>
                    </div>

                    {loc.phones && loc.phones.length > 0 && (
                      <div
                        style={{
                          fontSize: "12px",
                          color: colors.textMuted,
                          marginTop: "8px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Icons.Phone size={13} />
                        {loc.phones.join(", ")}
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      borderTop: `1px solid ${colors.borderSubtle}`,
                      paddingTop: "12px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <button
                      onClick={() => handleOpenEdit(loc)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                        backgroundColor: colors.cardSubtle,
                        color: colors.textPrimary,
                        border: `1px solid ${colors.border}`,
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      <Icons.Palette size={14} />
                      <span>Customize Color & Invoice</span>
                    </button>

                    <button
                      onClick={() => handleToggleActive(loc)}
                      disabled={actionLoading}
                      style={{
                        backgroundColor: "transparent",
                        color: loc.isActive ? "#DC2626" : "#059669",
                        border: `1px solid ${loc.isActive ? "#FECACA" : "#A7F3D0"}`,
                        borderRadius: "6px",
                        padding: "6px 12px",
                        fontSize: "12px",
                        cursor: "pointer",
                      }}
                    >
                      {loc.isActive ? "Deactivate" : "Reactivate"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Edit Location & Invoice Customization Modal */}
        {editingLoc && (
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
              zIndex: 9999,
              padding: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                width: "100%",
                maxWidth: "560px",
                padding: "24px",
                maxHeight: "90vh",
                overflowY: "auto",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.3)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "18px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "17px", fontWeight: 700, color: colors.textPrimary }}>
                    Customize Pickup Point & Invoicing
                  </h3>
                  <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: colors.textSecondary }}>
                    Set custom color identity, dedicated invoice prefix series, receipt headers, and UPI ID for {editingLoc.name}.
                  </p>
                </div>
                <button
                  onClick={() => setEditingLoc(null)}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: "20px",
                    cursor: "pointer",
                    color: colors.textMuted,
                  }}
                >
                  ×
                </button>
              </div>

              {saveStatus && (
                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    backgroundColor: saveStatus.includes("Failed") || saveStatus.includes("Error") ? colors.dangerLight : colors.successLight,
                    color: saveStatus.includes("Failed") || saveStatus.includes("Error") ? colors.danger : colors.success,
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                >
                  {saveStatus}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Pickup Point Name</label>
                  <input
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                {/* Color Code Picker & Swatches */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Pickup Point Theme Color Code
                  </label>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "4px" }}>
                    <input
                      type="color"
                      value={editForm.colorCode}
                      onChange={(e) => setEditForm({ ...editForm, colorCode: e.target.value })}
                      style={{ width: "42px", height: "38px", padding: 0, border: "none", borderRadius: "6px", cursor: "pointer" }}
                    />
                    <input
                      value={editForm.colorCode}
                      onChange={(e) => setEditForm({ ...editForm, colorCode: e.target.value })}
                      style={{
                        flex: 1,
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                      }}
                    />
                  </div>

                  {/* Preset Swatches */}
                  <div style={{ display: "flex", gap: "6px", marginTop: "8px", flexWrap: "wrap" }}>
                    {PRESET_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setEditForm({ ...editForm, colorCode: c.hex })}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          border: `1px solid ${editForm.colorCode === c.hex ? colors.textPrimary : colors.border}`,
                          backgroundColor: colors.cardSubtle,
                          fontSize: "11px",
                          cursor: "pointer",
                          color: colors.textPrimary,
                        }}
                      >
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: c.hex }} />
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Individual Invoice Settings */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Branch Invoice Prefix
                    </label>
                    <input
                      value={editForm.invoicePrefix}
                      onChange={(e) => setEditForm({ ...editForm, invoicePrefix: e.target.value })}
                      placeholder="e.g. RSP- or SAI-"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Next Serial Number
                    </label>
                    <input
                      type="number"
                      value={editForm.invoiceNextNumber}
                      onChange={(e) => setEditForm({ ...editForm, invoiceNextNumber: e.target.value })}
                      placeholder="1001"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Custom Receipt Tagline / Header
                  </label>
                  <input
                    value={editForm.receiptHeader}
                    onChange={(e) => setEditForm({ ...editForm, receiptHeader: e.target.value })}
                    placeholder="e.g. Fabricare Cleaners - R.S. Puram Exclusive Counter"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Branch UPI Payment ID (VPA)
                  </label>
                  <input
                    value={editForm.upiId}
                    onChange={(e) => setEditForm({ ...editForm, upiId: e.target.value })}
                    placeholder="e.g. fabricare.rspuram@icici"
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setEditingLoc(null)}
                    style={{
                      padding: "9px 16px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: "transparent",
                      color: colors.textSecondary,
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleSaveCustomizations}
                    style={{
                      padding: "9px 18px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Icons.Check size={16} />
                    <span>{actionLoading ? "Saving..." : "Save Customizations"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
