"use client";

import React, { useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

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

  // Chart coordinate calculations
  const maxRevenue = Math.max(...trendDays.map((d) => d.revenuePaise), 100000);
  const maxOrders = Math.max(...trendDays.map((d) => d.orders), 5);

  const chartWidth = 560;
  const chartHeight = 160;
  const paddingX = 30;
  const paddingY = 24;

  const points = trendDays.map((d, idx) => {
    const x = paddingX + (idx / Math.max(1, trendDays.length - 1)) * (chartWidth - paddingX * 2);
    const y = chartHeight - paddingY - (d.revenuePaise / maxRevenue) * (chartHeight - paddingY * 2);
    return { x, y, ...d };
  });

  const pathD = points.length > 0
    ? `M ${points[0].x} ${points[0].y} ` + points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ")
    : "";

  const areaD = points.length > 0
    ? `${pathD} L ${points[points.length - 1].x} ${chartHeight - paddingY} L ${points[0].x} ${chartHeight - paddingY} Z`
    : "";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
        gap: "16px",
      }}
    >
      {/* ─── 1. ORDERS & REVENUE TREND CHART ─── */}
      <div
        style={{
          backgroundColor: colors.card,
          borderRadius: "10px",
          border: `1px solid ${colors.border}`,
          padding: "clamp(16px, 2.5vw, 20px)",
          boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
              Orders & Revenue Velocity
            </div>
            <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
              Daily intake volume and settled receipts
            </div>
          </div>

          {/* Date range filter buttons */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: colors.cardSubtle,
              border: `1px solid ${colors.border}`,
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
            ].map((btn) => (
              <button
                key={btn.id}
                onClick={() => onDateRangeChange(btn.id)}
                style={{
                  background: dateRange === btn.id ? colors.card : "transparent",
                  color: dateRange === btn.id ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
                  border: "none",
                  borderRadius: "4px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  boxShadow: dateRange === btn.id ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        {/* SVG Compact Chart */}
        <div style={{ position: "relative", width: "100%", height: "180px" }}>
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            style={{ width: "100%", height: "100%", overflow: "visible" }}
            preserveAspectRatio="none"
          >
            {/* Subtle horizontal grid lines */}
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

            {/* Area Fill */}
            {areaD && (
              <path
                d={areaD}
                fill={isDarkMode ? "rgba(45, 212, 191, 0.08)" : "rgba(23, 61, 50, 0.06)"}
              />
            )}

            {/* Stroke Trendline */}
            {pathD && (
              <path
                d={pathD}
                fill="none"
                stroke={isDarkMode ? "#2DD4BF" : colors.accent}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data points and hover hot zones */}
            {points.map((p, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <g key={idx}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? 5 : 3.5}
                    fill={colors.card}
                    stroke={isDarkMode ? "#2DD4BF" : colors.accent}
                    strokeWidth="2"
                    style={{ transition: "all 0.15s ease" }}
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

          {/* Interactive Tooltip */}
          {hoveredIdx !== null && points[hoveredIdx] && (
            <div
              style={{
                position: "absolute",
                left: `${(points[hoveredIdx].x / chartWidth) * 100}%`,
                top: `${(points[hoveredIdx].y / chartHeight) * 100}%`,
                transform: "translate(-50%, -125%)",
                backgroundColor: isDarkMode ? "#1A2521" : "#0F172A",
                color: "#FFFFFF",
                padding: "6px 10px",
                borderRadius: "6px",
                fontSize: "11px",
                lineHeight: "1.3",
                pointerEvents: "none",
                whiteSpace: "nowrap",
                zIndex: 20,
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
              }}
            >
              <div style={{ fontWeight: 600 }}>{points[hoveredIdx].label}</div>
              <div style={{ color: "#94A3B8", marginTop: "2px" }}>
                {points[hoveredIdx].orders} orders • {formatRupees(points[hoveredIdx].revenuePaise)}
              </div>
            </div>
          )}
        </div>

        {/* X Axis Labels */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: "6px",
            fontSize: "11px",
            color: colors.textMuted,
            padding: "0 10px",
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
      </div>

      {/* ─── 2. ORDER STATUS DISTRIBUTION ─── */}
      <div
        style={{
          backgroundColor: colors.card,
          borderRadius: "10px",
          border: `1px solid ${colors.border}`,
          padding: "clamp(16px, 2.5vw, 20px)",
          boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
            Operational Pipeline Distribution
          </div>
          <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
            Current stage allocation across active network tickets
          </div>
        </div>

        {/* Progress Bar Segmented Ribbon */}
        <div style={{ margin: "20px 0 16px 0" }}>
          <div
            style={{
              height: "12px",
              width: "100%",
              borderRadius: "6px",
              backgroundColor: colors.cardSubtle,
              overflow: "hidden",
              display: "flex",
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
                    transition: "width 0.3s ease",
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Segmented breakdown list with counts and percentages */}
        <div style={{ display: "flex", flexDirection: "column", gap: "9px" }}>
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
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      backgroundColor: g.color,
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ color: colors.textSecondary, fontWeight: 500 }}>{g.label}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontWeight: 600, color: colors.textPrimary }}>{g.count}</span>
                  <span style={{ color: colors.textMuted, fontSize: "11px", minWidth: "30px", textAlign: "right" }}>
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
