"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { CleanCard } from "@/components/ui/CleanCard";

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
  const { colors } = useTheme();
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
      <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: colors.textMuted, backgroundColor: colors.bg }}>
        Loading order details...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", color: colors.danger, backgroundColor: colors.bg, padding: 24, textAlign: "center" }}>
        <div>
          <h1 style={{ fontSize: 18, margin: "0 0 6px" }}>Order Not Found</h1>
          <p style={{ margin: 0, fontSize: 13, color: colors.textSecondary }}>{error ?? "Could not retrieve order details."}</p>
        </div>
      </div>
    );
  }

  const { order, location, orderQrDataUrl, upiLink } = data;
  const currentStep = getStepIndex(order.status);
  const due = order.totalPaise - order.paidPaise;
  const rupees = (p: number) => `₹${(p / 100).toFixed(2)}`;

  return (
    <div style={{ minHeight: "100dvh", backgroundColor: colors.bg, color: colors.textPrimary, padding: "clamp(16px, 4vw, 28px) 16px" }}>
      <main style={{ maxWidth: 540, margin: "0 auto", display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Header */}
        <header style={{ textAlign: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: colors.accent, letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Fabricare Live Tracking
          </div>
          <h1 style={{ margin: "4px 0 2px", fontSize: "clamp(19px, 4vw, 22px)", fontWeight: 700, letterSpacing: "-0.01em" }}>
            Order #{order.orderNumber}
          </h1>
          <p style={{ margin: 0, fontSize: 13, color: colors.textSecondary }}>
            {order.customer?.name} ({order.customer?.mobile})
          </p>
        </header>

        {/* Progress Timeline — Vertical on Mobile (<560px), Horizontal on Desktop */}
        <CleanCard title="Garment Journey">
          <div className="order-track-desktop">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
              {ORDER_STEPS.map((s, idx) => {
                const isPassed = idx <= currentStep;
                const isCurrent = idx === currentStep;
                return (
                  <div key={s.key} style={{ textAlign: "center", flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        margin: "0 auto 6px",
                        background: isPassed ? colors.accent : colors.cardSubtle,
                        color: isPassed ? "#ffffff" : colors.textMuted,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 11,
                        fontWeight: 600,
                        border: isCurrent ? `2px solid ${colors.accent}` : "none",
                      }}
                    >
                      {isPassed ? <Icons.Check size={12} /> : idx + 1}
                    </div>
                    <div style={{ fontSize: 10.5, fontWeight: isPassed ? 600 : 400, color: isPassed ? colors.textPrimary : colors.textMuted, lineHeight: 1.25 }}>
                      {s.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="order-track-mobile" style={{ display: "none", flexDirection: "column", gap: 10 }}>
            {ORDER_STEPS.map((s, idx) => {
              const isPassed = idx <= currentStep;
              const isCurrent = idx === currentStep;
              return (
                <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: "50%",
                      background: isPassed ? colors.accent : colors.cardSubtle,
                      color: isPassed ? "#ffffff" : colors.textMuted,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 11,
                      fontWeight: 600,
                      flexShrink: 0,
                    }}
                  >
                    {isPassed ? <Icons.Check size={12} /> : idx + 1}
                  </div>
                  <div style={{ fontSize: 13, fontWeight: isCurrent ? 700 : isPassed ? 500 : 400, color: isPassed ? colors.textPrimary : colors.textMuted }}>
                    {s.label}
                  </div>
                </div>
              );
            })}
          </div>
        </CleanCard>

        {/* Pickup Store Info */}
        <CleanCard title="Pickup Branch">
          <div style={{ fontWeight: 600, fontSize: 14 }}>{location.name} ({location.code})</div>
          {location.address && <div style={{ fontSize: 12.5, color: colors.textSecondary, marginTop: 4 }}>{location.address}</div>}
          {location.phones?.length > 0 && (
            <div style={{ fontSize: 12.5, color: colors.accent, marginTop: 8, display: "flex", alignItems: "center", gap: 6 }}>
              <Icons.Phone size={13} />
              <span>{location.phones.join(", ")}</span>
            </div>
          )}
        </CleanCard>

        {/* Garment Breakdown */}
        <CleanCard title={`Garments (${order.garments.length})`}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {order.garments.map((g: any, idx: number) => (
              <div
                key={g.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: 10,
                  padding: "8px 0",
                  borderBottom: idx !== order.garments.length - 1 ? `1px solid ${colors.border}` : "none",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{g.garmentType}</div>
                  <div style={{ fontSize: 11.5, color: colors.textMuted }}>
                    Service: {g.serviceKey} {g.colour ? `· ${g.colour}` : ""}
                  </div>
                  {g.declaredDamage && <div style={{ fontSize: 11.5, color: colors.danger, marginTop: 2 }}>Note: {g.declaredDamage}</div>}
                </div>
                <div style={{ textAlign: "right", fontFamily: "monospace", fontSize: 12, color: colors.accent, fontWeight: 600, flexShrink: 0 }}>
                  {g.tagCode}
                </div>
              </div>
            ))}
          </div>
        </CleanCard>

        {/* Payment Summary & UPI CTA */}
        <CleanCard title="Payment Summary">
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: colors.textSecondary }}>Total Bill</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{rupees(order.totalPaise)}</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 }}>
            <span style={{ color: colors.textSecondary }}>Amount Paid</span>
            <span style={{ fontVariantNumeric: "tabular-nums" }}>{rupees(order.paidPaise)}</span>
          </div>
          <div style={{ borderTop: `1px solid ${colors.border}`, margin: "10px 0" }} />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14.5, fontWeight: 700 }}>
            <span style={{ color: due > 0 ? colors.danger : colors.success }}>
              {due > 0 ? "Balance Due" : "Fully Paid"}
            </span>
            <span style={{ color: due > 0 ? colors.danger : colors.success, fontVariantNumeric: "tabular-nums" }}>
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
                marginTop: 14,
                minHeight: 44,
                padding: "10px 14px",
                background: colors.accent,
                color: "#ffffff",
                textDecoration: "none",
                borderRadius: 6,
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <Icons.CreditCard size={16} />
              <span>Pay {rupees(due)} via UPI</span>
            </a>
          )}
        </CleanCard>

        {/* Collection Barcode */}
        <CleanCard style={{ textAlign: "center" }}>
          <h2 style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600 }}>Collection Pickup Pass</h2>
          <p style={{ margin: "0 0 12px", fontSize: 11.5, color: colors.textSecondary }}>
            Show this QR at the counter or scan at the self-service kiosk to release garments.
          </p>
          {orderQrDataUrl && (
            <img
              src={orderQrDataUrl}
              alt={`Collection QR code for order ${order.orderNumber}`}
              style={{ width: 132, height: 132, display: "inline-block", borderRadius: 6, border: `1px solid ${colors.border}` }}
            />
          )}
          <div style={{ fontSize: 12, fontWeight: 600, fontFamily: "monospace", marginTop: 8, color: colors.textSecondary }}>
            {order.orderNumber}
          </div>
        </CleanCard>
      </main>

      <style jsx>{`
        @media (max-width: 560px) {
          .order-track-desktop {
            display: none !important;
          }
          .order-track-mobile {
            display: flex !important;
          }
        }
      `}</style>
    </div>
  );
}
