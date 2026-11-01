"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type ThemeMode = "light" | "dark";

export interface ThemeColors {
  bg: string;
  card: string;
  cardSubtle: string;
  cardHover: string;
  border: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentBg: string;
  accentHover: string;
  tagBg: string;
  danger: string;
  dangerLight: string;
  success: string;
  successLight: string;
  warning: string;
  warningLight: string;
}

function hexToRgba(hex: string, alpha: number): string {
  if (!hex) return `rgba(217, 119, 6, ${alpha})`;
  let clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    clean = clean.split("").map((c) => c + c).join("");
  }
  if (clean.length !== 6) return `rgba(217, 119, 6, ${alpha})`;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const lightColors: ThemeColors = {
  bg: "#F7F8F7",
  card: "#FFFFFF",
  cardSubtle: "#F2F4F3",
  cardHover: "#E6EAE8",
  border: "#E5E7EB",
  borderSubtle: "#D1D5DB",
  textPrimary: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#64748B",
  accent: "#173D32",
  accentBg: "rgba(23, 61, 50, 0.09)",
  accentHover: "#0E2820",
  tagBg: "#F2F4F3",
  danger: "#DC2626",
  dangerLight: "#FEF2F2",
  success: "#15803D",
  successLight: "#F0FDF4",
  warning: "#B45309",
  warningLight: "#FFFBEB",
};

const darkColors: ThemeColors = {
  bg: "#0B0F17",
  card: "#111827",
  cardSubtle: "#1A2234",
  cardHover: "#243047",
  border: "#1F2937",
  borderSubtle: "#334155",
  textPrimary: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#94A3B8",
  accent: "#F59E0B",
  accentBg: "rgba(245, 158, 11, 0.14)",
  accentHover: "#FBBF24",
  tagBg: "#1A2234",
  danger: "#F87171",
  dangerLight: "rgba(239, 68, 68, 0.14)",
  success: "#4ADE80",
  successLight: "rgba(34, 197, 94, 0.14)",
  warning: "#FBBF24",
  warningLight: "rgba(245, 158, 11, 0.14)",
};

interface ThemeContextValue {
  theme: ThemeMode;
  isDarkMode: boolean;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  colors: ThemeColors;
  setBrandColors: (accent: string, primary?: string) => void;
  brandAccent: string;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  isDarkMode: false,
  toggleTheme: () => {},
  setTheme: () => {},
  colors: lightColors,
  setBrandColors: () => {},
  brandAccent: "#D97706",
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [customAccent, setCustomAccent] = useState<string>("");
  const [customPrimary, setCustomPrimary] = useState<string>("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem("fabricare_theme") as ThemeMode | null;
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
        document.documentElement.setAttribute("data-theme", saved);
        document.documentElement.style.colorScheme = saved;
      } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setThemeState("dark");
        document.documentElement.setAttribute("data-theme", "dark");
        document.documentElement.style.colorScheme = "dark";
      }

      // Load saved brand colors
      const savedAccent = localStorage.getItem("fabricare_brand_accent");
      const savedPrimary = localStorage.getItem("fabricare_brand_primary");
      if (savedAccent) {
        setCustomAccent(savedAccent);
        document.documentElement.style.setProperty("--brand-accent", savedAccent);
      }
      if (savedPrimary) {
        setCustomPrimary(savedPrimary);
        document.documentElement.style.setProperty("--brand-primary", savedPrimary);
      }

      // Also sync from master config API
      fetch("/api/admin/config")
        .then((r) => r.json())
        .then((data) => {
          const cfg = data?.config;
          const chosen = cfg?.primaryColor || cfg?.accentColor;
          if (chosen) {
            setCustomPrimary(chosen);
            setCustomAccent(chosen);
            try {
              localStorage.setItem("fabricare_brand_primary", chosen);
              localStorage.setItem("fabricare_brand_accent", chosen);
              document.documentElement.style.setProperty("--brand-primary", chosen);
              document.documentElement.style.setProperty("--brand-accent", chosen);
            } catch {}
          }
        })
        .catch(() => {});
    } catch {}
  }, []);

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem("fabricare_theme", mode);
      document.documentElement.setAttribute("data-theme", mode);
      document.documentElement.style.colorScheme = mode;
    } catch {}
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const setBrandColors = (accent: string, primary?: string) => {
    const chosen = primary || accent;
    if (chosen) {
      setCustomPrimary(chosen);
      setCustomAccent(chosen);
      try {
        localStorage.setItem("fabricare_brand_primary", chosen);
        localStorage.setItem("fabricare_brand_accent", chosen);
        document.documentElement.style.setProperty("--brand-primary", chosen);
        document.documentElement.style.setProperty("--brand-accent", chosen);
      } catch {}
    }
  };

  const isDarkMode = theme === "dark";
  const baseColors = isDarkMode ? darkColors : lightColors;

  // Active brand color from master settings / localStorage
  const activeBrand = customPrimary || customAccent || (isDarkMode ? "#F59E0B" : "#D97706");
  const activeAccentBg = hexToRgba(activeBrand, isDarkMode ? 0.2 : 0.12);

  const colors: ThemeColors = {
    ...baseColors,
    accent: activeBrand,
    accentBg: activeAccentBg,
    accentHover: activeBrand,
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDarkMode,
        toggleTheme,
        setTheme,
        colors,
        setBrandColors,
        brandAccent: activeBrand,
      }}
    >
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: colors.bg,
          color: colors.textPrimary,
          fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
          transition: "background-color 0.2s ease, color 0.2s ease",
        }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  return context;
}
