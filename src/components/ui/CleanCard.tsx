// CleanCard – a minimal reusable card component following Fabricare UI rules.
// All cards use the universal theme via useTheme() and avoid gradients or heavy shadows.

"use client";

import React, { ReactNode } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";

interface CleanCardProps {
  /** Optional title displayed at the top of the card */
  title?: ReactNode;
  /** Optional action element (e.g., a link) displayed next to the title */
  action?: ReactNode;
  /** Card content */
  children: ReactNode;
  /** Optional additional class names */
  className?: string;
}

export function CleanCard({ title, action, children, className }: CleanCardProps) {
  const { colors } = useTheme();

  return (
    <div
      className={className}
      style={{
        backgroundColor: colors.card,
        borderRadius: "8px",
        border: `1px solid ${colors.border}`,
        padding: "clamp(16px, 2.5vw, 20px)",
        // Minimal elevation – no heavy shadow, just a subtle inset for depth.
        // Using a 0.5px shadow keeps the UI flat while still separating from the background.
        boxShadow: "0 0.5px 1px rgba(0,0,0,0.03)",
      }}
    >
      {(title || action) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
          }}
        >
          <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary, letterSpacing: "-0.01em" }}>{title}</div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

