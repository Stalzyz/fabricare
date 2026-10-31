"use client";

import React from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

export interface PickupPointData {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  todayOrders: number;
  pendingOrders: number;
  readyForCollection: number;
  revenuePaise: number;
  onTimeRate?: number;
}

interface PickupPointsOverviewProps {
  pickupPoints: PickupPointData[];
  selectedLocationId?: string;
  onSelectLocation?: (locId: string) => void;
}

export function PickupPointsOverview({
  pickupPoints = [],
  selectedLocationId = "ALL",
  onSelectLocation,
}: PickupPointsOverviewProps) {
  const { isDarkMode, colors } = useTheme();

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  return (
    <div
      style={{
        backgroundColor: colors.card,
        borderRadius: "10px",
        border: `1px solid ${colors.border}`,
        padding: "clamp(16px, 2.5vw, 20px)",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
        }}
      >
        <div>
          <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
            Active Pickup Points ({pickupPoints.length})
          </div>
          <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
            Network hubs connected to Central Plant
          </div>
        </div>

        {selectedLocationId !== "ALL" && onSelectLocation && (
          <button
            onClick={() => onSelectLocation("ALL")}
            style={{
              background: "transparent",
              border: `1px solid ${colors.border}`,
              borderRadius: "6px",
              padding: "4px 8px",
              fontSize: "11px",
              fontWeight: 500,
              color: colors.textSecondary,
              cursor: "pointer",
            }}
          >
            Clear Location Filter
          </button>
        )}
      </div>

      {/* Grid of dynamically loaded pickup points */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 250px), 1fr))",
          gap: "12px",
        }}
      >
        {pickupPoints.map((pp) => {
          const isSelected = selectedLocationId === pp.id;

          return (
            <div
              key={pp.id}
              onClick={() => onSelectLocation && onSelectLocation(isSelected ? "ALL" : pp.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectLocation && onSelectLocation(isSelected ? "ALL" : pp.id);
                }
              }}
              style={{
                borderRadius: "8px",
                border: `1px solid ${isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                backgroundColor: isSelected
                  ? (isDarkMode ? "rgba(45, 212, 191, 0.08)" : colors.accentBg)
                  : colors.cardSubtle,
                padding: "12px 14px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                boxShadow: isSelected ? `0 0 0 1px ${isDarkMode ? "#2DD4BF" : colors.accent}` : "none",
                outline: "none",
              }}
              onMouseOver={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = colors.borderSubtle;
                }
              }}
              onMouseOut={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.borderColor = colors.border;
                }
              }}
            >
              {/* Location Name & Code */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted }}>
                    <Icons.Store size={15} />
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {pp.name}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    padding: "2px 6px",
                    borderRadius: "4px",
                    backgroundColor: colors.card,
                    border: `1px solid ${colors.border}`,
                    color: colors.textMuted,
                  }}
                >
                  {pp.code}
                </span>
              </div>

              {/* Stats Matrix: Today, Pending, Ready, Revenue */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px 12px",
                  fontSize: "12px",
                  marginTop: "8px",
                  paddingTop: "8px",
                  borderTop: `1px solid ${colors.border}`,
                }}
              >
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Today: </span>
                  <span style={{ fontWeight: 600, color: colors.textPrimary }}>{pp.todayOrders}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Pending: </span>
                  <span style={{ fontWeight: 600, color: colors.warning }}>{pp.pendingOrders}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Ready: </span>
                  <span style={{ fontWeight: 600, color: colors.success }}>{pp.readyForCollection}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Revenue: </span>
                  <span style={{ fontWeight: 600, color: colors.textPrimary }}>{formatRupees(pp.revenuePaise)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
