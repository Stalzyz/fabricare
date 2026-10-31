"use client";

import React from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  changeText?: string;
  isPositive?: boolean;
  icon: React.ReactNode;
  isActive?: boolean;
  onClick?: () => void;
}

export function KpiCard({
  title,
  value,
  subtitle,
  changeText,
  isPositive = true,
  icon,
  isActive = false,
  onClick,
}: KpiCardProps) {
  const { isDarkMode, colors } = useTheme();

  return (
    <div
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      style={{
        backgroundColor: colors.card,
        borderRadius: "10px",
        border: `1px solid ${isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
        padding: "clamp(14px, 2vw, 18px)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        cursor: onClick ? "pointer" : "default",
        transition: "all 0.15s ease",
        boxShadow: isActive
          ? `0 0 0 1px ${isDarkMode ? "#2DD4BF" : colors.accent}`
          : "0 1px 2px rgba(0, 0, 0, 0.03)",
        position: "relative",
        outline: "none",
        minHeight: "104px",
      }}
      onMouseOver={(e) => {
        if (onClick && !isActive) {
          e.currentTarget.style.borderColor = colors.borderSubtle;
          e.currentTarget.style.transform = "translateY(-1px)";
        }
      }}
      onMouseOut={(e) => {
        if (onClick && !isActive) {
          e.currentTarget.style.borderColor = colors.border;
          e.currentTarget.style.transform = "translateY(0)";
        }
      }}
    >
      {/* Top row: Title and Icon */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
        <span
          style={{
            fontSize: "13px",
            fontWeight: 500,
            color: colors.textSecondary,
            letterSpacing: "-0.01em",
          }}
        >
          {title}
        </span>
        <div
          style={{
            width: "32px",
            height: "32px",
            borderRadius: "7px",
            backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.1)" : colors.accentBg,
            color: isDarkMode ? "#2DD4BF" : colors.accent,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>

      {/* Bottom: Big Value and Trend/Subtitle */}
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
        <div
          style={{
            fontSize: "clamp(22px, 3vw, 26px)",
            fontWeight: 700,
            color: colors.textPrimary,
            letterSpacing: "-0.03em",
            lineHeight: 1,
          }}
        >
          {value}
        </div>

        {changeText && (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "3px",
              fontSize: "12px",
              fontWeight: 500,
              color: isPositive ? colors.success : colors.textMuted,
            }}
          >
            {isPositive ? <Icons.ArrowUpRight size={13} /> : null}
            <span>{changeText}</span>
          </div>
        )}

        {subtitle && !changeText && (
          <span style={{ fontSize: "12px", color: colors.textMuted }}>
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
