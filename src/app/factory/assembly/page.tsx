"use client";

import React, { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function OrderAssemblyPage() {
  const { isDarkMode, colors } = useTheme();

  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [scanInput, setScanInput] = useState("");
  const [isScanning, setIsScanning] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<any | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Selected Order for Inspector
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  // Seal Order Modal
  const [sealModalOrder, setSealModalOrder] = useState<any | null>(null);
  const [isSealing, setIsSealing] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  const loadAssemblyData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/factory/assembly");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.assemblyList?.length > 0 && !selectedOrder) {
          setSelectedOrder(json.assemblyList[0]);
        }
      }
    } catch (e) {
      console.error("Assembly data fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAssemblyData();
  }, []);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;

    setIsScanning(true);
    setScanError(null);
    setLastScanResult(null);

    try {
      const res = await fetch("/api/factory/assembly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "scan_garment",
          payload: { tagCode: scanInput.trim() },
        }),
      });

      const resJson = await res.json();
      if (res.ok && resJson.ok !== false && !resJson.error) {
        setLastScanResult(resJson);
        setScanInput("");
        await loadAssemblyData();
        // Select the scanned order
        if (data?.assemblyList) {
          const match = data.assemblyList.find((a: any) => a.orderNumber === resJson.orderNumber);
          if (match) setSelectedOrder(match);
        }
      } else {
        setScanError(resJson.error || "Failed to scan garment");
      }
    } catch (err: any) {
      setScanError(err.message || "Network error");
    } finally {
      setIsScanning(false);
      inputRef.current?.focus();
    }
  };

  const handlePackAndSeal = async (orderId: string) => {
    setIsSealing(true);
    try {
      const res = await fetch("/api/factory/assembly", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pack_and_seal_order",
          payload: { orderId },
        }),
      });

      if (res.ok) {
        setSealModalOrder(null);
        await loadAssemblyData();
      }
    } catch (e) {
      console.error("Seal order error:", e);
    } finally {
      setIsSealing(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[{ label: "Plant & Transit", href: "/factory" }, { label: "Order Assembly" }]}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            onClick={loadAssemblyData}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              borderRadius: "6px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: colors.textSecondary,
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <Icons.Refresh size={14} />
            Refresh
          </button>
        </div>
      }
    >
      <div style={{ maxWidth: "1400px", margin: "0 auto", padding: "0 clamp(12px, 2.5vw, 24px) 60px", boxSizing: "border-box" }}>
        {/* Header */}
        <div style={{ marginBottom: "16px" }}>
          <h1
            style={{
              fontSize: "clamp(18px, 3.5vw, 24px)",
              fontWeight: 700,
              color: colors.textPrimary,
              margin: "0 0 4px 0",
              letterSpacing: "-0.02em",
            }}
          >
            Order Assembly & Garment Consolidator
          </h1>
          <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
            Rack slot matching engine to ensure 100% of order garments are gathered before bagging and dispatch.
          </p>
        </div>

        {/* Barcode / Tag Scan Intake Bar - Mobile-First Responsive */}
        <div
          style={{
            backgroundColor: colors.card,
            borderRadius: "12px",
            border: `1px solid ${colors.border}`,
            padding: "clamp(12px, 2.5vw, 16px)",
            marginBottom: "18px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <form
            onSubmit={handleScanSubmit}
            style={{
              display: "flex",
              gap: "8px",
              width: "100%",
              flexWrap: "wrap",
              alignItems: "stretch",
            }}
          >
            <div style={{ position: "relative", flex: "1 1 200px", minWidth: 0 }}>
              <input
                ref={inputRef}
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="Scan or enter Tag Code / Order #..."
                autoFocus
                style={{
                  width: "100%",
                  height: "44px",
                  padding: "8px 12px 8px 38px",
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.bg,
                  color: colors.textPrimary,
                  fontSize: "16px",
                  fontWeight: 500,
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "13px",
                  color: colors.accent,
                  pointerEvents: "none",
                  display: "flex",
                }}
              >
                <Icons.Scan size={18} />
              </span>
            </div>
            <button
              type="submit"
              disabled={isScanning || !scanInput.trim()}
              style={{
                flex: "0 0 auto",
                minWidth: "110px",
                height: "44px",
                padding: "0 18px",
                borderRadius: "8px",
                backgroundColor: colors.accent,
                color: "#FFFFFF",
                border: "none",
                fontSize: "13.5px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                fontFamily: "inherit",
              }}
            >
              <Icons.Tag size={15} />
              <span>{isScanning ? "Matching..." : "Scan Tag"}</span>
            </button>
          </form>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
              paddingTop: "6px",
              borderTop: `1px solid ${colors.border}`,
              fontSize: "12px",
            }}
          >
            <div style={{ color: colors.textMuted }}>
              Active Slots: <strong style={{ color: colors.textPrimary }}>{data?.stats?.totalActiveOrders || 0}</strong>
            </div>
            <div style={{ color: colors.success, fontWeight: 700 }}>
              Ready to Seal: {data?.stats?.readyToPackCount || 0} Orders
            </div>
          </div>
        </div>

        {/* Scan Feedback Banner */}
        {lastScanResult && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "10px",
              backgroundColor: colors.successLight,
              border: `1px solid ${colors.success}`,
              color: colors.textPrimary,
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <Icons.CheckCircle size={22} style={{ color: colors.success }} />
              <div>
                <div style={{ fontWeight: 700, fontSize: "14px", color: colors.success }}>
                  Matched to {lastScanResult.assignedSlot} for Order #{lastScanResult.orderNumber} ({lastScanResult.customerName})
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                  Progress: {lastScanResult.assembledCount} of {lastScanResult.totalCount} garments gathered
                  {lastScanResult.isComplete && " • ALL GARMENTS PRESENT!"}
                </div>
              </div>
            </div>
            {lastScanResult.isComplete && (
              <span
                style={{
                  padding: "4px 10px",
                  borderRadius: "6px",
                  backgroundColor: colors.success,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "11px",
                }}
              >
                100% GATHERED
              </span>
            )}
          </div>
        )}

        {scanError && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "8px",
              backgroundColor: colors.dangerLight,
              border: `1px solid ${colors.danger}`,
              color: colors.danger,
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "20px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Icons.AlertCircle size={18} />
            {scanError}
          </div>
        )}

        {/* Main 2-Column Split: Rack Bins vs Order Inspector */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "20px" }}>
          {/* Left Column: Active Rack Bins */}
          <div>
            <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textMuted, marginBottom: "12px" }}>
              ACTIVE ASSEMBLY RACKS & BINS
            </div>

            {isLoading ? (
              <div style={{ padding: "40px", textAlign: "center", color: colors.textMuted }}>
                <Icons.Refresh size={20} style={{ animation: "spin 1s linear infinite" }} />
                <div style={{ marginTop: "10px", fontSize: "13px" }}>Loading Assembly Rack Grid...</div>
              </div>
            ) : (data?.assemblyList || []).length === 0 ? (
              <div
                style={{
                  padding: "40px",
                  textAlign: "center",
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  color: colors.textMuted,
                  fontSize: "13px",
                }}
              >
                No active orders in consolidation. Scan any incoming garment tag to assign an assembly bin.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {data.assemblyList.map((item: any) => {
                  const isSelected = selectedOrder?.orderId === item.orderId;
                  const pct = Math.round((item.assembledCount / item.totalCount) * 100);

                  return (
                    <div
                      key={item.orderId}
                      onClick={() => setSelectedOrder(item)}
                      style={{
                        padding: "16px",
                        borderRadius: "10px",
                        backgroundColor: colors.card,
                        border: `1px solid ${isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                      }}
                    >
                      {/* Slot Badge */}
                      <div
                        style={{
                          width: "60px",
                          height: "60px",
                          borderRadius: "8px",
                          backgroundColor: item.isComplete
                            ? colors.successLight
                            : isDarkMode
                            ? "rgba(45, 212, 191, 0.12)"
                            : colors.accentBg,
                          border: `1px solid ${item.isComplete ? colors.success : colors.border}`,
                          color: item.isComplete ? colors.success : colors.accent,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.04em" }}>SLOT</span>
                        <span style={{ fontSize: "14px", fontWeight: 800 }}>{item.slot?.replace("SLOT-", "") || "AUTO"}</span>
                      </div>

                      {/* Order Info & Progress */}
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                          <span style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                            #{item.orderNumber} • {item.customerName}
                          </span>
                          <span
                            style={{
                              padding: "2px 8px",
                              borderRadius: "4px",
                              fontSize: "11px",
                              fontWeight: 700,
                              backgroundColor: item.isComplete ? colors.successLight : colors.warningLight,
                              color: item.isComplete ? colors.success : colors.warning,
                            }}
                          >
                            {item.isComplete ? "100% READY" : `${item.assembledCount} of ${item.totalCount} GATHERED`}
                          </span>
                        </div>

                        <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "8px" }}>
                          Origin: {item.locationCode} ({item.locationName})
                          {!item.isComplete && ` • Missing ${item.missingCount} garment(s)`}
                        </div>

                        {/* Progress Bar */}
                        <div
                          style={{
                            width: "100%",
                            height: "6px",
                            borderRadius: "3px",
                            backgroundColor: colors.bg,
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              backgroundColor: item.isComplete ? colors.success : colors.accent,
                              borderRadius: "3px",
                            }}
                          />
                        </div>
                      </div>

                      {/* Seal Action Button */}
                      {item.isComplete && item.status !== "PACKED" && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSealModalOrder(item);
                          }}
                          style={{
                            padding: "8px 12px",
                            borderRadius: "6px",
                            backgroundColor: colors.success,
                            color: "#FFFFFF",
                            border: "none",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Seal & Pack
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Selected Order Inspector */}
          <div>
            <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textMuted, marginBottom: "12px" }}>
              CONSOLIDATION INSPECTOR
            </div>

            {selectedOrder ? (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "20px",
                }}
              >
                <div style={{ borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "14px", marginBottom: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                        Order #{selectedOrder.orderNumber}
                      </div>
                      <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                        Customer: {selectedOrder.customerName} ({selectedOrder.customerMobile})
                      </div>
                    </div>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: "6px",
                        backgroundColor: colors.accentBg,
                        color: colors.accent,
                        fontWeight: 800,
                        fontSize: "12px",
                      }}
                    >
                      {selectedOrder.slot || "Unassigned"}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: "12px", fontWeight: 700, color: colors.textMuted, marginBottom: "10px" }}>
                  GARMENT CHECKLIST ({selectedOrder.assembledCount}/{selectedOrder.totalCount})
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {selectedOrder.garments?.map((g: any) => (
                    <div
                      key={g.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: g.isAssembled ? (isDarkMode ? "rgba(52, 211, 153, 0.08)" : colors.successLight) : colors.bg,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div
                          style={{
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            backgroundColor: g.isAssembled ? colors.success : colors.tagBg,
                            color: g.isAssembled ? "#FFFFFF" : colors.textMuted,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {g.isAssembled ? <Icons.Check size={12} /> : <span style={{ fontSize: "10px" }}>—</span>}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>
                            {g.garmentType} {g.colour ? `(${g.colour})` : ""}
                          </div>
                          <div style={{ fontSize: "11px", color: colors.textMuted, fontFamily: "monospace" }}>
                            {g.tagCode} • {g.serviceKey}
                          </div>
                        </div>
                      </div>

                      <div>
                        {g.isAssembled ? (
                          <span style={{ fontSize: "11px", fontWeight: 700, color: colors.success }}>
                            At Bin
                          </span>
                        ) : (
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: colors.warningLight,
                              color: colors.warning,
                              fontSize: "10px",
                              fontWeight: 700,
                            }}
                          >
                            In {g.productionStage || "Plant"}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedOrder.isComplete && selectedOrder.status !== "PACKED" && (
                  <div style={{ marginTop: "20px" }}>
                    <button
                      onClick={() => setSealModalOrder(selectedOrder)}
                      style={{
                        width: "100%",
                        padding: "12px",
                        borderRadius: "8px",
                        backgroundColor: colors.success,
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: "13px",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                      }}
                    >
                      <Icons.CheckCircle size={16} />
                      Seal & Dispense Master Hanger Tag
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div
                style={{
                  padding: "40px 20px",
                  textAlign: "center",
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  color: colors.textMuted,
                  fontSize: "13px",
                }}
              >
                Select an assembly rack slot to inspect individual garment locations.
              </div>
            )}
          </div>
        </div>

        {/* Master Hanger Seal Modal */}
        {sealModalOrder && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Master Dispatch Hanger Seal"
              style={{
                width: "100%",
                maxWidth: "460px",
                backgroundColor: colors.card,
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Master Dispatch Hanger Seal
                </h3>
                <button
                  type="button"
                  aria-label="Close modal"
                  onClick={() => setSealModalOrder(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted, minWidth: "36px", minHeight: "36px", display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              {/* Printable Thermal Hanger Slip Preview */}
              <div
                style={{
                  padding: "16px",
                  borderRadius: "8px",
                  border: `1px dashed ${colors.border}`,
                  backgroundColor: colors.bg,
                  fontFamily: "monospace",
                  fontSize: "12px",
                  lineHeight: "1.6",
                  color: colors.textPrimary,
                  textAlign: "center",
                  marginBottom: "20px",
                }}
              >
                <div style={{ fontWeight: 800, fontSize: "15px" }}>FABRICARE MASTER PACK SEAL</div>
                <div style={{ margin: "6px 0", borderBottom: `1px solid ${colors.border}` }} />
                <div style={{ fontSize: "14px", fontWeight: 700 }}>ORDER #{sealModalOrder.orderNumber}</div>
                <div>CUSTOMER: {sealModalOrder.customerName}</div>
                <div>DESTINATION: {sealModalOrder.locationCode}</div>
                <div style={{ fontWeight: 800, fontSize: "13px", marginTop: "6px" }}>
                  {sealModalOrder.totalCount} OF {sealModalOrder.totalCount} PIECES VERIFIED (100%)
                </div>
                <div style={{ margin: "6px 0", borderBottom: `1px solid ${colors.border}` }} />
                <div style={{ fontSize: "11px", color: colors.textMuted }}>
                  SEAL CODE: SEAL-{sealModalOrder.orderNumber}-OK
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setSealModalOrder(null)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textSecondary,
                    fontSize: "13px",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  disabled={isSealing}
                  onClick={() => handlePackAndSeal(sealModalOrder.orderId)}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: colors.success,
                    color: "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {isSealing ? "Sealing..." : "Confirm & Pack Order"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
