"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

const ORDER_STEPS = [
  { key: "RECEIVED_AT_PICKUP", label: "Booked at Store" },
  { key: "AT_FACTORY", label: "In Factory Care" },
  { key: "QUALITY_CHECK", label: "Quality Inspection" },
  { key: "READY_AT_PICKUP", label: "Ready at Store" },
  { key: "COLLECTED", label: "Delivered / Collected" },
];

function getStepIndex(status: string) {
  switch (status) {
    case "RECEIVED_AT_PICKUP":
    case "IN_COLLECTION_MANIFEST":
      return 0;
    case "AT_FACTORY":
    case "IN_PROCESSING":
      return 1;
    case "QUALITY_CHECK":
    case "PACKED":
    case "IN_DISPATCH_MANIFEST":
      return 2;
    case "READY_AT_PICKUP":
      return 3;
    case "COLLECTED":
      return 4;
    default:
      return 0;
  }
}

export default function CustomerOrderTrackingPage({ params }: { params: { id: string } }) {
  const { isDarkMode, colors } = useTheme();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/orders/${params.id}/print`)
      .then((r) => {
        if (!r.ok) throw new Error("Order not found or unavailable");
        return r.json();
      })
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, [params.id]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: colors.textMuted, backgroundColor: colors.bg }}>
        Loading order details...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", color: colors.danger, backgroundColor: colors.bg, padding: 24, textAlign: "center" }}>
        <div>
          <h2>Order Not Found</h2>
          <p>{error ?? "Could not retrieve order details."}</p>
        </div>
      </div>
    );
  }

  const { order, location, orderQrDataUrl, upiLink } = data;
  const currentStep = getStepIndex(order.status);
  const due = order.totalPaise - order.paidPaise;
  const rupees = (p: number) => `₹${(p / 100).toFixed(2)}`;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: colors.bg, color: colors.textPrimary, padding: "24px 16px" }}>
      <main style={{ maxWidth: 540, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: colors.accent, letterSpacing: 1, textTransform: "uppercase" }}>
            Fabricare Live Tracking
          </div>
          <h1 style={{ margin: "4px 0 2px", fontSize: 22, fontWeight: 700 }}>Order #{order.orderNumber}</h1>
          <p style={{ margin: 0, fontSize: 13, color: colors.textMuted }}>
            {order.customer?.name} ({order.customer?.mobile})
          </p>
        </div>

        {/* Progress Timeline */}
        <div style={{ background: colors.card, borderRadius: 10, padding: 20, border: `1px solid ${colors.border}`, marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: 14 }}>
            Garment Journey
          </div>
          <div style={{ position: "relative" }}>
            <div style={{ display: "flex", justifyContent: "space-between", position: "relative" }}>
              {ORDER_STEPS.map((s, idx) => {
                const isPassed = idx <= currentStep;
                const isCurrent = idx === currentStep;
                return (
                  <div key={s.key} style={{ textAlign: "center", flex: 1, position: "relative", zIndex: 1 }}>
                    <div
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: "50%",
                        margin: "0 auto 6px",
                        background: isPassed ? colors.accent : colors.cardSubtle,
                        color: isPassed ? "#ffffff" : colors.textMuted,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 700,
                        border: isCurrent ? `2px solid ${colors.accent}` : `1px solid ${colors.border}`,
                      }}
                    >
                      {isPassed ? <Icons.Check size={12} /> : idx + 1}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: isPassed ? 600 : 400, color: isPassed ? colors.textPrimary : colors.textMuted }}>
                      {s.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pickup Store Info */}
        <div style={{ background: colors.card, borderRadius: 10, padding: 20, border: `1px solid ${colors.border}`, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: 6 }}>
            Pickup Branch
          </div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>{location.name} ({location.code})</div>
          {location.address && <div style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>{location.address}</div>}
          {location.phones?.length > 0 && (
            <div style={{ fontSize: 12, color: colors.accent, marginTop: 6, display: "flex", alignItems: "center", gap: 6 }}>
              <Icons.Phone size={13} />
              <span>{location.phones.join(", ")}</span>
            </div>
          )}
        </div>

        {/* Garment Breakdown */}
        <div style={{ background: colors.card, borderRadius: 10, padding: 20, border: `1px solid ${colors.border}`, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: 10 }}>
            Garments ({order.garments.length})
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {order.garments.map((g: any, idx: number) => (
              <div key={g.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: idx !== order.garments.length - 1 ? `1px solid ${colors.border}` : "none" }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{g.garmentType}</div>
                  <div style={{ fontSize: 11, color: colors.textMuted }}>Service: {g.serviceKey} {g.colour ? `· ${g.colour}` : ""}</div>
                  {g.declaredDamage && <div style={{ fontSize: 11, color: colors.danger, marginTop: 2 }}>Note: {g.declaredDamage}</div>}
                </div>
                <div style={{ textAlign: "right", fontFamily: "monospace", fontSize: 12, color: colors.accent, fontWeight: 600 }}>
                  {g.tagCode}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Summary & UPI CTA */}
        <div style={{ background: colors.card, borderRadius: 10, padding: 20, border: `1px solid ${colors.border}`, marginBottom: 16 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: 10 }}>
            Payment Summary
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: colors.textSecondary }}>Total Bill:</span>
            <span>{rupees(order.totalPaise)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: colors.textSecondary }}>Amount Paid:</span>
            <span>{rupees(order.paidPaise)}</span>
          </div>
          <div style={{ borderTop: `1px solid ${colors.border}`, margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: 700 }}>
            <span style={{ color: due > 0 ? colors.danger : colors.success }}>
              {due > 0 ? "Balance Due:" : "Fully Paid"}
            </span>
            <span style={{ color: due > 0 ? colors.danger : colors.success }}>
              {rupees(due)}
            </span>
          </div>

          {due > 0 && (
            <a
              href={upiLink}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                marginTop: 16,
                padding: "12px",
                background: colors.success,
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <Icons.CreditCard size={16} />
              <span>Pay {rupees(due)} via UPI</span>
            </a>
          )}
        </div>

        {/* Collection Barcode */}
        <div style={{ background: colors.card, borderRadius: 10, padding: 20, textAlign: "center", border: `1px solid ${colors.border}` }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 14, fontWeight: 600 }}>Collection Pickup Pass</h3>
          <p style={{ margin: "0 0 12px", fontSize: 11, color: colors.textMuted }}>
            Show this QR at the counter or scan at the self-service kiosk to release garments.
          </p>
          {orderQrDataUrl && (
            <img src={orderQrDataUrl} alt="Order QR" style={{ width: 130, height: 130, display: "inline-block", borderRadius: 6, border: `1px solid ${colors.border}` }} />
          )}
          <div style={{ fontSize: 12, fontWeight: 700, fontFamily: "monospace", marginTop: 8 }}>
            {order.orderNumber}
          </div>
        </div>
      </main>
    </div>
  );
}
