"use client";

import React, { useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { CleanCard } from "@/components/ui/CleanCard";

interface TrendDay {
  date: string;
  label: string;
  orders: number;
  revenuePaise: number;
}

interface AnalyticsSectionProps {
  trendDays: TrendDay[];
  statusMap: Record<string, number>;
  totalOrders: number;
  dateRange: string;
  onDateRangeChange: (range: string) => void;
}

export function AnalyticsSection({
  trendDays = [],
  statusMap = {},
  totalOrders = 0,
  dateRange,
  onDateRangeChange,
}: AnalyticsSectionProps) {
  const { isDarkMode, colors } = useTheme();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  // Status breakdown calculations
  const stageGroups = [
    { key: "READY", label: "Ready for Pickup", count: statusMap["READY_AT_PICKUP"] || 0, color: colors.success },
    {
      key: "PROCESSING",
      label: "In Processing",
      count:
        (statusMap["AT_FACTORY"] || 0) +
        (statusMap["IN_PROCESSING"] || 0) +
        (statusMap["QUALITY_CHECK"] || 0) +
        (statusMap["PACKED"] || 0),
      color: isDarkMode ? "#2DD4BF" : colors.accent,
    },
    {
      key: "TRANSIT",
      label: "In Transit",
      count: (statusMap["IN_COLLECTION_MANIFEST"] || 0) + (statusMap["IN_DISPATCH_MANIFEST"] || 0),
      color: colors.warning,
    },
    { key: "STORE_INTAKE", label: "Store Intake", count: statusMap["RECEIVED_AT_PICKUP"] || 0, color: "#6366F1" },
    { key: "COLLECTED", label: "Completed", count: statusMap["COLLECTED"] || 0, color: colors.textMuted },
  ];

  const safeTotal = totalOrders || 1;
  const maxRevenue = Math.max(...trendDays.map((d) => d.revenuePaise), 100000);

  const chartWidth = 560;
  const chartHeight = 160;
  const paddingX = 24;
  const paddingY = 22;

  const points = trendDays.map((d, idx) => {
    const x = paddingX + (idx / Math.max(1, trendDays.length - 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (d.revenuePaise / maxRevenue) * (chartHeight - paddingY * 2);
    return { x, y, ...d };
  });

  const pathD =
    points.length > 0
      ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ")
      : "";

  const areaD =
    points.length > 0
      ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
      : "";

  const dateFilterAction = (
    <div
      role="group"
      aria-label="Date range filter"
      style={{
        display: "flex",
        alignItems: "center",
        backgroundColor: colors.cardSubtle,
        borderRadius: "6px",
        padding: "2px",
        gap: "2px",
      }}
    >
      {[
        { id: "today", label: "Today" },
        { id: "7d", label: "7D" },
        { id: "30d", label: "30D" },
        { id: "all", label: "All" },
      ].map((btn) => {
        const active = dateRange === btn.id;
        return (
          <button
            key={btn.id}
            type="button"
            aria-pressed={active}
            onClick={() => onDateRangeChange(btn.id)}
            style={{
              background: active ? colors.card : "transparent",
              color: active ? colors.textPrimary : colors.textMuted,
              border: "none",
              borderRadius: "4px",
              padding: "5px 9px",
              minHeight: "28px",
              fontSize: "11px",
              fontWeight: active ? 600 : 500,
              cursor: "pointer",
              transition: "background-color 0.15s ease, color 0.15s ease",
            }}
          >
            {btn.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))",
        gap: "14px",
      }}
    >
      {/* ─── 1. ORDERS & REVENUE TREND CHART ─── */}
      <CleanCard
        title="Orders & Revenue Velocity"
        subtitle="Daily intake volume and settled receipts"
        action={dateFilterAction}
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}
      >
        <div style={{ position: "relative", width: "100%", height: "172px" }}>
          <svg
            role="img"
            aria-label="Daily orders and revenue trend chart"
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            style={{ width: "100%", height: "100%", overflow: "visible", display: "block" }}
            preserveAspectRatio="none"
          >
            {[0.25, 0.5, 0.75].map((pct, i) => {
              const y = chartHeight - paddingY - pct * (chartHeight - paddingY * 2);
              return (
                <line
                  key={i}
                  x1={paddingX}
                  x2={chartWidth - paddingX}
                  y1={y}
                  y2={y}
                  stroke={colors.border}
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              );
            })}

            {areaD && (
              <path
                d={areaD}
                fill={isDarkMode ? "rgba(45, 212, 191, 0.07)" : "rgba(23, 61, 50, 0.05)"}
              />
            )}

            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke={isDarkMode ? "#2DD4BF" : colors.accent}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {points.map((p, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 4.5 : 3}
                    fill={colors.card}
                    stroke={isDarkMode ? "#2DD4BF" : colors.accent}
                    strokeWidth="1.75"
                  />
                  <rect
                    x={p.x - 18}
                    y={0}
                    width={36}
                    height={chartHeight}
                    fill="transparent"
                    style={{ cursor: "pointer" }}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                </g>
              );
            })}
          </svg>

          {hoveredIdx !== null && points[hoveredIdx] && (
            <div
              style={{
                position: "absolute",
                left: `${(points[hoveredIdx].x / chartWidth) * 100}%`,
                top: `${(points[hoveredIdx].y / chartHeight) * 100}%`,
                transform: "translate(-50%, -125%)",
                backgroundColor: colors.card,
                color: colors.textPrimary,
                border: `1px solid ${colors.border}`,
                padding: "6px 10px",
                borderRadius: "6px",
                fontSize: "11px",
                lineHeight: 1.35,
                pointerEvents: "none",
                whiteSpace: "nowrap",
                zIndex: 20,
              }}
            >
              <div style={{ fontWeight: 600 }}>{points[hoveredIdx].label}</div>
              <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                {points[hoveredIdx].orders} orders • {formatRupees(points[hoveredIdx].revenuePaise)}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "6px",
            fontSize: "11px",
            color: colors.textMuted,
            padding: "0 6px",
          }}
        >
          {trendDays.length > 0 && (
            <>
              <span>{trendDays[0].label}</span>
              <span>{trendDays[Math.floor(trendDays.length / 2)]?.label}</span>
              <span>{trendDays[trendDays.length - 1].label}</span>
            </>
          )}
        </div>
      </CleanCard>

      {/* ─── 2. ORDER STATUS DISTRIBUTION ─── */}
      <CleanCard
        title="Operational Pipeline Distribution"
        subtitle="Current stage allocation across active network tickets"
        style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}
      >
        <div style={{ margin: "6px 0 16px 0" }}>
          <div
            style={{
              height: "8px",
              width: "100%",
              borderRadius: "4px",
              backgroundColor: colors.cardSubtle,
              overflow: "hidden",
              display: "flex",
              gap: "2px",
            }}
          >
            {stageGroups.map((g, idx) => {
              const widthPct = (g.count / safeTotal) * 100;
              if (widthPct === 0) return null;
              return (
                <div
                  key={idx}
                  title={`${g.label}: ${g.count} (${widthPct.toFixed(1)}%)`}
                  style={{
                    width: `${widthPct}%`,
                    height: "100%",
                    backgroundColor: g.color,
                    transition: "width 0.25s ease",
                  }}
                />
              );
            })}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {stageGroups.map((g, idx) => {
            const pct = Math.round((g.count / safeTotal) * 100);
            return (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: "12.5px",
                  padding: "4px 0",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "2px",
                      backgroundColor: g.color,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: colors.textSecondary, fontWeight: 500 }}>{g.label}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontWeight: 600, color: colors.textPrimary, fontVariantNumeric: "tabular-nums" }}>{g.count}</span>
                  <span style={{ color: colors.textMuted, fontSize: "11px", minWidth: "32px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CleanCard>
    </div>
  );
}
