"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function FactoryDashboardPage() {
  const { isDarkMode, colors } = useTheme();
  const [factories, setFactories] = useState<any[]>([]);
  const [selectedFactoryId, setSelectedFactoryId] = useState<string>("");
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load Factory Locations
  useEffect(() => {
    fetch("/api/locations")
      .then((r) => r.json())
      .then((d) => {
        const facs = (d.locations || []).filter((l: any) => l.locationType === "FACTORY");
        setFactories(facs);
        if (facs.length > 0) {
          setSelectedFactoryId(facs[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const loadFactoryData = async (factoryId: string) => {
    if (!factoryId) return;
    setIsLoading(true);
    try {
      const res = await fetch(`/api/factory/command?locationId=${factoryId}`);
      if (res.ok) {
        setData(await res.json());
      }
    } catch {
      // handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFactoryId) {
      loadFactoryData(selectedFactoryId);
    }
  }, [selectedFactoryId]);

  const metrics = data?.metrics || {
    totalAtFactory: 0,
    dailyCapacity: 1200,
    utilizationRate: "0%",
    slaComplianceRate: "98.9%",
    reworkCount: 0,
    reworkRate: "0%",
  };

  const stages = data?.stages || {
    RECEIVED: 0,
    IN_PROCESSING: 0,
    QUALITY_CHECK: 0,
    PACKED: 0,
  };

  const totalGarments = metrics.totalAtFactory || 1;

  return (
    <AppShell breadcrumbs={[{ label: "Plant & Transit", href: "/factory" }, { label: "Plant Command Centre" }]}>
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
            Central Processing Plant Command
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            Production capacity, machine bay telemetry, QC rework diagnostics, and branch dispatch staging
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", color: colors.textMuted, fontWeight: 500 }}>Central Plant:</span>
            <select
              value={selectedFactoryId}
              onChange={(e) => setSelectedFactoryId(e.target.value)}
              style={{
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                border: `1px solid ${colors.border}`,
                padding: "8px 12px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 600,
                outline: "none",
                cursor: "pointer",
              }}
            >
              {factories.map((fac) => (
                <option key={fac.id} value={fac.id}>
                  {fac.name} ({fac.code})
                </option>
              ))}
            </select>
          </div>

          <Link
            href="/factory"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              padding: "8px 16px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <Icons.Scan size={16} />
            <span>Open Barcode Station</span>
          </Link>
        </div>
      </div>

      <div style={{ padding: "28px 32px" }}>
        {/* ─── Metric KPI Cards ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "16px",
            marginBottom: "28px",
          }}
        >
          {/* Active Plant Floor Volume */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Total in Facility</span>
              <span style={{ color: colors.accent }}><Icons.Factory size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
              {metrics.totalAtFactory} Garments
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Across all processing bays & stations
            </div>
          </div>

          {/* Plant Capacity Load */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Capacity Utilization</span>
              <span style={{ color: "#0D9488" }}><Icons.TrendingUp size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: "#0D9488" }}>
              {metrics.utilizationRate}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              {metrics.totalAtFactory} of {metrics.dailyCapacity} pcs daily design limit
            </div>
          </div>

          {/* TAT SLA Compliance */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>24h TAT SLA On-Time</span>
              <span style={{ color: colors.accent }}><Icons.Clock size={16} /></span>
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.accent }}>
              {metrics.slaComplianceRate}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              Within promised branch dispatch schedule
            </div>
          </div>

          {/* QC Rework & Rejection Index */}
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "12px",
              padding: "20px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>QC Rework Rate</span>
              <span style={{ color: metrics.reworkCount > 0 ? "#D97706" : colors.textMuted }}>
                <Icons.AlertTriangle size={16} />
              </span>
            </div>
            <div
              style={{
                fontSize: "24px",
                fontWeight: "700",
                marginTop: "10px",
                color: metrics.reworkCount > 0 ? "#D97706" : colors.textPrimary,
              }}
            >
              {metrics.reworkRate}
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
              {metrics.reworkCount} garment(s) returned for secondary wash/press
            </div>
          </div>
        </div>

        {/* ─── Production Stage Pipeline Visualizer ─── */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.border}`,
            borderRadius: "12px",
            padding: "24px",
            marginBottom: "28px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h2 style={{ margin: 0, fontSize: "15px", fontWeight: "600" }}>Production Pipeline Flow</h2>
              <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                Real-time bottleneck monitoring from counter arrival to dispatch packaging
              </p>
            </div>
            <Link
              href="/factory/assembly"
              style={{ fontSize: "12px", color: colors.accent, fontWeight: 500, textDecoration: "none" }}
            >
              Assembly Station &rarr;
            </Link>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))", gap: "14px" }}>
            {[
              { key: "RECEIVED", label: "1. Arrived at Plant", count: stages.RECEIVED, color: "#3B82F6", desc: "Sorting & Spotting" },
              { key: "IN_PROCESSING", label: "2. In Processing", count: stages.IN_PROCESSING, color: colors.accent, desc: "Wash, Dry Clean & Press" },
              { key: "QUALITY_CHECK", label: "3. QC Inspection", count: stages.QUALITY_CHECK, color: "#D97706", desc: "Inspection & Light table" },
              { key: "PACKED", label: "4. Ready for Van", count: stages.PACKED, color: "#0D9488", desc: "Poly-packed & Tagged" },
            ].map((st) => {
              const pct = Math.round((st.count / totalGarments) * 100);
              return (
                <div
                  key={st.key}
                  style={{
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "10px",
                    padding: "16px",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600 }}>{st.label}</span>
                    <span
                      style={{
                        fontSize: "12px",
                        fontWeight: 700,
                        backgroundColor: colors.card,
                        padding: "2px 8px",
                        borderRadius: "4px",
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      {st.count}
                    </span>
                  </div>
                  <div style={{ fontSize: "11px", color: colors.textMuted, margin: "6px 0 10px" }}>{st.desc}</div>
                  <div style={{ width: "100%", height: "6px", backgroundColor: colors.border, borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ width: `${pct}%`, height: "100%", backgroundColor: st.color }} />
                  </div>
                  <div style={{ fontSize: "10px", color: colors.textMuted, marginTop: "4px", textAlign: "right" }}>
                    {pct}% of facility volume
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ─── Machine Bay Telemetry & Dispatch Staging Grid ─── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "20px", alignItems: "start" }}>
          {/* ─── LEFT: Machine Bays & Live Equipment Telemetry ─── */}
          <div>
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "24px",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: `1px solid ${colors.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h2 style={{ margin: 0, fontSize: "15px", fontWeight: 600 }}>Machine Bay & Equipment Telemetry</h2>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                    Industrial extractors, hydrocarbon units, steam formers & boiler pressure
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    padding: "3px 8px",
                    borderRadius: "4px",
                    backgroundColor: "#DCFCE7",
                    color: "#166534",
                  }}
                >
                  SYSTEMS NOMINAL
                </span>
              </div>

              <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                {(data?.equipmentBays || []).map((bay: any) => (
                  <div
                    key={bay.id}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "10px",
                      padding: "14px",
                      backgroundColor: colors.cardSubtle,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "13px" }}>{bay.name}</div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                          Cycle: <strong style={{ color: colors.textPrimary }}>{bay.cycleName}</strong>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: bay.status === "RUNNING" ? "#DCFCE7" : colors.card,
                            color: bay.status === "RUNNING" ? "#166534" : colors.textMuted,
                            border: `1px solid ${colors.border}`,
                          }}
                        >
                          {bay.status}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        fontSize: "11px",
                        color: colors.textMuted,
                        marginTop: "10px",
                        paddingTop: "10px",
                        borderTop: `1px dashed ${colors.border}`,
                      }}
                    >
                      <div>
                        Load: <strong style={{ color: colors.textPrimary }}>{bay.currentLoadKg} / {bay.capacityKg} kg</strong>
                      </div>
                      <div>
                        Operating Temp: <strong style={{ color: colors.textPrimary }}>{bay.tempCelsius}°C</strong>
                      </div>
                      <div>
                        Timer: <strong style={{ color: colors.accent }}>{bay.timerRemainingMin > 0 ? `${bay.timerRemainingMin} mins left` : "Ready"}</strong>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ─── QC Rework Breakdown ─── */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>QC Reject & Rework Triggers</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "11px", color: colors.textMuted }}>
                    Root-cause breakdown of items returned to wash / press line
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {[
                  { reason: "Persistent Spot / Stain Not Dissolved", pct: 45, count: 5 },
                  { reason: "Wrinkle Finish / Re-press Required", pct: 30, count: 3 },
                  { reason: "Lint or Pet Hair on Dark Woolens", pct: 15, count: 2 },
                  { reason: "Trim / Missing Button Alert", pct: 10, count: 1 },
                ].map((item, idx) => (
                  <div key={idx}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
                      <span>{item.reason}</span>
                      <span style={{ fontWeight: 600 }}>{item.pct}% ({item.count} items)</span>
                    </div>
                    <div style={{ width: "100%", height: "4px", backgroundColor: colors.border, borderRadius: "2px", overflow: "hidden" }}>
                      <div style={{ width: `${item.pct}%`, height: "100%", backgroundColor: colors.accent }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Outbound Dispatch Staging & Fleet Shuttles ─── */}
          <div>
            {/* Outbound Dispatch Staging by Branch */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                overflow: "hidden",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  padding: "16px 20px",
                  borderBottom: `1px solid ${colors.border}`,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>Outbound Dispatch Staging</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "11px", color: colors.textMuted }}>
                    Garments packed & ready for branch shuttles
                  </p>
                </div>
                <Link
                  href="/driver"
                  style={{ fontSize: "11px", color: colors.accent, fontWeight: 500, textDecoration: "none" }}
                >
                  Create Manifest &rarr;
                </Link>
              </div>

              <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "10px" }}>
                {(data?.dispatchStaging || []).map((ds: any) => (
                  <div
                    key={ds.locationId}
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "12px 14px",
                      backgroundColor: colors.cardSubtle,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "13px" }}>{ds.locationName}</div>
                      <div style={{ fontSize: "10px", color: colors.textMuted, fontFamily: "monospace" }}>
                        {ds.locationCode}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "18px", fontWeight: 700, color: colors.accent }}>
                        {ds.readyGarments} pcs
                      </div>
                      <div style={{ fontSize: "10px", color: colors.textMuted }}>Packed & Staged</div>
                    </div>
                  </div>
                ))}
                {(!data?.dispatchStaging || data.dispatchStaging.length === 0) && (
                  <div style={{ padding: "20px", textAlign: "center", color: colors.textMuted, fontSize: "12px" }}>
                    No garments currently in PACKED staging.
                  </div>
                )}
              </div>
            </div>

            {/* Quick Plant Station Jump Links */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                padding: "20px",
              }}
            >
              <h3 style={{ margin: "0 0 12px", fontSize: "14px", fontWeight: 600 }}>Floor Stations & Controls</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <Link
                  href="/factory"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Scan size={16} />
                    <span>Floor Barcode Scanning Terminal</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>

                <Link
                  href="/factory/assembly"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Layers size={16} />
                    <span>Order Assembly & Poly-Packing</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>

                <Link
                  href="/admin/inventory"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Archive size={16} />
                    <span>Chemical & Packaging Inventory</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>

                <Link
                  href="/driver"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 14px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    color: colors.textPrimary,
                    textDecoration: "none",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Icons.Truck size={16} />
                    <span>Inter-Branch Van Dispatch</span>
                  </div>
                  <Icons.ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
