"use client";

import React, { useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { LocationOption } from "@/components/layout/AppShell";

interface NewOrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  locations: LocationOption[];
  onOrderCreated?: () => void;
}

export function NewOrderDrawer({
  isOpen,
  onClose,
  locations = [],
  onOrderCreated,
}: NewOrderDrawerProps) {
  const { isDarkMode, colors } = useTheme();

  const pickupPoints = locations.filter((l) => l.locationType === "PICKUP_POINT");

  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("+91");
  const [selectedLocationId, setSelectedLocationId] = useState(pickupPoints[0]?.id || "");
  const [isExpress, setIsExpress] = useState(false);
  const [notes, setNotes] = useState("");

  const [garments, setGarments] = useState<
    Array<{ garmentType: string; serviceKey: string; colour: string; brand: string }>
  >([
    { garmentType: "SHIRT", serviceKey: "DRY_CLEAN", colour: "White", brand: "" },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const addGarment = () => {
    setGarments([
      ...garments,
      { garmentType: "TROUSER", serviceKey: "DRY_CLEAN", colour: "", brand: "" },
    ]);
  };

  const removeGarment = (idx: number) => {
    if (garments.length <= 1) return;
    setGarments(garments.filter((_, i) => i !== idx));
  };

  const updateGarment = (idx: number, field: string, val: string) => {
    const next = [...garments];
    (next[idx] as any)[field] = val;
    setGarments(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!customerName.trim()) {
      setErrorMsg("Please enter customer name");
      return;
    }
    if (!customerMobile.trim() || customerMobile.trim().length < 10) {
      setErrorMsg("Please enter a valid mobile number with country code (e.g. +919876543210)");
      return;
    }
    if (!selectedLocationId) {
      setErrorMsg("Please select a pickup point");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Create or fetch customer
      const custRes = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: customerName.trim(),
          mobile: customerMobile.trim(),
        }),
      });

      let custData = await custRes.json();
      let customerId = custData.customer?.id;

      if (!customerId) {
        // If customer already exists, fetch list to find id
        const findCustRes = await fetch(`/api/customers?q=${encodeURIComponent(customerMobile.trim())}`);
        if (findCustRes.ok) {
          const found = await findCustRes.json();
          customerId = found.customers?.[0]?.id;
        }
      }

      if (!customerId) {
        throw new Error("Could not register or locate customer record");
      }

      // 2. Submit order
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: selectedLocationId,
          customerId,
          express: isExpress,
          garments: garments.map((g) => ({
            garmentType: g.garmentType,
            serviceKey: g.serviceKey,
            colour: g.colour || undefined,
            brand: g.brand || undefined,
            conditionNotes: notes || undefined,
          })),
        }),
      });

      if (!orderRes.ok) {
        const errJson = await orderRes.json();
        throw new Error(errJson.error || "Failed to create order");
      }

      // Success
      if (onOrderCreated) onOrderCreated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred while placing order");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.4)",
          backdropFilter: "blur(2px)",
        }}
      />

      {/* Drawer Body */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Create new order"
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "480px",
          height: "100dvh",
          backgroundColor: colors.card,
          borderLeft: `1px solid ${colors.border}`,
          display: "flex",
          flexDirection: "column",
          zIndex: 10000,
        }}
      >
        {/* Drawer Header */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: `1px solid ${colors.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
              Create New Order
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
              Intake garments & assign tracking chit
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new order drawer"
            style={{
              background: "transparent",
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
            <Icons.Close size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          style={{
            flex: 1,
            overflowY: "auto",
            overscrollBehavior: "contain",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {errorMsg && (
            <div
              style={{
                backgroundColor: colors.dangerLight,
                color: colors.danger,
                padding: "10px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 500,
              }}
            >
              {errorMsg}
            </div>
          )}

          {/* Section: Customer Details */}
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: "8px" }}>
              Customer Information
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Rahul Verma"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="+919876543210"
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Section: Pickup Point Location */}
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: "8px" }}>
              Origin Pickup Point
            </label>
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.bg,
                color: colors.textPrimary,
                fontSize: "13px",
                outline: "none",
              }}
            >
              {pickupPoints.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code})
                </option>
              ))}
            </select>
          </div>

          {/* Section: Garment Items */}
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
              <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>
                Garments ({garments.length})
              </div>
              <button
                type="button"
                onClick={addGarment}
                style={{
                  background: "transparent",
                  border: "none",
                  color: isDarkMode ? "#2DD4BF" : colors.accent,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Icons.Plus size={14} />
                <span>Add Item</span>
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {garments.map((g, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    padding: "10px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Garment #{idx + 1}
                    </span>
                    {garments.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeGarment(idx)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: colors.danger,
                          cursor: "pointer",
                          fontSize: "11px",
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <div>
                      <label style={{ fontSize: "11px", color: colors.textMuted }}>Type</label>
                      <select
                        value={g.garmentType}
                        onChange={(e) => updateGarment(idx, "garmentType", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          borderRadius: "4px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.card,
                          color: colors.textPrimary,
                          fontSize: "12px",
                        }}
                      >
                        <option value="SHIRT">Shirt / Top</option>
                        <option value="TROUSER">Trouser / Pants</option>
                        <option value="SUIT">2pc / 3pc Suit</option>
                        <option value="SAREE">Silk / Designer Saree</option>
                        <option value="QUILT">Duvet / Quilt</option>
                        <option value="SHOE">Sneakers / Leather Shoe</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: "11px", color: colors.textMuted }}>Service</label>
                      <select
                        value={g.serviceKey}
                        onChange={(e) => updateGarment(idx, "serviceKey", e.target.value)}
                        style={{
                          width: "100%",
                          padding: "6px 8px",
                          borderRadius: "4px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.card,
                          color: colors.textPrimary,
                          fontSize: "12px",
                        }}
                      >
                        <option value="DRY_CLEAN">Dry Clean</option>
                        <option value="WASH_IRON">Wash & Iron</option>
                        <option value="STEAM">Steam Press</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <input
                      type="text"
                      placeholder="Colour (e.g. Navy)"
                      value={g.colour}
                      onChange={(e) => updateGarment(idx, "colour", e.target.value)}
                      style={{
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.card,
                        color: colors.textPrimary,
                        fontSize: "12px",
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Brand (optional)"
                      value={g.brand}
                      onChange={(e) => updateGarment(idx, "brand", e.target.value)}
                      style={{
                        padding: "6px 8px",
                        borderRadius: "4px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.card,
                        color: colors.textPrimary,
                        fontSize: "12px",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Options & Notes */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "13px" }}>
              <input
                type="checkbox"
                checked={isExpress}
                onChange={(e) => setIsExpress(e.target.checked)}
                style={{ width: "16px", height: "16px", accentColor: colors.accent }}
              />
              <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                Express Delivery (24-Hour Priority)
              </span>
            </label>

            <div>
              <label style={{ display: "block", fontSize: "12px", color: colors.textSecondary, marginBottom: "4px" }}>
                Special Handling / Care Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Stain location, fabric care, delicate button instructions..."
                rows={2}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.bg,
                  color: colors.textPrimary,
                  fontSize: "12px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          {/* Drawer Footer Actions */}
          <div
            style={{
              marginTop: "auto",
              paddingTop: "16px",
              borderTop: `1px solid ${colors.border}`,
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                minHeight: "44px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textSecondary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                flex: 2,
                minHeight: "44px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: colors.accent, // Forest green #173D32
                color: "#ffffff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: isSubmitting ? "not-allowed" : "pointer",
                opacity: isSubmitting ? 0.7 : 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
              }}
            >
              {isSubmitting ? (
                <span>Generating Chits...</span>
              ) : (
                <>
                  <Icons.Check size={16} />
                  <span>Confirm Order Intake</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
