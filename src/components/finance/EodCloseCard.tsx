"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface EodCloseCardProps {
  locationId: string;
}

interface DrawerData {
  hasActiveSession: boolean;
  activeSession: {
    id: string;
    openedAt: string;
    openingFloatPaise: number;
  } | null;
  liveTally?: {
    collectedCashPaise: number;
    expectedInDrawerPaise: number;
    digitalBreakdown: { method: string; totalPaise: number }[];
  };
}

export function EodCloseCard({ locationId }: EodCloseCardProps) {
  const { colors } = useTheme();
  const [data, setData] = useState<DrawerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [openingFloatRupees, setOpeningFloatRupees] = useState("1000");
  const [actualCashRupees, setActualCashRupees] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  const loadDrawer = async () => {
    if (!locationId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/finance/cash-drawer?locationId=${locationId}`);
      if (res.ok) {
        const d: DrawerData = await res.json();
        setData(d);
        setActualCashRupees("");
      }
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrawer();
  }, [locationId]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      const floatPaise = Math.round(Number(openingFloatRupees || 0) * 100);
      const res = await fetch("/api/finance/cash-drawer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locationId, openingFloatPaise: floatPaise }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMessage({ text: d.error || "Failed to open shift", error: true });
      } else {
        setMessage({ text: "Shift opened.", error: false });
        await loadDrawer();
      }
    } catch {
      setMessage({ text: "Network error", error: true });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.activeSession) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const actualPaise = Math.round(Number(actualCashRupees || 0) * 100);
      const res = await fetch("/api/finance/cash-drawer", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: data.activeSession.id,
          actualCashPaise: actualPaise,
          notes,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMessage({ text: d.error || "Failed to close shift", error: true });
      } else {
        setMessage({ text: "EOD shift closed successfully.", error: false });
        setNotes("");
        await loadDrawer();
      }
    } catch {
      setMessage({ text: "Network error", error: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (!locationId) return null;

  const expectedPaise = data?.liveTally?.expectedInDrawerPaise ?? 0;
  const actualPaise = Math.round(Number(actualCashRupees || 0) * 100);
  const variancePaise = actualPaise - expectedPaise;

  return (
    <div
      style={{
        backgroundColor: colors.card,
        border: `1px solid ${colors.border}`,
        borderRadius: "8px",
        padding: "20px",
        fontFamily: "'Poppins', sans-serif",
        color: colors.textPrimary,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Icons.POS size={18} />
          <h3 style={{ margin: 0, fontSize: "15px", fontWeight: 700 }}>EOD Shift Consolidation</h3>
        </div>
        {data?.hasActiveSession && (
          <span style={{ fontSize: "11px", fontWeight: 600, color: colors.accent }}>
            SHIFT OPEN
          </span>
        )}
      </div>

      {message && (
        <div
          style={{
            marginBottom: "12px",
            padding: "8px 10px",
            borderRadius: "6px",
            fontSize: "12px",
            border: `1px solid ${message.error ? colors.danger : colors.accent}`,
            color: message.error ? colors.danger : colors.accent,
          }}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <div style={{ fontSize: "13px", color: colors.textSecondary }}>Loading shift drawer...</div>
      ) : !data?.hasActiveSession ? (
        <form onSubmit={handleOpenShift} style={{ display: "flex", gap: "10px", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ flex: 1, minWidth: "160px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
              Opening Float (INR)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              required
              value={openingFloatRupees}
              onChange={(e) => setOpeningFloatRupees(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 10px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.bg,
                color: colors.textPrimary,
                fontSize: "13px",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "9px 16px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {submitting ? "Opening..." : "Open Shift"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleCloseShift} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "10px" }}>
            <div style={{ padding: "10px", borderRadius: "6px", backgroundColor: colors.bg, border: `1px solid ${colors.border}` }}>
              <div style={{ fontSize: "11px", color: colors.textSecondary }}>Opening Float</div>
              <div style={{ fontSize: "15px", fontWeight: 700 }}>
                ₹{((data.activeSession?.openingFloatPaise ?? 0) / 100).toFixed(2)}
              </div>
            </div>
            <div style={{ padding: "10px", borderRadius: "6px", backgroundColor: colors.bg, border: `1px solid ${colors.border}` }}>
              <div style={{ fontSize: "11px", color: colors.textSecondary }}>Cash Collected</div>
              <div style={{ fontSize: "15px", fontWeight: 700 }}>
                ₹{((data.liveTally?.collectedCashPaise ?? 0) / 100).toFixed(2)}
              </div>
            </div>
            <div style={{ padding: "10px", borderRadius: "6px", backgroundColor: colors.bg, border: `1px solid ${colors.border}` }}>
              <div style={{ fontSize: "11px", color: colors.textSecondary }}>Expected in Drawer</div>
              <div style={{ fontSize: "15px", fontWeight: 700 }}>
                {actualCashRupees.trim() ? `₹${(expectedPaise / 100).toFixed(2)}` : "Enter count to reveal"}
              </div>
            </div>
          </div>

          {(data.liveTally?.digitalBreakdown?.length ?? 0) > 0 && (
            <div style={{ fontSize: "12px", color: colors.textSecondary }}>
              Digital:{" "}
              {data.liveTally?.digitalBreakdown
                .map((d) => `${d.method} ₹${(d.totalPaise / 100).toFixed(2)}`)
                .join(" | ")}
            </div>
          )}

          <div style={{ display: "flex", gap: "12px", alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: "160px" }}>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                Actual Cash Counted (INR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={actualCashRupees}
                onChange={(e) => setActualCashRupees(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.bg,
                  color: colors.textPrimary,
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>

            {actualCashRupees.trim() && (
              <div style={{ padding: "8px 12px", borderRadius: "6px", border: `1px solid ${variancePaise === 0 ? colors.accent : colors.danger}`, color: variancePaise === 0 ? colors.accent : colors.danger, fontSize: "12px", fontWeight: 600 }}>
                {variancePaise === 0
                  ? "Matched (₹0)"
                  : `Variance: ${variancePaise > 0 ? "+" : ""}₹${(variancePaise / 100).toFixed(2)}`}
              </div>
            )}
          </div>

          {variancePaise !== 0 && (
            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                Variance Note (Required)
              </label>
              <input
                type="text"
                required
                placeholder="Reason for cash difference..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.bg,
                  color: colors.textPrimary,
                  fontSize: "13px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              alignSelf: "flex-start",
              padding: "9px 18px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {submitting ? "Closing..." : "Close Shift (EOD)"}
          </button>
        </form>
      )}
    </div>
  );
}
