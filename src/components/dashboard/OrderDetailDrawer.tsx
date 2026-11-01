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

  if (!order) return null;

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
        aria-label={`Order ${order.orderNumber} details`}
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
                {order.orderNumber}
              </span>
              {order.isExpress && (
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
              Booked at {order.locationName}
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
              {order.customer?.name || "Walk-in Guest"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "12px", color: colors.textSecondary, marginTop: "4px" }}>
              <span>{order.customer?.mobile || "No mobile"}</span>
              {order.customer?.email && <span>• {order.customer.email}</span>}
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
              <div style={{ fontWeight: 600, color: colors.textPrimary }}>{formatDate(order.createdAt)}</div>
            </div>
            <div style={{ border: `1px solid ${colors.border}`, borderRadius: "8px", padding: "10px" }}>
              <div style={{ color: colors.textMuted, fontSize: "11px", marginBottom: "4px" }}>Promised Delivery</div>
              <div style={{ fontWeight: 600, color: colors.textPrimary }}>{formatDate(order.promisedAt)}</div>
            </div>
          </div>

          {/* Garment Tag Items */}
          <div>
            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, textTransform: "uppercase", marginBottom: "8px" }}>
              Garments in Manifest ({order.garments?.length || 0})
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {order.garments && order.garments.length > 0 ? (
                order.garments.map((g: any, idx: number) => (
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
              <span style={{ fontWeight: 600, color: colors.textPrimary }}>{formatRupees(order.totalPaise)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", color: colors.textSecondary }}>
              <span>Amount Paid:</span>
              <span style={{ fontWeight: 600, color: colors.success }}>{formatRupees(order.paidPaise)}</span>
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
              <span style={{ color: order.balancePaise > 0 ? colors.danger : colors.success }}>
                {formatRupees(order.balancePaise)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons: Print Chit, Print Receipt, Close */}
        <div
          style={{
            padding: "16px 20px",
            borderTop: `1px solid ${colors.border}`,
            display: "flex",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <Link
            href={`/pos/print/receipt/${order.id}`}
            target="_blank"
            style={{
              flex: 1,
              minHeight: "42px",
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: colors.textPrimary,
              fontWeight: 600,
              fontSize: "12.5px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              textDecoration: "none",
            }}
          >
            <Icons.Printer size={15} />
            <span>Print Chit</span>
          </Link>

          <Link
            href={`/pos/print/tags/${order.id}`}
            target="_blank"
            style={{
              flex: 1,
              minHeight: "42px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: colors.accent, // Forest green #173D32
              color: "#ffffff",
              fontWeight: 600,
              fontSize: "12.5px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              textDecoration: "none",
            }}
          >
            <Icons.Tag size={15} />
            <span>Print Garment Tags</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
