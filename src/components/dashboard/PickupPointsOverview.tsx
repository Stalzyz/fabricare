"use client";

import React from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { CleanCard } from "@/components/ui/CleanCard";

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
    <CleanCard
      title={`Active Pickup Points (${pickupPoints.length})`}
      subtitle="Network hubs connected to Central Plant"
      action={
        selectedLocationId !== "ALL" && onSelectLocation ? (
          <button
            type="button"
            onClick={() => onSelectLocation("ALL")}
            style={{
              background: colors.cardSubtle,
              border: "none",
              borderRadius: "6px",
              padding: "5px 10px",
              minHeight: "32px",
              fontSize: "11px",
              fontWeight: 600,
              color: colors.textSecondary,
              cursor: "pointer",
            }}
          >
            Clear Filter
          </button>
        ) : undefined
      }
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 230px), 1fr))",
          gap: "10px",
        }}
      >
        {pickupPoints.map((pp) => {
          const isSelected = selectedLocationId === pp.id;

          return (
            <button
              key={pp.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectLocation && onSelectLocation(isSelected ? "ALL" : pp.id)}
              style={{
                borderRadius: "6px",
                border: isSelected ? `1px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "1px solid transparent",
                backgroundColor: isSelected ? colors.accentBg : colors.cardSubtle,
                padding: "12px 14px",
                cursor: "pointer",
                transition: "background-color 0.15s ease, border-color 0.15s ease",
                textAlign: "left",
                width: "100%",
                minWidth: 0,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", marginBottom: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                  <span style={{ color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted, display: "flex" }}>
                    <Icons.Store size={14} />
                  </span>
                  <span
                    style={{
                      fontSize: "13px",
                      fontWeight: 600,
                      color: colors.textPrimary,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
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
                    color: colors.textMuted,
                    flexShrink: 0,
                  }}
                >
                  {pp.code}
                </span>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "6px 12px",
                  fontSize: "12px",
                  paddingTop: "8px",
                  borderTop: `1px solid ${colors.border}`,
                }}
              >
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Today </span>
                  <span style={{ fontWeight: 600, color: colors.textPrimary, fontVariantNumeric: "tabular-nums" }}>{pp.todayOrders}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Pending </span>
                  <span style={{ fontWeight: 600, color: colors.warning, fontVariantNumeric: "tabular-nums" }}>{pp.pendingOrders}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Ready </span>
                  <span style={{ fontWeight: 600, color: colors.success, fontVariantNumeric: "tabular-nums" }}>{pp.readyForCollection}</span>
                </div>
                <div>
                  <span style={{ color: colors.textMuted, fontSize: "11px" }}>Rev </span>
                  <span style={{ fontWeight: 600, color: colors.textPrimary, fontVariantNumeric: "tabular-nums" }}>{formatRupees(pp.revenuePaise)}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </CleanCard>
  );
}
