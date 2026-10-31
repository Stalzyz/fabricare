"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function ConsumablesInventoryPage() {
  const { isDarkMode, colors } = useTheme();

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("ALL");
  const [adjustModalItem, setAdjustModalItem] = useState<any | null>(null);
  const [adjustmentDelta, setAdjustmentDelta] = useState<string>("10");
  const [adjustmentReason, setAdjustmentReason] = useState<string>("Stock Restock Receipt");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Custom Product Creation Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [productForm, setProductForm] = useState({
    name: "",
    category: "CHEMICAL",
    currentStock: "100",
    unit: "Liters",
    minimumThreshold: "20",
    costPerUnitRupees: "450",
    consumptionRate: "1.5 L / 100 kg",
    batchNumber: "BATCH-2026-A1",
  });

  const loadInventory = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/inventory");
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) {
      console.error("Inventory fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleAdjustStock = async () => {
    if (!adjustModalItem) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "adjust_stock",
          payload: {
            id: adjustModalItem.id,
            adjustmentDelta: Number(adjustmentDelta),
            reason: adjustmentReason,
          },
        }),
      });
      if (res.ok) {
        setNotice(`Stock updated for ${adjustModalItem.name}`);
        setAdjustModalItem(null);
        await loadInventory();
      }
    } catch (e: any) {
      setNotice(`Error updating stock: ${e.message}`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productForm.name.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_item",
          payload: {
            name: productForm.name.trim(),
            category: productForm.category,
            currentStock: Number(productForm.currentStock) || 0,
            unit: productForm.unit.trim(),
            minimumThreshold: Number(productForm.minimumThreshold) || 10,
            costPerUnitPaise: Math.round(Number(productForm.costPerUnitRupees) * 100),
            consumptionRate: productForm.consumptionRate.trim(),
            batchNumber: productForm.batchNumber.trim(),
          },
        }),
      });
      if (res.ok) {
        setNotice(`Successfully added ${productForm.name} to plant inventory!`);
        setShowAddModal(false);
        setProductForm({
          name: "",
          category: "CHEMICAL",
          currentStock: "100",
          unit: "Liters",
          minimumThreshold: "20",
          costPerUnitRupees: "450",
          consumptionRate: "1.5 L / 100 kg",
          batchNumber: "BATCH-2026-A1",
        });
        await loadInventory();
      } else {
        const d = await res.json();
        setNotice(`Error: ${d.error || "Failed to add product"}`);
      }
    } catch (err: any) {
      setNotice(`Network error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setNotice(null), 4000);
    }
  };

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  const filteredItems = (data?.items || []).filter((item: any) => {
    if (activeCategory === "ALL") return true;
    return item.category === activeCategory;
  });

  const categories = [
    { key: "ALL", label: "All Consumables" },
    { key: "SOLVENT", label: "Cleaning Solvents" },
    { key: "CHEMICAL", label: "Spotting Chemicals" },
    { key: "PACKAGING", label: "Bags & Hangers" },
    { key: "HARDWARE", label: "Thermal Rolls & Tags" },
  ];

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Plant Inventory" }]}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={() => setShowAddModal(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 14px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Icons.Plus size={15} />
            + Add Custom Product
          </button>
          <button
            onClick={loadInventory}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "6px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: colors.textSecondary,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <Icons.Refresh size={14} />
            Refresh
          </button>
        </div>
      }
    >
      <div style={{ maxWidth: "1400px", margin: "0 auto", paddingBottom: "60px" }}>
        {/* Header */}
        <div style={{ marginBottom: "24px" }}>
          <h1
            style={{
              fontSize: "24px",
              fontWeight: 700,
              color: colors.textPrimary,
              margin: "0 0 4px 0",
              letterSpacing: "-0.02em",
            }}
          >
            Consumables & Solvent Chemical Inventory
          </h1>
          <p style={{ margin: 0, fontSize: "14px", color: colors.textSecondary }}>
            Central factory chemical tracking, batch dosing consumption, and packaging stock alerts.
          </p>
        </div>

        {notice && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "8px",
              backgroundColor: colors.successLight,
              color: colors.success,
              fontSize: "13px",
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "16px",
            }}
          >
            <Icons.Check size={16} />
            {notice}
          </div>
        )}

        {/* Low Stock Warning Banner */}
        {data?.summary?.lowStockAlertsCount > 0 && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "10px",
              backgroundColor: colors.warningLight,
              border: `1px solid ${colors.warning}`,
              color: colors.textPrimary,
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <Icons.AlertTriangle size={20} style={{ color: colors.warning, flexShrink: 0 }} />
            <div style={{ flex: 1, fontSize: "13px" }}>
              <div style={{ fontWeight: 700, color: colors.warning, marginBottom: "2px" }}>
                Low Consumable Stock Alert ({data.summary.lowStockAlertsCount} SKUs below threshold)
              </div>
              <div style={{ color: colors.textSecondary }}>
                {data.summary.lowStockAlerts.map((a: any) => `${a.name} (${a.currentStock} ${a.unit} remaining)`).join(" • ")}
              </div>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
          <div style={{ padding: "18px", borderRadius: "10px", backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "6px" }}>
              TOTAL INVENTORY VALUATION
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: colors.textPrimary }}>
              {formatRupees(data?.summary?.totalValuationPaise || 0)}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              Across {data?.summary?.totalItemsCount || 0} active plant SKUs
            </div>
          </div>

          <div style={{ padding: "18px", borderRadius: "10px", backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "6px" }}>
              ECO-SOLVENT RESERVE
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: colors.accent }}>
              285.0 Liters
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              Sensene & Hydrocarbon Closed-Loop
            </div>
          </div>

          <div style={{ padding: "18px", borderRadius: "10px", backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "6px" }}>
              PACKAGING ON HAND
            </div>
            <div style={{ fontSize: "22px", fontWeight: 800, color: colors.textPrimary }}>
              2,150 Hangers
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              350 Cedarwood + 1,800 Strut Wire
            </div>
          </div>

          <div style={{ padding: "18px", borderRadius: "10px", backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "6px" }}>
              LOW STOCK REORDERS
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 800,
                color: data?.summary?.lowStockAlertsCount > 0 ? colors.warning : colors.success,
              }}
            >
              {data?.summary?.lowStockAlertsCount || 0} Items
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              {data?.summary?.lowStockAlertsCount > 0 ? "Purchase orders required" : "All levels healthy"}
            </div>
          </div>
        </div>

        {/* Filter Pills */}
        <div style={{ display: "flex", gap: "8px", overflowX: "auto", paddingBottom: "10px", marginBottom: "16px" }}>
          {categories.map((c) => {
            const isActive = activeCategory === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setActiveCategory(c.key)}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  border: `1px solid ${isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                  backgroundColor: isActive
                    ? isDarkMode
                      ? "rgba(45, 212, 191, 0.12)"
                      : colors.accentBg
                    : colors.card,
                  color: isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                  fontSize: "12px",
                  fontWeight: isActive ? 700 : 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        {/* Inventory Items Table */}
        <div
          style={{
            backgroundColor: colors.card,
            borderRadius: "12px",
            border: `1px solid ${colors.border}`,
            overflow: "hidden",
          }}
        >
          {isLoading ? (
            <div style={{ padding: "40px", textAlign: "center", color: colors.textMuted }}>
              <Icons.Refresh size={20} style={{ animation: "spin 1s linear infinite" }} />
              <div style={{ marginTop: "10px", fontSize: "13px" }}>Loading Consumables Matrix...</div>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                    <th style={{ padding: "12px 14px" }}>Consumable / Reagent</th>
                    <th style={{ padding: "12px 14px" }}>Category</th>
                    <th style={{ padding: "12px 14px" }}>Batch #</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Current Stock</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Min Threshold</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Unit Cost</th>
                    <th style={{ padding: "12px 14px" }}>Consumption Index</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item: any) => {
                    const isLow = item.currentStock <= item.minimumThreshold;
                    return (
                      <tr key={item.id} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                        <td style={{ padding: "12px 14px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{item.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>
                            Restocked: {new Date(item.lastRestockedAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span
                            style={{
                              padding: "3px 8px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: 700,
                              backgroundColor: colors.tagBg,
                              color: colors.textSecondary,
                            }}
                          >
                            {item.category}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", fontFamily: "monospace", fontSize: "12px", color: colors.textSecondary }}>
                          {item.batchNumber || "—"}
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          <span
                            style={{
                              fontWeight: 700,
                              color: isLow ? colors.danger : colors.textPrimary,
                            }}
                          >
                            {item.currentStock} {item.unit}
                          </span>
                          {isLow && (
                            <div style={{ fontSize: "10px", fontWeight: 700, color: colors.danger }}>
                              LOW STOCK
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right", color: colors.textMuted }}>
                          {item.minimumThreshold} {item.unit}
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right", fontWeight: 600, color: colors.textPrimary }}>
                          {formatRupees(item.costPerUnitPaise)}
                        </td>
                        <td style={{ padding: "12px 14px", color: colors.textSecondary, fontSize: "12px" }}>
                          {item.consumptionRate || "Batch Standard"}
                        </td>
                        <td style={{ padding: "12px 14px", textAlign: "right" }}>
                          <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                            <button
                              onClick={() => {
                                setAdjustModalItem(item);
                                setAdjustmentDelta("10");
                                setAdjustmentReason("Restock Shipment Inward");
                              }}
                              style={{
                                padding: "4px 8px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.success,
                                fontSize: "11px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              + Restock
                            </button>
                            <button
                              onClick={() => {
                                setAdjustModalItem(item);
                                setAdjustmentDelta("-5");
                                setAdjustmentReason("Plant Batch Consumption");
                              }}
                              style={{
                                padding: "4px 8px",
                                borderRadius: "4px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.danger,
                                fontSize: "11px",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              - Log Usage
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
        </div>

        {/* Stock Adjustment Modal */}
        {adjustModalItem && (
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
                maxWidth: "420px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Adjust Stock: {adjustModalItem.name}
                </h3>
                <button
                  onClick={() => setAdjustModalItem(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "12px" }}>
                Current Stock: <strong>{adjustModalItem.currentStock} {adjustModalItem.unit}</strong>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Quantity Delta (+ for restock, - for usage)
                  </label>
                  <input
                    type="number"
                    value={adjustmentDelta}
                    onChange={(e) => setAdjustmentDelta(e.target.value)}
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
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Audit Reason / Cycle Note
                  </label>
                  <input
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    placeholder="e.g. 100kg batch hydrocarbon wash"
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

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setAdjustModalItem(null)}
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
                  disabled={isSubmitting}
                  onClick={handleAdjustStock}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {isSubmitting ? "Updating..." : "Save Adjustment"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── ADD CUSTOM PRODUCT MODAL ─── */}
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
                maxWidth: "520px",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Add Custom Plant Product / Consumable
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", padding: 0 }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateProduct}>
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Product Name *
                    </label>
                    <input
                      required
                      value={productForm.name}
                      onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                      placeholder="e.g. Eco-Clean Hydrocarbon Solvent A+"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Category *
                      </label>
                      <select
                        value={productForm.category}
                        onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      >
                        <option value="SOLVENT">Solvent (Hydrocarbon/Perch)</option>
                        <option value="CHEMICAL">Chemical / Spotting Agent</option>
                        <option value="PACKAGING">Packaging (Hangers/Bags)</option>
                        <option value="HARDWARE">Hardware (Rolls/Tags)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Unit of Measure *
                      </label>
                      <select
                        value={productForm.unit}
                        onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      >
                        <option value="Liters">Liters</option>
                        <option value="Kilograms">Kilograms</option>
                        <option value="Boxes">Boxes</option>
                        <option value="Rolls">Rolls</option>
                        <option value="Pieces">Pieces</option>
                        <option value="Bottles">Bottles</option>
                        <option value="Packs">Packs</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Opening Stock Quantity *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={productForm.currentStock}
                        onChange={(e) => setProductForm({ ...productForm, currentStock: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Min Threshold Alert *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={productForm.minimumThreshold}
                        onChange={(e) => setProductForm({ ...productForm, minimumThreshold: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Cost Per Unit (₹) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        value={productForm.costPerUnitRupees}
                        onChange={(e) => setProductForm({ ...productForm, costPerUnitRupees: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Batch / Lot Number
                      </label>
                      <input
                        value={productForm.batchNumber}
                        onChange={(e) => setProductForm({ ...productForm, batchNumber: e.target.value })}
                        placeholder="e.g. LOT-2026-X"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                          boxSizing: "border-box",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Standard Dosing / Consumption Rate
                    </label>
                    <input
                      value={productForm.consumptionRate}
                      onChange={(e) => setProductForm({ ...productForm, consumptionRate: e.target.value })}
                      placeholder="e.g. 1.5 L / 100 kg garments"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                        boxSizing: "border-box",
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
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
                    type="submit"
                    disabled={isSubmitting}
                    style={{
                      padding: "8px 18px",
                      borderRadius: "6px",
                      backgroundColor: colors.accent,
                      color: "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {isSubmitting ? "Adding..." : "+ Save Product to Stock"}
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
