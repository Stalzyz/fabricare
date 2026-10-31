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

const lightColors: ThemeColors = {
  bg: "#F7F8F7",
  card: "#FFFFFF",
  cardSubtle: "#F0F2F0",
  cardHover: "#F4F6F4",
  border: "#EAECE9",
  borderSubtle: "#E0E3DE",
  textPrimary: "#111827",
  textSecondary: "#525866",
  textMuted: "#8A909E",
  accent: "#173D32", // Forest green primary accent
  accentBg: "#EBF2EE", // Subtle forest green tint
  accentHover: "#0F2921",
  tagBg: "#F0F2F0",
  danger: "#DC2626",
  dangerLight: "#FEF2F2",
  success: "#15803D",
  successLight: "#F0FDF4",
  warning: "#D97706",
  warningLight: "#FFFBEB",
};

const darkColors: ThemeColors = {
  bg: "#0B100E",
  card: "#121A17",
  cardSubtle: "#18221E",
  cardHover: "#1E2B26",
  border: "#202F29",
  borderSubtle: "#2A3D35",
  textPrimary: "#F3F5F4",
  textSecondary: "#9AA49F",
  textMuted: "#6B7771",
  accent: "#2DD4BF",
  accentBg: "rgba(45, 212, 191, 0.12)",
  accentHover: "#5EEAD4",
  tagBg: "#18221E",
  danger: "#EF4444",
  dangerLight: "rgba(239, 68, 68, 0.15)",
  success: "#34D399",
  successLight: "rgba(52, 211, 153, 0.15)",
  warning: "#F59E0B",
  warningLight: "rgba(245, 158, 11, 0.15)",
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
  brandAccent: "#173D32",
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [customAccent, setCustomAccent] = useState<string>("#173D32");
  const [customPrimary, setCustomPrimary] = useState<string>("#173D32");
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

      // Also try fetching from config API
      fetch("/api/admin/config")
        .then((r) => r.json())
        .then((data) => {
          const cfg = data?.config;
          if (cfg?.accentColor) {
            setCustomAccent(cfg.accentColor);
            try {
              localStorage.setItem("fabricare_brand_accent", cfg.accentColor);
              document.documentElement.style.setProperty("--brand-accent", cfg.accentColor);
            } catch {}
          }
          if (cfg?.primaryColor) {
            setCustomPrimary(cfg.primaryColor);
            try {
              localStorage.setItem("fabricare_brand_primary", cfg.primaryColor);
              document.documentElement.style.setProperty("--brand-primary", cfg.primaryColor);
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
    if (accent) {
      setCustomAccent(accent);
      try {
        localStorage.setItem("fabricare_brand_accent", accent);
        document.documentElement.style.setProperty("--brand-accent", accent);
      } catch {}
    }
    if (primary) {
      setCustomPrimary(primary);
      try {
        localStorage.setItem("fabricare_brand_primary", primary);
        document.documentElement.style.setProperty("--brand-primary", primary);
      } catch {}
    }
  };

  const isDarkMode = theme === "dark";
  const baseColors = isDarkMode ? darkColors : lightColors;

  // Dynamically inject custom accent into ThemeColors
  const activeAccent = isDarkMode ? (customAccent ? customAccent : "#2DD4BF") : (customAccent ? customAccent : "#173D32");

  const colors: ThemeColors = {
    ...baseColors,
    accent: activeAccent,
    accentHover: activeAccent,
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
        brandAccent: activeAccent,
      }}
    >
      <div
        style={{
          minHeight: "100vh",
          backgroundColor: colors.bg,
          color: colors.textPrimary,
          fontFamily: "'Inter', 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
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

