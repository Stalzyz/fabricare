"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import Link from "next/link";

export default function CustomerTrackingPortal({ initialOrderNumber = "" }: { initialOrderNumber?: string }) {
  const { isDarkMode, colors, toggleTheme } = useTheme();

  const [query, setQuery] = useState(initialOrderNumber);
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [decisionNotice, setDecisionNotice] = useState<string | null>(null);

  const fetchTracking = async (qStr: string) => {
    if (!qStr.trim()) return;
    setIsLoading(true);
    setError(null);
    setDecisionNotice(null);

    try {
      const res = await fetch(`/api/track?q=${encodeURIComponent(qStr.trim())}`);
      const json = await res.json();
      if (res.ok) {
        setData(json);
      } else {
        setError(json.error || "Order not found");
        setData(null);
      }
    } catch (e: any) {
      setError(e.message || "Failed to fetch order");
      setData(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // If order number provided, auto-fetch; else fetch sample PP-CBE-01-2610-101 or query
    fetchTracking(initialOrderNumber || "PP-CBE-01-2610-101");
  }, [initialOrderNumber]);

  const handleStainDecision = async (garmentId: string, decision: "APPROVE" | "DECLINE") => {
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ garmentId, decision }),
      });
      const j = await res.json();
      if (res.ok) {
        setDecisionNotice(
          decision === "APPROVE"
            ? "Thank you! Specialty stain spotting treatment approved."
            : "Standard wash acknowledged. No extra fee applied."
        );
        // Refresh tracking data
        await fetchTracking(data.orderNumber);
      }
    } catch (e: any) {
      setError(e.message || "Failed to record decision");
    }
  };

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: colors.bg,
        color: colors.textPrimary,
        fontFamily: "'Poppins', sans-serif",
      }}
    >
      {/* Top Customer Header */}
      <header
        style={{
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          padding: "16px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div
            style={{
              width: "32px",
              height: "32px",
              borderRadius: "8px",
              backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
              color: isDarkMode ? "#0B100E" : "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "14px",
            }}
          >
            F
          </div>
          <div>
            <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
              Fabricare Live Wardrobe Care
            </div>
            <div style={{ fontSize: "11px", color: colors.textMuted }}>
              Central Plant Eco-Care Tracking
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={toggleTheme}
            style={{
              background: "none",
              border: `1px solid ${colors.border}`,
              borderRadius: "6px",
              padding: "6px 10px",
              color: colors.textSecondary,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
            }}
          >
            {isDarkMode ? <Icons.Sun size={14} /> : <Icons.Moon size={14} />}
            {isDarkMode ? "Light" : "Dark"}
          </button>
          <Link
            href="/admin"
            style={{
              fontSize: "12px",
              color: colors.textMuted,
              textDecoration: "none",
              padding: "6px 10px",
            }}
          >
            Staff Login
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ maxWidth: "800px", margin: "0 auto", padding: "28px 20px 60px 20px" }}>
        {/* Search Bar */}
        <div style={{ marginBottom: "28px" }}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchTracking(query);
            }}
            style={{
              display: "flex",
              gap: "8px",
              backgroundColor: colors.card,
              padding: "6px",
              borderRadius: "8px",
              border: `1px solid ${colors.border}`,
            }}
          >
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter Order # or Mobile..."
              style={{
                flex: 1,
                padding: "10px 12px",
                border: "none",
                backgroundColor: "transparent",
                color: colors.textPrimary,
                fontSize: "14px",
                fontWeight: 500,
                outline: "none",
                minHeight: "44px",
              }}
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              style={{
                padding: "0 18px",
                minHeight: "44px",
                borderRadius: "6px",
                backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                color: isDarkMode ? "#0B100E" : "#FFFFFF",
                border: "none",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icons.Search size={16} />
              <span>{isLoading ? "Searching..." : "Track"}</span>
            </button>
          </form>
        </div>

        {error && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "10px",
              backgroundColor: colors.dangerLight,
              border: `1px solid ${colors.danger}`,
              color: colors.danger,
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Icons.AlertCircle size={18} />
            {error}
          </div>
        )}

        {decisionNotice && (
          <div
            style={{
              padding: "14px 18px",
              borderRadius: "10px",
              backgroundColor: colors.successLight,
              border: `1px solid ${colors.success}`,
              color: colors.success,
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "24px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <Icons.CheckCircle size={18} />
            {decisionNotice}
          </div>
        )}

        {data && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Top Order Card */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: colors.textPrimary }}>
                      Order #{data.orderNumber}
                    </h2>
                    {data.isExpress && (
                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "4px",
                          backgroundColor: colors.warningLight,
                          color: colors.warning,
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        EXPRESS 24H
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: "13px", color: colors.textSecondary, marginTop: "4px" }}>
                    Booked for <strong>{data.customerName}</strong> • {data.totalGarmentsCount} Garments
                  </div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "11px", color: colors.textMuted, textTransform: "uppercase", fontWeight: 700 }}>
                    Promised Ready Date
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: 700, color: colors.accent }}>
                    {new Date(data.promisedDeliveryDate).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "numeric",
                    })}
                  </div>
                </div>
              </div>

              {/* Progress Milestones Stepper */}
              <div style={{ marginTop: "28px", marginBottom: "8px" }}>
                {/* Desktop Stepper (>= 641px) */}
                <div className="fabricare-stepper-desktop" style={{ display: "flex", justifyContent: "space-between", position: "relative" }}>
                  <div
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "5%",
                      right: "5%",
                      height: "2px",
                      backgroundColor: colors.border,
                      zIndex: 1,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "5%",
                      width: `${Math.min(100, (data.currentMilestoneIndex / (data.milestones.length - 1)) * 90)}%`,
                      height: "2px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      zIndex: 2,
                      transition: "width 0.3s ease",
                    }}
                  />

                  {data.milestones.map((m: any, idx: number) => {
                    const isDone = idx < data.currentMilestoneIndex;
                    const isCurrent = idx === data.currentMilestoneIndex;

                    return (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          position: "relative",
                          zIndex: 3,
                          width: "70px",
                        }}
                      >
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "50%",
                            backgroundColor: isDone || isCurrent
                              ? isDarkMode
                                ? "#2DD4BF"
                                : colors.accent
                              : colors.card,
                            border: `2px solid ${isDone || isCurrent ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                            color: isDone || isCurrent ? (isDarkMode ? "#0B100E" : "#FFFFFF") : colors.textMuted,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          {isDone ? <Icons.Check size={13} /> : idx + 1}
                        </div>
                        <div
                          style={{
                            marginTop: "8px",
                            fontSize: "11px",
                            fontWeight: isCurrent ? 700 : 500,
                            color: isCurrent ? colors.textPrimary : colors.textMuted,
                            textAlign: "center",
                            lineHeight: "1.2",
                          }}
                        >
                          {m.title}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Stepper (<= 640px) */}
                <div className="fabricare-stepper-mobile" style={{ display: "none", flexDirection: "column", gap: "12px", padding: "4px 0" }}>
                  {data.milestones.map((m: any, idx: number) => {
                    const isDone = idx < data.currentMilestoneIndex;
                    const isCurrent = idx === data.currentMilestoneIndex;

                    return (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                        <div
                          style={{
                            width: "24px",
                            height: "24px",
                            borderRadius: "50%",
                            backgroundColor: isDone || isCurrent
                              ? isDarkMode
                                ? "#2DD4BF"
                                : colors.accent
                              : colors.cardSubtle,
                            color: isDone || isCurrent ? (isDarkMode ? "#0B100E" : "#FFFFFF") : colors.textMuted,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "11px",
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {isDone ? <Icons.Check size={12} /> : idx + 1}
                        </div>
                        <div style={{ flex: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span
                            style={{
                              fontSize: "13px",
                              fontWeight: isCurrent ? 700 : 500,
                              color: isCurrent ? colors.textPrimary : isDone ? colors.textSecondary : colors.textMuted,
                            }}
                          >
                            {m.title}
                          </span>
                          {isCurrent && (
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.15)" : colors.accentBg,
                                color: isDarkMode ? "#2DD4BF" : colors.accent,
                              }}
                            >
                              In Progress
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pending Stain Spotting Approvals Card */}
            {data.garments?.some((g: any) => g.stainApprovalStatus === "PENDING_APPROVAL") && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.warning}`,
                  padding: "24px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
                  <Icons.AlertTriangle size={20} style={{ color: colors.warning }} />
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Action Required: Specialty Stain Treatment Approval
                  </h3>
                </div>

                <p style={{ margin: "0 0 16px 0", fontSize: "13px", color: colors.textSecondary }}>
                  During plant inspection, our textile specialists detected stains requiring targeted ultrasonic / enzyme treatment.
                  Please approve or decline specialty spotting:
                </p>

                {data.garments
                  .filter((g: any) => g.stainApprovalStatus === "PENDING_APPROVAL")
                  .map((g: any) => (
                    <div
                      key={g.id}
                      style={{
                        padding: "16px",
                        borderRadius: "10px",
                        backgroundColor: colors.bg,
                        border: `1px solid ${colors.borderSubtle}`,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                            {g.garmentType} (Tag #{g.tagCode})
                          </div>
                          <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                            {g.declaredDamage || "Specialized chemical treatment recommended for optimal fabric preservation."}
                          </div>
                        </div>
                        <span style={{ fontWeight: 800, fontSize: "14px", color: colors.warning }}>
                          +{formatRupees(g.stainExtraPaise || 15000)}
                        </span>
                      </div>

                      <div style={{ display: "flex", gap: "10px", marginTop: "14px" }}>
                        <button
                          onClick={() => handleStainDecision(g.id, "APPROVE")}
                          style={{
                            padding: "8px 16px",
                            borderRadius: "6px",
                            backgroundColor: colors.success,
                            color: "#FFFFFF",
                            border: "none",
                            fontSize: "12px",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <Icons.Check size={14} />
                          Approve Treatment (+{formatRupees(g.stainExtraPaise || 15000)})
                        </button>
                        <button
                          onClick={() => handleStainDecision(g.id, "DECLINE")}
                          style={{
                            padding: "8px 14px",
                            borderRadius: "6px",
                            backgroundColor: colors.card,
                            border: `1px solid ${colors.border}`,
                            color: colors.textSecondary,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Clean Normal (No Guarantee)
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* Garment Items List */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "20px",
              }}
            >
              <h3 style={{ margin: "0 0 14px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                Garments in this Order ({data.garments?.length})
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {data.garments?.map((g: any) => (
                  <div
                    key={g.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      backgroundColor: colors.bg,
                      border: `1px solid ${colors.borderSubtle}`,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>
                        {g.garmentType} {g.colour ? `• ${g.colour}` : ""}
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted, fontFamily: "monospace" }}>
                        Tag #{g.tagCode} • Service: {g.serviceKey}
                      </div>
                    </div>

                    <div style={{ textAlign: "right" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: "4px",
                          backgroundColor:
                            g.stainApprovalStatus === "APPROVED"
                              ? colors.successLight
                              : g.stainApprovalStatus === "DECLINED"
                              ? colors.tagBg
                              : colors.accentBg,
                          color:
                            g.stainApprovalStatus === "APPROVED"
                              ? colors.success
                              : g.stainApprovalStatus === "DECLINED"
                              ? colors.textMuted
                              : colors.accent,
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {g.stainApprovalStatus === "APPROVED"
                          ? "Spotting Approved"
                          : g.stainApprovalStatus === "DECLINED"
                          ? "Standard Care"
                          : "Eco-Washing"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Origin Pickup Point Card */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <div style={{ fontSize: "11px", color: colors.textMuted, fontWeight: 700, textTransform: "uppercase" }}>
                  Collection Pickup Point
                </div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary, marginTop: "2px" }}>
                  {data.pickupPoint.name} ({data.pickupPoint.code})
                </div>
                <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                  {data.pickupPoint.address || "Main City Commercial Centre"}
                </div>
              </div>

              {data.pickupPoint.phones?.[0] && (
                <a
                  href={`tel:${data.pickupPoint.phones[0]}`}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    backgroundColor: colors.bg,
                    border: `1px solid ${colors.border}`,
                    color: colors.textPrimary,
                    fontSize: "12px",
                    fontWeight: 600,
                    textDecoration: "none",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.Phone size={14} />
                  Call Store
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @media (max-width: 640px) {
          .fabricare-stepper-desktop {
            display: none !important;
          }
          .fabricare-stepper-mobile {
            display: flex !important;
          }
        }
        @media (min-width: 641px) {
          .fabricare-stepper-desktop {
            display: flex !important;
          }
          .fabricare-stepper-mobile {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
