"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";

type Location = { id: string; code: string; name: string };

type GarmentPreset = {
  key: string;
  name: string;
  serviceKey: string;
  pricePaise: number;
};

const GARMENT_PRESETS: GarmentPreset[] = [
  { key: "SHIRT", name: "Shirts & Tops", serviceKey: "DRY_CLEAN", pricePaise: 9000 },
  { key: "TROUSER", name: "Pants & Trousers", serviceKey: "DRY_CLEAN", pricePaise: 9000 },
  { key: "SAREE", name: "Sarees & Silks", serviceKey: "DRY_CLEAN", pricePaise: 25000 },
  { key: "SUIT", name: "Suits & Blazers", serviceKey: "DRY_CLEAN", pricePaise: 35000 },
  { key: "QUILT", name: "Blankets & Quilts", serviceKey: "DRY_CLEAN", pricePaise: 40000 },
  { key: "SHOES", name: "Shoe Spa & Leather", serviceKey: "DRY_CLEAN", pricePaise: 30000 },
];

// Minimal stroke-based SVG icons
const Icons = {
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
  Store: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7" />
      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
      <path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4" />
      <path d="M2 7h20" />
      <path d="M22 7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2" />
    </svg>
  ),
  MapPin: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 19-7-7 7-7" />
      <path d="M19 12H5" />
    </svg>
  ),
  ArrowRight: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" x2="19" y1="12" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  ),
  Check: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  Plus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" x2="12" y1="5" y2="19" />
      <line x1="5" x2="19" y1="12" y2="12" />
    </svg>
  ),
  Minus: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="5" x2="19" y1="12" y2="12" />
    </svg>
  ),
  Printer: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect width="12" height="8" x="6" y="14" />
    </svg>
  ),
  Search: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  ),
  DropChute: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  ),
  BagPickup: () => (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <line x1="3" x2="21" y1="6" y2="6" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  ),
  // Minimal garment symbols
  Garments: {
    SHIRT: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z" />
      </svg>
    ),
    TROUSER: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 2h16v3l-2 17h-4l-2-9-2 9H6L4 5V2z" />
      </svg>
    ),
    SAREE: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    SUIT: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 4h16l-3 18H7L4 4z" />
        <path d="m9 4 3 6 3-6" />
        <path d="M12 10v12" />
      </svg>
    ),
    QUILT: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M2 10h20M2 14h20M7 4v16M12 4v16M17 4v16" />
      </svg>
    ),
    SHOES: () => (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 17h18a1 1 0 0 0 1-1v-2a4 4 0 0 0-4-4h-4l-3-4H6a3 3 0 0 0-3 3v8z" />
      </svg>
    ),
  },
};

export default function StoreKioskPage() {
  const { isDarkMode, toggleTheme, colors } = useTheme();
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [mode, setMode] = useState<"HOME" | "DROP_OFF" | "PICKUP">("HOME");

  // Drop-off state
  const [mobile, setMobile] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [isExistingCustomer, setIsExistingCustomer] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [garmentsCount, setGarmentsCount] = useState<Record<string, number>>({});
  const [isExpress, setIsExpress] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoDiscountPaise, setPromoDiscountPaise] = useState(0);
  const [promoError, setPromoError] = useState("");
  const [promoSuccess, setPromoSuccess] = useState("");
  const [createdOrder, setCreatedOrder] = useState<any>(null);

  // Pickup state
  const [pickupSearch, setPickupSearch] = useState("");
  const [pickupOrders, setPickupOrders] = useState<any[]>([]);
  const [selectedPickupOrder, setSelectedPickupOrder] = useState<any>(null);
  const [pickupMessage, setPickupMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetch("/api/locations")
      .then((res) => res.json())
      .then((data) => {
        const pickupLocations = (data.locations || []).filter(
          (l: any) => l.locationType === "PICKUP_POINT"
        );
        setLocations(pickupLocations);
        if (pickupLocations.length > 0) setSelectedLocation(pickupLocations[0]);
      })
      .catch(() => {});
  }, []);

  const checkCustomer = async (num: string) => {
    if (num.length >= 10) {
      try {
        const res = await fetch(`/api/customers?q=${num}`);
        const data = await res.json();
        if (data.customers && data.customers.length > 0) {
          const c = data.customers[0];
          setCustomerName(c.name);
          setCustomerId(c.id);
          setIsExistingCustomer(true);
        } else {
          setIsExistingCustomer(false);
          setCustomerId("");
        }
      } catch {}
    }
  };

  const updateCount = (key: string, delta: number) => {
    setGarmentsCount((prev) => {
      const cur = prev[key] || 0;
      const next = Math.max(0, cur + delta);
      return { ...prev, [key]: next };
    });
  };

  const totalGarments = Object.values(garmentsCount).reduce((a, b) => a + b, 0);
  const baseSubtotalPaise = Object.entries(garmentsCount).reduce((acc, [key, count]) => {
    const item = GARMENT_PRESETS.find((p) => p.key === key);
    return acc + (item ? item.pricePaise * count : 0);
  }, 0);

  const expressSurchargePaise = isExpress ? Math.round(baseSubtotalPaise * 0.5) : 0;
  const subtotalWithExpress = baseSubtotalPaise + expressSurchargePaise;
  const finalTotalPaise = Math.max(0, subtotalWithExpress - promoDiscountPaise);

  const handleValidatePromo = async () => {
    if (!promoCode || !selectedLocation) return;
    setPromoError("");
    setPromoSuccess("");

    try {
      const res = await fetch("/api/offers/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: promoCode,
          locationId: selectedLocation.id,
          subtotalPaise: subtotalWithExpress,
          customerId: customerId || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.valid) {
        setPromoError(data.error || "Invalid promo code");
        setPromoDiscountPaise(0);
      } else {
        setPromoDiscountPaise(data.discountPaise);
        setPromoSuccess(`Offer applied! ₹${(data.discountPaise / 100).toFixed(2)} off`);
      }
    } catch {
      setPromoError("Failed to validate promo code");
    }
  };

  const handleSubmitDropOff = async () => {
    if (!selectedLocation || totalGarments === 0) return;
    setIsLoading(true);

    try {
      let resolvedCustomerId = customerId;
      if (!resolvedCustomerId) {
        const custRes = await fetch("/api/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: customerName || `Walk-in Guest`,
            mobile: mobile.startsWith("+") ? mobile : `+91${mobile.slice(-10)}`,
          }),
        });
        const custData = await custRes.json();
        resolvedCustomerId = custData.customer?.id;
      }

      const garments: any[] = [];
      for (const [key, count] of Object.entries(garmentsCount)) {
        const item = GARMENT_PRESETS.find((p) => p.key === key);
        for (let i = 0; i < count; i++) {
          garments.push({
            garmentType: key,
            serviceKey: item?.serviceKey || "DRY_CLEAN",
            specialNotes: "Self-service kiosk intake",
          });
        }
      }

      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: selectedLocation.id,
          customerId: resolvedCustomerId,
          garments,
          express: isExpress,
          offerCode: promoCode || undefined,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        alert(orderData.error || "Failed to create order");
        setIsLoading(false);
        return;
      }

      setCreatedOrder(orderData);
    } catch (e: any) {
      alert(e.message || "Error submitting order");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchPickup = async () => {
    if (!pickupSearch) return;
    setIsLoading(true);
    setPickupOrders([]);
    setSelectedPickupOrder(null);
    setPickupMessage("");

    try {
      const res = await fetch(`/api/orders?status=READY_AT_PICKUP`);
      const data = await res.json();
      const query = pickupSearch.trim().toLowerCase();

      const matched = (data.orders || []).filter((o: any) => {
        return (
          o.orderNumber.toLowerCase().includes(query) ||
          o.customer?.mobile?.includes(query) ||
          o.customer?.name?.toLowerCase().includes(query)
        );
      });

      setPickupOrders(matched);
      if (matched.length === 0) {
        setPickupMessage("No ready orders found matching your search. Please check with counter staff.");
      }
    } catch {
      setPickupMessage("Error searching orders");
    } finally {
      setIsLoading(false);
    }
  };

  const resetToHome = () => {
    setMode("HOME");
    setMobile("");
    setCustomerName("");
    setGarmentsCount({});
    setCreatedOrder(null);
    setPromoCode("");
    setPromoDiscountPaise(0);
    setPromoSuccess("");
    setPromoError("");
    setPickupOrders([]);
    setSelectedPickupOrder(null);
    setPickupSearch("");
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
      {/* ─── Minimal Header ─── */}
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
                Fabricare Express Kiosk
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
                In-Store Self Service
              </span>
            </div>
            <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
              Grekam Premium Dry Cleaners & Steam Laundry
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {selectedLocation && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                backgroundColor: colors.cardSubtle,
                border: `1px solid ${colors.border}`,
                padding: "6px 12px",
                borderRadius: "8px",
                fontSize: "12px",
                color: colors.textSecondary,
                fontWeight: "500",
              }}
            >
              <Icons.MapPin />
              <span>{selectedLocation.name}</span>
            </div>
          )}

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

          {mode !== "HOME" && (
            <button
              onClick={resetToHome}
              style={{
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                border: `1px solid ${colors.border}`,
                borderRadius: "8px",
                padding: "8px 14px",
                fontSize: "13px",
                fontWeight: "500",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Start Over
            </button>
          )}
        </div>
      </header>

      {/* ─── Kiosk Body ─── */}
      <main style={{ maxWidth: "1140px", margin: "36px auto", padding: "0 24px", width: "100%", boxSizing: "border-box" }}>
        {/* VIEW 1: HOME MODE SELECTION */}
        {mode === "HOME" && (
          <div>
            <div style={{ textAlign: "center", marginBottom: "40px" }}>
              <h2 style={{ fontSize: "28px", margin: "0 0 8px", fontWeight: "600", letterSpacing: "-0.5px" }}>
                Welcome to Fabricare Express
              </h2>
              <p style={{ fontSize: "14px", color: colors.textMuted, margin: 0 }}>
                Select a service below to begin your self-service intake or pickup
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))", gap: "24px" }}>
              {/* Card 1: Quick Drop-Off */}
              <button
                type="button"
                onClick={() => setMode("DROP_OFF")}
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "8px",
                  padding: "36px 28px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  color: colors.textPrimary,
                  fontFamily: "inherit",
                  transition: "border-color 0.15s ease",
                }}
              >
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "8px",
                    backgroundColor: colors.accentBg,
                    color: colors.accent,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "20px",
                  }}
                >
                  <Icons.DropChute />
                </div>
                <h3 style={{ fontSize: "20px", margin: "0 0 8px", fontWeight: "600" }}>
                  Quick Clothes Drop-Off
                </h3>
                <p style={{ fontSize: "13px", color: colors.textSecondary, lineHeight: "1.6", margin: "0 0 24px" }}>
                  Deposit your garments in our secure drop chute in under 60 seconds. We inspect, tag, and dispatch your WhatsApp digital chit.
                </p>
                <div
                  style={{
                    backgroundColor: colors.accent,
                    color: "#ffffff",
                    padding: "10px 24px",
                    minHeight: "44px",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: "500",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>Start Drop-Off</span>
                  <Icons.ArrowRight />
                </div>
              </button>

              {/* Card 2: Express Pickup */}
              <button
                type="button"
                onClick={() => setMode("PICKUP")}
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "8px",
                  padding: "36px 28px",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  color: colors.textPrimary,
                  fontFamily: "inherit",
                  transition: "border-color 0.15s ease",
                }}
              >
                <div
                  style={{
                    width: "64px",
                    height: "64px",
                    borderRadius: "8px",
                    backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "#f0fdf4",
                    color: isDarkMode ? "#34d399" : "#16a34a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: "20px",
                  }}
                >
                  <Icons.BagPickup />
                </div>
                <h3 style={{ fontSize: "20px", margin: "0 0 8px", fontWeight: "600" }}>
                  Express Garment Collection
                </h3>
                <p style={{ fontSize: "13px", color: colors.textSecondary, lineHeight: "1.6", margin: "0 0 24px" }}>
                  Collect freshly dry-cleaned & steam-pressed clothes. Enter your phone number, settle outstanding balance via UPI, and release your locker.
                </p>
                <div
                  style={{
                    backgroundColor: isDarkMode ? "#10b981" : "#16a34a",
                    color: "#ffffff",
                    padding: "10px 24px",
                    minHeight: "44px",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: "500",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <span>Collect Clothes</span>
                  <Icons.ArrowRight />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* VIEW 2: DROP-OFF FLOW */}
        {mode === "DROP_OFF" && (
          <div>
            {!createdOrder ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "24px" }}>
                {/* Left Form: Mobile & Garment Selection */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "8px",
                    padding: "28px",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: "600" }}>
                    1. Enter Mobile & Select Garments
                  </h3>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "16px", marginBottom: "20px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                        WhatsApp Mobile Number *
                      </label>
                      <input
                        type="tel"
                        value={mobile}
                        onChange={(e) => {
                          setMobile(e.target.value);
                          checkCustomer(e.target.value);
                        }}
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

                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: "500", color: colors.textMuted, marginBottom: "6px" }}>
                        Your Name {isExistingCustomer && <span style={{ color: "#16a34a" }}>(Found)</span>}
                      </label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Your Full Name"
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

                  <h4 style={{ margin: "20px 0 12px", fontSize: "14px", fontWeight: "600", color: colors.textSecondary }}>
                    Garment Types & Counts
                  </h4>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))", gap: "12px" }}>
                    {GARMENT_PRESETS.map((p) => {
                      const count = garmentsCount[p.key] || 0;
                      const IconComp = (Icons.Garments as any)[p.key] || Icons.Store;
                      return (
                        <div
                          key={p.key}
                          style={{
                            backgroundColor: count > 0 ? colors.accentBg : colors.cardSubtle,
                            border: `1px solid ${count > 0 ? colors.accent : colors.border}`,
                            borderRadius: "8px",
                            padding: "14px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                            <span style={{ color: count > 0 ? colors.accent : colors.textMuted, display: "inline-flex" }}>
                              <IconComp />
                            </span>
                            <div>
                              <div style={{ fontWeight: "500", fontSize: "13px" }}>{p.name}</div>
                              <div style={{ fontSize: "11px", color: colors.textMuted }}>
                                ₹{(p.pricePaise / 100).toFixed(2)}
                              </div>
                            </div>
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <button
                              onClick={() => updateCount(p.key, -1)}
                              disabled={count === 0}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "6px",
                                backgroundColor: colors.card,
                                border: `1px solid ${colors.border}`,
                                color: colors.textPrimary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: count > 0 ? "pointer" : "default",
                                opacity: count === 0 ? 0.4 : 1,
                              }}
                            >
                              <Icons.Minus />
                            </button>
                            <span style={{ width: "20px", textAlign: "center", fontWeight: "600", fontSize: "13px" }}>
                              {count}
                            </span>
                            <button
                              onClick={() => updateCount(p.key, 1)}
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "6px",
                                backgroundColor: colors.card,
                                border: `1px solid ${colors.border}`,
                                color: colors.textPrimary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                              }}
                            >
                              <Icons.Plus />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Right Form: Summary, Promo, & Confirmation */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    padding: "28px",
                    border: `1px solid ${colors.border}`,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <h3 style={{ margin: "0 0 16px", fontSize: "16px", fontWeight: "600" }}>
                      2. Intake Summary
                    </h3>

                    {/* Express Toggle */}
                    <div
                      onClick={() => setIsExpress(!isExpress)}
                      style={{
                        backgroundColor: isExpress ? colors.accentBg : colors.cardSubtle,
                        border: `1px solid ${isExpress ? colors.accent : colors.border}`,
                        borderRadius: "8px",
                        padding: "12px 14px",
                        marginBottom: "16px",
                        cursor: "pointer",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: "600", fontSize: "13px", color: isExpress ? colors.accent : colors.textPrimary }}>
                          Express 24h Turnaround (+50%)
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>
                          Priority cleaning & inspection slot
                        </div>
                      </div>
                      <span
                        style={{
                          width: "18px",
                          height: "18px",
                          borderRadius: "4px",
                          border: `1px solid ${isExpress ? colors.accent : colors.border}`,
                          backgroundColor: isExpress ? colors.accent : "transparent",
                          color: "#ffffff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {isExpress && <Icons.Check />}
                      </span>
                    </div>

                    {/* Promo Code Input */}
                    <div style={{ marginBottom: "20px" }}>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                          placeholder="Promo code (e.g. WELCOME20)"
                          style={{
                            flex: 1,
                            padding: "8px 12px",
                            backgroundColor: colors.cardSubtle,
                            border: `1px solid ${colors.border}`,
                            borderRadius: "6px",
                            color: colors.textPrimary,
                            fontSize: "13px",
                            fontFamily: "inherit",
                            textTransform: "uppercase",
                            outline: "none",
                          }}
                        />
                        <button
                          onClick={handleValidatePromo}
                          style={{
                            backgroundColor: colors.cardSubtle,
                            border: `1px solid ${colors.border}`,
                            color: colors.textPrimary,
                            borderRadius: "6px",
                            padding: "8px 14px",
                            fontSize: "12px",
                            fontWeight: "500",
                            cursor: "pointer",
                            fontFamily: "inherit",
                          }}
                        >
                          Apply
                        </button>
                      </div>
                      {promoSuccess && (
                        <div style={{ color: "#16a34a", fontSize: "12px", marginTop: "4px" }}>{promoSuccess}</div>
                      )}
                      {promoError && (
                        <div style={{ color: "#ef4444", fontSize: "12px", marginTop: "4px" }}>{promoError}</div>
                      )}
                    </div>

                    {/* Item Breakdown */}
                    <div
                      style={{
                        backgroundColor: colors.cardSubtle,
                        borderRadius: "8px",
                        padding: "16px",
                        fontSize: "13px",
                        lineHeight: "1.8",
                        marginBottom: "20px",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: colors.textMuted }}>Total Garments</span>
                        <span>{totalGarments}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: colors.textMuted }}>Base Dry Cleaning</span>
                        <span>₹{(baseSubtotalPaise / 100).toFixed(2)}</span>
                      </div>
                      {isExpress && (
                        <div style={{ display: "flex", justifyContent: "space-between", color: colors.accent }}>
                          <span>Express Surcharge (+50%)</span>
                          <span>+₹{(expressSurchargePaise / 100).toFixed(2)}</span>
                        </div>
                      )}
                      {promoDiscountPaise > 0 && (
                        <div style={{ display: "flex", justifyContent: "space-between", color: "#16a34a" }}>
                          <span>Promo Discount</span>
                          <span>-₹{(promoDiscountPaise / 100).toFixed(2)}</span>
                        </div>
                      )}
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontWeight: "600",
                          fontSize: "15px",
                          marginTop: "8px",
                          paddingTop: "8px",
                          borderTop: `1px solid ${colors.border}`,
                        }}
                      >
                        <span>Est. Subtotal</span>
                        <span style={{ color: colors.accent }}>₹{(finalTotalPaise / 100).toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleSubmitDropOff}
                    disabled={isLoading || totalGarments === 0 || !mobile}
                    style={{
                      width: "100%",
                      padding: "14px",
                      backgroundColor: colors.accent,
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: "600",
                      fontFamily: "inherit",
                      cursor: isLoading || totalGarments === 0 || !mobile ? "not-allowed" : "pointer",
                      opacity: totalGarments === 0 || !mobile ? 0.6 : 1,
                    }}
                  >
                    {isLoading ? "Generating Drop Pass..." : "Confirm & Open Chute"}
                  </button>
                </div>
              </div>
            ) : (
              /* Success Drop Chit View */
              <div
                style={{
                  maxWidth: "580px",
                  margin: "0 auto",
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  padding: "36px",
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
                <h2 style={{ fontSize: "22px", margin: "0 0 6px", fontWeight: "600" }}>
                  Garments Successfully Deposited
                </h2>
                <p style={{ color: colors.textMuted, fontSize: "14px", margin: "0 0 24px" }}>
                  Please place your bag in <strong>Chute #1</strong>. Digital chit has been sent to WhatsApp.
                </p>

                <div
                  style={{
                    backgroundColor: colors.cardSubtle,
                    padding: "20px",
                    borderRadius: "8px",
                    marginBottom: "24px",
                    textAlign: "left",
                    fontSize: "13px",
                    lineHeight: "2",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: colors.textMuted }}>Order Number</span>
                    <strong style={{ color: colors.accent }}>{createdOrder.order.orderNumber}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: colors.textMuted }}>Customer</span>
                    <span>{createdOrder.customer?.name} ({createdOrder.customer?.mobile})</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: colors.textMuted }}>Items Count</span>
                    <span>{createdOrder.garments?.length} Garments</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: colors.textMuted }}>Total Amount</span>
                    <strong style={{ color: isDarkMode ? "#34d399" : "#16a34a" }}>
                      ₹{(createdOrder.order.totalPaise / 100).toFixed(2)}
                    </strong>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    onClick={() => window.print()}
                    style={{
                      flex: 1,
                      padding: "10px",
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: "500",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Icons.Printer />
                    <span>Print Drop Chit</span>
                  </button>
                  <button
                    onClick={resetToHome}
                    style={{
                      flex: 1,
                      padding: "10px",
                      backgroundColor: colors.accent,
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "13px",
                      fontWeight: "500",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VIEW 3: PICKUP FLOW */}
        {mode === "PICKUP" && (
          <div>
            {!selectedPickupOrder ? (
              <div style={{ maxWidth: "640px", margin: "0 auto" }}>
                <div
                  style={{
                    backgroundColor: colors.card,
                    padding: "28px",
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    marginBottom: "20px",
                  }}
                >
                  <h3 style={{ margin: "0 0 12px", fontSize: "16px", fontWeight: "600" }}>Find Ready Clothes</h3>
                  <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                    <input
                      type="text"
                      value={pickupSearch}
                      onChange={(e) => setPickupSearch(e.target.value)}
                      placeholder="Enter 10-digit mobile or Order #"
                      style={{
                        flex: 1,
                        padding: "10px 14px",
                        backgroundColor: colors.cardSubtle,
                        border: `1px solid ${colors.border}`,
                        borderRadius: "8px",
                        color: colors.textPrimary,
                        fontSize: "14px",
                        fontFamily: "inherit",
                        outline: "none",
                      }}
                    />
                    <button
                      onClick={handleSearchPickup}
                      style={{
                        backgroundColor: colors.accent,
                        color: "#ffffff",
                        border: "none",
                        borderRadius: "8px",
                        padding: "0 20px",
                        fontSize: "13px",
                        fontWeight: "500",
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Search
                    </button>
                  </div>
                  <div style={{ fontSize: "12px", color: colors.textMuted }}>
                    Tip: Enter mobile number or chit reference barcode to locate packed garments.
                  </div>
                </div>

                {pickupMessage && (
                  <div
                    style={{
                      backgroundColor: isDarkMode ? "rgba(239, 68, 68, 0.1)" : "#fef2f2",
                      border: `1px solid ${isDarkMode ? "rgba(239, 68, 68, 0.3)" : "#fecaca"}`,
                      color: isDarkMode ? "#f87171" : "#b91c1c",
                      padding: "12px 16px",
                      borderRadius: "8px",
                      textAlign: "center",
                      marginBottom: "16px",
                      fontSize: "13px",
                    }}
                  >
                    {pickupMessage}
                  </div>
                )}

                {/* Search Results */}
                {pickupOrders.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {pickupOrders.map((o) => (
                      <div
                        key={o.id}
                        onClick={() => setSelectedPickupOrder(o)}
                        style={{
                          backgroundColor: colors.card,
                          border: `1px solid ${colors.border}`,
                          borderRadius: "10px",
                          padding: "16px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "15px", fontWeight: "600", color: colors.accent }}>
                            #{o.orderNumber}
                          </div>
                          <div style={{ color: colors.textSecondary, fontSize: "13px" }}>
                            {o.customer?.name} ({o.customer?.mobile})
                          </div>
                        </div>

                        <div style={{ textAlign: "right" }}>
                          <span
                            style={{
                              backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "#f0fdf4",
                              color: isDarkMode ? "#34d399" : "#16a34a",
                              padding: "2px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "600",
                            }}
                          >
                            READY
                          </span>
                          <div style={{ fontSize: "13px", marginTop: "4px", color: colors.textMuted }}>
                            Due: ₹{((o.totalPaise - o.paidPaise) / 100).toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Selected Order Handover Screen */
              <div
                style={{
                  maxWidth: "540px",
                  margin: "0 auto",
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  padding: "32px",
                  border: `1px solid ${colors.border}`,
                }}
              >
                <div style={{ textAlign: "center", marginBottom: "20px" }}>
                  <h2 style={{ fontSize: "20px", margin: "0 0 6px", fontWeight: "600" }}>
                    Order #{selectedPickupOrder.orderNumber}
                  </h2>
                  <span
                    style={{
                      backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "#f0fdf4",
                      color: isDarkMode ? "#34d399" : "#16a34a",
                      padding: "4px 12px",
                      borderRadius: "6px",
                      fontWeight: "500",
                      fontSize: "12px",
                    }}
                  >
                    Quality Checked & Sealed
                  </span>
                </div>

                {selectedPickupOrder.totalPaise - selectedPickupOrder.paidPaise > 0 ? (
                  <div
                    style={{
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "20px",
                      textAlign: "center",
                      marginBottom: "20px",
                    }}
                  >
                    <div style={{ fontSize: "12px", color: colors.textMuted, marginBottom: "4px" }}>Outstanding Due</div>
                    <div style={{ fontSize: "28px", fontWeight: "700", color: "#f59e0b", marginBottom: "12px" }}>
                      ₹{((selectedPickupOrder.totalPaise - selectedPickupOrder.paidPaise) / 100).toFixed(2)}
                    </div>
                    <div style={{ color: colors.textSecondary, fontSize: "12px", marginBottom: "16px" }}>
                      Scan the dynamic UPI QR below or pay at counter to release garments
                    </div>
                    <div
                      style={{
                        margin: "0 auto",
                        width: "120px",
                        height: "120px",
                        backgroundColor: "#ffffff",
                        padding: "8px",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#0f172a",
                        fontSize: "11px",
                        fontWeight: "600",
                        border: "1px solid #cbd5e1",
                      }}
                    >
                      [UPI QR CODE]
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      backgroundColor: isDarkMode ? "rgba(16, 185, 129, 0.1)" : "#f0fdf4",
                      border: `1px solid ${isDarkMode ? "rgba(16, 185, 129, 0.3)" : "#bbf7d0"}`,
                      borderRadius: "8px",
                      padding: "16px",
                      textAlign: "center",
                      marginBottom: "20px",
                      color: isDarkMode ? "#34d399" : "#16a34a",
                      fontWeight: "500",
                      fontSize: "13px",
                    }}
                  >
                    Order is fully paid and cleared for release.
                  </div>
                )}

                <div style={{ display: "flex", gap: "12px" }}>
                  <button
                    onClick={() => setSelectedPickupOrder(null)}
                    style={{
                      flex: 1,
                      padding: "10px",
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      fontWeight: "500",
                      fontSize: "13px",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Back
                  </button>

                  <button
                    onClick={() => {
                      alert("Locker unlocked! Staff alerted to hand over garments.");
                      resetToHome();
                    }}
                    style={{
                      flex: 1,
                      padding: "10px",
                      backgroundColor: isDarkMode ? "#10b981" : "#16a34a",
                      color: "#ffffff",
                      border: "none",
                      borderRadius: "8px",
                      fontWeight: "500",
                      fontSize: "13px",
                      cursor: "pointer",
                      fontFamily: "inherit",
                    }}
                  >
                    Release Locker
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
