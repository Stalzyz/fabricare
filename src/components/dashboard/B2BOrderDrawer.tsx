"use client";

import React, { useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface B2BOrderDrawerProps {
  open: boolean;
  onClose: () => void;
  onCreated?: () => void;
  locations: { id: string; name: string; code: string }[];
}

interface B2BItemRow {
  garmentType: string;
  serviceKey: string;
  quantity: number;
  rateRupees: number;
}

const COMMON_B2B_ITEMS = [
  { name: "Bed Sheet (King / Queen)", defaultRate: 35, service: "WASH_IRON" },
  { name: "Pillow Case / Slip", defaultRate: 15, service: "WASH_IRON" },
  { name: "Bath Towel (Large 600GSM)", defaultRate: 25, service: "WASH_IRON" },
  { name: "Hand / Face Towel", defaultRate: 12, service: "WASH_IRON" },
  { name: "Chef Coat / Apron", defaultRate: 45, service: "WASH_IRON" },
  { name: "Staff Uniform (Shirt + Pant)", defaultRate: 75, service: "WASH_IRON" },
  { name: "Restaurant Table Cloth", defaultRate: 30, service: "WASH_IRON" },
  { name: "Hospital Patient Scrub", defaultRate: 40, service: "WASH_IRON" },
  { name: "Conference Banquet Chair Cover", defaultRate: 20, service: "STEAM" },
  { name: "Executive Blazer / Suit", defaultRate: 250, service: "DRY_CLEAN" },
];

export function B2BOrderDrawer({ open, onClose, onCreated, locations }: B2BOrderDrawerProps) {
  const { colors, isDarkMode } = useTheme();

  const [companyName, setCompanyName] = useState("");
  const [gstin, setGstin] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [contactMobile, setContactMobile] = useState("");
  const [locationId, setLocationId] = useState(locations[0]?.id || "");
  const [packagingType, setPackagingType] = useState("POLY_BUNDLE_10");
  const [starchLevel, setStarchLevel] = useState("MEDIUM");
  const [dispatchNotes, setDispatchNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [items, setItems] = useState<B2BItemRow[]>([
    { garmentType: "Bed Sheet (King / Queen)", serviceKey: "WASH_IRON", quantity: 50, rateRupees: 35 },
    { garmentType: "Pillow Case / Slip", serviceKey: "WASH_IRON", quantity: 100, rateRupees: 15 },
    { garmentType: "Bath Towel (Large 600GSM)", serviceKey: "WASH_IRON", quantity: 50, rateRupees: 25 },
  ]);

  if (!open) return null;

  const totalPcs = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const subtotalRupees = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.rateRupees) || 0), 0);
  const cgstRupees = Math.round(subtotalRupees * 0.09);
  const sgstRupees = Math.round(subtotalRupees * 0.09);
  const totalTaxRupees = cgstRupees + sgstRupees;
  const grandTotalRupees = subtotalRupees + totalTaxRupees;

  const addItemRow = () => {
    setItems((prev) => [
      ...prev,
      { garmentType: "Staff Uniform (Shirt + Pant)", serviceKey: "WASH_IRON", quantity: 20, rateRupees: 75 },
    ]);
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const updateItemRow = (index: number, field: keyof B2BItemRow, value: any) => {
    setItems((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleQuickAdd = (preset: typeof COMMON_B2B_ITEMS[0]) => {
    setItems((prev) => [
      ...prev,
      { garmentType: preset.name, serviceKey: preset.service, quantity: 25, rateRupees: preset.defaultRate },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) {
      setErrorMsg("Company / Client name is required.");
      return;
    }
    if (!contactMobile.trim()) {
      setErrorMsg("Contact phone number is required.");
      return;
    }
    if (items.length === 0 || totalPcs <= 0) {
      setErrorMsg("Please add at least one line item with valid quantity.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      // 1. Ensure or find B2B Customer
      const custRes = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${companyName.trim()} (${contactPerson || "HQ"})`,
          mobile: contactMobile.trim(),
          notes: `Corporate B2B Client | GSTIN: ${gstin.trim()} | PO: ${poNumber.trim()}`,
        }),
      });

      let customerId = "";
      if (custRes.ok) {
        const custData = await custRes.json();
        customerId = custData.customer?.id;
      } else {
        // Fallback search
        const sRes = await fetch(`/api/customers?q=${encodeURIComponent(contactMobile.trim())}`);
        const sData = await sRes.json();
        if (sData.customers?.[0]) {
          customerId = sData.customers[0].id;
        } else {
          throw new Error("Could not register or locate B2B corporate customer account.");
        }
      }

      // 2. Expand bulk quantities into garment items
      const garments: any[] = [];
      for (const item of items) {
        const count = Math.max(1, Math.min(Number(item.quantity) || 1, 500));
        for (let i = 0; i < count; i++) {
          garments.push({
            garmentType: item.garmentType,
            serviceKey: item.serviceKey,
            conditionNotes: `B2B Lot Item #${i + 1}/${count} | PO: ${poNumber || "N/A"}`,
            photoUrls: [],
          });
        }
      }

      // 3. Create B2B Order with Tax Invoice
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: locationId || locations[0]?.id,
          customerId,
          garments,
          express: false,
          isB2B: true,
          b2bCompanyName: companyName.trim(),
          b2bGstin: gstin.trim().toUpperCase(),
          b2bPoNumber: poNumber.trim().toUpperCase(),
          b2bDispatchNotes: `Packaging: ${packagingType} | Starch: ${starchLevel} | Gate Pass: ${dispatchNotes || "Direct Factory Delivery"}`,
        }),
      });

      if (!orderRes.ok) {
        const d = await orderRes.json();
        throw new Error(d.error || "Failed to create B2B order.");
      }

      onClose();
      if (onCreated) onCreated();
    } catch (err: any) {
      setErrorMsg(err.message || "Network error generating B2B bulk intake.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        display: "flex",
        justifyContent: "flex-end",
        zIndex: 100,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="B2B Corporate Bulk Intake"
        style={{
          width: "100%",
          maxWidth: "840px",
          height: "100dvh",
          backgroundColor: colors.card,
          borderLeft: `1px solid ${colors.border}`,
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "clamp(14px, 2vw, 20px) clamp(16px, 3vw, 28px)",
            borderBottom: `1px solid ${colors.border}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <h2 style={{ margin: 0, fontSize: "clamp(15px, 2vw, 18px)", fontWeight: 700, color: colors.textPrimary }}>
                B2B Corporate & Institutional Bulk Intake
              </h2>
              <span
                style={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: "4px",
                  backgroundColor: colors.accentBg,
                  color: colors.accent,
                }}
              >
                18% GST TAX INVOICE
              </span>
            </div>
            <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textSecondary }}>
              Hotels, hospitals, bridal boutiques, corporate staff uniforms & linen contracts
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close B2B intake drawer"
            style={{
              background: "none",
              border: "none",
              color: colors.textMuted,
              cursor: "pointer",
              padding: "8px",
              minWidth: "36px",
              minHeight: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "6px",
            }}
          >
            <Icons.Close size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <form onSubmit={handleSubmit} style={{ flex: 1, overflowY: "auto", overscrollBehavior: "contain", padding: "clamp(16px, 3vw, 24px)" }}>
          {errorMsg && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "8px",
                backgroundColor: isDarkMode ? "rgba(220, 38, 38, 0.15)" : "#FEF2F2",
                border: "1px solid #DC2626",
                color: "#DC2626",
                fontSize: "13px",
                marginBottom: "18px",
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* 1. Corporate Client Profile */}
          <div
            style={{
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
              borderRadius: "10px",
              padding: "18px",
              marginBottom: "20px",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "14px", color: colors.textPrimary }}>
              1. Institutional Client & Billing Identity
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "14px", marginBottom: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Company / Organization Name *
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Radisson Blu Hotel & Spa Coimbatore"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Corporate GSTIN (15-digit) *
                </label>
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 33AABCT1332L1ZV"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                    boxSizing: "border-box",
                    fontFamily: "monospace",
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  PO / Work Order Number
                </label>
                <input
                  value={poNumber}
                  onChange={(e) => setPoNumber(e.target.value)}
                  placeholder="e.g. PO-2026-HOTEL-889"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Authorised Contact Person
                </label>
                <input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Executive Housekeeper"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Contact Phone *
                </label>
                <input
                  required
                  value={contactMobile}
                  onChange={(e) => setContactMobile(e.target.value)}
                  placeholder="e.g. 9842212345"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div style={{ marginBottom: "16px" }}>
            <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, marginBottom: "8px" }}>
              COMMERCIAL CONTRACT PRESETS (CLICK TO ADD TO BATCH):
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {COMMON_B2B_ITEMS.map((preset, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleQuickAdd(preset)}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.cardSubtle,
                    color: colors.textPrimary,
                    fontSize: "11px",
                    cursor: "pointer",
                  }}
                >
                  + {preset.name} (₹{preset.defaultRate})
                </button>
              ))}
            </div>
          </div>

          {/* 2. Bulk Line Items */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "10px",
              padding: "18px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textPrimary }}>
                2. Bulk Linen & Garment Quantities ({totalPcs} pieces total)
              </div>
              <button
                type="button"
                onClick={addItemRow}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "5px 10px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardSubtle,
                  color: colors.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={13} />
                Add Item Line
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {items.map((row, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "2fr 1.2fr 1fr 1fr 1fr auto",
                    gap: "8px",
                    alignItems: "center",
                    padding: "8px",
                    borderRadius: "8px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.borderSubtle}`,
                  }}
                >
                  <input
                    value={row.garmentType}
                    onChange={(e) => updateItemRow(idx, "garmentType", e.target.value)}
                    placeholder="Item description..."
                    style={{
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.card,
                      color: colors.textPrimary,
                      fontSize: "12px",
                    }}
                  />

                  <select
                    value={row.serviceKey}
                    onChange={(e) => updateItemRow(idx, "serviceKey", e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.card,
                      color: colors.textPrimary,
                      fontSize: "12px",
                    }}
                  >
                    <option value="WASH_IRON">Wash & Steam Press</option>
                    <option value="DRY_CLEAN">Hydrocarbon Dry Clean</option>
                    <option value="STEAM">Steam Press Only</option>
                  </select>

                  <div>
                    <input
                      type="number"
                      min="1"
                      value={row.quantity}
                      onChange={(e) => updateItemRow(idx, "quantity", Number(e.target.value))}
                      placeholder="Qty"
                      style={{
                        width: "100%",
                        padding: "7px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.card,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        boxSizing: "border-box",
                        textAlign: "center",
                      }}
                    />
                  </div>

                  <div>
                    <input
                      type="number"
                      min="1"
                      value={row.rateRupees}
                      onChange={(e) => updateItemRow(idx, "rateRupees", Number(e.target.value))}
                      placeholder="Rate ₹"
                      style={{
                        width: "100%",
                        padding: "7px 8px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.card,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        boxSizing: "border-box",
                        textAlign: "right",
                      }}
                    />
                  </div>

                  <div style={{ textAlign: "right", fontSize: "13px", fontWeight: 700, color: colors.textPrimary }}>
                    ₹{((row.quantity || 0) * (row.rateRupees || 0)).toLocaleString("en-IN")}
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    style={{ background: "none", border: "none", color: "#DC2626", cursor: "pointer", padding: "4px" }}
                  >
                    <Icons.Close size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Logistics, Packaging & Dispatch Specifications */}
          <div
            style={{
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
              borderRadius: "10px",
              padding: "18px",
              marginBottom: "20px",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "14px", color: colors.textPrimary }}>
              3. Processing Specifications & Gate Pass Logistics
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "14px", marginBottom: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Primary Intake Plant / Hub
                </label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                >
                  {locations.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Packaging & Bundling Standard
                </label>
                <select
                  value={packagingType}
                  onChange={(e) => setPackagingType(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                >
                  <option value="POLY_BUNDLE_10">Poly-wrapped Bundles of 10</option>
                  <option value="CRATES">Stacking Transport Crates</option>
                  <option value="HANGER_INDIVIDUAL">Individual Wire Hangers</option>
                  <option value="COTTON_LAUNDRY_BAG">Heavy Canvas Laundry Sacks</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                  Starch Formulation
                </label>
                <select
                  value={starchLevel}
                  onChange={(e) => setStarchLevel(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                >
                  <option value="NONE">Zero Starch (Soft Feel)</option>
                  <option value="LIGHT">Light Crisp Finish</option>
                  <option value="MEDIUM">Medium Standard Hotel Starch</option>
                  <option value="STIFF">Heavy Stiff (Banquets / Uniforms)</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                Gate Pass / Inward Security Delivery Instructions
              </label>
              <input
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
                placeholder="e.g. Delivery at Service Gate 3, Taj Vivanta between 06:00 - 08:00 AM with duplicate delivery challan"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.card,
                  color: colors.textPrimary,
                  fontSize: "13px",
                  marginTop: "4px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* 4. Statutory B2B Tax Calculation Summary */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "10px",
              padding: "18px",
              marginBottom: "24px",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 700, marginBottom: "12px", color: colors.textPrimary }}>
              Statutory B2B Tax Invoice Calculation (HSN: 998714)
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: colors.textMuted }}>Commercial Bulk Subtotal ({totalPcs} pcs):</span>
                <span>₹{subtotalRupees.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: colors.textMuted }}>CGST (9.0% Statutory):</span>
                <span>₹{cgstRupees.toLocaleString("en-IN")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: colors.textMuted }}>SGST (9.0% Statutory):</span>
                <span>₹{sgstRupees.toLocaleString("en-IN")}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "16px",
                  fontWeight: 700,
                  paddingTop: "10px",
                  borderTop: `1px solid ${colors.border}`,
                  color: colors.textPrimary,
                }}
              >
                <span>Total Tax Invoice Value:</span>
                <span style={{ color: colors.accent }}>₹{grandTotalRupees.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textSecondary,
                fontSize: "13px",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || totalPcs === 0}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 24px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: totalPcs === 0 ? colors.cardSubtle : colors.accent,
                color: totalPcs === 0 ? colors.textMuted : "#FFFFFF",
                fontSize: "13px",
                fontWeight: 700,
                cursor: totalPcs === 0 ? "not-allowed" : "pointer",
              }}
            >
              <Icons.FileText size={16} />
              <span>{isSubmitting ? "Generating Corporate Order..." : `Book B2B Order & Issue Tax Invoice (${totalPcs} pcs)`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
