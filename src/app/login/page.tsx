"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isDarkMode, toggleTheme, colors } = useTheme();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        setIsLoading(false);
        return;
      }

      const role = data.user?.roleKey;
      const defaultHome =
        role === "SUPER_ADMIN" || role === "ADMIN"
          ? "/admin"
          : role === "FACTORY" || role === "PLANT_OPERATOR"
          ? "/factory"
          : role === "DRIVER" || role === "LOGISTICS"
          ? "/driver"
          : "/pickup-point";
      const nextUrl = searchParams.get("next") || defaultHome;
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: colors.bg,
        color: colors.textPrimary,
        fontFamily: "'Poppins', sans-serif",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "24px",
        position: "relative",
      }}
    >
      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          backgroundColor: colors.card,
          color: colors.textSecondary,
          border: `1px solid ${colors.border}`,
          borderRadius: "6px",
          padding: "8px 12px",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          cursor: "pointer",
          fontSize: "12px",
          fontWeight: 500,
        }}
      >
        {isDarkMode ? <Icons.Sun size={16} /> : <Icons.Moon size={16} />}
        <span>{isDarkMode ? "Light" : "Dark"}</span>
      </button>

      <div
        style={{
          width: "100%",
          maxWidth: "400px",
          backgroundColor: colors.card,
          border: `1px solid ${colors.border}`,
          borderRadius: "8px",
          padding: "32px",
        }}
      >
        <div style={{ marginBottom: "24px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "8px",
            }}
          >
            <div
              style={{
                width: "32px",
                height: "32px",
                borderRadius: "6px",
                backgroundColor: colors.accent,
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icons.Shield size={18} />
            </div>
            <span
              style={{
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: colors.textPrimary,
              }}
            >
              Fabricare
            </span>
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: "20px",
              fontWeight: 600,
              color: colors.textPrimary,
            }}
          >
            Sign in to your account
          </h1>
          <p
            style={{
              margin: "4px 0 0",
              fontSize: "13px",
              color: colors.textSecondary,
            }}
          >
            Enter your email and password to access operations.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: "16px",
              padding: "10px 12px",
              borderRadius: "6px",
              backgroundColor: isDarkMode ? "rgba(239, 68, 68, 0.12)" : "rgba(239, 68, 68, 0.08)",
              border: `1px solid ${colors.danger}`,
              color: colors.danger,
              fontSize: "13px",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <Icons.AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label
              htmlFor="email"
              style={{
                display: "block",
                fontSize: "12px",
                fontWeight: 600,
                color: colors.textSecondary,
                marginBottom: "6px",
              }}
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@fc.com"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.bg,
                color: colors.textPrimary,
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div>
            <label
              htmlFor="password"
              style={{
                display: "block",
                fontSize: "12px",
                fontWeight: 600,
                color: colors.textSecondary,
                marginBottom: "6px",
              }}
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.bg,
                color: colors.textPrimary,
                fontSize: "14px",
                outline: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              marginTop: "4px",
              width: "100%",
              padding: "10px 16px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              fontSize: "14px",
              fontWeight: 600,
              cursor: isLoading ? "not-allowed" : "pointer",
              opacity: isLoading ? 0.7 : 1,
            }}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
