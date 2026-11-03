"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";
import { CameraBarcodeScanner } from "@/components/factory/CameraBarcodeScanner";
import { getGarmentImageInfo } from "@/lib/factory/images";

type Location = { id: string; code: string; name: string; locationType: string };

type Garment = {
  id: string;
  tagCode: string;
  garmentType: string;
  serviceKey: string;
  colour?: string | null;
  brand?: string | null;
  originLocationId?: string | null;
  custodyState?: string | null;
  custodyLocationId?: string | null;
  custodyManifestId?: string | null;
  declaredDamage?: string | null;
  productionStage: "RECEIVED" | "IN_PROCESSING" | "QUALITY_CHECK" | "PACKED";
  reworkCount: number;
  lastQcNote?: string | null;
  stainPhotoUrl?: string | null;
  photos?: Array<{ id?: string; url: string; createdAt?: string }>;
  order: {
    id: string;
    orderNumber: string;
    isExpress: boolean;
    originLocationId?: string | null;
    customer: { name: string; mobile: string };
    garments?: any[];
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
  const [tab, setTab] = useState<"scan" | "inbound" | "overview" | "qc">("scan");
  const [targetStage, setTargetStage] = useState<"IN_PROCESSING" | "QUALITY_CHECK" | "PACKED">("IN_PROCESSING");
  const [scanInput, setScanInput] = useState("");
  const [scannedBatch, setScannedBatch] = useState<string[]>([]);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [inboundOrders, setInboundOrders] = useState<any[]>([]);
  const [inboundStats, setInboundStats] = useState<{ totalOrders: number; totalGarments: number; expressOrders: number } | null>(null);
  const [inboundSearch, setInboundSearch] = useState("");
  const [receivingOrderId, setReceivingOrderId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // QC modal state
  const [qcGarment, setQcGarment] = useState<Garment | null>(null);
  const [qcReason, setQcReason] = useState(REWORK_REASONS[0].key);
  const [qcNote, setQcNote] = useState("");
  const [activeGarmentDetail, setActiveGarmentDetail] = useState<any | null>(null);
  const [allLocations, setAllLocations] = useState<any[]>([]);
  const [qcView, setQcView] = useState<"pending" | "packed">("pending");
  const [creatingManifestLoc, setCreatingManifestLoc] = useState<string | null>(null);

  // Garment-Wise Fulfillment Controls
  const [scanMode, setScanMode] = useState<"individual" | "batch">("individual");
  const [autoAdvanceOnScan, setAutoAdvanceOnScan] = useState(true);
  const [activeGarmentFilter, setActiveGarmentFilter] = useState<"ALL" | "RECEIVED" | "IN_PROCESSING" | "QUALITY_CHECK" | "PACKED">("ALL");
  const [activeGarmentSearch, setActiveGarmentSearch] = useState("");
  const [advancingGarmentId, setAdvancingGarmentId] = useState<string | null>(null);

  async function handleAdvanceGarment(garmentId: string, stage?: "RECEIVED" | "IN_PROCESSING" | "QUALITY_CHECK" | "PACKED") {
    if (!factoryId) return;
    setAdvancingGarmentId(garmentId);
    try {
      const res = await fetch("/api/factory/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "advance_garment",
          garmentId,
          targetStage: stage,
          locationId: factoryId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to advance garment stage");

      playTone(600, "sine", 0.15);

      if (data.orderCompletion?.isCompleted) {
        setStatusMsg({
          text: `Order #${data.orderCompletion.orderNumber} is 100% finished! Moved to delivery staging and notice emailed to ${data.orderCompletion.storeName} (${data.orderCompletion.storeEmail}).`,
          error: false,
        });
      } else {
        setStatusMsg({
          text: `Garment ${data.garment?.tagCode} moved to ${data.targetStage}`,
          error: false,
        });
      }

      await refreshData();
      if (activeGarmentDetail?.id === garmentId) {
        setActiveGarmentDetail((prev: any) => (prev ? { ...prev, productionStage: data.targetStage } : null));
      }
    } catch (err: any) {
      playTone(250, "sawtooth", 0.3);
      setStatusMsg({ text: err.message || "Failed to update garment stage", error: true });
    } finally {
      setAdvancingGarmentId(null);
    }
  }

  const inputRef = useRef<HTMLInputElement>(null);
  const stagePhotoInputRef = useRef<HTMLInputElement>(null);

  // Garment Image Inspection & Upload Modal State
  const [inspectGarment, setInspectGarment] = useState<{
    id: string;
    tagCode: string;
    garmentType: string;
    serviceKey: string;
    productionStage?: string | null;
    colour?: string | null;
    brand?: string | null;
    declaredDamage?: string | null;
    lastQcNote?: string | null;
    orderNumber?: string | null;
    customerName?: string | null;
    customerMobile?: string | null;
    originStore?: string | null;
    photos?: Array<{ id?: string; url: string }>;
    stainPhotoUrl?: string | null;
  } | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [uploadingStagePhoto, setUploadingStagePhoto] = useState(false);

  async function handleStagePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !inspectGarment) return;

    setUploadingStagePhoto(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const upRes = await fetch("/api/upload", { method: "POST", body: fd });
      const upData = await upRes.json();
      if (!upRes.ok) throw new Error(upData.error || "Upload failed");

      const attachRes = await fetch("/api/factory/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "attach_photo",
          garmentId: inspectGarment.id,
          photoUrl: upData.url,
          locationId: factoryId,
        }),
      });
      const attachData = await attachRes.json();
      if (!attachRes.ok) throw new Error(attachData.error || "Failed to attach photo");

      const newPhoto = { id: attachData.photo?.id, url: upData.url };
      const updatedPhotos = [newPhoto, ...(inspectGarment.photos || [])];
      setInspectGarment((prev) => (prev ? { ...prev, photos: updatedPhotos } : null));
      setActivePhotoIndex(0);

      refreshData();
      setStatusMsg({ text: `Photo captured and attached to ${inspectGarment.tagCode}`, error: false });
    } catch (err: any) {
      setStatusMsg({ text: err.message || "Failed to upload photo", error: true });
    } finally {
      setUploadingStagePhoto(false);
      if (stagePhotoInputRef.current) stagePhotoInputRef.current.value = "";
    }
  }

  // Load locations
  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => {
        const facs = (d.locations ?? []).filter((l: any) => l.locationType === "FACTORY");
        setFactories(facs);
        setAllLocations(d.locations ?? []);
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
        fetch(`/api/factory/stages?locationId=${factoryId}`),
        fetch(`/api/factory/metrics?locationId=${factoryId}`),
      ]);
      if (stageRes.ok) {
        const d = await stageRes.json();
        setGarments(d.garments ?? []);
        setInboundOrders(d.inboundOrders ?? []);
        setInboundStats(d.inboundStats ?? { totalOrders: 0, totalGarments: 0, expressOrders: 0 });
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

  async function handleReceiveInbound(orderId?: string) {
    if (!factoryId) return;
    setReceivingOrderId(orderId || "all");
    try {
      const res = await fetch("/api/factory/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "receive_inbound",
          locationId: factoryId,
          orderId: orderId,
          targetStage: "IN_PROCESSING",
        }),
      });
      const d = await res.json();
      if (res.ok && d.ok) {
        playTone(523.25, "triangle", 0.1);
        setTimeout(() => playTone(659.25, "triangle", 0.15), 100);
        setStatusMsg({
          text: orderId
            ? `Order received into plant floor! ${d.updatedGarmentsCount} garments queued for processing.`
            : `All ${d.receivedOrdersCount} inbound orders received! ${d.updatedGarmentsCount} garments queued for wash.`,
          error: false,
        });
        await refreshData();
      } else {
        setStatusMsg({ text: d.error || "Failed to receive order into plant", error: true });
      }
    } catch {
      setStatusMsg({ text: "Network error receiving inbound order", error: true });
    } finally {
      setReceivingOrderId(null);
    }
  }

  async function handleCreateDispatchManifest(destLocId: string, destLocName: string) {
    if (!factoryId) return;
    setCreatingManifestLoc(destLocId);
    setStatusMsg(null);

    const targetGarments = garments.filter(
      (g) =>
        g.productionStage === "PACKED" &&
        (g.originLocationId === destLocId || g.order?.originLocationId === destLocId) &&
        !g.custodyManifestId
    );

    if (targetGarments.length === 0) {
      setStatusMsg({ text: `No unassigned packed garments found for ${destLocName}`, error: true });
      setCreatingManifestLoc(null);
      return;
    }

    try {
      const res = await fetch("/api/manifests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "DISPATCH",
          fromLocationId: factoryId,
          toLocationId: destLocId,
          garmentIds: targetGarments.map((g) => g.id),
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setStatusMsg({ text: d.error || "Failed to create dispatch manifest", error: true });
      } else {
        const manifest = d.manifest;
        try {
          await fetch(`/api/manifests/${manifest.id}/pack`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              scans: targetGarments.map((g) => g.tagCode),
            }),
          });
        } catch {}

        setStatusMsg({
          text: `Created manifest ${manifest.number} (${targetGarments.length} garments) for ${destLocName}! Ready in Delivery module.`,
          error: false,
        });
        refreshData();
      }
    } catch {
      setStatusMsg({ text: "Error creating dispatch manifest", error: true });
    } finally {
      setCreatingManifestLoc(null);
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

  async function handleDirectScan(tag: string) {
    if (!tag) return;
    const clean = tag.trim().toUpperCase();

    if (scanMode === "individual") {
      let g = garments.find((x) => x.tagCode?.toUpperCase() === clean);
      if (!g) {
        try {
          const r = await fetch(
            factoryId
              ? `/api/factory/stages?locationId=${factoryId}&q=${encodeURIComponent(clean)}`
              : `/api/factory/stages?q=${encodeURIComponent(clean)}`
          );
          const d = await r.json();
          if (d.garments && d.garments.length > 0) {
            g = d.garments[0];
          }
        } catch {}
      }

      if (g) {
        setActiveGarmentDetail(g);
        if (autoAdvanceOnScan) {
          await handleAdvanceGarment(g.id, targetStage);
        } else {
          playTone(880, "sine", 0.1);
          setStatusMsg({
            text: `Loaded garment ${g.tagCode} (${g.garmentType}). Ready to fulfill.`,
            error: false,
          });
        }
      } else {
        playTone(300, "sawtooth", 0.2);
        setStatusMsg({ text: `Tag ${clean} not found in factory queue`, error: true });
      }
      return;
    }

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
    const clean = tag.trim().toUpperCase();
    const found = garments.find((g) => g.tagCode?.toUpperCase() === clean);
    if (found) {
      if (found.productionStage === "QUALITY_CHECK") {
        setActiveGarmentDetail(found);
        setStatusMsg({ text: `QC inspection loaded for ${found.tagCode} (${found.garmentType}). Click 'Pass to Packing' or 'Rework'.`, error: false });
      } else {
        setStatusMsg({ text: `Garment ${found.tagCode} is currently in ${found.productionStage}, not in QUALITY_CHECK`, error: true });
      }
    } else {
      setStatusMsg({ text: `Tag ${clean} not found in factory queue`, error: true });
    }
  }

  async function handleScanAdd(e: React.FormEvent) {
    e.preventDefault();
    const tag = scanInput.trim().toUpperCase();
    if (!tag) return;
    setScanInput("");
    await handleDirectScan(tag);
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

  async function handleQc(action: "PASS" | "REWORK", targetGarment?: Garment | null) {
    const garment = targetGarment || qcGarment;
    if (!garment || !factoryId) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const res = await fetch("/api/factory/qc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locationId: factoryId,
          garmentId: garment.id,
          decision: action,
          action,
          reason: action === "REWORK" ? qcReason : undefined,
          note: action === "REWORK" ? qcNote : undefined,
          notes: action === "REWORK" ? qcNote : undefined,
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setStatusMsg({ text: d.error || "QC action failed", error: true });
      } else {
        if (d.orderCompletion?.isCompleted) {
          playTone(600, "sine", 0.15);
          setStatusMsg({
            text: `Order #${d.orderCompletion.orderNumber} is 100% finished! Moved to delivery staging and notice emailed to ${d.orderCompletion.storeName}.`,
            error: false,
          });
        } else {
          setStatusMsg({
            text: action === "PASS" ? `Garment ${garment.tagCode} passed QC & queued for packing.` : `Garment ${garment.tagCode} returned for rework.`,
            error: false,
          });
        }
        setQcGarment(null);
        setQcNote("");
        if (activeGarmentDetail?.id === garment.id) {
          setActiveGarmentDetail(null);
        }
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
            {
              key: "inbound",
              label: `Inbound Pipeline (${inboundStats?.totalOrders ?? inboundOrders.length})`,
              icon: <Icons.Package size={14} />,
            },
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

        {/* TAB 0: INBOUND CONFIRMED ORDERS PIPELINE */}
        {tab === "inbound" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {/* Header & Bulk Actions */}
            <div
              style={{
                backgroundColor: colors.card,
                padding: "20px 24px",
                borderRadius: 12,
                border: `1px solid ${colors.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, margin: "0 0 4px", color: colors.textPrimary }}>
                  Confirmed Orders Awaiting Plant Processing
                </h2>
                <p style={{ fontSize: 13, color: colors.textSecondary, margin: 0 }}>
                  Confirmed orders booked across retail counters. Click <strong>Receive to Wash</strong> to intake garments into the central plant floor.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ position: "relative", minWidth: 240 }}>
                  <input
                    type="text"
                    value={inboundSearch}
                    onChange={(e) => setInboundSearch(e.target.value)}
                    placeholder="Search order #, customer, store..."
                    style={{
                      width: "100%",
                      padding: "8px 12px 8px 34px",
                      borderRadius: 8,
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      fontSize: 13,
                      fontFamily: "inherit",
                      outline: "none",
                      boxSizing: "border-box",
                    }}
                  />
                  <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: colors.textMuted }}>
                    <Icons.Search size={14} />
                  </div>
                </div>

                {inboundOrders.length > 0 && (
                  <button
                    onClick={() => handleReceiveInbound()}
                    disabled={receivingOrderId !== null}
                    style={{
                      padding: "9px 18px",
                      borderRadius: 8,
                      backgroundColor: colors.accent,
                      color: "#ffffff",
                      border: "none",
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: receivingOrderId ? "not-allowed" : "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      fontFamily: "inherit",
                    }}
                  >
                    <Icons.Layers size={14} />
                    <span>{receivingOrderId === "all" ? "Receiving All..." : `Receive All (${inboundOrders.length}) to Wash`}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Inbound KPI Summary Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }}>
              <div style={{ padding: "16px 20px", borderRadius: 10, backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>Awaiting Intake</div>
                <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.textPrimary }}>
                  {inboundStats?.totalOrders ?? inboundOrders.length} <span style={{ fontSize: 13, fontWeight: 400, color: colors.textMuted }}>orders</span>
                </div>
              </div>
              <div style={{ padding: "16px 20px", borderRadius: 10, backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>Total Garments</div>
                <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.textPrimary }}>
                  {inboundStats?.totalGarments ?? 0} <span style={{ fontSize: 13, fontWeight: 400, color: colors.textMuted }}>items</span>
                </div>
              </div>
              <div style={{ padding: "16px 20px", borderRadius: 10, backgroundColor: colors.card, border: `1px solid ${colors.border}` }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted, textTransform: "uppercase" }}>Express Priority</div>
                <div style={{ fontSize: 26, fontWeight: 700, marginTop: 4, color: colors.warning }}>
                  {inboundStats?.expressOrders ?? 0} <span style={{ fontSize: 13, fontWeight: 400, color: colors.textMuted }}>rush orders</span>
                </div>
              </div>
            </div>

            {/* Inbound Orders Cards Grid */}
            {(() => {
              const filtered = inboundOrders.filter((o) => {
                if (!inboundSearch.trim()) return true;
                const q = inboundSearch.toLowerCase();
                return (
                  o.orderNumber?.toLowerCase().includes(q) ||
                  o.customer?.name?.toLowerCase().includes(q) ||
                  o.customer?.mobile?.includes(q) ||
                  o.originLocation?.name?.toLowerCase().includes(q) ||
                  o.originLocation?.code?.toLowerCase().includes(q)
                );
              });

              if (filtered.length === 0) {
                return (
                  <div
                    style={{
                      padding: "48px 24px",
                      borderRadius: 12,
                      backgroundColor: colors.card,
                      border: `1px dashed ${colors.border}`,
                      textAlign: "center",
                    }}
                  >
                    <div style={{ color: colors.textMuted, marginBottom: 8 }}>
                      <Icons.CheckCircle size={32} />
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: colors.textPrimary, marginBottom: 4 }}>
                      No Pending Inbound Orders
                    </div>
                    <p style={{ fontSize: 13, color: colors.textMuted, margin: "0 0 16px" }}>
                      All confirmed counter orders have been received into the plant floor.
                    </p>
                    <button
                      onClick={() => setTab("scan")}
                      style={{
                        padding: "8px 16px",
                        borderRadius: 6,
                        backgroundColor: colors.cardSubtle,
                        border: `1px solid ${colors.border}`,
                        color: colors.textPrimary,
                        fontSize: 13,
                        fontWeight: 500,
                        cursor: "pointer",
                        fontFamily: "inherit",
                      }}
                    >
                      Go to Floor Scanner &rarr;
                    </button>
                  </div>
                );
              }

              return (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
                  {filtered.map((order) => {
                    const isReceiving = receivingOrderId === order.id;
                    return (
                      <div
                        key={order.id}
                        style={{
                          backgroundColor: colors.card,
                          borderRadius: 12,
                          border: `1px solid ${order.isExpress ? colors.warning : colors.border}`,
                          padding: 20,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: 16,
                          boxShadow: order.isExpress ? "0 0 0 1px rgba(245, 158, 11, 0.2)" : "none",
                        }}
                      >
                        <div>
                          {/* Order Card Top Bar */}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                            <div>
                              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                <span style={{ fontSize: 15, fontWeight: 700, color: colors.textPrimary, fontFamily: "monospace" }}>
                                  {order.orderNumber}
                                </span>
                                {order.isExpress && (
                                  <span
                                    style={{
                                      fontSize: 10,
                                      fontWeight: 700,
                                      letterSpacing: "0.1em",
                                      textTransform: "uppercase",
                                      padding: "2px 6px",
                                      borderRadius: 4,
                                      backgroundColor: "rgba(245, 158, 11, 0.15)",
                                      color: colors.warning,
                                    }}
                                  >
                                    Express Rush
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                                Store: <strong>{order.originLocation?.name}</strong> ({order.originLocation?.code})
                              </div>
                            </div>

                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 600,
                                padding: "4px 8px",
                                borderRadius: 6,
                                backgroundColor: colors.cardSubtle,
                                color: colors.textSecondary,
                                textTransform: "uppercase",
                              }}
                            >
                              {order.status === "IN_COLLECTION_MANIFEST" ? "In Van Transit" : "Confirmed at Store"}
                            </span>
                          </div>

                          {/* Customer Info */}
                          <div style={{ padding: "10px 12px", borderRadius: 8, backgroundColor: colors.cardSubtle, marginBottom: 12 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: colors.textPrimary }}>
                              {order.customer?.name}
                            </div>
                            <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                              Phone: {order.customer?.mobile}
                            </div>
                            {order.promisedAt && (
                              <div style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4 }}>
                                Delivery Due: <strong>{new Date(order.promisedAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</strong>
                              </div>
                            )}
                          </div>

                          {/* Inbound Garments Image Preview Gallery Strip */}
                          <div style={{ marginBottom: 14 }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: colors.textMuted }}>
                                Garment Visual Preview ({order.garments.length})
                              </span>
                              <span style={{ fontSize: 10, color: colors.textMuted }}>Click image to inspect</span>
                            </div>
                            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
                              {order.garments.map((g: any, gIdx: number) => {
                                const img = getGarmentImageInfo(g);
                                return (
                                  <button
                                    key={g.id || gIdx}
                                    type="button"
                                    onClick={() => {
                                      setInspectGarment({
                                        id: g.id,
                                        tagCode: g.tagCode,
                                        garmentType: g.garmentType,
                                        serviceKey: g.serviceKey,
                                        productionStage: "INBOUND",
                                        colour: g.colour,
                                        brand: g.brand,
                                        declaredDamage: g.declaredDamage,
                                        orderNumber: order.orderNumber,
                                        customerName: order.customer?.name,
                                        customerMobile: order.customer?.mobile,
                                        originStore: order.originLocation?.name,
                                        photos: g.photos,
                                        stainPhotoUrl: g.stainPhotoUrl,
                                      });
                                      setActivePhotoIndex(0);
                                    }}
                                    style={{
                                      position: "relative",
                                      width: 68,
                                      height: 68,
                                      borderRadius: 8,
                                      overflow: "hidden",
                                      border: `1px solid ${colors.border}`,
                                      backgroundColor: colors.cardSubtle,
                                      cursor: "pointer",
                                      flexShrink: 0,
                                      padding: 0,
                                      transition: "transform 0.15s ease",
                                    }}
                                    title={`Inspect ${g.tagCode}: ${g.garmentType}`}
                                  >
                                    <img
                                      src={img.url}
                                      alt={g.garmentType}
                                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                    />
                                    <div
                                      style={{
                                        position: "absolute",
                                        bottom: 0,
                                        left: 0,
                                        right: 0,
                                        backgroundColor: "rgba(0,0,0,0.65)",
                                        color: "#ffffff",
                                        fontSize: "9px",
                                        fontWeight: 600,
                                        textAlign: "center",
                                        padding: "2px 0",
                                        whiteSpace: "nowrap",
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                      }}
                                    >
                                      {g.garmentType}
                                    </div>
                                    {img.isActualPhoto && (
                                      <span
                                        style={{
                                          position: "absolute",
                                          top: 3,
                                          right: 3,
                                          width: 7,
                                          height: 7,
                                          borderRadius: "50%",
                                          backgroundColor: colors.success,
                                          boxShadow: "0 0 0 1.5px #ffffff",
                                        }}
                                        title="Intake photo attached"
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Garments List with Micro Thumbnails */}
                          <div>
                            <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", color: colors.textMuted, marginBottom: 8 }}>
                              Garments in Order ({order.garments.length} items)
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                              {order.garments.map((g: any) => {
                                const img = getGarmentImageInfo(g);
                                return (
                                  <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => {
                                      setInspectGarment({
                                        id: g.id,
                                        tagCode: g.tagCode,
                                        garmentType: g.garmentType,
                                        serviceKey: g.serviceKey,
                                        productionStage: "INBOUND",
                                        colour: g.colour,
                                        brand: g.brand,
                                        declaredDamage: g.declaredDamage,
                                        orderNumber: order.orderNumber,
                                        customerName: order.customer?.name,
                                        customerMobile: order.customer?.mobile,
                                        originStore: order.originLocation?.name,
                                        photos: g.photos,
                                        stainPhotoUrl: g.stainPhotoUrl,
                                      });
                                      setActivePhotoIndex(0);
                                    }}
                                    style={{
                                      fontSize: 11,
                                      fontWeight: 500,
                                      padding: "3px 8px 3px 4px",
                                      borderRadius: 6,
                                      backgroundColor: colors.cardSubtle,
                                      border: `1px solid ${colors.border}`,
                                      color: colors.textPrimary,
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 6,
                                      cursor: "pointer",
                                      fontFamily: "inherit",
                                    }}
                                  >
                                    <img
                                      src={img.url}
                                      alt=""
                                      style={{ width: 22, height: 22, borderRadius: 4, objectFit: "cover" }}
                                    />
                                    <strong>{g.garmentType}</strong>
                                    <span style={{ color: colors.textMuted }}>({g.serviceKey.replace(/_/g, " ")})</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Action: Receive to Wash */}
                        <button
                          onClick={() => handleReceiveInbound(order.id)}
                          disabled={isReceiving}
                          style={{
                            width: "100%",
                            padding: "10px 14px",
                            borderRadius: 8,
                            backgroundColor: colors.accent,
                            color: "#ffffff",
                            border: "none",
                            fontWeight: 600,
                            fontSize: 13,
                            cursor: isReceiving ? "not-allowed" : "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 6,
                            fontFamily: "inherit",
                          }}
                        >
                          <Icons.ArrowRight size={13} />
                          <span>{isReceiving ? "Receiving into Plant..." : "Receive & Start Wash"}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 1: SCAN STATION */}
        {tab === "scan" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: 20 }}>
            {/* Inbound Pipeline Notice Callout Banner */}
            {(inboundStats?.totalOrders ?? 0) > 0 && (
              <div
                style={{
                  gridColumn: "1 / -1",
                  padding: "12px 18px",
                  borderRadius: 10,
                  backgroundColor: colors.cardSubtle,
                  border: `1px solid ${colors.accent}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ color: colors.accent }}>
                    <Icons.Package size={18} />
                  </div>
                  <div>
                    <span style={{ fontSize: 13, fontWeight: 600, color: colors.textPrimary }}>
                      {inboundStats?.totalOrders} Confirmed Orders ({inboundStats?.totalGarments} items) awaiting plant intake
                    </span>
                    <span style={{ fontSize: 12, color: colors.textMuted, marginLeft: 8 }}>
                      Booked at retail counters, ready to be received into wash.
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setTab("inbound")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 6,
                    backgroundColor: colors.accent,
                    color: "#ffffff",
                    border: "none",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>View Inbound Pipeline ({inboundStats?.totalOrders})</span>
                  <Icons.ArrowRight size={13} />
                </button>
              </div>
            )}

            {/* Left: Scanner input */}
            <div
              style={{
                backgroundColor: colors.card,
                padding: 24,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                  {scanMode === "individual" ? "Garment Fulfillment Scanner" : "Barcode / QR Batch Scanner"}
                </h2>

                {/* Mode Selector Toggle */}
                <div style={{ display: "flex", backgroundColor: colors.cardSubtle, borderRadius: 6, padding: 2, border: `1px solid ${colors.border}` }}>
                  <button
                    type="button"
                    onClick={() => setScanMode("individual")}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 4,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      border: "none",
                      backgroundColor: scanMode === "individual" ? colors.accent : "transparent",
                      color: scanMode === "individual" ? "#ffffff" : colors.textSecondary,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontFamily: "inherit",
                    }}
                  >
                    <Icons.CheckSquare size={13} />
                    <span>Garment Fulfillment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScanMode("batch")}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 4,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      border: "none",
                      backgroundColor: scanMode === "batch" ? colors.accent : "transparent",
                      color: scanMode === "batch" ? "#ffffff" : colors.textSecondary,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      fontFamily: "inherit",
                    }}
                  >
                    <Icons.Layers size={13} />
                    <span>Batch Mode</span>
                  </button>
                </div>
              </div>

              <label style={{ display: "block", marginBottom: 8, fontSize: 12, color: colors.textMuted, fontWeight: 500 }}>
                Target Stage for Scan:
              </label>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6, marginBottom: 12 }}>
                {[
                  { key: "IN_PROCESSING", label: "1. To Wash" },
                  { key: "QUALITY_CHECK", label: "2. To Quality Check" },
                  { key: "PACKED", label: "3. Pass & Pack" },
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

              {scanMode === "individual" && (
                <div style={{ marginBottom: 14, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: colors.textSecondary }}>
                  <input
                    type="checkbox"
                    id="autoAdvanceCheck"
                    checked={autoAdvanceOnScan}
                    onChange={(e) => setAutoAdvanceOnScan(e.target.checked)}
                    style={{ cursor: "pointer", accentColor: colors.accent }}
                  />
                  <label htmlFor="autoAdvanceCheck" style={{ cursor: "pointer" }}>
                    Auto-advance garment stage immediately upon barcode / QR scan
                  </label>
                </div>
              )}

              <CameraBarcodeScanner
                onScan={handleDirectScan}
                placeholder={scanMode === "individual" ? "Scan or enter Tag Code / Order # to fulfill" : "Scan barcode/QR code to add garment to batch"}
                availableTags={garments.map((g) => ({ tagCode: g.tagCode, label: `${g.garmentType} • ${g.productionStage}` }))}
              />

              {/* Live Scanned Garment & Order Details Card */}
              {activeGarmentDetail && (() => {
                const img = getGarmentImageInfo(activeGarmentDetail);
                const sisterGarments = activeGarmentDetail.order?.garments || [];
                const totalInOrder = sisterGarments.length > 0 ? sisterGarments.length : 1;
                const packedInOrder = sisterGarments.filter((x: any) => x.productionStage === "PACKED").length;
                const isEntireOrderComplete = totalInOrder > 0 && packedInOrder === totalInOrder;

                return (
                  <div
                    style={{
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${isEntireOrderComplete ? colors.success : colors.accent}`,
                      borderRadius: "8px",
                      padding: "14px",
                      marginTop: "14px",
                      marginBottom: "14px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      {/* Image Thumbnail with Click to Inspect */}
                      <button
                        type="button"
                        onClick={() => {
                          setInspectGarment({
                            id: activeGarmentDetail.id,
                            tagCode: activeGarmentDetail.tagCode,
                            garmentType: activeGarmentDetail.garmentType,
                            serviceKey: activeGarmentDetail.serviceKey,
                            productionStage: activeGarmentDetail.productionStage,
                            colour: activeGarmentDetail.colour,
                            brand: activeGarmentDetail.brand,
                            declaredDamage: activeGarmentDetail.declaredDamage,
                            orderNumber: activeGarmentDetail.order?.orderNumber,
                            customerName: activeGarmentDetail.order?.customer?.name,
                            customerMobile: activeGarmentDetail.order?.customer?.mobile,
                            photos: activeGarmentDetail.photos,
                            stainPhotoUrl: activeGarmentDetail.stainPhotoUrl,
                          });
                          setActivePhotoIndex(0);
                        }}
                        style={{
                          position: "relative",
                          width: 72,
                          height: 72,
                          borderRadius: 8,
                          overflow: "hidden",
                          flexShrink: 0,
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.card,
                          padding: 0,
                          cursor: "pointer",
                        }}
                        title="Click to inspect garment photo"
                      >
                        <img
                          src={img.url}
                          alt={activeGarmentDetail.garmentType}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                        <div
                          style={{
                            position: "absolute",
                            bottom: 0,
                            left: 0,
                            right: 0,
                            backgroundColor: "rgba(0,0,0,0.65)",
                            color: "#fff",
                            fontSize: "8.5px",
                            textAlign: "center",
                            padding: "1px 0",
                          }}
                        >
                          Inspect
                        </div>
                        {img.isActualPhoto && (
                          <span
                            style={{
                              position: "absolute",
                              top: 3,
                              right: 3,
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              backgroundColor: colors.success,
                            }}
                          />
                        )}
                      </button>

                      {/* Right Details */}
                      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 4 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: "14px", color: colors.accent }}>
                              {activeGarmentDetail.tagCode}
                            </span>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: "4px",
                                backgroundColor: activeGarmentDetail.productionStage === "PACKED" ? colors.cardSubtle : colors.accentBg,
                                color: activeGarmentDetail.productionStage === "PACKED" ? colors.success : colors.accent,
                                border: `1px solid ${activeGarmentDetail.productionStage === "PACKED" ? colors.success : colors.accent}`,
                              }}
                            >
                              {activeGarmentDetail.productionStage || "RECEIVED"}
                            </span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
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

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "11.5px", color: colors.textSecondary, flexWrap: "wrap", gap: 4 }}>
                          <span>Service: <strong>{activeGarmentDetail.serviceKey}</strong></span>
                          {activeGarmentDetail.order?.customer && (
                            <span>
                              Customer: <strong>{activeGarmentDetail.order.customer.name}</strong>
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Order Fulfillment Status Banner */}
                    <div
                      style={{
                        padding: "8px 12px",
                        borderRadius: 6,
                        backgroundColor: isEntireOrderComplete ? colors.cardSubtle : colors.card,
                        border: `1px solid ${isEntireOrderComplete ? colors.success : colors.border}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {isEntireOrderComplete ? (
                          <Icons.CheckCircle size={15} style={{ color: colors.success }} />
                        ) : (
                          <Icons.Package size={15} style={{ color: colors.accent }} />
                        )}
                        <span style={{ fontSize: 12, fontWeight: 600, color: isEntireOrderComplete ? colors.success : colors.textPrimary }}>
                          {isEntireOrderComplete
                            ? `Order #${activeGarmentDetail.order?.orderNumber} is 100% Finished (Delivery Staged)`
                            : `Order #${activeGarmentDetail.order?.orderNumber} Progress: ${packedInOrder} of ${totalInOrder} items finished`}
                        </span>
                      </div>
                      {isEntireOrderComplete && (
                        <span style={{ fontSize: 11, fontWeight: 500, color: colors.textMuted, display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <Icons.Mail size={12} /> Notice Emailed to Store
                        </span>
                      )}
                    </div>

                    {/* Garment Stage Advance Buttons */}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center", marginTop: 2 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, color: colors.textMuted }}>Fulfill Item:</span>
                      <button
                        type="button"
                        disabled={advancingGarmentId === activeGarmentDetail.id || activeGarmentDetail.productionStage === "IN_PROCESSING"}
                        onClick={() => handleAdvanceGarment(activeGarmentDetail.id, "IN_PROCESSING")}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 5,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: advancingGarmentId === activeGarmentDetail.id ? "not-allowed" : "pointer",
                          fontFamily: "inherit",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: activeGarmentDetail.productionStage === "IN_PROCESSING" ? colors.cardSubtle : colors.card,
                          color: colors.textPrimary,
                        }}
                      >
                        Start Wash
                      </button>
                      <button
                        type="button"
                        disabled={advancingGarmentId === activeGarmentDetail.id || activeGarmentDetail.productionStage === "QUALITY_CHECK"}
                        onClick={() => handleAdvanceGarment(activeGarmentDetail.id, "QUALITY_CHECK")}
                        style={{
                          padding: "5px 10px",
                          borderRadius: 5,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: advancingGarmentId === activeGarmentDetail.id ? "not-allowed" : "pointer",
                          fontFamily: "inherit",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: activeGarmentDetail.productionStage === "QUALITY_CHECK" ? colors.cardSubtle : colors.card,
                          color: colors.textPrimary,
                        }}
                      >
                        Send to QC
                      </button>
                      <button
                        type="button"
                        disabled={advancingGarmentId === activeGarmentDetail.id || activeGarmentDetail.productionStage === "PACKED"}
                        onClick={() => handleAdvanceGarment(activeGarmentDetail.id, "PACKED")}
                        style={{
                          padding: "5px 12px",
                          borderRadius: 5,
                          fontSize: 11,
                          fontWeight: 600,
                          cursor: advancingGarmentId === activeGarmentDetail.id ? "not-allowed" : "pointer",
                          fontFamily: "inherit",
                          border: "none",
                          backgroundColor: colors.accent,
                          color: "#ffffff",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Icons.Check size={12} />
                        <span>Pass & Pack</span>
                      </button>
                    </div>

                    {activeGarmentDetail.declaredDamage && (
                      <div style={{ fontSize: "11px", color: colors.warning }}>
                        Pre-existing condition: {activeGarmentDetail.declaredDamage}
                      </div>
                    )}

                    {/* Sister garments in this order */}
                    {activeGarmentDetail.order?.garments && activeGarmentDetail.order.garments.length > 0 && (
                      <div style={{ marginTop: "2px", paddingTop: "8px", borderTop: `1px dashed ${colors.border}` }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 600, color: colors.textSecondary }}>
                            Sister Garments in Order ({activeGarmentDetail.order.garments.length}):
                          </span>
                          {scanMode === "batch" && (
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
                          )}
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          {activeGarmentDetail.order.garments.map((sg: any) => {
                            const sgImg = getGarmentImageInfo(sg);
                            const isPacked = sg.productionStage === "PACKED";
                            return (
                              <button
                                key={sg.id}
                                type="button"
                                onClick={() => {
                                  lookupGarmentDetail(sg.tagCode);
                                }}
                                style={{
                                  fontSize: "10.5px",
                                  fontFamily: "monospace",
                                  padding: "3px 8px 3px 4px",
                                  borderRadius: "4px",
                                  background: isPacked ? colors.cardSubtle : colors.card,
                                  border: `1px solid ${isPacked ? colors.success : colors.border}`,
                                  color: isPacked ? colors.success : colors.textPrimary,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  cursor: "pointer",
                                }}
                                title={`${sg.tagCode} (${sg.garmentType}) - ${sg.productionStage}`}
                              >
                                <img src={sgImg.url} alt="" style={{ width: 16, height: 16, borderRadius: 2, objectFit: "cover" }} />
                                <span>{sg.tagCode}</span>
                                <span style={{ fontSize: 9.5, opacity: 0.85 }}>({isPacked ? "PACKED" : sg.productionStage})</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Batch Mode Specific View */}
              {scanMode === "batch" && (
                <>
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
                </>
              )}
            </div>

            {/* Right: Garments list at factory with Garment-Wise Fulfillment Controls */}
            <div
              style={{
                backgroundColor: colors.card,
                padding: 24,
                borderRadius: 10,
                border: `1px solid ${colors.border}`,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                    Active Garments in Facility ({garments.length})
                  </h2>
                  <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
                    Garment-wise fulfillment status, stage controls, and delivery staging
                  </p>
                </div>

                {/* Search Bar */}
                <div style={{ position: "relative", minWidth: 200, flex: 1, maxWidth: 300 }}>
                  <input
                    type="text"
                    value={activeGarmentSearch}
                    onChange={(e) => setActiveGarmentSearch(e.target.value)}
                    placeholder="Search tag, item, order, customer..."
                    style={{
                      width: "100%",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      borderRadius: 6,
                      padding: "6px 28px 6px 10px",
                      fontSize: "12px",
                      color: colors.textPrimary,
                      outline: "none",
                      fontFamily: "inherit",
                    }}
                  />
                  {activeGarmentSearch ? (
                    <button
                      type="button"
                      onClick={() => setActiveGarmentSearch("")}
                      style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: colors.textMuted, padding: 0 }}
                    >
                      <Icons.Close size={12} />
                    </button>
                  ) : (
                    <div style={{ position: "absolute", right: 8, top: "50%", transform: "translateY(-50%)", color: colors.textMuted, pointerEvents: "none" }}>
                      <Icons.Search size={13} />
                    </div>
                  )}
                </div>
              </div>

              {/* Stage Filter Tabs */}
              <div style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
                {[
                  { key: "ALL", label: `All (${garments.length})` },
                  { key: "RECEIVED", label: `Arrived (${garments.filter((g) => g.productionStage === "RECEIVED").length})` },
                  { key: "IN_PROCESSING", label: `In Wash (${garments.filter((g) => g.productionStage === "IN_PROCESSING").length})` },
                  { key: "QUALITY_CHECK", label: `QC Check (${garments.filter((g) => g.productionStage === "QUALITY_CHECK").length})` },
                  { key: "PACKED", label: `Delivery Staged (${garments.filter((g) => g.productionStage === "PACKED").length})` },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setActiveGarmentFilter(f.key as any)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 600,
                      cursor: "pointer",
                      border: activeGarmentFilter === f.key ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                      backgroundColor: activeGarmentFilter === f.key ? colors.accentBg : colors.cardSubtle,
                      color: activeGarmentFilter === f.key ? colors.accent : colors.textSecondary,
                      whiteSpace: "nowrap",
                      fontFamily: "inherit",
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Garments List */}
              <div style={{ maxHeight: 480, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
                {(() => {
                  const filtered = garments.filter((g) => {
                    if (activeGarmentFilter !== "ALL" && g.productionStage !== activeGarmentFilter) {
                      return false;
                    }
                    if (activeGarmentSearch.trim()) {
                      const q = activeGarmentSearch.trim().toLowerCase();
                      const matchTag = g.tagCode?.toLowerCase().includes(q);
                      const matchType = g.garmentType?.toLowerCase().includes(q);
                      const matchOrder = g.order?.orderNumber?.toLowerCase().includes(q);
                      const matchCust = g.order?.customer?.name?.toLowerCase().includes(q);
                      if (!matchTag && !matchType && !matchOrder && !matchCust) return false;
                    }
                    return true;
                  });

                  if (filtered.length === 0) {
                    return (
                      <div style={{ textAlign: "center", color: colors.textMuted, padding: 48, fontSize: 13 }}>
                        No garments match the selected stage filter or search criteria.
                      </div>
                    );
                  }

                  return filtered.map((g) => {
                    const img = getGarmentImageInfo(g);
                    const orderGarments = g.order?.garments || [];
                    const totalInOrder = orderGarments.length > 0 ? orderGarments.length : 1;
                    const packedInOrder = orderGarments.filter((x: any) => x.productionStage === "PACKED").length;
                    const isOrderComplete = totalInOrder > 0 && packedInOrder === totalInOrder;
                    const isAdvancing = advancingGarmentId === g.id;

                    return (
                      <div
                        key={g.id}
                        style={{
                          padding: "10px 12px",
                          borderRadius: 8,
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.cardSubtle,
                          fontSize: 13,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                          flexWrap: "wrap",
                        }}
                      >
                        {/* Left: Thumbnail & Details */}
                        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 220, flex: 1 }}>
                          <button
                            type="button"
                            onClick={() => {
                              setInspectGarment({
                                id: g.id,
                                tagCode: g.tagCode,
                                garmentType: g.garmentType,
                                serviceKey: g.serviceKey,
                                productionStage: g.productionStage,
                                colour: g.colour,
                                brand: g.brand,
                                declaredDamage: g.declaredDamage,
                                lastQcNote: g.lastQcNote,
                                orderNumber: g.order?.orderNumber,
                                customerName: g.order?.customer?.name,
                                customerMobile: g.order?.customer?.mobile,
                                originStore: allLocations.find((l) => l.id === g.originLocationId)?.name,
                                photos: g.photos,
                                stainPhotoUrl: g.stainPhotoUrl,
                              });
                              setActivePhotoIndex(0);
                            }}
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 6,
                              overflow: "hidden",
                              flexShrink: 0,
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              padding: 0,
                              cursor: "pointer",
                              position: "relative",
                            }}
                            title="Click to inspect garment photo"
                          >
                            <img
                              src={img.url}
                              alt=""
                              style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            />
                            {img.isActualPhoto && (
                              <span
                                style={{
                                  position: "absolute",
                                  top: 2,
                                  right: 2,
                                  width: 6,
                                  height: 6,
                                  borderRadius: "50%",
                                  backgroundColor: colors.success,
                                }}
                              />
                            )}
                          </button>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <span style={{ fontWeight: 600, fontFamily: "monospace", color: colors.accent }}>
                                {g.tagCode}
                              </span>
                              <span
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                  backgroundColor: g.productionStage === "PACKED" ? colors.card : colors.accentBg,
                                  color: g.productionStage === "PACKED" ? colors.success : colors.accent,
                                  border: `1px solid ${g.productionStage === "PACKED" ? colors.success : colors.border}`,
                                }}
                              >
                                {g.productionStage === "RECEIVED"
                                  ? "ARRIVED"
                                  : g.productionStage === "IN_PROCESSING"
                                  ? "IN WASH"
                                  : g.productionStage === "QUALITY_CHECK"
                                  ? "QC CHECK"
                                  : "PACKED / STAGED"}
                              </span>
                            </div>

                            <div style={{ color: colors.textSecondary, marginTop: 2, fontSize: 12 }}>
                              {g.garmentType} · {g.serviceKey} {g.colour && `(${g.colour})`}
                            </div>

                            {/* Order Fulfillment Status */}
                            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 11, color: colors.textMuted }}>
                                Order #{g.order?.orderNumber}
                              </span>
                              <span style={{ fontSize: 10, color: colors.textMuted }}>•</span>
                              {isOrderComplete ? (
                                <span
                                  style={{
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    color: colors.success,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 3,
                                  }}
                                >
                                  <Icons.CheckCircle size={11} /> 100% Finished (Delivery Staged)
                                </span>
                              ) : (
                                <span style={{ fontSize: 11, color: colors.accent, fontWeight: 500 }}>
                                  {packedInOrder}/{totalInOrder} finished
                                </span>
                              )}
                            </div>

                            {g.reworkCount > 0 && (
                              <div style={{ marginTop: 3, color: colors.danger, fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                                <Icons.AlertTriangle size={12} />
                                <span>Reworked {g.reworkCount}x: {g.lastQcNote}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Right: Garment-Wise Fulfillment Action Controls */}
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                          {g.productionStage === "RECEIVED" && (
                            <button
                              type="button"
                              disabled={isAdvancing}
                              onClick={() => handleAdvanceGarment(g.id, "IN_PROCESSING")}
                              style={{
                                padding: "5px 10px",
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: isAdvancing ? "not-allowed" : "pointer",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontFamily: "inherit",
                              }}
                            >
                              {isAdvancing ? "..." : "Start Wash"}
                            </button>
                          )}

                          {g.productionStage === "IN_PROCESSING" && (
                            <button
                              type="button"
                              disabled={isAdvancing}
                              onClick={() => handleAdvanceGarment(g.id, "QUALITY_CHECK")}
                              style={{
                                padding: "5px 10px",
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: isAdvancing ? "not-allowed" : "pointer",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.card,
                                color: colors.textPrimary,
                                fontFamily: "inherit",
                              }}
                            >
                              {isAdvancing ? "..." : "Send to QC"}
                            </button>
                          )}

                          {g.productionStage === "QUALITY_CHECK" && (
                            <button
                              type="button"
                              disabled={isAdvancing}
                              onClick={() => handleAdvanceGarment(g.id, "PACKED")}
                              style={{
                                padding: "5px 12px",
                                borderRadius: 5,
                                fontSize: 11.5,
                                fontWeight: 600,
                                cursor: isAdvancing ? "not-allowed" : "pointer",
                                border: "none",
                                backgroundColor: colors.accent,
                                color: "#ffffff",
                                fontFamily: "inherit",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Icons.Check size={12} />
                              <span>{isAdvancing ? "..." : "Pass & Pack"}</span>
                            </button>
                          )}

                          {g.productionStage === "PACKED" && (
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "4px 8px",
                                borderRadius: 5,
                                backgroundColor: colors.card,
                                border: `1px solid ${colors.success}`,
                                color: colors.success,
                                fontSize: 11,
                                fontWeight: 600,
                              }}
                            >
                              <Icons.CheckCircle size={12} />
                              <span>Delivery Ready</span>
                            </div>
                          )}

                          {/* Stage Dropdown to jump directly */}
                          <select
                            value={g.productionStage || "RECEIVED"}
                            disabled={isAdvancing}
                            onChange={(e) => handleAdvanceGarment(g.id, e.target.value as any)}
                            style={{
                              padding: "4px 8px",
                              borderRadius: 5,
                              fontSize: 11,
                              border: `1px solid ${colors.border}`,
                              backgroundColor: colors.card,
                              color: colors.textPrimary,
                              cursor: "pointer",
                              fontFamily: "inherit",
                              outline: "none",
                            }}
                            title="Directly change production stage"
                          >
                            <option value="RECEIVED">Arrived</option>
                            <option value="IN_PROCESSING">In Wash</option>
                            <option value="QUALITY_CHECK">QC Check</option>
                            <option value="PACKED">Packed</option>
                          </select>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: QC STATION */}
        {tab === "qc" && (() => {
          const pendingQc = garments.filter((g) => g.productionStage === "QUALITY_CHECK");
          const packedGarments = garments.filter((g) => g.productionStage === "PACKED");

          return (
            <div>
              <CameraBarcodeScanner
                onScan={handleQcScan}
                placeholder="Scan garment tag to inspect and approve/rework"
                availableTags={(qcView === "pending" ? pendingQc : packedGarments).map((g) => ({
                  tagCode: g.tagCode,
                  label: `${g.garmentType} • ${g.order?.orderNumber || "No Order"}`,
                }))}
              />

              {/* Scanned Garment Quick QC Action Card */}
              {activeGarmentDetail && activeGarmentDetail.productionStage === "QUALITY_CHECK" && (
                <div
                  style={{
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.accent}`,
                    borderRadius: 8,
                    padding: "14px 18px",
                    marginBottom: 16,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontFamily: "monospace", color: colors.accent, fontSize: 15 }}>
                      {activeGarmentDetail.tagCode}
                    </span>
                    <span style={{ fontSize: 13, color: colors.textPrimary, fontWeight: 600 }}>
                      {activeGarmentDetail.garmentType} {activeGarmentDetail.colour ? `(${activeGarmentDetail.colour})` : ""} · {activeGarmentDetail.serviceKey}
                    </span>
                    <span style={{ fontSize: 12, color: colors.textSecondary }}>
                      Order #{activeGarmentDetail.order?.orderNumber}
                    </span>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button
                      type="button"
                      onClick={() => handleQc("PASS", activeGarmentDetail)}
                      style={{
                        padding: "8px 16px",
                        backgroundColor: colors.success,
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontFamily: "inherit",
                      }}
                    >
                      <Icons.Check size={14} />
                      <span>Pass to Packing</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setQcGarment(activeGarmentDetail)}
                      style={{
                        padding: "8px 16px",
                        backgroundColor: colors.danger,
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        fontWeight: 600,
                        fontSize: 12,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        fontFamily: "inherit",
                      }}
                    >
                      <Icons.Close size={14} />
                      <span>Flag for Rework</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveGarmentDetail(null)}
                      style={{
                        padding: "8px 10px",
                        backgroundColor: colors.card,
                        color: colors.textMuted,
                        border: `1px solid ${colors.border}`,
                        borderRadius: 6,
                        cursor: "pointer",
                      }}
                      title="Dismiss"
                    >
                      <Icons.Close size={13} />
                    </button>
                  </div>
                </div>
              )}

              <div
                style={{
                  backgroundColor: colors.card,
                  padding: 24,
                  borderRadius: 10,
                  border: `1px solid ${colors.border}`,
                }}
              >
                {/* QC Sub-Tabs */}
                <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
                  <button
                    onClick={() => setQcView("pending")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: 6,
                      border: qcView === "pending" ? `1px solid ${colors.accent}` : `1px solid ${colors.border}`,
                      background: qcView === "pending" ? colors.accentBg : colors.cardSubtle,
                      color: qcView === "pending" ? colors.accent : colors.textSecondary,
                      fontWeight: qcView === "pending" ? 600 : 500,
                      fontSize: 13,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: "inherit",
                    }}
                  >
                    <Icons.AlertCircle size={15} />
                    <span>Pending Inspection ({pendingQc.length})</span>
                  </button>
                  <button
                    onClick={() => setQcView("packed")}
                    style={{
                      padding: "8px 14px",
                      borderRadius: 6,
                      border: qcView === "packed" ? `1px solid ${colors.success}` : `1px solid ${colors.border}`,
                      background: qcView === "packed" ? colors.successLight : colors.cardSubtle,
                      color: qcView === "packed" ? colors.success : colors.textSecondary,
                      fontWeight: qcView === "packed" ? 600 : 500,
                      fontSize: 13,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: "inherit",
                    }}
                  >
                    <Icons.CheckCircle size={15} />
                    <span>Packed & Approved for Dispatch ({packedGarments.length})</span>
                  </button>
                </div>

                {qcView === "pending" ? (
                  pendingQc.length === 0 ? (
                    <div style={{ textAlign: "center", color: colors.textMuted, padding: 60 }}>
                      <div style={{ marginBottom: 8, color: colors.success }}>
                        <Icons.CheckCircle size={32} />
                      </div>
                      All caught up! No garments currently pending QC inspection.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                      {pendingQc.map((g) => {
                        const img = getGarmentImageInfo(g);
                        return (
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
                              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                                <span style={{ fontWeight: 700, fontFamily: "monospace", color: colors.accent, fontSize: 14 }}>
                                  {g.tagCode}
                                </span>
                                {g.order?.isExpress && (
                                  <span style={{ background: colors.danger, color: "#fff", padding: "2px 6px", borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                                    EXPRESS
                                  </span>
                                )}
                              </div>

                              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 8 }}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setInspectGarment({
                                      id: g.id,
                                      tagCode: g.tagCode,
                                      garmentType: g.garmentType,
                                      serviceKey: g.serviceKey,
                                      productionStage: "QUALITY_CHECK",
                                      colour: g.colour,
                                      brand: g.brand,
                                      declaredDamage: g.declaredDamage,
                                      lastQcNote: g.lastQcNote,
                                      orderNumber: g.order?.orderNumber,
                                      customerName: g.order?.customer?.name,
                                      customerMobile: g.order?.customer?.mobile,
                                      photos: g.photos,
                                      stainPhotoUrl: g.stainPhotoUrl,
                                    });
                                    setActivePhotoIndex(0);
                                  }}
                                  style={{
                                    width: 64,
                                    height: 64,
                                    borderRadius: 6,
                                    overflow: "hidden",
                                    flexShrink: 0,
                                    border: `1px solid ${colors.border}`,
                                    backgroundColor: colors.card,
                                    padding: 0,
                                    cursor: "pointer",
                                    position: "relative",
                                  }}
                                  title="Inspect garment photo"
                                >
                                  <img src={img.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                  <div
                                    style={{
                                      position: "absolute",
                                      bottom: 0,
                                      left: 0,
                                      right: 0,
                                      backgroundColor: "rgba(0,0,0,0.65)",
                                      color: "#fff",
                                      fontSize: "8.5px",
                                      textAlign: "center",
                                      padding: "1px 0",
                                    }}
                                  >
                                    Inspect
                                  </div>
                                  {img.isActualPhoto && (
                                    <span
                                      style={{
                                        position: "absolute",
                                        top: 2,
                                        right: 2,
                                        width: 6,
                                        height: 6,
                                        borderRadius: "50%",
                                        backgroundColor: colors.success,
                                      }}
                                    />
                                  )}
                                </button>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                                    {g.garmentType} — {g.serviceKey}
                                  </div>
                                  <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                                    Order: #{g.order?.orderNumber} ({g.order?.customer?.name})
                                  </div>
                                  {g.colour && <div style={{ fontSize: 12, color: colors.textSecondary }}>Colour: {g.colour}</div>}
                                </div>
                              </div>

                              {g.declaredDamage && (
                                <div style={{ marginTop: 6, background: colors.warningLight, border: `1px solid ${colors.warning}`, color: colors.warning, padding: "6px 8px", borderRadius: 4, fontSize: 11 }}>
                                  Known damage: {g.declaredDamage}
                                </div>
                              )}
                              {g.reworkCount > 0 && (
                                <div style={{ marginTop: 6, background: colors.dangerLight, border: `1px solid ${colors.danger}`, color: colors.danger, padding: "6px 8px", borderRadius: 4, fontSize: 11 }}>
                                  Prior rework: {g.lastQcNote}
                                </div>
                              )}
                            </div>

                          <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleQc("PASS", g);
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
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setQcGarment(g);
                              }}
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
                      );
                    })}
                  </div>
                  )
                ) : (
                  /* PACKED GARMENTS VIEW */
                  packedGarments.length === 0 ? (
                    <div style={{ textAlign: "center", color: colors.textMuted, padding: 60 }}>
                      <div style={{ marginBottom: 8, color: colors.textMuted }}>
                        <Icons.Package size={32} />
                      </div>
                      No packed garments currently at facility. Complete QC inspection to move garments to Packed stage.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 14 }}>
                      {packedGarments.map((g) => {
                        const destLocId = g.originLocationId || g.order?.originLocationId;
                        const destLoc = allLocations.find((l) => l.id === destLocId);
                        const isManifested = !!g.custodyManifestId;

                        return (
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
                                <span
                                  style={{
                                    background: colors.successLight,
                                    color: colors.success,
                                    border: `1px solid ${colors.success}`,
                                    padding: "2px 8px",
                                    borderRadius: 4,
                                    fontSize: 11,
                                    fontWeight: 700,
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: 4,
                                  }}
                                >
                                  <Icons.Check size={11} />
                                  <span>PACKED</span>
                                </span>
                              </div>

                              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", marginTop: 8 }}>
                                {(() => {
                                  const img = getGarmentImageInfo(g);
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setInspectGarment({
                                          id: g.id,
                                          tagCode: g.tagCode,
                                          garmentType: g.garmentType,
                                          serviceKey: g.serviceKey,
                                          productionStage: "PACKED",
                                          colour: g.colour,
                                          brand: g.brand,
                                          declaredDamage: g.declaredDamage,
                                          lastQcNote: g.lastQcNote,
                                          orderNumber: g.order?.orderNumber,
                                          customerName: g.order?.customer?.name,
                                          customerMobile: g.order?.customer?.mobile,
                                          originStore: destLoc?.name,
                                          photos: g.photos,
                                          stainPhotoUrl: g.stainPhotoUrl,
                                        });
                                        setActivePhotoIndex(0);
                                      }}
                                      style={{
                                        width: 56,
                                        height: 56,
                                        borderRadius: 6,
                                        overflow: "hidden",
                                        flexShrink: 0,
                                        border: `1px solid ${colors.border}`,
                                        backgroundColor: colors.card,
                                        padding: 0,
                                        cursor: "pointer",
                                        position: "relative",
                                      }}
                                      title="Inspect finished garment photo"
                                    >
                                      <img src={img.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                      {img.isActualPhoto && (
                                        <span
                                          style={{
                                            position: "absolute",
                                            top: 2,
                                            right: 2,
                                            width: 6,
                                            height: 6,
                                            borderRadius: "50%",
                                            backgroundColor: colors.success,
                                          }}
                                        />
                                      )}
                                    </button>
                                  );
                                })()}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ fontSize: 14, fontWeight: 600 }}>
                                    {g.garmentType} — {g.serviceKey}
                                  </div>

                                  <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                                    Order: #{g.order?.orderNumber} ({g.order?.customer?.name})
                                  </div>

                                  {g.colour && <div style={{ fontSize: 12, color: colors.textSecondary }}>Colour: {g.colour}</div>}
                                </div>
                              </div>

                              <div style={{ marginTop: 8, fontSize: 12, color: colors.textSecondary }}>
                                Destination Store: <strong>{destLoc ? `${destLoc.name} (${destLoc.code})` : "Pickup Point"}</strong>
                              </div>

                              <div style={{ marginTop: 6, fontSize: 11, color: isManifested ? colors.accent : colors.success }}>
                                {isManifested ? "Assigned to Outbound Manifest" : "Ready for Van Dispatch"}
                              </div>
                            </div>

                            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                              <button
                                onClick={() => setQcGarment(g)}
                                style={{
                                  flex: 1,
                                  padding: "8px",
                                  background: colors.card,
                                  color: colors.danger,
                                  border: `1px solid ${colors.border}`,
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
                                <Icons.Refresh size={13} />
                                <span>Re-inspect / Rework</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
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
                        type="button"
                        onClick={() => handleQc("REWORK", qcGarment)}
                        style={{ flex: 1, padding: 10, background: colors.danger, color: "#fff", border: "none", borderRadius: 6, fontWeight: 600, cursor: "pointer", fontSize: 13 }}
                      >
                        Send Back to Wash
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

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
                      flexWrap: "wrap",
                      gap: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{d.locationName}</div>
                      <div style={{ fontSize: 11, color: colors.textMuted }}>Code: {d.locationCode}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 18, fontWeight: 700, color: colors.success }}>{d.readyGarments}</div>
                        <div style={{ fontSize: 10, color: colors.textMuted }}>Garments Packed</div>
                      </div>
                      {d.readyGarments > 0 && (
                        <button
                          onClick={() => handleCreateDispatchManifest(d.locationId, d.locationName)}
                          disabled={creatingManifestLoc === d.locationId}
                          style={{
                            padding: "6px 12px",
                            background: colors.accent,
                            color: "#fff",
                            border: "none",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            fontFamily: "inherit",
                          }}
                        >
                          <Icons.Truck size={14} />
                          <span>{creatingManifestLoc === d.locationId ? "Staging..." : "Create Dispatch"}</span>
                        </button>
                      )}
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

      {/* Hidden File Input for Mobile Camera / Photo Upload */}
      <input
        ref={stagePhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        style={{ display: "none" }}
        onChange={handleStagePhotoUpload}
      />

      {/* Garment Image Inspection & Photo Modal */}
      {inspectGarment && (() => {
        const imgInfo = getGarmentImageInfo(inspectGarment);
        const photosList = imgInfo.allPhotos;
        const currentPhoto = photosList[activePhotoIndex] || photosList[0] || { url: imgInfo.url, label: "Preview" };

        return (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.75)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setInspectGarment(null);
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: 12,
                maxWidth: 780,
                width: "100%",
                maxHeight: "90vh",
                overflowY: "auto",
                border: `1px solid ${colors.border}`,
                boxShadow: "0 20px 40px rgba(0, 0, 0, 0.4)",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Modal Header */}
              <div
                style={{
                  padding: "14px 20px",
                  borderBottom: `1px solid ${colors.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  backgroundColor: colors.cardSubtle,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "monospace", fontWeight: 700, fontSize: 15, color: colors.accent }}>
                    {inspectGarment.tagCode}
                  </span>
                  {inspectGarment.productionStage && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 4,
                        backgroundColor: colors.accentBg,
                        color: colors.accent,
                        textTransform: "uppercase",
                      }}
                    >
                      {inspectGarment.productionStage}
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      padding: "2px 6px",
                      borderRadius: 4,
                      backgroundColor: imgInfo.isActualPhoto ? colors.successLight : colors.card,
                      color: imgInfo.isActualPhoto ? colors.success : colors.textMuted,
                      border: `1px solid ${colors.border}`,
                    }}
                  >
                    {imgInfo.isActualPhoto ? "Uploaded Photo" : "Visual Catalog Reference"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectGarment(null)}
                  style={{
                    background: "none",
                    border: "none",
                    color: colors.textSecondary,
                    cursor: "pointer",
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              {/* Modal Content Grid */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
                  gap: 20,
                  padding: 20,
                }}
              >
                {/* Left Column: Image Viewer */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <div
                    style={{
                      width: "100%",
                      height: 320,
                      borderRadius: 8,
                      overflow: "hidden",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: "#111111",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      position: "relative",
                    }}
                  >
                    <img
                      src={currentPhoto.url}
                      alt={inspectGarment.garmentType}
                      style={{
                        maxWidth: "100%",
                        maxHeight: "100%",
                        objectFit: "contain",
                        display: "block",
                      }}
                    />
                    <div
                      style={{
                        position: "absolute",
                        bottom: 8,
                        left: 8,
                        padding: "3px 8px",
                        borderRadius: 4,
                        backgroundColor: "rgba(0,0,0,0.75)",
                        color: "#ffffff",
                        fontSize: 11,
                        fontWeight: 500,
                      }}
                    >
                      {currentPhoto.label}
                    </div>
                  </div>

                  {/* Multiple Photos Thumbnails Strip */}
                  {photosList.length > 1 && (
                    <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                      {photosList.map((p, idx) => (
                        <button
                          key={p.url + idx}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          style={{
                            width: 56,
                            height: 56,
                            borderRadius: 6,
                            overflow: "hidden",
                            border: activePhotoIndex === idx ? `2px solid ${colors.accent}` : `1px solid ${colors.border}`,
                            padding: 0,
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        >
                          <img src={p.url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Upload Stage Photo Action Button */}
                  <div>
                    <button
                      type="button"
                      onClick={() => stagePhotoInputRef.current?.click()}
                      disabled={uploadingStagePhoto}
                      style={{
                        width: "100%",
                        padding: "10px 14px",
                        borderRadius: 6,
                        border: `1px solid ${colors.accent}`,
                        background: colors.accentBg,
                        color: colors.accent,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: uploadingStagePhoto ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        fontFamily: "inherit",
                      }}
                    >
                      <Icons.Camera size={14} />
                      <span>{uploadingStagePhoto ? "Uploading Photo..." : "Capture / Upload Stage Photo"}</span>
                    </button>
                  </div>
                </div>

                {/* Right Column: Garment & Order Metadata */}
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: colors.textPrimary, marginBottom: 4 }}>
                      {inspectGarment.garmentType}
                    </div>
                    <div style={{ fontSize: 13, color: colors.textSecondary }}>
                      Service: <strong>{inspectGarment.serviceKey}</strong>
                    </div>
                  </div>

                  <div style={{ padding: "12px 14px", borderRadius: 8, backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: colors.textMuted, marginBottom: 6 }}>
                      Order & Customer Information
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: colors.textPrimary }}>
                      Order #{inspectGarment.orderNumber}
                    </div>
                    {inspectGarment.customerName && (
                      <div style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        Customer: <strong>{inspectGarment.customerName}</strong> ({inspectGarment.customerMobile})
                      </div>
                    )}
                    {inspectGarment.originStore && (
                      <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                        Origin Store: {inspectGarment.originStore}
                      </div>
                    )}
                  </div>

                  <div style={{ padding: "12px 14px", borderRadius: 8, backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}` }}>
                    <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: colors.textMuted, marginBottom: 6 }}>
                      Garment Attributes & Inspection Notes
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, fontSize: 12, marginBottom: 8 }}>
                      <div>
                        <span style={{ color: colors.textMuted }}>Colour:</span>{" "}
                        <strong>{inspectGarment.colour || "Standard"}</strong>
                      </div>
                      <div>
                        <span style={{ color: colors.textMuted }}>Brand:</span>{" "}
                        <strong>{inspectGarment.brand || "—"}</strong>
                      </div>
                    </div>

                    {inspectGarment.declaredDamage && (
                      <div style={{ marginTop: 6, padding: "8px 10px", borderRadius: 6, backgroundColor: colors.warningLight, border: `1px solid ${colors.warning}`, color: colors.warning, fontSize: 11 }}>
                        <strong>Intake Defect:</strong> {inspectGarment.declaredDamage}
                      </div>
                    )}

                    {inspectGarment.lastQcNote && (
                      <div style={{ marginTop: 6, padding: "8px 10px", borderRadius: 6, backgroundColor: colors.dangerLight, border: `1px solid ${colors.danger}`, color: colors.danger, fontSize: 11 }}>
                        <strong>Prior QC Note:</strong> {inspectGarment.lastQcNote}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </AppShell>
  );
}
