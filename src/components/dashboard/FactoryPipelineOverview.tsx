"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

export interface FactoryPipelineData {
  incoming: number;
  sorting: number;
  cleaning: number;
  ironing: number;
  qualityCheck: number;
  packing: number;
  readyForDispatch: number;
  totalActive: number;
}

interface FactoryPipelineOverviewProps {
  pipeline: FactoryPipelineData;
}

export function FactoryPipelineOverview({ pipeline }: FactoryPipelineOverviewProps) {
  const { isDarkMode, colors } = useTheme();

  const stages = [
    { key: "incoming", label: "Incoming Garments", count: pipeline.incoming, icon: <Icons.Truck size={15} />, note: "In transit / drop chute" },
    { key: "sorting", label: "Sorting", count: pipeline.sorting, icon: <Icons.Tag size={15} />, note: "Tag verification & binning" },
    { key: "cleaning", label: "Cleaning", count: pipeline.cleaning, icon: <Icons.Factory size={15} />, note: "Hydro-wash & dry-clean drum" },
    { key: "ironing", label: "Ironing", count: pipeline.ironing, icon: <Icons.Zap size={15} />, note: "Steam formers & utility press" },
    { key: "qualityCheck", label: "Quality Check", count: pipeline.qualityCheck, icon: <Icons.CheckCircle size={15} />, note: "Stain inspection & touchup" },
    { key: "packing", label: "Packing", count: pipeline.packing, icon: <Icons.Archive size={15} />, note: "Garment bag seal & hanger" },
    { key: "readyForDispatch", label: "Ready for Dispatch", count: pipeline.readyForDispatch, icon: <Icons.Check size={15} />, note: "Outward manifest stage" },
  ];

  return (
    <div
      style={{
        backgroundColor: colors.card,
        borderRadius: "10px",
        border: `1px solid ${colors.border}`,
        padding: "clamp(16px, 2.5vw, 20px)",
        boxShadow: "0 1px 2px rgba(0, 0, 0, 0.03)",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "8px",
          marginBottom: "16px",
        }}
      >
        <div>
          <div style={{ fontSize: "14px", fontWeight: 600, color: colors.textPrimary, letterSpacing: "-0.01em" }}>
            Central Plant Production Pipeline
          </div>
          <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
            Real-time batch progression across central plant workcenters
          </div>
        </div>

        <Link
          href="/factory"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "5px",
            fontSize: "12px",
            fontWeight: 600,
            color: isDarkMode ? "#2DD4BF" : colors.accent,
            textDecoration: "none",
          }}
        >
          <span>Open Factory Floor</span>
          <Icons.ChevronRight size={13} />
        </Link>
      </div>

      {/* 7 Production Stages: Compact Operational Summary */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))",
          gap: "10px",
        }}
      >
        {stages.map((stage, idx) => {
          const hasWork = stage.count > 0;

          return (
            <div
              key={stage.key}
              style={{
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: hasWork ? colors.card : colors.cardSubtle,
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: "86px",
                transition: "border-color 0.15s ease",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                <span
                  style={{
                    color: hasWork ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
                    display: "flex",
                  }}
                >
                  {stage.icon}
                </span>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: 600,
                    color: colors.textMuted,
                  }}
                >
                  0{idx + 1}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: "18px",
                    fontWeight: 700,
                    color: hasWork ? colors.textPrimary : colors.textMuted,
                    lineHeight: 1.1,
                  }}
                >
                  {stage.count}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    fontWeight: 500,
                    color: colors.textSecondary,
                    marginTop: "3px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={stage.label}
                >
                  {stage.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
