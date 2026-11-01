"use client";

import React, { ReactNode } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";

export interface CleanCardProps {
  /** Optional heading displayed at the top of the card */
  title?: ReactNode;
  /** Optional muted supporting subtitle below the heading */
  subtitle?: ReactNode;
  /** Optional status pill or count badge next to the title */
  badge?: ReactNode;
  /** Optional right-aligned header control (e.g., segmented filter, link, button) */
  action?: ReactNode;
  /** Card body content */
  children: ReactNode;
  /** Use subtle tonal surface (`colors.cardSubtle`) instead of primary card */
  subtle?: boolean;
  /** Omit outer 1px border to rely purely on tonal surface contrast */
  bordered?: boolean;
  /** Omit default inner padding (useful when wrapping full-bleed tables) */
  noPadding?: boolean;
  /** Optional CSS class */
  className?: string;
  /** Optional HTML id */
  id?: string;
  /** Optional style overrides */
  style?: React.CSSProperties;
}

/**
 * Minimalist flat surface container enforcing Fabricare's virtual hierarchy:
 * - Zero gradients, zero drop-shadows
 * - Crisp 8px radius, hairline border or tonal surface separation
 * - Universal light/dark theme compliance via useTheme()
 */
export function CleanCard({
  title,
  subtitle,
  badge,
  action,
  children,
  subtle = false,
  bordered = true,
  noPadding = false,
  className,
  id,
  style,
}: CleanCardProps) {
  const { colors } = useTheme();
  const hasHeader = Boolean(title || subtitle || badge || action);

  return (
    <section
      id={id}
      className={className}
      style={{
        backgroundColor: subtle ? colors.cardSubtle : colors.card,
        borderRadius: "8px",
        border: bordered ? `1px solid ${colors.border}` : "none",
        padding: noPadding ? 0 : "clamp(14px, 2vw, 18px)",
        minWidth: 0,
        ...style,
      }}
    >
      {hasHeader && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            padding: noPadding ? "clamp(14px, 2vw, 18px)" : 0,
            borderBottom: noPadding ? `1px solid ${colors.border}` : "none",
            marginBottom: noPadding ? 0 : "14px",
          }}
        >
          <div style={{ minWidth: 0 }}>
            {(title || badge) && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                {title && (
                  <h2
                    style={{
                      margin: 0,
                      fontSize: "14px",
                      fontWeight: 600,
                      color: colors.textPrimary,
                      letterSpacing: "-0.01em",
                      lineHeight: 1.3,
                    }}
                  >
                    {title}
                  </h2>
                )}
                {badge}
              </div>
            )}
            {subtitle && (
              <div
                style={{
                  fontSize: "12px",
                  color: colors.textSecondary,
                  marginTop: "2px",
                  lineHeight: 1.4,
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
          {action && <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
