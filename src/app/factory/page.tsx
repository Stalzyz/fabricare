"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";
import { CameraBarcodeScanner } from "@/components/factory/CameraBarcodeScanner";

type Location = { id: string; code: string; name: string; locationType: string };

type Garment = {
  id: string;
  tagCode: string;
  garmentType: string;
  serviceKey: string;
  colour?: string | null;
  brand?: string | null;
  declaredDamage?: string | null;
  productionStage: "RECEIVED" | "IN_PROCESSING" | "QUALITY_CHECK" | "PACKED";
  reworkCount: number;
  lastQcNote?: string | null;
  order: {
    id: string;
    orderNumber: string;
    isExpress: boolean;
    customer: { name: string; mobile: string };
  };
};

type Metrics = {
  totalAtFactory: number;
  stages: Record<string, number>;
  reworkCount: number;
  reworkRate: string;
  dispatchStaging: {
    locationId: string;
    locationCode: string;
    locationName: string;
    readyGarments: number;
  }[];
};

const STAGES = [
  { key: "RECEIVED", label: "Arrived", next: "IN_PROCESSING", nextLabel: "Send to Wash / Processing" },
  { key: "IN_PROCESSING", label: "In Processing", next: "QUALITY_CHECK", nextLabel: "Send to QC Station" },
  { key: "QUALITY_CHECK", label: "QC Inspection", next: "PACKED", nextLabel: "Pass to Packing" },
  { key: "PACKED", label: "Ready to Dispatch", next: null, nextLabel: "" },
] as const;

const REWORK_REASONS = [
  { key: "STAIN_NOT_REMOVED", label: "Stain Not Removed" },
  { key: "WRINKLE_FINISH", label: "Wrinkles / Poor Press" },
  { key: "ODOR_PERSISTS", label: "Odor Persists" },
  { key: "LINT_HAIR", label: "Lint / Hair On Fabric" },
  { key: "BUTTON_DAMAGE", label: "Button / Trim Issue" },
  { key: "OTHER", label: "Other Rework" },
];

function playTone(freq: number, type: OscillatorType, duration: number) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {}
}

export default function FactoryPage() {
  const { isDarkMode, colors } = useTheme();
  const [factories, setFactories] = useState<Location[]>([]);
  const [factoryId, setFactoryId] = useState("");
  const [tab, setTab] = useState<"scan" | "overview" | "qc">("scan");
  const [targetStage, setTargetStage] = useState<"IN_PROCESSING" | "QUALITY_CHECK" | "PACKED">("IN_PROCESSING");
  const [scanInput, setScanInput] = useState("");
  const [scannedBatch, setScannedBatch] = useState<string[]>([]);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // QC modal state
  const [qcGarment, setQcGarment] = useState<Garment | null>(null);
  const [qcReason, setQcReason] = useState(REWORK_REASONS[0].key);
  const [qcNote, setQcNote] = useState("");
  const [activeGarmentDetail, setActiveGarmentDetail] = useState<any | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  // Load locations
  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => {
        const facs = (d.locations ?? []).filter((l: any) => l.locationType === "FACTORY");
        setFactories(facs);
        if (facs.length > 0) setFactoryId(facs[0].id);
      })
      .catch(() => {});
  }, []);

  // Refresh garments & metrics when factory or tab changes
  useEffect(() => {
    if (!factoryId) return;
    refreshData();
  }, [factoryId, tab, targetStage]);

  async function refreshData() {
    setLoading(true);
    try {
      const [stageRes, metRes] = await Promise.all([
        fetch(`/api/factory/stages?locationId=${factoryId}${tab === "qc" ? "&stage=QUALITY_CHECK" : ""}`),
        fetch(`/api/factory/metrics?locationId=${factoryId}`),
      ]);
      if (stageRes.ok) {
        const d = await stageRes.json();
        setGarments(d.garments ?? []);
      }
      if (metRes.ok) {
        const m = await metRes.json();
        setMetrics(m);
      }
    } catch {
      setStatusMsg({ text: "Could not load factory updates", error: true });
    } finally {
      setLoading(false);
    }
  }

  function lookupGarmentDetail(tag: string) {
    const clean = tag.trim().toUpperCase();
    const found = garments.find(
      (g) => g.tagCode?.toUpperCase() === clean || g.order?.orderNumber?.toUpperCase() === clean
    );
    if (found) {
      setActiveGarmentDetail(found);
      return;
    }

    const url = factoryId
      ? `/api/factory/stages?locationId=${factoryId}&q=${encodeURIComponent(clean)}`
      : `/api/factory/stages?q=${encodeURIComponent(clean)}`;

    fetch(url)
      .then((r) => r.json())
      .then((d) => {
        if (d.garments && d.garments.length > 0) {
          setActiveGarmentDetail(d.garments[0]);
        } else {
          fetch(`/api/track?q=${encodeURIComponent(clean)}`)
            .then((tr) => tr.json())
            .then((td) => {
              if (td.order) {
                const firstG = td.order.garments?.[0] || {};
                setActiveGarmentDetail({
                  id: firstG.id || td.order.id,
                  tagCode: firstG.tagCode || td.order.orderNumber,
                  garmentType: firstG.garmentType || "Batch Item",
                  serviceKey: firstG.serviceKey || "Standard",
                  productionStage: firstG.productionStage || td.order.status,
                  order: {
                    id: td.order.id,
                    orderNumber: td.order.orderNumber,
                    status: td.order.status,
                    isExpress: td.order.isExpress,
                    customer: td.order.customer,
                    garments: td.order.garments,
                  },
                });
              }
            })
            .catch(() => {});
        }
      })
      .catch(() => {});
  }

  function handleDirectScan(tag: string) {
    if (!tag) return;
    const clean = tag.trim().toUpperCase();
    lookupGarmentDetail(clean);
    if (scannedBatch.includes(clean)) {
      playTone(300, "sawtooth", 0.2);
      setStatusMsg({ text: `Tag ${clean} is already in the current batch`, error: true });
      return;
    }
    setScannedBatch((prev) => [clean, ...prev]);
    playTone(880, "sine", 0.1);
    setStatusMsg({ text: `Scanned & added ${clean} to batch`, error: false });
  }

  function handleQcScan(tag: string) {
    const found = garments.find((g) => g.tagCode.toUpperCase() === tag.toUpperCase());
    if (found) {
      setQcGarment(found);
      setStatusMsg({ text: `QC inspection loaded for ${found.tagCode} (${found.garmentType})`, error: false });
    } else {
      setStatusMsg({ text: `Tag ${tag} not found in factory queue`, error: true });
    }
  }

  function handleScanAdd(e: React.FormEvent) {
    e.preventDefault();
    const tag = scanInput.trim().toUpperCase();
    if (!tag) return;

    lookupGarmentDetail(tag);

    if (scannedBatch.includes(tag)) {
      playTone(300, "sawtooth", 0.2);
      setStatusMsg({ text: `Tag ${tag} is already in the current batch`, error: true });
      return;
    }

    setScannedBatch((prev) => [tag, ...prev]);
    setScanInput("");
    playTone(880, "sine", 0.1);
  }

  async function submitBatchScan() {
    if (scannedBatch.length === 0 || !factoryId) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/factory/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: factoryId,
          stage: targetStage,
          tagCodes: scannedBatch,
        }),
      });

      const d = await res.json();
      if (!res.ok || d.ok === false) {
        playTone(200, "square", 0.4);
        setStatusMsg({ text: d.error || "Batch transition failed", error: true });
      } else {
        playTone(1200, "triangle", 0.15);
        setStatusMsg({
          text: `Success: Updated ${d.updatedCount} garment(s) to ${targetStage}.`,
          error: false,
        });
        setScannedBatch([]);
        refreshData();
      }
    } catch {
      playTone(200, "square", 0.4);
      setStatusMsg({ text: "Network error during batch scan", error: true });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  }

  async function handleQc(action: "PASS" | "REWORK") {
    if (!qcGarment || !factoryId) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/factory/qc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: factoryId,
          garmentId: qcGarment.id,
          action,
          reworkReason: action === "REWORK" ? qcReason : undefined,
          notes: action === "REWORK" ? qcNote : undefined,
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setStatusMsg({ text: d.error || "QC action failed", error: true });
      } else {
        setStatusMsg({
          text: action === "PASS" ? `Garment ${qcGarment.tagCode} passed QC & queued for packing.` : `Garment ${qcGarment.tagCode} returned for rework.`,
          error: false,
        });
        setQcGarment(null);
        setQcNote("");
        refreshData();
      }
    } catch {
      setStatusMsg({ text: "QC processing network error", error: true });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell>
      {/* ─── Top Header Banner ─── */}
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
            Factory Production Floor & QC
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            Batch barcode transitions, rework control, and dispatch staging
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0, maxWidth: "100%", flexWrap: "wrap" }}>
          <span style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: "500", whiteSpace: "nowrap" }}>Active Plant:</span>
          <select
            value={factoryId}
            onChange={(e) => setFactoryId(e.target.value)}
            style={{
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "13px",
              fontFamily: "inherit",
              outline: "none",
              cursor: "pointer",
              minWidth: 0,
              maxWidth: "100%",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {factories.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── Tabs Navigation ─── */}
      <div
        style={{
          padding: "0 clamp(12px, 2.5vw, 32px)",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            gap: "8px",
            overflowX: "auto",
            whiteSpace: "nowrap",
            scrollbarWidth: "none",
          }}
        >
          {[
            { key: "scan", label: "Floor Barcode Scanner", icon: <Icons.Scan size={14} /> },
            { key: "overview", label: "Plant Command", icon: <Icons.Factory size={14} /> },
            { key: "qc", label: `QC Inspection (${metrics?.stages?.QUALITY_CHECK ?? 0})`, icon: <Icons.CheckCircle size={14} /> },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as any)}
              style={{
                padding: "12px 14px",
                background: "none",
                border: "none",
                borderBottom: tab === t.key ? `2px solid ${colors.accent}` : "2px solid transparent",
                color: tab === t.key ? colors.accent : colors.textSecondary,
                fontWeight: tab === t.key ? 600 : 500,
                fontSize: 13,
                cursor: "pointer",
                fontFamily: "inherit",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                minHeight: "44px",
                flexShrink: 0,
              }}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 0", flexWrap: "wrap" }}>
          <Link
            href="/factory/assembly"
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 500,
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              textDecoration: "none",
              border: `1px solid ${colors.border}`,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              minHeight: "34px",
            }}
          >
            <Icons.Layers size={13} />
            <span>Assembly</span>
          </Link>
          <Link
            href="/driver"
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 500,
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              textDecoration: "none",
              border: `1px solid ${colors.border}`,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              minHeight: "34px",
            }}
          >
            <Icons.Truck size={13} />
            <span>Delivery</span>
          </Link>
          <Link
            href="/admin/inventory"
            style={{
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 500,
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              textDecoration: "none",
              border: `1px solid ${colors.border}`,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              minHeight: "34px",
            }}
          >
            <Icons.Archive size={13} />
            <span>Inventory</span>
          </Link>
        </div>
      </div>

      {/* Toast Notification */}
      {statusMsg && (
        <div
          style={{
            margin: "16px clamp(12px, 2.5vw, 32px) 0",
            padding: "10px 16px",
            borderRadius: "8px",
            background: statusMsg.error ? colors.dangerLight : colors.successLight,
            color: statusMsg.error ? colors.danger : colors.success,
            border: `1px solid ${statusMsg.error ? colors.danger : colors.success}`,
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>{statusMsg.text}</span>
          <button
            onClick={() => setStatusMsg(null)}
            style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0 }}
          >
            <Icons.Close size={14} />
          </button>
        </div>
      )}

      {/* ─── Main Body ─── */}
      <div style={{ padding: "clamp(14px, 2vw, 24px) clamp(12px, 2.5vw, 32px)", maxWidth: "1300px", margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
        {/* Stage Metric Counters - Shown in Overview */}
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 24 }}>
            {STAGES.map((s) => {
              const count = metrics?.stages?.[s.key] ?? 0;
              return (
                <div
                  key={s.key}
                  style={{
                    backgroundColor: colors.card,
                    padding: 16,
                    borderRadius: 10,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <div style={{ fontSize: 11, color: colors.textMuted, textTransform: "uppercase", fontWeight: 600 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.textPrimary }}>
                    {count}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 1: SCAN STATION */}
        {tab === "scan" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 20 }}>
            {/* Left: Scanner input */}
            <div
              style={{
                backgroundColor: colors.card,
                padding: 24,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 0, marginBottom: 16 }}>
                Barcode / QR Batch Scanner
              </h2>

              <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: colors.textMuted, fontWeight: 500 }}>
                Target Stage for this batch:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 18 }}>
                {[
                  { key: "IN_PROCESSING", label: "1. To Wash" },
                  { key: "QUALITY_CHECK", label: "2. To Quality Check" },
                  { key: "PACKED", label: "3. Direct to Packed" },
                ].map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => setTargetStage(s.key as any)}
                    style={{
                      padding: "8px 4px",
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      textAlign: "center",
                      lineHeight: 1.25,
                      border: targetStage === s.key ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                      background: targetStage === s.key ? colors.accentBg : colors.cardSubtle,
                      color: targetStage === s.key ? colors.accent : colors.textSecondary,
                    }}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              <CameraBarcodeScanner
                onScan={handleDirectScan}
                placeholder="Scan barcode/QR code to add garment to batch"
                availableTags={garments.map((g) => ({ tagCode: g.tagCode, label: `${g.garmentType} • ${g.productionStage}` }))}
              />

              {/* Live Scanned Garment & Order Details Card */}
              {activeGarmentDetail && (
                <div
                  style={{
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.accent}`,
                    borderRadius: "8px",
                    padding: "12px 14px",
                    marginTop: "12px",
                    marginBottom: "14px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "14px", color: colors.accent }}>
                        {activeGarmentDetail.tagCode}
                      </span>
                      <span
                        style={{
                          fontSize: "10px",
                          fontWeight: 700,
                          padding: "2px 6px",
                          borderRadius: "4px",
                          backgroundColor: colors.accentBg,
                          color: colors.accent,
                        }}
                      >
                        {activeGarmentDetail.productionStage || "RECEIVED"}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary }}>
                        Order #{activeGarmentDetail.order?.orderNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveGarmentDetail(null)}
                        style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", padding: 2 }}
                        title="Dismiss"
                      >
                        <Icons.Close size={13} />
                      </button>
                    </div>
                  </div>

                  <div style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {activeGarmentDetail.garmentType} {activeGarmentDetail.colour ? `• ${activeGarmentDetail.colour}` : ""} {activeGarmentDetail.brand ? `(${activeGarmentDetail.brand})` : ""}
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: colors.textSecondary, flexWrap: "wrap", gap: 4 }}>
                    <span>Service: <strong>{activeGarmentDetail.serviceKey}</strong></span>
                    {activeGarmentDetail.order?.customer && (
                      <span>
                        Customer: <strong>{activeGarmentDetail.order.customer.name}</strong> ({activeGarmentDetail.order.customer.mobile})
                      </span>
                    )}
                  </div>

                  {activeGarmentDetail.declaredDamage && (
                    <div style={{ fontSize: "11px", color: colors.warning, marginTop: 2 }}>
                      Pre-existing condition: {activeGarmentDetail.declaredDamage}
                    </div>
                  )}

                  {/* Sister garments in this order */}
                  {activeGarmentDetail.order?.garments && activeGarmentDetail.order.garments.length > 0 && (
                    <div style={{ marginTop: "6px", paddingTop: "6px", borderTop: `1px dashed ${colors.border}` }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                        <span style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>
                          Order Items ({activeGarmentDetail.order.garments.length}):
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const sisterTags = activeGarmentDetail.order.garments
                              .map((g: any) => g.tagCode?.toUpperCase())
                              .filter(Boolean);
                            setScannedBatch((prev) => [...new Set([...sisterTags, ...prev])]);
                            setStatusMsg({ text: `Added all ${sisterTags.length} garments from order #${activeGarmentDetail.order.orderNumber} to batch`, error: false });
                          }}
                          style={{
                            fontSize: "11px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            border: `1px solid ${colors.accent}`,
                            background: colors.accentBg,
                            color: colors.accent,
                            cursor: "pointer",
                          }}
                        >
                          + Add All ({activeGarmentDetail.order.garments.length}) to Batch
                        </button>
                      </div>
                      <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                        {activeGarmentDetail.order.garments.map((sg: any) => (
                          <span
                            key={sg.id}
                            style={{
                              fontSize: "10.5px",
                              fontFamily: "monospace",
                              padding: "2px 6px",
                              borderRadius: "3px",
                              background: colors.card,
                              border: `1px solid ${colors.border}`,
                              color: colors.textPrimary,
                            }}
                          >
                            {sg.tagCode}: {sg.garmentType} ({sg.productionStage || "REC"})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, marginTop: activeGarmentDetail ? 0 : 12 }}>
                <span style={{ fontSize: 12, color: colors.textMuted }}>
                  Items in Current Batch: <strong>{scannedBatch.length}</strong>
                </span>
                {scannedBatch.length > 0 && (
                  <button
                    onClick={() => setScannedBatch([])}
                    style={{ background: "none", border: "none", color: colors.danger, cursor: "pointer", fontSize: 12 }}
                  >
                    Clear batch
                  </button>
                )}
              </div>

              <div
                style={{
                  maxHeight: 220,
                  overflowY: "auto",
                  border: `1px solid ${colors.border}`,
                  borderRadius: 8,
                  background: colors.cardSubtle,
                  padding: 8,
                  marginBottom: 16,
                }}
              >
                {scannedBatch.length === 0 ? (
                  <div style={{ textAlign: "center", color: colors.textMuted, padding: 24, fontSize: 12 }}>
                    No tags scanned yet. Point scanner or type tag code and hit Enter.
                  </div>
                ) : (
                  scannedBatch.map((tag, idx) => {
                    const g = garments.find((x) => x.tagCode?.toUpperCase() === tag.toUpperCase());
                    return (
                      <div
                        key={tag}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "6px 10px",
                          borderBottom: `1px solid ${colors.border}`,
                          fontSize: 12,
                        }}
                      >
                        <div>
                          <span style={{ fontFamily: "monospace", fontWeight: 600 }}>
                            {idx + 1}. {tag}
                          </span>
                          {g?.order?.orderNumber && (
                            <span style={{ fontSize: "11px", color: colors.textMuted, marginLeft: "8px" }}>
                              Order #{g.order.orderNumber} ({g.garmentType})
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => setScannedBatch(scannedBatch.filter((t) => t !== tag))}
                          style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer", padding: "4px" }}
                        >
                          <Icons.Close size={12} />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              <button
                disabled={scannedBatch.length === 0 || loading}
                onClick={submitBatchScan}
                style={{
                  width: "100%",
                  padding: 12,
                  borderRadius: 8,
                  border: "none",
                  background: scannedBatch.length === 0 ? colors.cardSubtle : colors.accent,
                  color: scannedBatch.length === 0 ? colors.textMuted : "#ffffff",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: scannedBatch.length === 0 ? "not-allowed" : "pointer",
                  fontFamily: "inherit",
                }}
              >
                {loading ? "Processing..." : `Commit Batch to ${targetStage} (${scannedBatch.length})`}
              </button>
            </div>

            {/* Right: Garments list at factory */}
            <div
              style={{
                backgroundColor: colors.card,
                padding: 24,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 0, marginBottom: 16 }}>
                Active Garments in Facility ({garments.length})
              </h2>

              <div style={{ maxHeight: 420, overflowY: "auto" }}>
                {garments.length === 0 ? (
                  <div style={{ textAlign: "center", color: colors.textMuted, padding: 48, fontSize: 13 }}>
                    No garments currently in this stage.
                  </div>
                ) : (
                  garments.map((g) => (
                    <div
                      key={g.id}
                      style={{
                        padding: "10px 12px",
                        borderBottom: `1px solid ${colors.border}`,
                        fontSize: 13,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontWeight: 600, fontFamily: "monospace", color: colors.accent }}>
                          {g.tagCode}
                        </span>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 6px",
                            borderRadius: 4,
                            backgroundColor: colors.cardSubtle,
                            color: colors.textSecondary,
                          }}
                        >
                          {g.productionStage}
                        </span>
                      </div>
                      <div style={{ color: colors.textSecondary, marginTop: 2 }}>
                        {g.garmentType} · {g.serviceKey} {g.colour && `(${g.colour})`} · Order {g.order.orderNumber}
                      </div>
                      {g.reworkCount > 0 && (
                        <div style={{ marginTop: 4, color: colors.danger, fontSize: 12, display: "flex", alignItems: "center", gap: 4 }}>
                          <Icons.AlertTriangle size={12} />
                          <span>Reworked {g.reworkCount}x: {g.lastQcNote}</span>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QC STATION */}
        {tab === "qc" && (
          <div>
            <CameraBarcodeScanner
              onScan={handleQcScan}
              placeholder="Scan garment tag to inspect and approve/rework"
              availableTags={garments.filter((g) => g.productionStage === "QUALITY_CHECK").map((g) => ({ tagCode: g.tagCode, label: `${g.garmentType} • ${g.order.orderNumber}` }))}
            />

            <div
              style={{
                backgroundColor: colors.card,
                padding: 24,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
              }}
            >
              <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 0, marginBottom: 16 }}>
                Garments Awaiting Quality Inspection
              </h2>

              {garments.filter((g) => g.productionStage === "QUALITY_CHECK").length === 0 ? (
                <div style={{ textAlign: "center", color: colors.textMuted, padding: 60 }}>
                  <div style={{ marginBottom: 8, color: colors.success }}>
                    <Icons.CheckCircle size={32} />
                  </div>
                  All caught up! No garments currently pending QC inspection.
                </div>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                  {garments
                    .filter((g) => g.productionStage === "QUALITY_CHECK")
                    .map((g) => (
                      <div
                        key={g.id}
                        style={{
                          backgroundColor: colors.cardSubtle,
                          padding: 16,
                          borderRadius: 8,
                          border: `1px solid ${colors.border}`,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ fontWeight: 700, fontFamily: "monospace", color: colors.accent, fontSize: 14 }}>
                              {g.tagCode}
                            </span>
                            {g.order.isExpress && (
                              <span style={{ background: colors.danger, color: "#fff", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                                EXPRESS
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 14, fontWeight: 600, marginTop: 6 }}>
                            {g.garmentType} — {g.serviceKey}
                          </div>
                          <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                            Order: {g.order.orderNumber} ({g.order.customer.name})
                          </div>
                          {g.colour && <div style={{ fontSize: 12, color: colors.textSecondary }}>Colour: {g.colour}</div>}
                          {g.declaredDamage && (
                            <div style={{ marginTop: 8, background: colors.warningLight, border: `1px solid ${colors.warning}`, color: colors.warning, padding: "6px 8px", borderRadius: 4, fontSize: 11 }}>
                              Known damage: {g.declaredDamage}
                            </div>
                          )}
                          {g.reworkCount > 0 && (
                            <div style={{ marginTop: 8, background: colors.dangerLight, border: `1px solid ${colors.danger}`, color: colors.danger, padding: "6px 8px", borderRadius: 4, fontSize: 11 }}>
                              Prior rework: {g.lastQcNote}
                            </div>
                          )}
                        </div>

                        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                          <button
                            onClick={() => {
                              setQcGarment(g);
                              handleQc("PASS");
                            }}
                            style={{
                              flex: 1,
                              padding: "8px",
                              background: colors.success,
                              color: "#fff",
                              border: "none",
                              borderRadius: 6,
                              fontWeight: 600,
                              cursor: "pointer",
                              fontSize: 12,
                              fontFamily: "inherit",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            <Icons.Check size={14} />
                            <span>Pass to Packing</span>
                          </button>
                          <button
                            onClick={() => setQcGarment(g)}
                            style={{
                              flex: 1,
                              padding: "8px",
                              background: colors.danger,
                              color: "#fff",
                              border: "none",
                              borderRadius: 6,
                              fontWeight: 600,
                              cursor: "pointer",
                              fontSize: 12,
                              fontFamily: "inherit",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 4,
                            }}
                          >
                            <Icons.Close size={14} />
                            <span>Rework</span>
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* QC Rework Modal */}
            {qcGarment && (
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
                <div role="dialog" aria-modal="true" aria-label="Flag Garment for Rework" style={{ background: colors.card, padding: 24, borderRadius: 8, maxWidth: 460, width: "100%", border: `1px solid ${colors.border}` }}>
                  <h3 style={{ marginTop: 0, fontSize: 16, fontWeight: 600, color: colors.danger }}>Flag Garment for Rework</h3>
                  <p style={{ fontSize: 13, color: colors.textSecondary }}>
                    Tag: <strong>{qcGarment.tagCode}</strong> ({qcGarment.garmentType})
                  </p>

                  <label style={{ display: "block", marginBottom: 6, fontSize: 12, color: colors.textMuted }}>Rework Reason:</label>
                  <select
                    value={qcReason}
                    onChange={(e) => setQcReason(e.target.value)}
                    style={{ width: "100%", padding: 10, background: colors.cardSubtle, color: colors.textPrimary, border: `1px solid ${colors.border}`, borderRadius: 6, marginBottom: 16, fontSize: 13, outline: "none" }}
                  >
                    {REWORK_REASONS.map((r) => (
                      <option key={r.key} value={r.key}>{r.label}</option>
                    ))}
                  </select>

                  <label style={{ display: "block", marginBottom: 6, fontSize: 12, color: colors.textMuted }}>Specific Notes for Wash/Iron Operator:</label>
                  <textarea
                    rows={3}
                    value={qcNote}
                    onChange={(e) => setQcNote(e.target.value)}
                    placeholder="e.g. Stain still visible near left pocket, re-treat and press"
                    style={{ width: "100%", padding: 10, background: colors.cardSubtle, color: colors.textPrimary, border: `1px solid ${colors.border}`, borderRadius: 6, marginBottom: 20, fontSize: 13, boxSizing: "border-box", outline: "none", resize: "vertical" }}
                  />

                  <div style={{ display: "flex", gap: 10 }}>
                    <button
                      onClick={() => setQcGarment(null)}
                      style={{ flex: 1, padding: 10, background: colors.cardSubtle, color: colors.textPrimary, border: `1px solid ${colors.border}`, borderRadius: 6, cursor: "pointer", fontSize: 13, fontWeight: 500 }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleQc("REWORK")}
                      style={{ flex: 1, padding: 10, background: colors.danger, color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 13 }}
                    >
                      Send Back to Wash
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: OVERVIEW & DISPATCH STAGING */}
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 20 }}>
            {/* Left: Dispatch Staging Groups */}
            <div style={{ background: colors.card, padding: 24, borderRadius: 10, border: `1px solid ${colors.border}` }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 0, marginBottom: 8 }}>Dispatch Readiness by Pickup Point</h2>
              <p style={{ fontSize: 12, color: colors.textMuted, marginBottom: 16 }}>
                Garments that have reached <strong>PACKED</strong> stage and are eligible for outbound dispatch manifests.
              </p>

              {metrics?.dispatchStaging?.length === 0 ? (
                <div style={{ textAlign: "center", color: colors.textMuted, padding: 32, fontSize: 13 }}>No garments currently packed for dispatch.</div>
              ) : (
                metrics?.dispatchStaging?.map((d) => (
                  <div
                    key={d.locationId}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "12px 14px",
                      background: colors.cardSubtle,
                      borderRadius: 6,
                      border: `1px solid ${colors.border}`,
                      marginBottom: 8,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{d.locationName}</div>
                      <div style={{ fontSize: 11, color: colors.textMuted }}>Code: {d.locationCode}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 18, fontWeight: 700, color: colors.success }}>{d.readyGarments}</div>
                      <div style={{ fontSize: 10, color: colors.textMuted }}>Garments Packed</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Right: Quality & Throughput Stats */}
            <div style={{ background: colors.card, padding: 24, borderRadius: 10, border: `1px solid ${colors.border}` }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, marginTop: 0, marginBottom: 16 }}>Factory Quality & Operations Health</h2>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: 14, marginBottom: 20 }}>
                <div style={{ background: colors.cardSubtle, padding: 14, borderRadius: 6, border: `1px solid ${colors.border}` }}>
                  <div style={{ fontSize: 11, color: colors.textMuted, textTransform: "uppercase" }}>TOTAL AT FACILITY</div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4 }}>{metrics?.totalAtFactory ?? 0}</div>
                </div>
                <div style={{ background: colors.cardSubtle, padding: 14, borderRadius: 6, border: `1px solid ${colors.border}` }}>
                  <div style={{ fontSize: 11, color: colors.textMuted, textTransform: "uppercase" }}>REWORK RATE</div>
                  <div style={{ fontSize: 22, fontWeight: 700, marginTop: 4, color: colors.danger }}>{metrics?.reworkRate ?? "0%"}</div>
                </div>
              </div>

              <div style={{ background: colors.cardSubtle, padding: 16, borderRadius: 6, border: `1px solid ${colors.border}` }}>
                <h4 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 600 }}>Stage Breakdown</h4>
                {STAGES.map((s) => {
                  const count = metrics?.stages?.[s.key] ?? 0;
                  const total = metrics?.totalAtFactory || 1;
                  const pct = Math.round((count / total) * 100);
                  return (
                    <div key={s.key} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span>{s.label}</span>
                        <span>{count} ({pct}%)</span>
                      </div>
                      <div style={{ width: "100%", height: 6, background: colors.border, borderRadius: 3, overflow: "hidden" }}>
                        <div style={{ width: `${pct}%`, height: "100%", background: s.key === "PACKED" ? colors.success : s.key === "QUALITY_CHECK" ? colors.warning : colors.accent }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
