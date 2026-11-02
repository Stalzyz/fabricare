"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

type Manifest = {
  id: string;
  number: string;
  type: "COLLECTION" | "DISPATCH";
  status: "CREATED" | "PACKED" | "IN_TRANSIT" | "RECEIVED" | "CLOSED" | "DISCREPANCY";
  fromLocationId: string;
  toLocationId: string;
  expectedCount: number;
  sentCount: number;
  receivedCount: number;
  fromLocation?: { code: string; name: string; address?: string; phones?: string[] } | null;
  toLocation?: { code: string; name: string; address?: string; phones?: string[] } | null;
  driver?: { id: string; name: string; phone?: string } | null;
  vehicle?: { id: string; plate: string; kind?: string } | null;
  packedAt?: string | null;
  departedAt?: string | null;
  items?: { id: string; garment: { id: string; tagCode: string; garmentType: string } }[];
};

export default function DriverPage() {
  const { isDarkMode, colors } = useTheme();
  const [manifests, setManifests] = useState<Manifest[]>([]);
  const [filter, setFilter] = useState<"active" | "intransit" | "history">("active");
  const [loading, setLoading] = useState(false);
  const [selectedManifest, setSelectedManifest] = useState<Manifest | null>(null);
  const [modalMode, setModalMode] = useState<"transit" | "details" | "receiverOtp" | null>(null);

  // Custody handover state
  const [proofMethod, setProofMethod] = useState<"OTP" | "SIGNATURE">("OTP");
  const [senderOtp, setSenderOtp] = useState("");
  const [receiverOtpDisplay, setReceiverOtpDisplay] = useState<{ [manifestId: string]: string }>({});
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Digital signature canvas
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSignature, setHasSignature] = useState(false);

  useEffect(() => {
    loadManifests();
  }, []);

  async function loadManifests() {
    setLoading(true);
    try {
      const res = await fetch("/api/manifests");
      if (res.ok) {
        const d = await res.json();
        setManifests(d.manifests ?? []);
      }
    } catch {
      setMsg({ text: "Could not fetch manifests", error: true });
    } finally {
      setLoading(false);
    }
  }

  async function viewManifestDetails(m: Manifest) {
    setSelectedManifest(m);
    setModalMode("details");
    try {
      const res = await fetch(`/api/manifests/${m.id}`);
      if (res.ok) {
        const d = await res.json();
        setSelectedManifest(d.manifest);
      }
    } catch {}
  }

  function startDrawing(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    setIsDrawing(true);
    setHasSignature(true);
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  }

  function draw(e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.strokeStyle = colors.textPrimary;
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  function stopDrawing() {
    setIsDrawing(false);
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  }

  async function submitDepartTransit() {
    if (!selectedManifest) return;
    setLoading(true);
    setMsg(null);

    let signatureData: string | undefined = undefined;
    if (proofMethod === "SIGNATURE") {
      if (!hasSignature || !canvasRef.current) {
        setMsg({ text: "Please draw sender's signature first", error: true });
        setLoading(false);
        return;
      }
      signatureData = canvasRef.current.toDataURL("image/png");
    } else {
      if (senderOtp.trim().length !== 6) {
        setMsg({ text: "Enter 6-digit sender OTP", error: true });
        setLoading(false);
        return;
      }
    }

    try {
      const res = await fetch(`/api/manifests/${selectedManifest.id}/depart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          otp: proofMethod === "OTP" ? senderOtp.trim() : undefined,
          signature: signatureData,
          proofMethod,
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setMsg({ text: d.error || "Handover failed", error: true });
      } else {
        setMsg({ text: `Custody handover recorded! Manifest ${selectedManifest.number} is now in transit.`, error: false });
        if (d.receiverOtp) {
          setReceiverOtpDisplay((prev) => ({ ...prev, [selectedManifest.id]: d.receiverOtp }));
        }
        setModalMode(null);
        setSelectedManifest(null);
        setSenderOtp("");
        clearSignature();
        loadManifests();
      }
    } catch {
      setMsg({ text: "Network error during custody handover", error: true });
    } finally {
      setLoading(false);
    }
  }

  const filteredManifests = manifests.filter((m) => {
    if (filter === "active") return m.status === "PACKED";
    if (filter === "intransit") return m.status === "IN_TRANSIT";
    return m.status === "RECEIVED" || m.status === "CLOSED" || m.status === "DISCREPANCY";
  });

  return (
    <AppShell>
      {/* ─── Header Banner ─── */}
      <div
        style={{
          padding: "16px clamp(16px, 2.5vw, 32px)",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "17px", fontWeight: "600", letterSpacing: "-0.2px" }}>
            Logistics Fleet & Driver Route
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            Van collection manifests, custody OTP verifications & cross-branch transfers
          </p>
        </div>

        <button
          onClick={loadManifests}
          style={{
            padding: "8px 14px",
            background: colors.cardSubtle,
            color: colors.textPrimary,
            border: `1px solid ${colors.border}`,
            borderRadius: 6,
            fontSize: 13,
            cursor: "pointer",
            fontFamily: "inherit",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Icons.Refresh size={14} />
          <span>{loading ? "Syncing..." : "Refresh"}</span>
        </button>
      </div>

      {/* Tabs */}
      <div
        style={{
          padding: "0 clamp(14px, 3vw, 24px)",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          gap: "8px",
          overflowX: "auto",
          whiteSpace: "nowrap",
        }}
      >
        {[
          { key: "active", label: `Ready to Pickup (${manifests.filter((m) => m.status === "PACKED").length})`, icon: <Icons.Package size={14} /> },
          { key: "intransit", label: `In Transit (${manifests.filter((m) => m.status === "IN_TRANSIT").length})`, icon: <Icons.Truck size={14} /> },
          { key: "history", label: "Delivery History", icon: <Icons.Check size={14} /> },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key as any)}
            style={{
              padding: "12px 14px",
              background: "none",
              border: "none",
              borderBottom: filter === t.key ? `2px solid ${colors.accent}` : "2px solid transparent",
              color: filter === t.key ? colors.accent : colors.textSecondary,
              fontWeight: filter === t.key ? 600 : 500,
              fontSize: 13,
              cursor: "pointer",
              fontFamily: "inherit",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              minHeight: "44px",
            }}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {/* Toast Notification */}
      {msg && (
        <div
          style={{
            margin: "12px clamp(14px, 3vw, 24px) 0",
            padding: "10px 14px",
            borderRadius: 6,
            background: msg.error ? colors.dangerLight : colors.successLight,
            color: msg.error ? colors.danger : colors.success,
            border: `1px solid ${msg.error ? colors.danger : colors.success}`,
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{msg.text}</span>
          <button onClick={() => setMsg(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0 }}>
            <Icons.Close size={14} />
          </button>
        </div>
      )}

      {/* Main Container */}
      <div style={{ padding: "16px clamp(14px, 3vw, 24px)", maxWidth: "840px", margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
        {filteredManifests.length === 0 ? (
          <div style={{ textAlign: "center", color: colors.textMuted, padding: "60px 20px" }}>
            <div style={{ marginBottom: 12, color: colors.textMuted }}>
              <Icons.Package size={36} />
            </div>
            No manifests in this queue.
          </div>
        ) : (
          filteredManifests.map((m) => {
            const isCollection = m.type === "COLLECTION";
            const receiverOtp = receiverOtpDisplay[m.id];
            return (
              <div
                key={m.id}
                style={{
                  background: colors.card,
                  borderRadius: 10,
                  border: `1px solid ${colors.border}`,
                  padding: "clamp(14px, 3vw, 20px)",
                  marginBottom: 16,
                  boxSizing: "border-box",
                }}
              >
                {/* Card Header */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        backgroundColor: isCollection ? colors.accentBg : colors.warningLight,
                        color: isCollection ? colors.accent : colors.warning,
                      }}
                    >
                      {m.type}
                    </span>
                    <strong style={{ fontSize: 16, fontFamily: "monospace" }}>{m.number}</strong>
                  </div>

                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      padding: "2px 8px",
                      borderRadius: 4,
                      background: colors.cardSubtle,
                      color: colors.textSecondary,
                    }}
                  >
                    {m.status}
                  </span>
                </div>

                {/* Route Info */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
                  <div style={{ flex: "1 1 140px", minWidth: 0, padding: "10px 12px", background: colors.cardSubtle, borderRadius: 6, border: `1px solid ${colors.border}` }}>
                    <div style={{ fontSize: 11, color: colors.textMuted }}>ORIGIN / SENDER</div>
                    <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.fromLocation?.name ?? "Origin"}</div>
                    <div style={{ fontSize: 11, color: colors.textMuted }}>Code: {m.fromLocation?.code}</div>
                  </div>

                  <div style={{ color: colors.accent, display: "flex", alignSelf: "center", padding: "4px" }}>
                    <Icons.ArrowRight size={16} />
                  </div>

                  <div style={{ flex: "1 1 140px", minWidth: 0, padding: "10px 12px", background: colors.cardSubtle, borderRadius: 6, border: `1px solid ${colors.border}` }}>
                    <div style={{ fontSize: 11, color: colors.textMuted }}>DESTINATION / RECEIVER</div>
                    <div style={{ fontWeight: 600, fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.toLocation?.name ?? "Dest"}</div>
                    <div style={{ fontSize: 11, color: colors.textMuted }}>Code: {m.toLocation?.code}</div>
                  </div>
                </div>

                {/* Details Footer */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: `1px solid ${colors.border}`, flexWrap: "wrap", gap: 8 }}>
                  <div style={{ fontSize: 13, color: colors.textSecondary }}>
                    Garments: <strong>{m.sentCount || m.expectedCount}</strong> items
                    {m.vehicle?.plate && <span style={{ marginLeft: 8 }}>· Van: {m.vehicle.plate}</span>}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button
                      onClick={() => viewManifestDetails(m)}
                      style={{
                        padding: "6px 12px",
                        background: colors.cardSubtle,
                        border: `1px solid ${colors.border}`,
                        color: colors.textPrimary,
                        borderRadius: 6,
                        fontSize: 12,
                        cursor: "pointer",
                        fontWeight: 500,
                      }}
                    >
                      Inspect Items
                    </button>

                    {m.status === "PACKED" && (
                      <button
                        onClick={() => {
                          setSelectedManifest(m);
                          setModalMode("transit");
                          setProofMethod("OTP");
                        }}
                        style={{
                          padding: "6px 14px",
                          background: colors.accent,
                          border: "none",
                          color: "#ffffff",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span>Take Custody</span>
                        <Icons.ArrowRight size={12} />
                      </button>
                    )}

                    {m.status === "IN_TRANSIT" && receiverOtp && (
                      <div
                        style={{
                          background: colors.warningLight,
                          border: `1px solid ${colors.warning}`,
                          color: colors.warning,
                          padding: "4px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        Delivery OTP: {receiverOtp}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* CUSTODY HANDOVER MODAL */}
        {modalMode === "transit" && selectedManifest && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
              zIndex: 999,
            }}
          >
            <div style={{ background: colors.card, padding: 24, borderRadius: 10, maxWidth: 480, width: "100%", maxHeight: "90vh", overflowY: "auto", border: `1px solid ${colors.border}`, boxSizing: "border-box" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Verify Custody Handover</h3>
                <button onClick={() => setModalMode(null)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}>
                  <Icons.Close size={16} />
                </button>
              </div>

              <p style={{ fontSize: 13, color: colors.textSecondary, marginBottom: 16 }}>
                Manifest <strong>{selectedManifest.number}</strong> ({selectedManifest.sentCount || selectedManifest.expectedCount} garments) from {selectedManifest.fromLocation?.name}
              </p>

              {/* Method Switcher */}
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                <button
                  onClick={() => setProofMethod("OTP")}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: proofMethod === "OTP" ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                    background: proofMethod === "OTP" ? colors.accentBg : colors.cardSubtle,
                    color: proofMethod === "OTP" ? colors.accent : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Icons.Lock size={14} />
                  <span>Sender OTP Code</span>
                </button>
                <button
                  onClick={() => setProofMethod("SIGNATURE")}
                  style={{
                    flex: 1,
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: proofMethod === "SIGNATURE" ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                    background: proofMethod === "SIGNATURE" ? colors.accentBg : colors.cardSubtle,
                    color: proofMethod === "SIGNATURE" ? colors.accent : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Icons.Edit size={14} />
                  <span>Sender Signature</span>
                </button>
              </div>

              {proofMethod === "OTP" ? (
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
                    Enter 6-digit OTP displayed on the sender&apos;s packing screen:
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={senderOtp}
                    onChange={(e) => setSenderOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    style={{
                      width: "100%",
                      padding: 12,
                      fontSize: 24,
                      letterSpacing: 8,
                      textAlign: "center",
                      borderRadius: 6,
                      border: `1px solid ${colors.border}`,
                      background: colors.cardSubtle,
                      color: colors.textPrimary,
                      fontWeight: 700,
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                </div>
              ) : (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
                    <span>Store representative signature:</span>
                    <button onClick={clearSignature} style={{ background: "none", border: "none", color: colors.danger, cursor: "pointer", fontSize: 11 }}>
                      Clear
                    </button>
                  </div>
                  <canvas
                    ref={canvasRef}
                    width={430}
                    height={160}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={draw}
                    onTouchEnd={stopDrawing}
                    style={{
                      background: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: 6,
                      touchAction: "none",
                      display: "block",
                      width: "100%",
                    }}
                  />
                </div>
              )}

              <div style={{ display: "flex", gap: 10 }}>
                <button
                  onClick={() => setModalMode(null)}
                  style={{ flex: 1, padding: 10, background: colors.cardSubtle, color: colors.textPrimary, border: `1px solid ${colors.border}`, borderRadius: 6, cursor: "pointer", fontSize: 13 }}
                >
                  Cancel
                </button>
                <button
                  disabled={loading}
                  onClick={submitDepartTransit}
                  style={{ flex: 1, padding: 10, background: colors.accent, color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 13 }}
                >
                  {loading ? "Verifying..." : "Confirm Handover"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MANIFEST DETAILS MODAL */}
        {modalMode === "details" && selectedManifest && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 20,
              zIndex: 999,
            }}
          >
            <div style={{ background: colors.card, padding: 24, borderRadius: 10, maxWidth: 540, width: "100%", maxHeight: "80vh", overflowY: "auto", border: `1px solid ${colors.border}`, boxSizing: "border-box" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Manifest #{selectedManifest.number}</h3>
                  <div style={{ fontSize: 12, color: colors.textMuted }}>
                    {selectedManifest.type} · Status: {selectedManifest.status}
                  </div>
                </div>
                <button onClick={() => setModalMode(null)} style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}>
                  <Icons.Close size={16} />
                </button>
              </div>

              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                Garment Items ({selectedManifest.items?.length ?? 0}):
              </div>

              <div style={{ border: `1px solid ${colors.border}`, borderRadius: 6, overflow: "hidden", marginBottom: 20 }}>
                {(selectedManifest.items ?? []).map((it, idx) => (
                  <div
                    key={it.id}
                    style={{
                      padding: "8px 12px",
                      borderBottom: `1px solid ${colors.border}`,
                      fontSize: 12,
                      display: "flex",
                      justifyContent: "space-between",
                      background: idx % 2 === 0 ? colors.card : colors.cardSubtle,
                    }}
                  >
                    <strong style={{ fontFamily: "monospace", color: colors.accent }}>{it.garment.tagCode}</strong>
                    <span>{it.garment.garmentType}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setModalMode(null)}
                style={{ width: "100%", padding: 10, background: colors.cardSubtle, color: colors.textPrimary, border: `1px solid ${colors.border}`, borderRadius: 6, cursor: "pointer", fontSize: 13 }}
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
