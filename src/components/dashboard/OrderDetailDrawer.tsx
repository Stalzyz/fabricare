"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { OrderRow } from "./OrdersTable";

interface OrderDetailDrawerProps {
  order: OrderRow | null;
  onClose: () => void;
}

export function OrderDetailDrawer({ order, onClose }: OrderDetailDrawerProps) {
  const { isDarkMode, colors } = useTheme();

  const [currentOrder, setCurrentOrder] = React.useState<OrderRow | null>(order);
  const [showPayModal, setShowPayModal] = React.useState(false);
  const [selectedPayMethod, setSelectedPayMethod] = React.useState<"CASH" | "UPI" | "CARD" | "WALLET">("CASH");
  const [isSettling, setIsSettling] = React.useState(false);
  const [actionMsg, setActionMsg] = React.useState<{ text: string; error?: boolean } | null>(null);

  React.useEffect(() => {
    setCurrentOrder(order);
    setShowPayModal(false);
    setActionMsg(null);
  }, [order]);

  if (!currentOrder) return null;

  async function handleSettleAndDeliver() {
    if (!currentOrder) return;
    setIsSettling(true);
    setActionMsg(null);
    try {
      const res = await fetch("/api/pickup-point", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "handover",
          orderId: currentOrder.id,
          paymentMethod: selectedPayMethod,
          amountPaidPaise: currentOrder.balancePaise || 0,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setActionMsg({ text: d.error || "Failed to handover order", error: true });
      } else {
        setActionMsg({ text: "Order marked as Delivered / Collected successfully!", error: false });
        setCurrentOrder((prev) =>
          prev
            ? {
                ...prev,
                status: "COLLECTED",
                paidPaise: prev.totalPaise,
                balancePaise: 0,
              }
            : null
        );
        setShowPayModal(false);
      }
    } catch {
      setActionMsg({ text: "Network error processing delivery", error: true });
    } finally {
      setIsSettling(false);
    }
  }

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  const formatDate = (dateVal?: string | Date) => {
    if (!dateVal) return "-";
    const d = new Date(dateVal);
    return d.toLocaleDateString("en-IN", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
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

      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${currentOrder.orderNumber} details`}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "520px",
          height: "100dvh",
          backgroundColor: colors.card,
          borderLeft: `1px solid ${colors.border}`,
          display: "flex",
          flexDirection: "column",
          zIndex: 10000,
        }}
      >
        {/* Header */}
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
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
                {currentOrder.orderNumber}
              </span>
              {currentOrder.isExpress && (
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 700,
                    color: colors.warning,
                    backgroundColor: colors.warningLight,
                    padding: "1px 6px",
                    borderRadius: "4px",
                  }}
                >
                  EXPRESS
                </span>
              )}
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
              Booked at {currentOrder.locationName}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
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

        {/* Content Body */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            overscrollBehavior: "contain",
            padding: "20px",
            display: "flex",
            flexDirection: "column",
            gap: "20px",
          }}
        >
          {/* Customer Summary Card */}
          <div
            style={{
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
              borderRadius: "8px",
              padding: "14px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: "6px" }}>
              Customer Details
            </div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary }}>
              {currentOrder.customer?.name || "Walk-in Guest"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              <span>{currentOrder.customer?.mobile || "No mobile"}</span>
              {currentOrder.customer?.email && <span>• {currentOrder.customer.email}</span>}
            </div>
          </div>

          {/* Timeline & Delivery Dates */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "10px",
              fontSize: "12px",
            }}
          >
            <div style={{ border: `1px solid ${colors.border}`, borderRadius: "8px", padding: "10px" }}>
              <div style={{ color: colors.textMuted, fontSize: "11px", marginBottom: "4px" }}>Intake Timestamp</div>
              <div style={{ fontWeight: 600, color: colors.textPrimary }}>{formatDate(currentOrder.createdAt)}</div>
            </div>
            <div style={{ border: `1px solid ${colors.border}`, borderRadius: "8px", padding: "10px" }}>
              <div style={{ color: colors.textMuted, fontSize: "11px", marginBottom: "4px" }}>Promised Delivery</div>
              <div style={{ fontWeight: 600, color: colors.textPrimary }}>{formatDate(currentOrder.promisedAt)}</div>
            </div>
          </div>

          {/* Garment Tag Items */}
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: "8px" }}>
              Garments in Manifest ({currentOrder.garments?.length || 0})
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {currentOrder.garments && currentOrder.garments.length > 0 ? (
                currentOrder.garments.map((g: any, idx: number) => (
                  <div
                    key={g.id || idx}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "10px 12px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      fontSize: "12.5px",
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                          {g.garmentType}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            padding: "1px 5px",
                            borderRadius: "4px",
                            backgroundColor: colors.cardSubtle,
                            color: colors.textSecondary,
                            fontWeight: 600,
                          }}
                        >
                          {g.serviceKey}
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                        Tag: <span style={{ fontFamily: "monospace" }}>{g.tagCode}</span>
                        {g.colour ? ` • ${g.colour}` : ""}
                        {g.brand ? ` (${g.brand})` : ""}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          fontSize: "10.5px",
                          fontWeight: 600,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.1)" : colors.accentBg,
                          color: isDarkMode ? "#2DD4BF" : colors.accent,
                        }}
                      >
                        {g.custodyState}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: "12px", color: colors.textMuted, fontStyle: "italic" }}>
                  No individual garment tags found for this order.
                </div>
              )}
            </div>
          </div>

          {/* Financial Breakdown */}
          <div
            style={{
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
              borderRadius: "8px",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "13px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", color: colors.textSecondary }}>
              <span>Total Bill Amount:</span>
              <span style={{ fontWeight: 600, color: colors.textPrimary }}>{formatRupees(currentOrder.totalPaise)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: colors.textSecondary }}>
              <span>Amount Paid:</span>
              <span style={{ fontWeight: 600, color: colors.success }}>{formatRupees(currentOrder.paidPaise)}</span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: "6px",
                borderTop: `1px solid ${colors.border}`,
                fontWeight: 700,
              }}
            >
              <span>Balance Due:</span>
              <span style={{ color: currentOrder.balancePaise > 0 ? colors.danger : colors.success }}>
                {formatRupees(currentOrder.balancePaise)}
              </span>
            </div>
          </div>

          {actionMsg && (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "6px",
                backgroundColor: actionMsg.error ? colors.dangerLight : colors.successLight,
                color: actionMsg.error ? colors.danger : colors.success,
                border: `1px solid ${actionMsg.error ? colors.danger : colors.success}`,
                fontSize: "12px",
                fontWeight: 500,
              }}
            >
              {actionMsg.text}
            </div>
          )}

          {/* Payment Method Selector Modal / Block when settling balance */}
          {showPayModal && (
            <div
              style={{
                backgroundColor: colors.cardSubtle,
                border: `1px solid ${colors.accent}`,
                borderRadius: "8px",
                padding: "14px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textPrimary }}>
                Receive Outstanding Balance: {formatRupees(currentOrder.balancePaise)}
              </div>
              <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                Select customer payment method to close this order upon delivery:
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px" }}>
                {(["CASH", "UPI", "CARD", "WALLET"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setSelectedPayMethod(method)}
                    style={{
                      padding: "8px 4px",
                      borderRadius: "6px",
                      border: selectedPayMethod === method ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                      backgroundColor: selectedPayMethod === method ? colors.accentBg : colors.card,
                      color: selectedPayMethod === method ? colors.accent : colors.textPrimary,
                      fontWeight: 600,
                      fontSize: "11px",
                      cursor: "pointer",
                      textAlign: "center",
                    }}
                  >
                    {method}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                <button
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  style={{
                    flex: 1,
                    padding: "8px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "12px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isSettling}
                  onClick={handleSettleAndDeliver}
                  style={{
                    flex: 2,
                    padding: "8px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: colors.accent,
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 700,
                    cursor: isSettling ? "not-allowed" : "pointer",
                  }}
                >
                  {isSettling ? "Confirming..." : `Confirm Payment & Deliver`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons: Settle & Deliver, Print Chit, Print Tags */}
        <div
          style={{
            padding: "16px 20px",
            borderTop: `1px solid ${colors.border}`,
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          {/* Main Delivery Close Action */}
          {currentOrder.status === "COLLECTED" ? (
            <div
              style={{
                width: "100%",
                padding: "10px",
                borderRadius: "8px",
                backgroundColor: colors.successLight,
                color: colors.success,
                fontWeight: 700,
                fontSize: "12.5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxSizing: "border-box",
              }}
            >
              <Icons.Check size={16} />
              <span>Order Delivered & Closed</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (currentOrder.balancePaise > 0) {
                  setShowPayModal(true);
                } else {
                  handleSettleAndDeliver();
                }
              }}
              disabled={isSettling}
              style={{
                width: "100%",
                minHeight: "44px",
                borderRadius: "8px",
                border: "none",
                backgroundColor: currentOrder.balancePaise > 0 ? colors.accent : colors.success,
                color: "#ffffff",
                fontWeight: 700,
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                cursor: isSettling ? "not-allowed" : "pointer",
              }}
            >
              <Icons.Check size={16} />
              <span>
                {currentOrder.balancePaise > 0
                  ? `Collect ${formatRupees(currentOrder.balancePaise)} & Close Order`
                  : "Mark Delivered / Handed Over"}
              </span>
            </button>
          )}

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Link
              href={`/pos/print/receipt/${currentOrder.id}`}
              target="_blank"
              style={{
                flex: 1,
                minHeight: "38px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                fontWeight: 600,
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                textDecoration: "none",
              }}
            >
              <Icons.Printer size={14} />
              <span>Print Chit</span>
            </Link>

            <Link
              href={`/pos/print/tags/${currentOrder.id}`}
              target="_blank"
              style={{
                flex: 1,
                minHeight: "38px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                fontWeight: 600,
                fontSize: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                textDecoration: "none",
              }}
            >
              <Icons.Tag size={14} />
              <span>Garment Tags</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
