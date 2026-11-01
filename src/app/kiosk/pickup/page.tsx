"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";

const Icons = {
  Truck: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
      <path d="M15 18H9" />
      <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
      <circle cx="17" cy="18" r="2" />
      <circle cx="7" cy="18" r="2" />
    </svg>
  ),
  Calendar: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
      <line x1="16" x2="16" y1="2" y2="6" />
      <line x1="8" x2="8" y1="2" y2="6" />
      <line x1="3" x2="21" y1="10" y2="10" />
    </svg>
  ),
  Clock: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  MapPin: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  Phone: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  ),
  User: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  ),
  Sun: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  ),
  Moon: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  ),
};

export default function HomePickupKioskPage() {
  const { isDarkMode, toggleTheme, colors } = useTheme();
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");
  const [pickupDate, setPickupDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [pickupSlot, setPickupSlot] = useState("Morning (09:00 AM - 12:00 PM)");
  const [garmentEstimate, setGarmentEstimate] = useState(5);
  const [services, setServices] = useState<string[]>(["Dry Clean", "Steam Press"]);
  const [offerCode, setOfferCode] = useState("");
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");

  const toggleService = (s: string) => {
    setServices((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const handleBookPickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerMobile || !address || !pincode) {
      setErrorMessage("Please complete all required contact & address fields.");
      return;
    }

    setIsLoading(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/pickup-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerMobile,
          address,
          pincode,
          pickupDate,
          pickupSlot,
          garmentEstimate,
          services,
          offerCode: offerCode || undefined,
          notes: notes || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to schedule home pickup.");
      } else {
        setConfirmedBooking(data);
      }
    } catch {
      setErrorMessage("Network error scheduling home pickup.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: colors.bg,
        color: colors.textPrimary,
        fontFamily: "'Poppins', sans-serif",
        display: "flex",
        flexDirection: "column",
        transition: "background-color 0.2s, color 0.2s",
      }}
    >
      {/* ─── Top Header ─── */}
      <header
        style={{
          height: "68px",
          padding: "0 32px",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <Link
            href="/admin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "36px",
              height: "36px",
              borderRadius: "8px",
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
              color: colors.textSecondary,
              textDecoration: "none",
            }}
            title="Back to Admin"
          >
            <Icons.ArrowLeft />
          </Link>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h1 style={{ margin: 0, fontSize: "17px", fontWeight: "600", letterSpacing: "-0.2px" }}>
                Doorstep Garment Concierge
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "600",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  backgroundColor: colors.accentBg,
                  color: colors.accent,
                  border: `1px solid ${isDarkMode ? "rgba(56,189,248,0.2)" : "rgba(2,132,199,0.2)"}`,
                }}
              >
                Grekam Dry Cleaners
              </span>
            </div>
            <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
              Book scheduled electric van home pickup with automated WhatsApp tracking
            </p>
          </div>
        </div>

        {/* Minimal Light / Dark Switch */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            backgroundColor: colors.cardSubtle,
            border: `1px solid ${colors.border}`,
            borderRadius: "8px",
            padding: "5px 10px 5px 6px",
            minHeight: "36px",
            cursor: "pointer",
            userSelect: "none",
            fontFamily: "inherit",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "24px",
              height: "24px",
              borderRadius: "6px",
              backgroundColor: !isDarkMode ? colors.card : "transparent",
              color: !isDarkMode ? colors.accent : colors.textMuted,
              transition: "background-color 0.15s ease",
            }}
          >
            <Icons.Sun />
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: "24px",
              height: "24px",
              borderRadius: "6px",
              backgroundColor: isDarkMode ? colors.border : "transparent",
              color: isDarkMode ? "#facc15" : colors.textMuted,
              transition: "background-color 0.15s ease",
            }}
          >
            <Icons.Moon />
          </span>
          <span
            style={{
              fontSize: "11px",
              fontWeight: "600",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              color: colors.textSecondary,
              paddingRight: "4px",
            }}
          >
            {isDarkMode ? "Dark" : "Light"}
          </span>
        </button>
      </header>

      {/* ─── Body ─── */}
      <main style={{ maxWidth: "780px", margin: "36px auto", padding: "0 24px", width: "100%", boxSizing: "border-box" }}>
        {!confirmedBooking ? (
          <form
            onSubmit={handleBookPickup}
            style={{
              backgroundColor: colors.card,
              borderRadius: "12px",
              padding: "32px",
              border: `1px solid ${colors.border}`,
            }}
          >
            {errorMessage && (
              <div
                style={{
                  backgroundColor: isDarkMode ? "rgba(239, 68, 68, 0.1)" : "#fef2f2",
                  border: `1px solid ${isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#fecaca"}`,
                  color: isDarkMode ? "#f87171" : "#b91c1c",
                  padding: "12px 16px",
                  borderRadius: "8px",
                  marginBottom: "24px",
                  fontSize: "13px",
                  fontWeight: "500",
                }}
              >
                {errorMessage}
              </div>
            )}

            {/* Section 1: Contact Details */}
            <div style={{ marginBottom: "28px" }}>
              <h2 style={{ fontSize: "15px", fontWeight: "600", color: colors.textPrimary, margin: "0 0 16px" }}>
                1. Contact Details
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      color: colors.textPrimary,
                      fontSize: "14px",
                      fontFamily: "inherit",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                    Mobile Number (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerMobile}
                    onChange={(e) => setCustomerMobile(e.target.value)}
                    placeholder="e.g. 9876543210"
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      color: colors.textPrimary,
                      fontSize: "14px",
                      fontFamily: "inherit",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Address & Pincode */}
            <div style={{ marginBottom: "28px" }}>
              <h2 style={{ fontSize: "15px", fontWeight: "600", color: colors.textPrimary, margin: "0 0 16px" }}>
                2. Doorstep Address & Hub Routing
              </h2>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                  Street / Flat / Apartment *
                </label>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g. Flat 402, Sapphire Towers, 12th Cross Road"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    fontSize: "14px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                    outline: "none",
                    resize: "vertical",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                  Postal PIN Code * (6 Digits)
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="e.g. 600001"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    fontSize: "14px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </div>
            </div>

            {/* Section 3: Schedule Slot */}
            <div style={{ marginBottom: "28px" }}>
              <h2 style={{ fontSize: "15px", fontWeight: "600", color: colors.textPrimary, margin: "0 0 16px" }}>
                3. Date & Time Window
              </h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      color: colors.textPrimary,
                      fontSize: "14px",
                      fontFamily: "inherit",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                    Preferred Slot
                  </label>
                  <select
                    value={pickupSlot}
                    onChange={(e) => setPickupSlot(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      color: colors.textPrimary,
                      fontSize: "14px",
                      fontFamily: "inherit",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  >
                    <option value="Morning (09:00 AM - 12:00 PM)">Morning (09:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (01:00 PM - 04:00 PM)">Afternoon (01:00 PM - 04:00 PM)</option>
                    <option value="Evening (05:00 PM - 08:00 PM)">Evening (05:00 PM - 08:00 PM)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 4: Garments & Services */}
            <div style={{ marginBottom: "28px" }}>
              <h2 style={{ fontSize: "15px", fontWeight: "600", color: colors.textPrimary, margin: "0 0 16px" }}>
                4. Estimated Garments & Care Types
              </h2>
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: colors.textMuted, marginBottom: "6px" }}>
                  <span>Estimated Item Count</span>
                  <span style={{ fontWeight: "600", color: colors.accent }}>{garmentEstimate} garments</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={30}
                  value={garmentEstimate}
                  onChange={(e) => setGarmentEstimate(Number(e.target.value))}
                  style={{ width: "100%", accentColor: colors.accent }}
                />
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {["Dry Clean", "Steam Press", "Premium Silk Care", "Shoe Spa", "Curtains & Quilts"].map((s) => {
                  const isSelected = services.includes(s);
                  return (
                    <button
                      type="button"
                      key={s}
                      onClick={() => toggleService(s)}
                      style={{
                        backgroundColor: isSelected ? colors.accentBg : colors.cardSubtle,
                        color: isSelected ? colors.accent : colors.textSecondary,
                        border: `1px solid ${isSelected ? colors.accent : colors.border}`,
                        padding: "6px 14px",
                        borderRadius: "20px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "500",
                        fontFamily: "inherit",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {isSelected && <Icons.Check />}
                      <span>{s}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 5: Promo Code & Notes */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: "16px", marginBottom: "32px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                  Promo Code (Optional)
                </label>
                <input
                  type="text"
                  value={offerCode}
                  onChange={(e) => setOfferCode(e.target.value.toUpperCase())}
                  placeholder="e.g. FIRST100"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    fontSize: "14px",
                    fontFamily: "inherit",
                    textTransform: "uppercase",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                  Special Instructions
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Ring flat 402 bell"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    fontSize: "14px",
                    fontFamily: "inherit",
                    boxSizing: "border-box",
                    outline: "none",
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: "100%",
                padding: "14px",
                backgroundColor: colors.accent,
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontSize: "15px",
                fontWeight: "600",
                fontFamily: "inherit",
                cursor: isLoading ? "not-allowed" : "pointer",
                transition: "opacity 0.2s",
              }}
            >
              {isLoading ? "Scheduling Concierge..." : "Confirm Doorstep Pickup"}
            </button>
          </form>
        ) : (
          /* Confirmation State */
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "12px",
              padding: "40px 32px",
              textAlign: "center",
              border: `1px solid ${colors.border}`,
            }}
          >
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#f0fdf4",
                color: isDarkMode ? "#34d399" : "#16a34a",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "20px",
              }}
            >
              <Icons.Check />
            </div>

            <h2 style={{ fontSize: "22px", fontWeight: "600", margin: "0 0 6px" }}>
              Home Pickup Scheduled
            </h2>
            <p style={{ color: colors.textMuted, fontSize: "14px", margin: "0 0 24px" }}>
              Booking Reference: <strong style={{ color: colors.accent }}>{confirmedBooking.bookingRef}</strong>
            </p>

            <div
              style={{
                backgroundColor: colors.cardSubtle,
                borderRadius: "8px",
                padding: "20px",
                border: `1px solid ${colors.border}`,
                textAlign: "left",
                marginBottom: "28px",
                fontSize: "13px",
                lineHeight: "2",
              }}
            >
              <div><strong>Scheduled Date:</strong> {confirmedBooking.pickupDate} ({confirmedBooking.pickupSlot})</div>
              <div><strong>Routing Store:</strong> {confirmedBooking.assignedStore?.name}</div>
              <div><strong>Notification:</strong> WhatsApp confirmation dispatched to {confirmedBooking.customer?.mobile}</div>
            </div>

            <button
              onClick={() => {
                setConfirmedBooking(null);
                setCustomerName("");
                setCustomerMobile("");
                setAddress("");
                setPincode("");
              }}
              style={{
                padding: "10px 24px",
                backgroundColor: colors.accent,
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                fontSize: "14px",
                fontWeight: "500",
                fontFamily: "inherit",
                cursor: "pointer",
              }}
            >
              Schedule Another Pickup
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
