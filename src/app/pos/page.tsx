"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

function safeUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

type Loc = {
  id: string;
  code: string;
  name: string;
  branchTier?: "LOCAL" | "POSH";
  brandName?: string | null;
  brandTagline?: string | null;
  brandColor?: string | null;
  priceList?: { id: string; name: string; tierType: string } | null;
  effectivePriceList?: {
    id: string;
    name: string;
    tierType: string;
    items: Array<{
      garmentType: string;
      pricePaise: number;
      service: { key: string };
    }>;
  } | null;
};
type Customer = {
  id: string;
  name: string;
  mobile: string;
  isB2B?: boolean;
  companyName?: string | null;
  gstin?: string | null;
  companyAddress?: string | null;
  creditDays?: number | null;
};
type GarmentInput = {
  garmentType: string;
  serviceKey: string;
  colour?: string;
  declaredDamage?: string;
  conditionNotes?: string;
  photoUrls: string[];
};

const TYPES = [
  {
    key: "SHIRT",
    label: "Shirt / T-Shirt",
    icon: "Shirt",
    minTurnaroundHours: 24,
    defectPresets: [
      "Missing Button",
      "Collar Fraying",
      "Underarm Stain",
      "Ink / Pen Mark",
      "Food / Oil Stain",
      "Torn Seam",
    ],
    carePresets: ["Starch Normal", "No Starch", "Low Heat Press", "Hang On Hanger"],
  },
  {
    key: "TROUSER",
    label: "Trouser / Jeans",
    icon: "Trousers",
    minTurnaroundHours: 24,
    defectPresets: [
      "Cuff Fraying",
      "Pocket Tear",
      "Zipper Stuck",
      "Knee Fabric Thinning",
      "Grease Stain",
    ],
    carePresets: ["Sharp Crease", "Flat Front", "Standard Steam"],
  },
  {
    key: "SUIT",
    label: "Suit (2-Piece)",
    icon: "Suit",
    minTurnaroundHours: 48,
    defectPresets: [
      "Lapel Shine",
      "Lining Tear",
      "Cracked Button",
      "Moth Damage Risk",
      "Perspiration Mark",
    ],
    carePresets: ["Gentle Steam Only", "Rolled Lapel Finish", "Suit Cover Packing"],
  },
  {
    key: "SAREE",
    label: "Silk Saree",
    icon: "Saree",
    minTurnaroundHours: 48,
    defectPresets: [
      "Zari Tarnish",
      "Color Bleed Risk",
      "Border Pulled Thread",
      "Watermark / Stain",
      "Fall / Pico Loose",
    ],
    carePresets: ["Pure Silk Dry Clean", "Delicate Rolling", "No Direct Steam On Zari"],
  },
  {
    key: "KURTA",
    label: "Kurta / Pyjama",
    icon: "Kurta",
    minTurnaroundHours: 24,
    defectPresets: [
      "Loose Embroidery",
      "Color Fading",
      "Neckline Tear",
      "Food Stains",
    ],
    carePresets: ["Soft Starch", "Hand Press Only", "Hang On Hanger"],
  },
  {
    key: "JACKET",
    label: "Blazer / Jacket",
    icon: "Jacket",
    minTurnaroundHours: 48,
    defectPresets: [
      "Elbow Wear",
      "Lining Separation",
      "Stiff Collar",
      "Pocket Stretched",
    ],
    carePresets: ["Padded Shoulder Press", "Dry Clean Cycle", "Breathable Bag"],
  },
  {
    key: "BLANKET",
    label: "Quilt / Blanket",
    icon: "Blanket",
    minTurnaroundHours: 72,
    defectPresets: [
      "Batting Clumping",
      "Edge Binding Torn",
      "Pet Hair / Odor",
      "Old Liquid Stains",
    ],
    carePresets: ["Anti-bacterial Sanitization", "Vacuum Compressed Packing"],
  },
];

const SERVICES = [
  { key: "DRY_CLEAN", label: "Dry Clean", sub: "Hydrocarbon" },
  { key: "WASH_IRON", label: "Wash & Iron", sub: "Wet Care" },
  { key: "STEAM", label: "Steam Press", sub: "Finishing" },
];

const DEFAULT_RATES: Record<string, Record<string, number>> = {
  DRY_CLEAN: { SHIRT: 120, TROUSER: 120, SUIT: 400, SAREE: 300, KURTA: 150, JACKET: 280, BLANKET: 350 },
  WASH_IRON: { SHIRT: 40, TROUSER: 50, SUIT: 150, SAREE: 100, KURTA: 60, JACKET: 120, BLANKET: 200 },
  STEAM: { SHIRT: 20, TROUSER: 25, SUIT: 80, SAREE: 50, KURTA: 30, JACKET: 60, BLANKET: 100 },
};

export default function Pos() {
  const { isDarkMode, colors } = useTheme();
  const [locs, setLocs] = useState<Loc[]>([]);
  const [loc, setLoc] = useState("");
  const [garmentTypes, setGarmentTypes] = useState(TYPES);
  const [serviceList, setServiceList] = useState(SERVICES);
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Customer[]>([]);
  const [cust, setCust] = useState<Customer | null>(null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newName, setNewName] = useState("");
  const [newMobile, setNewMobile] = useState("");
  const [isB2BCustomer, setIsB2BCustomer] = useState(false);
  const [companyNameInput, setCompanyNameInput] = useState("");
  const [gstinInput, setGstinInput] = useState("");
  const [garments, setGarments] = useState<GarmentInput[]>([]);
  const [service, setService] = useState("DRY_CLEAN");
  const [express, setExpress] = useState(false);
  const [promisedDate, setPromisedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  });
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [order, setOrder] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [activeGarmentIndex, setActiveGarmentIndex] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showThermalPreview, setShowThermalPreview] = useState(false);
  const [thermalTab, setThermalTab] = useState<"receipt" | "tags">("receipt");
  const [mobileTab, setMobileTab] = useState<"CATALOG" | "TICKET">("CATALOG");
  const [fastMode, setFastMode] = useState<boolean>(true); // Fast POS mode enabled by default
  const [showDefectDrawer, setShowDefectDrawer] = useState<boolean>(false);

  const idem = useRef(safeUUID());
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => {
        const pp = (d.locations ?? []).filter((l: any) => l.locationType === "PICKUP_POINT");
        setLocs(pp);
        if (pp[0]) setLoc(pp[0].id);
      });

    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        if (d.categories && d.categories.length > 0) {
          setGarmentTypes(
            d.categories.map((c: any) => ({
              key: c.key,
              label: c.name,
              icon: c.iconKey || "Shirt",
              minTurnaroundHours: c.minTurnaroundHours || 24,
              defectPresets: c.defectPresets || [
                "Missing Button",
                "Color Bleed Risk",
                "Pre-existing Stain",
                "Torn Hem",
              ],
              carePresets: c.carePresets || ["Delicate Wash", "Low Heat Press", "Hang On Hanger"],
            }))
          );
        }
        if (d.services && d.services.length > 0) {
          setServiceList(d.services.map((s: any) => ({ key: s.key, label: s.name, sub: `${s.turnaroundHours}h Care` })));
          setService(d.services[0].key);
        }
      })
      .catch(() => {});
  }, []);

  async function search(v: string) {
    setQ(v);
    const clean = v.trim();
    if (clean.length < 2) return setFound([]);
    try {
      const r = await fetch(`/api/customers?q=${encodeURIComponent(clean)}`);
      const data = await r.json();
      const list = data.customers ?? [];
      setFound(list);
      // Auto-select on exact 10-digit mobile number
      const digitsOnly = clean.replace(/\D/g, "");
      if (digitsOnly.length === 10) {
        const exact = list.find((c: any) => c.mobile.replace(/\D/g, "").endsWith(digitsOnly));
        if (exact) {
          setCust(exact);
          setFound([]);
          setNewName("");
          setNewMobile("");
        }
      }
    } catch {
      setFound([]);
    }
  }

  async function addCustomer() {
    if (!newName.trim() || !newMobile.trim()) return;
    try {
      const r = await fetch("/api/customers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          mobile: newMobile.trim(),
          isB2B: isB2BCustomer,
          companyName: isB2BCustomer ? (companyNameInput.trim() || newName.trim()) : undefined,
          gstin: isB2BCustomer ? gstinInput.trim() : undefined,
          confirmDuplicate: true,
        }),
      });
      const d = await r.json();
      if (r.status === 409) {
        return setMsg({
          text: `Similar customer exists: ${d.possibleDuplicates?.map((x: any) => `${x.name} (${x.mobile})`).join(", ")}.`,
          error: true,
        });
      }
      if (!r.ok) return setMsg({ text: d.error ?? "Could not add customer", error: true });
      setCust(d.customer);
      setShowAddCustomer(false);
      setNewName("");
      setNewMobile("");
      setIsB2BCustomer(false);
      setCompanyNameInput("");
      setGstinInput("");
      setQ("");
      setFound([]);
      setMsg(null);
    } catch {
      setMsg({ text: "Failed to create customer", error: true });
    }
  }

  async function useWalkInGuest() {
    try {
      const r = await fetch("/api/customers?q=Walk-in");
      const d = await r.json();
      if (d.customers && d.customers.length > 0) {
        setCust(d.customers[0]);
      } else {
        const createRes = await fetch("/api/customers", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: "Walk-in Customer", mobile: "9876500000" }),
        });
        const created = await createRes.json();
        if (created.customer) setCust(created.customer);
      }
      setQ("");
      setFound([]);
    } catch {
      // Fallback local stub
      setCust({ id: "walk-in-id", name: "Walk-in Guest", mobile: "9876500000" });
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || activeGarmentIndex === null) return;

    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setMsg({ text: data.error || "Failed to upload image", error: true });
      } else {
        const updated = [...garments];
        updated[activeGarmentIndex].photoUrls = [
          ...updated[activeGarmentIndex].photoUrls,
          data.url,
        ];
        setGarments(updated);
        setMsg({ text: "Intake defect photo attached", error: false });
      }
    } catch {
      setMsg({ text: "Network error during photo upload", error: true });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addGarment(typeKey: string) {
    setGarments((prev) => [
      ...prev,
      { garmentType: typeKey, serviceKey: service, photoUrls: [] },
    ]);
  }

  function removeGarment(index: number) {
    setGarments((prev) => prev.filter((_, i) => i !== index));
  }

  const activeLoc = locs.find((l) => l.id === loc);
  const isPoshBranch = activeLoc?.branchTier === "POSH";
  const storeBrandName = activeLoc?.brandName || (isPoshBranch ? "Fabricare Signature" : "Fabricare Essentials");
  const storeTagline = activeLoc?.brandTagline || (isPoshBranch ? "Luxury Enclave Care & White-Glove Finish" : "Neighborhood Dry Cleaning & Everyday Value");

  // Live branch rate lookup using assigned price list or tier
  const getBranchRate = (serviceKey: string, garmentType: string): number => {
    if (activeLoc?.effectivePriceList?.items?.length) {
      const match = activeLoc.effectivePriceList.items.find(
        (i) => i.service?.key === serviceKey && i.garmentType === garmentType
      );
      if (match) return Math.round(match.pricePaise / 100);
    }
    const base = DEFAULT_RATES[serviceKey]?.[garmentType] || 100;
    return isPoshBranch ? Math.round((base * 1.4) / 10) * 10 : base;
  };

  // Calculate pricing estimates
  const subtotalRupees = garments.reduce((sum, g) => {
    const rate = getBranchRate(g.serviceKey, g.garmentType);
    return sum + rate;
  }, 0);

  const expressSurcharge = express ? Math.round(subtotalRupees * 0.5) : 0;
  // B2C Retail Counter dry cleaning: all retail prices are inclusive; GST is only added for B2B
  const estimatedTaxRupees = 0;
  const estimatedTotalRupees = subtotalRupees + expressSurcharge;

  async function createOrder() {
    if (!cust) {
      setMsg({ text: "Please select or add a customer to book the order.", error: true });
      return;
    }
    if (garments.length === 0) {
      setMsg({ text: "Please add at least one garment to the order ticket.", error: true });
      return;
    }

    setIsSubmitting(true);
    setMsg(null);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locationId: loc,
          customerId: cust.id,
          garments,
          express,
          isB2B: Boolean(cust.isB2B),
          b2bCompanyName: cust.companyName || undefined,
          b2bGstin: cust.gstin || undefined,
          promisedAt: new Date(promisedDate).toISOString(),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setMsg({ text: d.error ?? "Could not create order", error: true });
      } else {
        const selectedLocationObj = locs.find((l) => l.id === loc);
        const resolvedCustomer = d.customer || cust;
        const enriched = {
          ...d,
          customer: resolvedCustomer,
          location: d.location || selectedLocationObj,
          garments: d.garments || garments,
          order: {
            ...d.order,
            customer: resolvedCustomer,
            location: d.location || selectedLocationObj,
            garments: d.garments || garments,
          },
        };
        setOrder(enriched);
      }
    } catch {
      setMsg({ text: "Network error booking order", error: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  // 1-Click High Speed Checkout: Auto-resolves customer + books order + records payment in 1 tap
  async function quickCheckout(paymentMethod?: "CASH" | "UPI" | "LATER") {
    let activeCustomer = cust;
    if (!activeCustomer) {
      const cleanMobile = q.trim().replace(/\D/g, "");
      if (cleanMobile.length === 10) {
        try {
          const createRes = await fetch("/api/customers", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              name: newName.trim() || `Customer ${cleanMobile.slice(-4)}`,
              mobile: cleanMobile,
              confirmDuplicate: true,
            }),
          });
          const created = await createRes.json();
          if (created.customer) {
            activeCustomer = created.customer;
            setCust(created.customer);
          }
        } catch (e) {
          console.error("Auto customer creation error", e);
        }
      }

      if (!activeCustomer) {
        // Fallback to walk-in guest
        try {
          const guestRes = await fetch("/api/customers?q=Walk-in");
          const guestData = await guestRes.json();
          if (guestData.customers?.[0]) {
            activeCustomer = guestData.customers[0];
            setCust(activeCustomer);
          } else {
            const createRes = await fetch("/api/customers", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ name: "Walk-in Guest", mobile: "9000000000" }),
            });
            const created = await createRes.json();
            activeCustomer = created.customer;
            setCust(activeCustomer);
          }
        } catch (e) {
          console.error("Walk in error", e);
        }
      }
    }

    if (!activeCustomer) {
      setMsg({ text: "Please enter a customer mobile number or select Walk-in Guest.", error: true });
      return;
    }
    if (garments.length === 0) {
      setMsg({ text: "Please tap at least one garment to ring up.", error: true });
      return;
    }

    setIsSubmitting(true);
    setMsg(null);
    try {
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locationId: loc,
          customerId: activeCustomer.id,
          garments,
          express,
          isB2B: Boolean(activeCustomer.isB2B),
          b2bCompanyName: activeCustomer.companyName || undefined,
          b2bGstin: activeCustomer.gstin || undefined,
          promisedAt: new Date(promisedDate).toISOString(),
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setMsg({ text: d.error ?? "Could not create order", error: true });
        setIsSubmitting(false);
        return;
      }

      const selectedLocationObj = locs.find((l) => l.id === loc);
      const resolvedCustomer = d.customer || activeCustomer;
      let finalOrder = {
        ...d,
        customer: resolvedCustomer,
        location: d.location || selectedLocationObj,
        garments: d.garments || garments,
        order: {
          ...d.order,
          customer: resolvedCustomer,
          location: d.location || selectedLocationObj,
          garments: d.garments || garments,
        },
      };

      // If cash or UPI selected, record full payment immediately
      if ((paymentMethod === "CASH" || paymentMethod === "UPI") && d.order?.id) {
        const due = d.order.totalPaise;
        try {
          const payRes = await fetch(`/api/orders/${d.order.id}/payments`, {
            method: "POST",
            headers: { "content-type": "application/json", "idempotency-key": safeUUID() },
            body: JSON.stringify({ paymentLocationId: loc, amountPaise: due, method: paymentMethod }),
          });
          const payData = await payRes.json();
          if (payRes.ok && payData.payment) {
            finalOrder = {
              ...finalOrder,
              order: { ...finalOrder.order, paidPaise: (finalOrder.order?.paidPaise || 0) + payData.payment.amountPaise },
            };
          }
        } catch (payErr) {
          console.error("Quick payment recording error", payErr);
        }
      }

      setOrder(finalOrder);
      setShowThermalPreview(true);
      setMsg({ text: `Order #${finalOrder.order?.orderNumber || "NEW"} booked!`, error: false });
    } catch (err: any) {
      setMsg({ text: `Network error booking order: ${err.message}`, error: true });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function collectAdvance(method: string) {
    if (!order) return;
    const due = order.order.totalPaise - order.order.paidPaise;
    try {
      const r = await fetch(`/api/orders/${order.order.id}/payments`, {
        method: "POST",
        headers: { "content-type": "application/json", "idempotency-key": idem.current },
        body: JSON.stringify({ paymentLocationId: loc, amountPaise: due, method }),
      });
      const d = await r.json();
      if (!r.ok) return setMsg({ text: d.error ?? "Payment failed", error: true });
      setOrder({
        ...order,
        order: { ...order.order, paidPaise: order.order.paidPaise + d.payment.amountPaise },
      });
      idem.current = crypto.randomUUID();
      setMsg({ text: `Advance payment of ₹${(due / 100).toFixed(2)} recorded via ${method}`, error: false });
    } catch {
      setMsg({ text: "Network error recording payment", error: true });
    }
  }

  const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
    <AppShell breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Counter POS Register" }]}>
      {/* ─── Top Header Banner ─── */}
      <div
        style={{
          padding: "14px clamp(14px, 2.5vw, 32px)",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          maxWidth: "100%",
          boxSizing: "border-box",
        }}
      >
        <div style={{ minWidth: 0, maxWidth: "100%" }}>
          <h1 style={{ margin: 0, fontSize: "17px", fontWeight: "600", letterSpacing: "-0.2px" }}>
            Counter POS & Garment Intake
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            In-store customer registration, tag generation & payment collection
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minWidth: 0, maxWidth: "100%", flex: "1 1 auto" }}>
          {/* Dual-Tier Store Brand Badge */}
          {activeLoc && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 10px",
                borderRadius: "6px",
                border: `1px solid ${isPoshBranch ? (isDarkMode ? "#78350F" : "#FDE68A") : (isDarkMode ? "#064E3B" : "#A7F3D0")}`,
                backgroundColor: isPoshBranch ? (isDarkMode ? "rgba(217, 119, 6, 0.12)" : "#FFFBEB") : (isDarkMode ? "rgba(5, 150, 105, 0.12)" : "#ECFDF5"),
                minWidth: 0,
                maxWidth: "100%",
              }}
            >
              <span
                style={{
                  fontSize: "10px",
                  fontWeight: 700,
                  letterSpacing: "0.4px",
                  padding: "3px 6px",
                  borderRadius: "4px",
                  backgroundColor: isPoshBranch ? (isDarkMode ? "#B45309" : "#FEF3C7") : (isDarkMode ? "#047857" : "#D1FAE5"),
                  color: isPoshBranch ? (isDarkMode ? "#FDE68A" : "#92400E") : (isDarkMode ? "#A7F3D0" : "#065F46"),
                  flexShrink: 0,
                }}
              >
                {isPoshBranch ? "POSH" : "ESSENTIALS"}
              </span>
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: colors.textPrimary, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {storeBrandName}
                </span>
                <span style={{ fontSize: "10px", color: colors.textMuted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {activeLoc?.effectivePriceList?.name ? `Card: ${activeLoc.effectivePriceList.name}` : storeTagline}
                </span>
              </div>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0, maxWidth: "100%", flex: "1 1 170px" }}>
            <span style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: "500", whiteSpace: "nowrap", flexShrink: 0 }}>Store:</span>
            {assignedStoreName ? (
              <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>{assignedStoreName}</span>
            ) : (
            <select
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
              aria-label="Intake store"
              style={{
                flex: 1,
                minWidth: 0,
                maxWidth: "100%",
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                border: `1px solid ${colors.border}`,
                padding: "8px 10px",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 600,
                outline: "none",
                cursor: "pointer",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {locs.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name || l.code}
                </option>
              ))}
            </select>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFastMode(!fastMode)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 12px",
              borderRadius: "6px",
              border: `1px solid ${fastMode ? colors.accent : colors.border}`,
              backgroundColor: fastMode ? colors.accentBg : colors.cardSubtle,
              color: fastMode ? colors.accent : colors.textSecondary,
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <span>{fastMode ? "Fast" : "Detailed"}</span>
          </button>

          <Link
            href="/pickup-point"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 500,
              textDecoration: "none",
              flexShrink: 0,
            }}
          >
            <Icons.Store size={14} />
            <span>Branch</span>
          </Link>
        </div>
      </div>

      {/* Hidden file input for defect photo capture */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        style={{ display: "none" }}
        onChange={handleFileUpload}
      />

      {/* ─── Main Content ─── */}
      <div style={{ padding: "clamp(12px, 2vw, 24px) clamp(0px, 1vw, 8px)", boxSizing: "border-box", minWidth: 0, maxWidth: "100%" }}>
        {msg && (
          <div
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              marginBottom: "16px",
              fontSize: "13px",
              fontWeight: 500,
              backgroundColor: msg.error ? (isDarkMode ? "#3E1E1E" : "#FEE2E2") : (isDarkMode ? "#1A382E" : "#E8F5E9"),
              color: msg.error ? "#DC2626" : "#0D9488",
              border: `1px solid ${msg.error ? "#DC2626" : "#0D9488"}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <span>{msg.text}</span>
            <button
              onClick={() => setMsg(null)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
            >
              <Icons.Close size={14} />
            </button>
          </div>
        )}

        {/* ─── MOBILE SEGMENTED TAB SWITCHER (Visible on < 1024px) ─── */}
        {!order && (
          <div className="fabricare-pos-mobile-tabs" style={{ marginBottom: "14px" }}>
            <div
              style={{
                display: "flex",
                backgroundColor: colors.cardSubtle,
                padding: "3px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                width: "100%",
                gap: "3px",
              }}
            >
              <button
                onClick={() => setMobileTab("CATALOG")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: "6px",
                  border: mobileTab === "CATALOG" ? `1px solid ${colors.border}` : "1px solid transparent",
                  fontSize: "12.5px",
                  fontWeight: mobileTab === "CATALOG" ? 600 : 500,
                  backgroundColor: mobileTab === "CATALOG" ? colors.card : "transparent",
                  color: mobileTab === "CATALOG" ? colors.accent : colors.textMuted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Icons.POS size={14} />
                <span>Catalog</span>
              </button>
              <button
                onClick={() => setMobileTab("TICKET")}
                style={{
                  flex: 1,
                  padding: "9px 12px",
                  borderRadius: "6px",
                  border: mobileTab === "TICKET" ? `1px solid ${colors.border}` : "1px solid transparent",
                  fontSize: "12.5px",
                  fontWeight: mobileTab === "TICKET" ? 600 : 500,
                  backgroundColor: mobileTab === "TICKET" ? colors.card : "transparent",
                  color: mobileTab === "TICKET" ? colors.accent : colors.textMuted,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                }}
              >
                <Icons.Orders size={14} />
                <span>Ticket ({garments.length})</span>
                {garments.length > 0 && (
                  <span
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      backgroundColor: colors.accent,
                      color: "#FFFFFF",
                      padding: "1px 5px",
                      borderRadius: "10px",
                    }}
                  >
                    ₹{estimatedTotalRupees}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        {order ? (
          /* ─── ORDER CONFIRMATION SCREEN ─── */
          <div
            style={{
              maxWidth: "700px",
              margin: "0 auto",
              backgroundColor: colors.card,
              borderRadius: "12px",
              border: `1px solid ${colors.border}`,
              padding: "32px",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: "24px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "24px",
                  backgroundColor: "#DCFCE7",
                  color: "#166534",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "12px",
                }}
              >
                <Icons.CheckCircle size={24} />
              </div>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>Order Booked!</h2>
              <div style={{ fontSize: "16px", fontWeight: 600, color: colors.accent, marginTop: "4px", fontFamily: "monospace" }}>
                #{order?.order?.orderNumber || "NEW"}
              </div>
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: colors.textMuted }}>
                Customer: <strong>{order?.customer?.name || order?.order?.customer?.name || "Walk-in Guest"}</strong> ({order?.customer?.mobile || order?.order?.customer?.mobile || ""})
              </p>
            </div>

            <div
              style={{
                backgroundColor: colors.cardSubtle,
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                padding: "16px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px" }}>
                <span>Items:</span>
                <strong>{(order?.garments?.length || order?.order?.garments?.length || garments.length || 0)} pcs</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px" }}>
                <span>Total:</span>
                <strong>₹{(((order?.order?.totalPaise || 0)) / 100).toFixed(2)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "8px" }}>
                <span>Paid:</span>
                <strong style={{ color: colors.accent }}>₹{(((order?.order?.paidPaise || 0)) / 100).toFixed(2)}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", fontWeight: 700, paddingTop: "8px", borderTop: `1px dashed ${colors.border}` }}>
                <span>Due:</span>
                <span style={{ color: (order?.order?.totalPaise || 0) - (order?.order?.paidPaise || 0) > 0 ? "#DC2626" : colors.accent }}>
                  ₹{(((order?.order?.totalPaise || 0) - (order?.order?.paidPaise || 0)) / 100).toFixed(2)}
                </span>
              </div>
            </div>

            {/* Advance payment quick options if balance due */}
            {(order?.order?.totalPaise || 0) - (order?.order?.paidPaise || 0) > 0 && (
              <div style={{ marginBottom: "24px" }}>
                <div style={{ fontSize: "12px", fontWeight: 600, marginBottom: "8px" }}>
                  Advance Payment:
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  {(["UPI", "CASH", "CARD"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => collectAdvance(m)}
                      style={{
                        flex: 1,
                        padding: "10px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardSubtle,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Print actions */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))", gap: "10px", marginBottom: "20px" }}>
              <button
                onClick={() => window.open(`/pos/print/tags/${order?.order?.id}?auto=true`, "_blank")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: `1px solid ${colors.accent}`,
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icons.Tag size={16} />
                <span>Tags</span>
              </button>

              <button
                onClick={() => window.open(`/pos/print/receipt/${order?.order?.id}?auto=true`, "_blank")}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.cardSubtle,
                  color: colors.textPrimary,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icons.Printer size={16} />
                <span>Receipt</span>
              </button>

              <button
                onClick={() => setShowThermalPreview(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "12px",
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.accentBg,
                  color: colors.accent,
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icons.Eye size={16} />
                <span>Preview</span>
              </button>
            </div>

            {/* In-Page Thermal Documents Preview Modal */}
            {showThermalPreview && (
              <div
                style={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  backgroundColor: "rgba(0, 0, 0, 0.7)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 9999,
                  padding: "16px",
                }}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Thermal Printing Station"
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "8px",
                    border: `1px solid ${colors.border}`,
                    width: "100%",
                    maxWidth: "520px",
                    padding: "24px",
                    maxHeight: "90dvh",
                    overflowY: "auto",
                    overscrollBehavior: "contain",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                        Thermal Printing Station
                      </h3>
                      <p style={{ margin: "2px 0 0 0", fontSize: "12px", color: colors.textSecondary }}>
                        Order #{order.order.orderNumber} &bull; ESC/POS & Thermal Tag Generator
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-label="Close thermal preview"
                      onClick={() => setShowThermalPreview(false)}
                      style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        color: colors.textMuted,
                        minWidth: "36px",
                        minHeight: "36px",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icons.Close size={18} />
                    </button>
                  </div>

                  {/* Tabs: Receipt vs Garment Tags */}
                  <div
                    style={{
                      display: "flex",
                      backgroundColor: colors.cardSubtle,
                      borderRadius: "8px",
                      padding: "3px",
                      marginBottom: "16px",
                    }}
                  >
                    <button
                      onClick={() => setThermalTab("receipt")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: thermalTab === "receipt" ? colors.card : "transparent",
                        color: colors.textPrimary,
                        fontSize: "12px",
                        fontWeight: thermalTab === "receipt" ? 600 : 500,
                        cursor: "pointer",
                      }}
                    >
                      80mm Thermal Receipt
                    </button>
                    <button
                      onClick={() => setThermalTab("tags")}
                      style={{
                        flex: 1,
                        padding: "8px",
                        borderRadius: "6px",
                        border: "none",
                        backgroundColor: thermalTab === "tags" ? colors.card : "transparent",
                        color: colors.textPrimary,
                        fontSize: "12px",
                        fontWeight: thermalTab === "tags" ? 600 : 500,
                        cursor: "pointer",
                      }}
                    >
                      50x40mm Garment Tags ({order.garments?.length || 0})
                    </button>
                  </div>

                  {/* Document View */}
                  {thermalTab === "receipt" ? (
                    <div
                      style={{
                        backgroundColor: "#FFFFFF",
                        color: "#000000",
                        padding: "20px 16px",
                        borderRadius: "8px",
                        border: "1px dashed #CBD5E1",
                        fontFamily: "monospace",
                        fontSize: "12px",
                        lineHeight: 1.5,
                      }}
                    >
                      <div style={{ textAlign: "center", marginBottom: "12px" }}>
                        <div style={{ fontWeight: 800, fontSize: "15px", letterSpacing: "0.5px" }}>
                          {(order.location?.brandName || (order.location?.branchTier === "POSH" ? "FABRICARE SIGNATURE" : "FABRICARE ESSENTIALS")).toUpperCase()}
                        </div>
                        <div style={{ fontSize: "10px", color: "#475569", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                          {order.location?.brandTagline || (order.location?.branchTier === "POSH" ? "Luxury White-Glove Fabric Care" : "Everyday Neighborhood Care & Value")}
                        </div>
                        <div style={{ fontSize: "11px", fontWeight: 600, marginTop: "2px" }}>{order.location?.name || "Pickup Counter"}</div>
                        <div style={{ fontSize: "10px" }}>{order.location?.address || "Coimbatore, Tamil Nadu"}</div>
                        <div style={{ fontSize: "10px" }}>Ph: {order.location?.phones?.[0] || "9842100000"}</div>
                        <div style={{ borderBottom: "1px dashed #000", margin: "8px 0" }} />
                      </div>

                      <div style={{ marginBottom: "8px", fontSize: "11px" }}>
                        <div><strong>Order #:</strong> {order.order.orderNumber}</div>
                        <div><strong>Customer:</strong> {order.customer?.name} ({order.customer?.mobile})</div>
                        <div><strong>Date:</strong> {new Date(order.order.createdAt).toLocaleDateString()}</div>
                        <div><strong>Promised Date:</strong> {new Date(order.order.promisedDate).toLocaleDateString()}</div>
                        <div style={{ borderBottom: "1px dashed #000", margin: "8px 0" }} />
                      </div>

                      {/* Items */}
                      <div style={{ marginBottom: "8px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "11px" }}>
                          <span>ITEM / SERVICE</span>
                          <span>QTY</span>
                        </div>
                        {order.garments?.map((g: any, idx: number) => (
                          <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", marginTop: "3px" }}>
                            <span>{idx + 1}. {g.garmentType} ({g.serviceKey || "DRY_CLEAN"})</span>
                            <span>1</span>
                          </div>
                        ))}
                        <div style={{ borderBottom: "1px dashed #000", margin: "8px 0" }} />
                      </div>

                      {/* Totals */}
                      <div style={{ fontSize: "11px", display: "flex", flexDirection: "column", gap: "2px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Total Items:</span>
                          <strong>{order.garments?.length || 0}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Total Amount:</span>
                          <strong>₹{(order.order.totalPaise / 100).toFixed(2)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Advance Received:</span>
                          <strong>₹{(order.order.paidPaise / 100).toFixed(2)}</strong>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", fontWeight: 800 }}>
                          <span>Balance Due:</span>
                          <span>₹{((order.order.totalPaise - order.order.paidPaise) / 100).toFixed(2)}</span>
                        </div>
                      </div>

                      {order.location?.branchTier === "POSH" && (
                        <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px dashed #000", fontSize: "10px", textAlign: "center", fontWeight: 600 }}>
                          [PACKAGING: CONTOURED LUXURY HANGER &amp; BREATHABLE GARMENT COVER]
                        </div>
                      )}

                      <div style={{ textAlign: "center", marginTop: "14px", borderTop: "1px dashed #000", paddingTop: "8px", fontSize: "10px" }}>
                        <div>UPI VPA: {order.location?.upiId || "fabricare@icici"}</div>
                        <div>Please bring receipt or OTP for collection.</div>
                        <div>Eco Hydrocarbon Processing &bull; Thank You!</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                      {order.garments?.map((g: any, idx: number) => (
                        <div
                          key={idx}
                          style={{
                            backgroundColor: "#FFFFFF",
                            color: "#000000",
                            padding: "12px",
                            borderRadius: "6px",
                            border: "1px dashed #475569",
                            fontFamily: "monospace",
                            fontSize: "11px",
                            lineHeight: 1.4,
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "13px" }}>
                            <span>{order.order.orderNumber}</span>
                            <span>[{idx + 1} / {order.garments.length}]</span>
                          </div>
                          <div style={{ fontSize: "12px", fontWeight: 700, margin: "2px 0" }}>
                            {g.garmentType} &bull; {g.serviceKey || "DRY_CLEAN"}
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", color: "#334155" }}>
                            <span>Cust: {order.customer?.name}</span>
                            <span>Tag: {g.tagCode || `TAG-${idx + 1}`}</span>
                          </div>
                          <div style={{ textAlign: "center", marginTop: "6px", padding: "4px", backgroundColor: "#F1F5F9", borderRadius: "4px", letterSpacing: "3px", fontWeight: 800, fontSize: "10px" }}>
                            * {g.tagCode || order.order.orderNumber} *
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Modal Action Buttons */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "18px" }}>
                    <button
                      type="button"
                      onClick={() => setShowThermalPreview(false)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: "transparent",
                        color: colors.textSecondary,
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Close Preview
                    </button>

                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          const url = thermalTab === "receipt"
                            ? `/pos/print/receipt/${order.order.id}?auto=true`
                            : `/pos/print/tags/${order.order.id}?auto=true`;
                          window.open(url, "_blank");
                        }}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "8px",
                          backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                          color: isDarkMode ? "#0B100E" : "#FFFFFF",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Icons.Printer size={15} />
                        <span>Print {thermalTab === "receipt" ? "80mm Receipt" : "Garment Tags"}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                setOrder(null);
                setCust(null);
                setGarments([]);
                setQ("");
                setFound([]);
                setMsg(null);
              }}
              style={{
                width: "100%",
                padding: "12px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              + Next Order
            </button>
          </div>
        ) : (
          /* ─── FULL 2-COLUMN DUAL PANEL POS REGISTER ─── */
          <div className="fabricare-pos-grid" style={{ alignItems: "start" }}>
            {/* ─── LEFT COLUMN: Customer Selection & Garment Catalog ─── */}
            <div className={`fabricare-pos-col-catalog ${mobileTab !== "CATALOG" ? "fabricare-mobile-hidden" : ""}`}>
              {/* Customer Bar */}
              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "18px 20px",
                  marginBottom: "20px",
                }}
              >
                {cust ? (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <div style={{ fontSize: "11px", fontWeight: 700, color: colors.accent, letterSpacing: "0.5px" }}>
                          CUSTOMER SELECTED
                        </div>
                        {cust.isB2B && (
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              backgroundColor: isDarkMode ? "#134E4A" : "#CCFBF1",
                              color: isDarkMode ? "#2DD4BF" : "#0F766E",
                              padding: "1px 6px",
                              borderRadius: "4px",
                              letterSpacing: "0.5px",
                            }}
                          >
                            B2B CORPORATE
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "15px", fontWeight: 600, marginTop: "2px" }}>
                        {cust.companyName ? (
                          <>
                            <strong>{cust.companyName}</strong> · Rep: {cust.name} · <span style={{ fontFamily: "monospace" }}>{cust.mobile}</span>
                            {cust.gstin && <span style={{ fontSize: "12px", color: colors.textSecondary }}> · GSTIN: {cust.gstin}</span>}
                          </>
                        ) : (
                          <>
                            {cust.name} · <span style={{ fontFamily: "monospace" }}>{cust.mobile}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => setCust(null)}
                      style={{
                        padding: "6px 14px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardSubtle,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        fontWeight: 500,
                        cursor: "pointer",
                      }}
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <span style={{ fontSize: "13px", fontWeight: 600 }}>Customer:</span>
                      <button
                        onClick={useWalkInGuest}
                        style={{
                          background: "none",
                          border: "none",
                          color: colors.accent,
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          textDecoration: "underline",
                        }}
                      >
                        Walk-in
                      </button>
                    </div>

                    <div style={{ display: "flex", gap: "10px" }}>
                      <div style={{ position: "relative", flex: 1 }}>
                        <input
                          type="text"
                          value={q}
                          onChange={(e) => search(e.target.value)}
                          placeholder="Search mobile, name..."
                          style={{
                            width: "100%",
                            padding: "10px 14px 10px 34px",
                            borderRadius: "8px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.cardSubtle,
                            color: colors.textPrimary,
                            fontSize: "13px",
                            boxSizing: "border-box",
                            outline: "none",
                          }}
                        />
                        <span style={{ position: "absolute", left: "10px", top: "11px", color: colors.textMuted }}>
                          <Icons.Search size={16} />
                        </span>
                      </div>

                      <button
                        onClick={() => setShowAddCustomer(!showAddCustomer)}
                        style={{
                          padding: "10px 14px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.cardSubtle,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          fontWeight: 500,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {showAddCustomer ? "Cancel" : "+ New"}
                      </button>
                    </div>

                    {/* Found Customers Dropdown */}
                    {found.length > 0 && (
                      <div
                        style={{
                          marginTop: "8px",
                          backgroundColor: colors.cardSubtle,
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          maxHeight: "180px",
                          overflowY: "auto",
                        }}
                      >
                        {found.map((c) => (
                          <div
                            key={c.id}
                            onClick={() => {
                              setCust(c);
                              setFound([]);
                              setQ("");
                            }}
                            style={{
                              padding: "10px 14px",
                              borderBottom: `1px solid ${colors.border}`,
                              cursor: "pointer",
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: "13px",
                            }}
                          >
                            <div>
                              <strong>{c.companyName || c.name}</strong>
                              {c.companyName && (
                                <div style={{ fontSize: "11px", color: colors.textSecondary }}>
                                  Rep: {c.name} {c.gstin ? `· GSTIN: ${c.gstin}` : ""}
                                </div>
                              )}
                            </div>
                            <span style={{ color: colors.textMuted }}>{c.mobile}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Auto inline prompt for new 10-digit mobile */}
                    {q.replace(/\D/g, "").length === 10 && found.length === 0 && !showAddCustomer && (
                      <div
                        style={{
                          marginTop: "10px",
                          padding: "12px 14px",
                          backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.08)" : "#F0FDF4",
                          borderRadius: "8px",
                          border: `1px solid ${colors.accent}`,
                          display: "flex",
                          gap: "10px",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <span style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
                          New Mobile (+91 {q.replace(/\D/g, "")}):
                        </span>
                        <input
                          type="text"
                          placeholder="Enter Customer Name"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && newName.trim()) {
                              setNewMobile(q.replace(/\D/g, ""));
                              addCustomer();
                            }
                          }}
                          style={{
                            flex: 1,
                            minWidth: "150px",
                            padding: "8px 12px",
                            borderRadius: "6px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.card,
                            color: colors.textPrimary,
                            fontSize: "13px",
                          }}
                        />
                        <button
                          onClick={() => {
                            setNewMobile(q.replace(/\D/g, ""));
                            addCustomer();
                          }}
                          style={{
                            padding: "8px 16px",
                            borderRadius: "6px",
                            border: "none",
                            backgroundColor: colors.accent,
                            color: "#FFFFFF",
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Add & Select
                        </button>
                      </div>
                    )}

                    {/* Add Customer Form */}
                    {showAddCustomer && (
                      <div
                        style={{
                          marginTop: "12px",
                          padding: "14px",
                          backgroundColor: colors.cardSubtle,
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                          <input
                            type="text"
                            placeholder="Customer / Contact Full Name *"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: "160px",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              color: colors.textPrimary,
                              fontSize: "13px",
                              boxSizing: "border-box",
                            }}
                          />
                          <input
                            type="text"
                            placeholder="10-digit Mobile *"
                            value={newMobile}
                            onChange={(e) => setNewMobile(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: "140px",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              color: colors.textPrimary,
                              fontSize: "13px",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <input
                            type="checkbox"
                            id="pos-b2b-checkbox"
                            checked={isB2BCustomer}
                            onChange={(e) => setIsB2BCustomer(e.target.checked)}
                            style={{ cursor: "pointer" }}
                          />
                          <label htmlFor="pos-b2b-checkbox" style={{ fontSize: "12px", fontWeight: 600, color: colors.accent, cursor: "pointer" }}>
                            Register as Corporate Company (B2B Tax Invoicing)
                          </label>
                        </div>

                        {isB2BCustomer && (
                          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                            <input
                              type="text"
                              placeholder="Company Legal Name *"
                              value={companyNameInput}
                              onChange={(e) => setCompanyNameInput(e.target.value)}
                              style={{
                                flex: 1,
                                minWidth: "160px",
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontSize: "13px",
                                boxSizing: "border-box",
                              }}
                            />
                            <input
                              type="text"
                              placeholder="Buyer GSTIN (15 Digits)"
                              value={gstinInput}
                              onChange={(e) => setGstinInput(e.target.value.toUpperCase())}
                              maxLength={15}
                              style={{
                                flex: 1,
                                minWidth: "140px",
                                padding: "8px 12px",
                                borderRadius: "6px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontSize: "13px",
                                boxSizing: "border-box",
                                fontFamily: "monospace",
                              }}
                            />
                          </div>
                        )}

                        <div style={{ display: "flex", justifyContent: "flex-end" }}>
                          <button
                            onClick={addCustomer}
                            style={{
                              padding: "8px 20px",
                              borderRadius: "6px",
                              border: "none",
                              backgroundColor: colors.accent,
                              color: "#FFFFFF",
                              fontSize: "13px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Service Selection Tabs */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "8px" }}>
                  1. Service:
                </div>
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(serviceList.length, 3)}, 1fr)`, gap: "10px" }}>
                  {serviceList.map((s) => (
                    <button
                      key={s.key}
                      onClick={() => setService(s.key)}
                      style={{
                        padding: "12px 14px",
                        borderRadius: "10px",
                        border: `1px solid ${service === s.key ? colors.accent : colors.border}`,
                        backgroundColor: service === s.key ? colors.accentBg : colors.card,
                        color: service === s.key ? colors.accent : colors.textPrimary,
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: "13px" }}>{s.label}</div>
                      <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>{s.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Garment Catalog Grid */}
              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                  marginBottom: "20px",
                }}
              >
                <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "12px" }}>
                  2. Garments:
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px" }}>
                  {garmentTypes.map((t) => {
                    const price = getBranchRate(service, t.key);
                    const countInTicket = garments.filter((g) => g.garmentType === t.key && g.serviceKey === service).length;
                    const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
                      <button
                        key={t.key}
                        onClick={() => addGarment(t.key)}
                        style={{
                          position: "relative",
                          padding: "14px 10px",
                          borderRadius: "10px",
                          border: `1px solid ${countInTicket > 0 ? colors.accent : colors.border}`,
                          backgroundColor: countInTicket > 0 ? (isDarkMode ? "rgba(45, 212, 191, 0.08)" : "#F0FDF4") : colors.cardSubtle,
                          color: colors.textPrimary,
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          transition: "all 0.15s ease",
                        }}
                      >
                        {countInTicket > 0 && (
                          <span
                            style={{
                              position: "absolute",
                              top: "6px",
                              right: "6px",
                              backgroundColor: colors.accent,
                              color: "#FFFFFF",
                              fontSize: "11px",
                              fontWeight: 700,
                              borderRadius: "10px",
                              padding: "1px 6px",
                              minWidth: "16px",
                              textAlign: "center",
                            }}
                          >
                            {countInTicket}
                          </span>
                        )}
                        <Icons.Tag size={18} />
                        <span style={{ fontSize: "12px", fontWeight: 600, textAlign: "center" }}>{t.label}</span>
                        <span style={{ fontSize: "11px", color: colors.accent, fontWeight: 700 }}>
                          ₹{price}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Item Details / Defect Inspector */}
              {garments.length > 0 && (
                <div
                  style={{
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "12px",
                    padding: "16px 20px",
                    marginBottom: "20px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      cursor: fastMode ? "pointer" : "default",
                    }}
                    onClick={() => {
                      if (fastMode) setShowDefectDrawer(!showDefectDrawer);
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 600 }}>
                        Garment Notes, Defects & Photos ({garments.length} pcs)
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                        {fastMode
                          ? (showDefectDrawer ? "Drawer open (tap to collapse)" : "Optional: Record stains, torn seams or photo proofs")
                          : "Log fabric defects, colors and intake photos"}
                      </div>
                    </div>

                    {fastMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowDefectDrawer(!showDefectDrawer);
                        }}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.cardSubtle,
                          color: colors.textPrimary,
                          fontSize: "12px",
                          fontWeight: 500,
                          cursor: "pointer",
                        }}
                      >
                        {showDefectDrawer ? "Hide Notes" : "+ Mark Defects / Photos"}
                      </button>
                    )}
                  </div>

                  {(!fastMode || showDefectDrawer) && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "14px" }}>
                      {garments.map((g, idx) => {
                        const cat = garmentTypes.find((c: any) => c.key === g.garmentType);
                        const defects: string[] = cat?.defectPresets || [
                          "Missing Button",
                          "Color Bleed Risk",
                          "Pre-existing Stain",
                          "Torn Hem",
                        ];
                        const careList: string[] = cat?.carePresets || [
                          "Delicate Wash",
                          "Low Heat Press",
                          "Hang On Hanger",
                        ];

                        const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
                          <div
                            key={idx}
                            style={{
                              backgroundColor: colors.cardSubtle,
                              border: `1px solid ${colors.border}`,
                              borderRadius: "8px",
                              padding: "12px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <span style={{ fontWeight: 600, fontSize: "13px" }}>
                                  #{idx + 1} {cat?.label || g.garmentType} ({g.serviceKey})
                                </span>
                                {cat?.minTurnaroundHours && cat.minTurnaroundHours > 24 && (
                                  <span
                                    style={{
                                      fontSize: "10px",
                                      fontWeight: 700,
                                      padding: "1px 6px",
                                      borderRadius: "4px",
                                      backgroundColor: isDarkMode ? "rgba(245, 158, 11, 0.2)" : "#FEF3C7",
                                      color: "#D97706",
                                      border: "1px solid rgba(245, 158, 11, 0.3)",
                                    }}
                                  >
                                    SLA: {cat.minTurnaroundHours}h
                                  </span>
                                )}
                              </div>
                              <button
                                onClick={() => removeGarment(idx)}
                                style={{ background: "none", border: "none", color: "#DC2626", fontSize: "11px", cursor: "pointer", fontWeight: 500 }}
                              >
                                Remove
                              </button>
                            </div>

                            {/* 1-Tap Defect Presets */}
                            <div style={{ marginBottom: "8px" }}>
                              <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                                1-Tap Defect / Stain Presets:
                              </div>
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                {defects.map((def: string, dIdx: number) => {
                                  const isSelected = (g.declaredDamage || "").includes(def);
                                  const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
                                    <button
                                      key={dIdx}
                                      type="button"
                                      onClick={() => {
                                        const updated = [...garments];
                                        let current = (updated[idx].declaredDamage || "").trim();
                                        if (isSelected) {
                                          current = current
                                            .split(",")
                                            .map((s) => s.trim())
                                            .filter((s) => s !== def)
                                            .join(", ");
                                        } else {
                                          current = current ? `${current}, ${def}` : def;
                                        }
                                        updated[idx].declaredDamage = current;
                                        setGarments(updated);
                                      }}
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 500,
                                        padding: "3px 8px",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        border: isSelected ? "1px solid #DC2626" : `1px solid ${colors.border}`,
                                        backgroundColor: isSelected
                                          ? (isDarkMode ? "rgba(220, 38, 38, 0.2)" : "#FEE2E2")
                                          : (isDarkMode ? "#1E293B" : "#F8FAFC"),
                                        color: isSelected ? "#DC2626" : colors.textPrimary,
                                      }}
                                    >
                                      {isSelected && <Icons.Check size={11} />}
                                      <span>{def}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* 1-Tap Care Notes */}
                            <div style={{ marginBottom: "10px" }}>
                              <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                                1-Tap Care & Wash Presets:
                              </div>
                              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                {careList.map((care: string, cIdx: number) => {
                                  const isSelected = (g.conditionNotes || "").includes(care);
                                  const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
                                    <button
                                      key={cIdx}
                                      type="button"
                                      onClick={() => {
                                        const updated = [...garments];
                                        let current = (updated[idx].conditionNotes || "").trim();
                                        if (isSelected) {
                                          current = current
                                            .split(",")
                                            .map((s) => s.trim())
                                            .filter((s) => s !== care)
                                            .join(", ");
                                        } else {
                                          current = current ? `${current}, ${care}` : care;
                                        }
                                        updated[idx].conditionNotes = current;
                                        setGarments(updated);
                                      }}
                                      style={{
                                        fontSize: "11px",
                                        fontWeight: 500,
                                        padding: "3px 8px",
                                        borderRadius: "4px",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        border: isSelected ? "1px solid #0D9488" : `1px solid ${colors.border}`,
                                        backgroundColor: isSelected
                                          ? (isDarkMode ? "rgba(13, 148, 136, 0.2)" : "#CCFBF1")
                                          : (isDarkMode ? "#1E293B" : "#F8FAFC"),
                                        color: isSelected ? "#0F766E" : colors.textPrimary,
                                      }}
                                    >
                                      {isSelected && <Icons.Check size={11} />}
                                      <span>{care}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Freeform details inputs */}
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                              <input
                                type="text"
                                placeholder="Colour (e.g. White, Navy)"
                                value={g.colour || ""}
                                onChange={(e) => {
                                  const updated = [...garments];
                                  updated[idx].colour = e.target.value;
                                  setGarments(updated);
                                }}
                                style={{
                                  flex: 1,
                                  minWidth: "110px",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: colors.card,
                                  color: colors.textPrimary,
                                  fontSize: "12px",
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Defects / Stains summary"
                                value={g.declaredDamage || ""}
                                onChange={(e) => {
                                  const updated = [...garments];
                                  updated[idx].declaredDamage = e.target.value;
                                  setGarments(updated);
                                }}
                                style={{
                                  flex: 2,
                                  minWidth: "150px",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: colors.card,
                                  color: colors.textPrimary,
                                  fontSize: "12px",
                                }}
                              />
                              <input
                                type="text"
                                placeholder="Care instructions"
                                value={g.conditionNotes || ""}
                                onChange={(e) => {
                                  const updated = [...garments];
                                  updated[idx].conditionNotes = e.target.value;
                                  setGarments(updated);
                                }}
                                style={{
                                  flex: 2,
                                  minWidth: "140px",
                                  padding: "6px 10px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: colors.card,
                                  color: colors.textPrimary,
                                  fontSize: "12px",
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveGarmentIndex(idx);
                                  fileInputRef.current?.click();
                                }}
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: "6px",
                                  border: `1px solid ${g.photoUrls.length > 0 ? "#0D9488" : colors.border}`,
                                  backgroundColor: g.photoUrls.length > 0 ? (isDarkMode ? "#1A382E" : "#E8F5E9") : colors.card,
                                  color: g.photoUrls.length > 0 ? "#0D9488" : colors.textPrimary,
                                  fontSize: "12px",
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Icons.Camera size={14} />
                                <span>{g.photoUrls.length > 0 ? `${g.photoUrls.length} Photo` : "Add Photo"}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* ─── RIGHT COLUMN: Live Order Ticket & Billing ─── */}
            <div className={`fabricare-pos-col-ticket ${mobileTab !== "TICKET" ? "fabricare-mobile-hidden" : ""}`}>
              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                  position: "sticky",
                  top: "88px",
                }}
              >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>Active Order Ticket</h3>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    backgroundColor: colors.cardSubtle,
                    padding: "2px 8px",
                    borderRadius: "4px",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  {garments.length} Items
                </span>
              </div>

              {/* Delivery Schedule & Express Toggle */}
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "11px", color: colors.textMuted, fontWeight: 500, marginBottom: "4px" }}>
                  Promised Ready Date:
                </label>
                <input
                  type="date"
                  value={promisedDate}
                  onChange={(e) => setPromisedDate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.cardSubtle,
                    color: colors.textPrimary,
                    fontSize: "12px",
                    boxSizing: "border-box",
                  }}
                />

                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "10px",
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={express}
                    onChange={(e) => setExpress(e.target.checked)}
                    style={{ width: "16px", height: "16px", accentColor: colors.accent }}
                  />
                  <span>
                    <strong>Express 24h Turnaround</strong> (+50% priority surcharge)
                  </span>
                </label>
              </div>

              {/* Garment Items in Ticket */}
              <div
                style={{
                  maxHeight: "220px",
                  overflowY: "auto",
                  borderTop: `1px solid ${colors.border}`,
                  borderBottom: `1px solid ${colors.border}`,
                  padding: "10px 0",
                  marginBottom: "16px",
                }}
              >
                {garments.map((g, i) => {
                  const price = getBranchRate(g.serviceKey, g.garmentType);
                  const [assignedStoreName, setAssignedStoreName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.locationId) {
          setLoc(d.user.locationId);
          setAssignedStoreName(d.user.locationName || "Assigned Store");
        }
      })
      .catch(() => {});
  }, []);

  return (
                    <div
                      key={i}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        fontSize: "12px",
                        padding: "6px 0",
                      }}
                    >
                      <div>
                        <strong>{g.garmentType}</strong>
                        <div style={{ fontSize: "10px", color: colors.textMuted }}>{g.serviceKey}</div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ fontWeight: 600 }}>₹{price}</span>
                        <button
                          onClick={() => removeGarment(i)}
                          style={{ background: "none", border: "none", color: "#DC2626", cursor: "pointer", padding: 0 }}
                        >
                          <Icons.Close size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
                {garments.length === 0 && (
                  <div style={{ textAlign: "center", color: colors.textMuted, fontSize: "12px", padding: "24px 0" }}>
                    No garments added. Select a service and tap items to ring them up.
                  </div>
                )}
              </div>

              {/* Price Calculation */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px", marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: colors.textMuted }}>Subtotal:</span>
                  <span>₹{subtotalRupees}</span>
                </div>
                {express && (
                  <div style={{ display: "flex", justifyContent: "space-between", color: "#D97706" }}>
                    <span>Express Surcharge (50%):</span>
                    <span>+₹{expressSurcharge}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: colors.textMuted }}>GST (B2C Retail Counter):</span>
                  <span style={{ color: colors.textSecondary }}>Tax Inclusive (₹0 added)</span>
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
                  <span>Payable Amount:</span>
                  <span style={{ color: colors.accent }}>₹{estimatedTotalRupees}</span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              {fastMode ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: colors.textMuted, letterSpacing: "0.5px" }}>
                    Checkout:
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <button
                      onClick={() => quickCheckout("UPI")}
                      disabled={garments.length === 0 || isSubmitting}
                      style={{
                        padding: "12px 6px",
                        borderRadius: "8px",
                        border: "none",
                        backgroundColor: garments.length === 0 ? colors.cardSubtle : colors.accent,
                        color: garments.length === 0 ? colors.textMuted : "#FFFFFF",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: garments.length === 0 ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.CreditCard size={15} />
                      <span>{isSubmitting ? "..." : `UPI`}</span>
                    </button>

                    <button
                      onClick={() => quickCheckout("CASH")}
                      disabled={garments.length === 0 || isSubmitting}
                      style={{
                        padding: "12px 6px",
                        borderRadius: "8px",
                        border: "none",
                        backgroundColor: garments.length === 0 ? colors.cardSubtle : "#16A34A",
                        color: garments.length === 0 ? colors.textMuted : "#FFFFFF",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: garments.length === 0 ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Rupee size={15} />
                      <span>{isSubmitting ? "..." : `Cash`}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => quickCheckout("LATER")}
                    disabled={garments.length === 0 || isSubmitting}
                    style={{
                      width: "100%",
                      padding: "10px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: garments.length === 0 ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px",
                    }}
                  >
                    <Icons.Clock size={14} />
                    <span>Pay Later</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={createOrder}
                  disabled={garments.length === 0 || isSubmitting}
                  style={{
                    width: "100%",
                    padding: "14px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: garments.length === 0 ? colors.cardSubtle : colors.accent,
                    color: garments.length === 0 ? colors.textMuted : "#FFFFFF",
                    fontSize: "14px",
                    fontWeight: 600,
                    cursor: garments.length === 0 ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    transition: "all 0.15s ease",
                  }}
                >
                  <Icons.POS size={18} />
                  <span>
                    {isSubmitting
                      ? "..."
                      : `Book (${garments.length})`}
                  </span>
                </button>
              )}

              {garments.length > 0 && (
                <button
                  onClick={() => setGarments([])}
                  style={{
                    width: "100%",
                    marginTop: "8px",
                    padding: "8px",
                    background: "none",
                    border: "none",
                    color: colors.textMuted,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  Clear Ticket
                </button>
              )}
              </div>
            </div>
          </div>
        )}

        {/* Floating Mobile Order Bar on Catalog View */}
        {!order && garments.length > 0 && mobileTab === "CATALOG" && (
          <div
            className="fabricare-pos-floating-bar"
            onClick={() => setMobileTab("TICKET")}
            style={{
              position: "fixed",
              bottom: "calc(64px + env(safe-area-inset-bottom, 0px))",
              left: "12px",
              right: "12px",
              backgroundColor: isDarkMode ? "#173D32" : colors.accent,
              color: "#FFFFFF",
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              zIndex: 48,
              cursor: "pointer",
            }}
          >
            <div>
              <div style={{ fontSize: "13px", fontWeight: 700 }}>
                {garments.length} {garments.length === 1 ? "Garment" : "Garments"} • ₹{estimatedTotalRupees}
              </div>
              <div style={{ fontSize: "11px", opacity: 0.85 }}>
                Tap to review ticket & book order →
              </div>
            </div>
            <button
              style={{
                backgroundColor: "#FFFFFF",
                color: isDarkMode ? "#0B100E" : colors.accent,
                border: "none",
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "12px",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span>View Ticket</span>
              <Icons.ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </AppShell>
  );
}
