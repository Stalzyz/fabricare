"use client";

import React from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { CleanCard } from "@/components/ui/CleanCard";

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
    { key: "incoming", label: "Incoming Garments", count: pipeline.incoming, icon: <Icons.Truck size={14} />, note: "In transit / drop chute" },
    { key: "sorting", label: "Sorting", count: pipeline.sorting, icon: <Icons.Tag size={14} />, note: "Tag verification & binning" },
    { key: "cleaning", label: "Cleaning", count: pipeline.cleaning, icon: <Icons.Factory size={14} />, note: "Hydro-wash & dry-clean drum" },
    { key: "ironing", label: "Ironing", count: pipeline.ironing, icon: <Icons.Zap size={14} />, note: "Steam formers & utility press" },
    { key: "qualityCheck", label: "Quality Check", count: pipeline.qualityCheck, icon: <Icons.CheckCircle size={14} />, note: "Stain inspection & touchup" },
    { key: "packing", label: "Packing", count: pipeline.packing, icon: <Icons.Archive size={14} />, note: "Garment bag seal & hanger" },
    { key: "readyForDispatch", label: "Ready for Dispatch", count: pipeline.readyForDispatch, icon: <Icons.Check size={14} />, note: "Outward manifest stage" },
  ];

  return (
    <CleanCard
      title="Central Plant Production Pipeline"
      subtitle="Real-time batch progression across central plant workcenters"
      action={
        <Link
          href="/factory"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            fontSize: "12px",
            fontWeight: 600,
            color: isDarkMode ? "#2DD4BF" : colors.accent,
            textDecoration: "none",
            minHeight: "32px",
          }}
        >
          <span>Open Floor</span>
          <Icons.ChevronRight size={13} />
        </Link>
      }
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 136px), 1fr))",
          gap: "8px",
        }}
      >
        {stages.map((stage, idx) => {
          const hasWork = stage.count > 0;

          return (
            <div
              key={stage.key}
              style={{
                borderRadius: "6px",
                backgroundColor: hasWork ? colors.accentBg : colors.cardSubtle,
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                minHeight: "82px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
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
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  0{idx + 1}
                </span>
              </div>

              <div>
                <div
                  style={{
                    fontSize: "19px",
                    fontWeight: 700,
                    color: hasWork ? colors.textPrimary : colors.textMuted,
                    lineHeight: 1.1,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {stage.count}
                </div>
                <div
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 500,
                    color: colors.textSecondary,
                    marginTop: "4px",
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
    </CleanCard>
  );
}
