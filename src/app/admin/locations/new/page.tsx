"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

const STEPS = ["Details", "Hours", "Settings", "Review"] as const;
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

function NewLocationWizardContent() {
  const { colors, isDarkMode } = useTheme();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialType = (searchParams.get("type")?.toUpperCase() === "FACTORY" ? "FACTORY" : "PICKUP_POINT") as "PICKUP_POINT" | "FACTORY";

  const [locationType, setLocationType] = useState<"PICKUP_POINT" | "FACTORY">(initialType);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState<{ code: string; name: string } | null>(null);

  const [f, setF] = useState({
    name: "",
    city: "Coimbatore",
    address: "",
    phones: "",
    pincodes: "",
    hours: Object.fromEntries(DAYS.map((d) => [d, "09:00-21:00"])) as Record<string, string>,
    invoice_prefix: "",
    gst_number: "",
    receipt_header: "",
    receipt_footer: "",
    collection_cutoff: "18:00",
    whatsapp_sender: "",
  });

  const set = (k: string, v: string) => setF((p) => ({ ...p, [k]: v }));
  const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

  const isFactory = locationType === "FACTORY";

  async function submit() {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/locations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          locationType,
          name: f.name.trim(),
          city: f.city.trim() || "Coimbatore",
          address: f.address.trim() || undefined,
          phones: list(f.phones),
          pincodes: list(f.pincodes),
          openingHours: f.hours,
          invoicePrefix: f.invoice_prefix.trim() || undefined,
          receiptHeader: f.receipt_header.trim() || undefined,
          receiptFooter: f.receipt_footer.trim() || undefined,
          settings: {
            invoice_prefix: f.invoice_prefix.trim(),
            gst_number: f.gst_number.trim(),
            receipt_header: f.receipt_header.trim(),
            receipt_footer: f.receipt_footer.trim(),
            collection_cutoff: f.collection_cutoff.trim(),
            whatsapp_sender: f.whatsapp_sender.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create location unit");
        setIsSubmitting(false);
        return;
      }
      setCreated({ code: data.location.code, name: data.location.name });
    } catch (e: any) {
      setError(e.message || "Network error");
    } finally {
      setIsSubmitting(false);
    }
  }

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    borderRadius: "8px",
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.cardSubtle,
    color: colors.textPrimary,
    fontSize: "13px",
    boxSizing: "border-box" as const,
    outline: "none",
  };

  if (created) {
    return (
      <AppShell breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Locations", href: "/admin/locations" }, { label: "Success" }]}>
        <div style={{ maxWidth: "600px", margin: "40px auto", padding: "32px", backgroundColor: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", textAlign: "center" }}>
          <div style={{ width: "48px", height: "48px", borderRadius: "24px", backgroundColor: "#DCFCE7", color: "#166534", display: "inline-flex", alignItems: "center", justifyContent: "center", marginBottom: "16px" }}>
            <Icons.CheckCircle size={24} />
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: 700, margin: 0, color: colors.textPrimary }}>
            {isFactory ? "Factory Created!" : "Store Created!"}
          </h2>
          <div style={{ fontSize: "16px", fontWeight: 600, color: colors.accent, marginTop: "6px", fontFamily: "monospace" }}>
            {created.code} &bull; {created.name}
          </div>
          <p style={{ fontSize: "13px", color: colors.textSecondary, marginTop: "12px" }}>
            This unit is now live in your multi-location network, POS counter registers, driver transit manifests, and operational filters.
          </p>
          <div style={{ display: "flex", justifyContent: "center", gap: "10px", marginTop: "24px" }}>
            <Link
              href="/admin/locations"
              style={{
                padding: "10px 20px",
                borderRadius: "8px",
                backgroundColor: colors.accent,
                color: "#FFFFFF",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Locations
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      breadcrumbs={[
        { label: "Operations", href: "/admin" },
        { label: "Locations", href: "/admin/locations" },
        { label: isFactory ? "New Factory" : "New Store" },
      ]}
      headerActions={
        <Link
          href="/admin/locations"
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            border: `1px solid ${colors.border}`,
            backgroundColor: colors.cardSubtle,
            color: colors.textSecondary,
            fontSize: "13px",
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          Cancel
        </Link>
      }
    >
      <div style={{ maxWidth: "680px", margin: "0 auto", paddingBottom: "48px" }}>
        {/* Unit Type Segmented Control */}
        <div style={{ display: "flex", gap: "6px", backgroundColor: colors.cardSubtle, padding: "4px", borderRadius: "10px", border: `1px solid ${colors.border}`, marginBottom: "24px" }}>
          <button
            type="button"
            onClick={() => setLocationType("PICKUP_POINT")}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: !isFactory ? colors.card : "transparent",
              color: !isFactory ? colors.accent : colors.textSecondary,
              fontWeight: !isFactory ? 600 : 500,
              fontSize: "13px",
              cursor: "pointer",
              boxShadow: !isFactory ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Icons.Store size={15} />
            <span>Store / Counter</span>
          </button>
          <button
            type="button"
            onClick={() => setLocationType("FACTORY")}
            style={{
              flex: 1,
              padding: "10px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: isFactory ? colors.card : "transparent",
              color: isFactory ? colors.accent : colors.textSecondary,
              fontWeight: isFactory ? 600 : 500,
              fontSize: "13px",
              cursor: "pointer",
              boxShadow: isFactory ? "0 1px 3px rgba(0,0,0,0.08)" : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
            }}
          >
            <Icons.Factory size={15} />
            <span>Central Factory</span>
          </button>
        </div>

        {/* Wizard Card */}
        <div style={{ backgroundColor: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "28px" }}>
          {/* Progress Steps */}
          <div style={{ display: "flex", justifyContent: "space-between", borderBottom: `1px solid ${colors.border}`, paddingBottom: "16px", marginBottom: "24px" }}>
            {STEPS.map((s, idx) => (
              <div key={s} style={{ display: "flex", alignItems: "center", gap: "6px", color: idx === step ? colors.accent : idx < step ? colors.textPrimary : colors.textMuted, fontSize: "12px", fontWeight: idx === step ? 700 : 500 }}>
                <span style={{ width: "22px", height: "22px", borderRadius: "11px", backgroundColor: idx === step ? colors.accent : idx < step ? colors.accentBg : colors.cardSubtle, color: idx === step ? "#FFFFFF" : idx < step ? colors.accent : colors.textMuted, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: 700 }}>
                  {idx + 1}
                </span>
                <span>{s}</span>
              </div>
            ))}
          </div>

          {/* Form Step Contents */}
          {step === 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                  {isFactory ? "Factory Name *" : "Store / Outlet Name *"}
                </label>
                <input
                  type="text"
                  value={f.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder={isFactory ? "Central Wash & Dry Plant 1" : "Pickup Point 5 - Peelamedu"}
                  style={inputStyle}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                    City / Area *
                  </label>
                  <input
                    type="text"
                    value={f.city}
                    onChange={(e) => set("city", e.target.value)}
                    placeholder="Coimbatore"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                    Service Pincodes
                  </label>
                  <input
                    type="text"
                    value={f.pincodes}
                    onChange={(e) => set("pincodes", e.target.value)}
                    placeholder="641001, 641004"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                  Street Address
                </label>
                <input
                  type="text"
                  value={f.address}
                  onChange={(e) => set("address", e.target.value)}
                  placeholder="Plot 12, Industrial Estate, Avinashi Road"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                  Contact Phone Numbers (comma separated)
                </label>
                <input
                  type="text"
                  value={f.phones}
                  onChange={(e) => set("phones", e.target.value)}
                  placeholder="9842100000, 0422200000"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {step === 1 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "6px" }}>
                Operational shift hours for {isFactory ? "factory intake & sorting" : "store customer drop-off & collection"}:
              </div>
              {DAYS.map((d) => (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={{ width: "45px", textTransform: "uppercase", fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>{d}</span>
                  <input
                    type="text"
                    value={f.hours[d]}
                    onChange={(e) => setF((p) => ({ ...p, hours: { ...p.hours, [d]: e.target.value } }))}
                    placeholder="09:00-21:00 or closed"
                    style={inputStyle}
                  />
                </div>
              ))}
            </div>
          )}

          {step === 2 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                    Invoice Prefix
                  </label>
                  <input
                    type="text"
                    value={f.invoice_prefix}
                    onChange={(e) => set("invoice_prefix", e.target.value.toUpperCase())}
                    placeholder={isFactory ? "FA-INV-" : "PP-INV-"}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                    GST Number
                  </label>
                  <input
                    type="text"
                    value={f.gst_number}
                    onChange={(e) => set("gst_number", e.target.value.toUpperCase())}
                    placeholder="33AAAAA0000A1Z5"
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                  Receipt Header Title
                </label>
                <input
                  type="text"
                  value={f.receipt_header}
                  onChange={(e) => set("receipt_header", e.target.value)}
                  placeholder="Fabricare Cleaners &amp; Laundromat"
                  style={inputStyle}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "6px" }}>
                  Receipt Footer Disclaimer
                </label>
                <input
                  type="text"
                  value={f.receipt_footer}
                  onChange={(e) => set("receipt_footer", e.target.value)}
                  placeholder="Eco Hydrocarbon processing. Collect within 15 days."
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ backgroundColor: colors.cardSubtle, padding: "18px", borderRadius: "8px", border: `1px solid ${colors.border}`, fontSize: "13px", lineHeight: 1.6 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Unit Type:</span>
                <strong>{isFactory ? "Central Factory" : "Store / Pickup Point"}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Name:</span>
                <strong>{f.name}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>City:</span>
                <span>{f.city}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Address:</span>
                <span>{f.address || "None specified"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                <span>Phones:</span>
                <span>{f.phones || "None"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Prefix:</span>
                <span>{f.invoice_prefix || "Auto-generated"}</span>
              </div>
            </div>
          )}

          {error && (
            <div style={{ marginTop: "16px", padding: "10px 14px", backgroundColor: "#FEE2E2", color: "#DC2626", borderRadius: "6px", fontSize: "12px" }}>
              {error}
            </div>
          )}

          {/* Navigation Controls */}
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "24px" }}>
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
              style={{
                padding: "10px 18px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                fontSize: "13px",
                fontWeight: 500,
                cursor: step === 0 ? "not-allowed" : "pointer",
                opacity: step === 0 ? 0.5 : 1,
              }}
            >
              Back
            </button>

            {step < 3 ? (
              <button
                type="button"
                disabled={step === 0 && !f.name.trim()}
                onClick={() => setStep(step + 1)}
                style={{
                  padding: "10px 22px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: !f.name.trim() && step === 0 ? colors.cardSubtle : colors.accent,
                  color: !f.name.trim() && step === 0 ? colors.textMuted : "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: !f.name.trim() && step === 0 ? "not-allowed" : "pointer",
                }}
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={submit}
                style={{
                  padding: "10px 24px",
                  borderRadius: "8px",
                  border: "none",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: isSubmitting ? "not-allowed" : "pointer",
                }}
              >
                {isSubmitting ? "..." : isFactory ? "Create Factory" : "Create Store"}
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function NewLocationWizard() {
  return (
    <Suspense fallback={<div style={{ padding: 24, textAlign: "center" }}>Loading wizard...</div>}>
      <NewLocationWizardContent />
    </Suspense>
  );
}
