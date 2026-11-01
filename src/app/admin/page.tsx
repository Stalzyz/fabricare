"use client";

import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { AnalyticsSection } from "@/components/dashboard/AnalyticsSection";
import { PickupPointsOverview, PickupPointData } from "@/components/dashboard/PickupPointsOverview";
import { FactoryPipelineOverview, FactoryPipelineData } from "@/components/dashboard/FactoryPipelineOverview";
import { OrdersTable, OrderRow } from "@/components/dashboard/OrdersTable";
import { NewOrderDrawer } from "@/components/dashboard/NewOrderDrawer";
import { OrderDetailDrawer } from "@/components/dashboard/OrderDetailDrawer";
import { B2BOrderDrawer } from "@/components/dashboard/B2BOrderDrawer";
import { DailyTillModal } from "@/components/dashboard/DailyTillModal";

export default function EnterpriseOperationsDashboard() {
  const router = useRouter();
  const { isDarkMode, colors } = useTheme();

  // State
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [dateRange, setDateRange] = useState("7d");
  const [globalSearch, setGlobalSearch] = useState("");
  const [activeStageFilter, setActiveStageFilter] = useState("ALL");

  // Drawers & Modals
  const [newOrderDrawerOpen, setNewOrderDrawerOpen] = useState(false);
  const [b2bDrawerOpen, setB2bDrawerOpen] = useState(false);
  const [dailyTillModalOpen, setDailyTillModalOpen] = useState(false);
  const [inspectOrder, setInspectOrder] = useState<OrderRow | null>(null);

  // Operational Keyboard Shortcuts (F1: POS, F2: QC Scan, F3: Till, F4: B2B)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F1") {
        e.preventDefault();
        router.push("/pos");
      } else if (e.key === "F2") {
        e.preventDefault();
        router.push("/factory?tab=scan");
      } else if (e.key === "F3") {
        e.preventDefault();
        setDailyTillModalOpen(true);
      } else if (e.key === "F4") {
        e.preventDefault();
        setB2bDrawerOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [router]);

  // Fetch Dashboard Data
  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedLocation !== "ALL") params.set("locationId", selectedLocation);
      params.set("dateRange", dateRange);

      const res = await fetch(`/api/admin/overview?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (e) {
      console.error("Dashboard fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [selectedLocation, dateRange]);

  // Periodic polling every 30s
  useEffect(() => {
    const timer = setInterval(loadDashboardData, 30000);
    return () => clearInterval(timer);
  }, [selectedLocation, dateRange]);

  // KPIs and Pipeline Data
  const kpis = data?.kpis || {
    totalOrders: 0,
    inProcessing: 0,
    readyForPickup: 0,
    todayRevenuePaise: 0,
    rangeRevenuePaise: 0,
  };

  const trendDays = data?.trendDays || [];
  const statusMap = data?.statusMap || {};
  const pickupPoints: PickupPointData[] = data?.pickupPoints || [];
  const factoryPipeline: FactoryPipelineData = data?.factoryPipeline || {
    incoming: 0,
    sorting: 0,
    cleaning: 0,
    ironing: 0,
    qualityCheck: 0,
    packing: 0,
    readyForDispatch: 0,
    totalActive: 0,
  };
  const orders: OrderRow[] = data?.orders || [];
  const locations = data?.locations || [];
  const userName = data?.user?.name || "Stalin Kumar";
  const userRole = data?.user?.role || "Super Admin";

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  // Filter orders by global search from topbar if populated
  const displayOrders = useMemo(() => {
    if (!globalSearch.trim()) return orders;
    const q = globalSearch.toLowerCase().trim();
    return orders.filter((o) => {
      const matchNum = o.orderNumber.toLowerCase().includes(q);
      const matchCust = o.customer?.name?.toLowerCase().includes(q);
      const matchPhone = o.customer?.mobile?.includes(q);
      const matchLoc = o.locationName.toLowerCase().includes(q);
      return matchNum || matchCust || matchPhone || matchLoc;
    });
  }, [orders, globalSearch]);

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Overview" }]}
      searchValue={globalSearch}
      onSearchChange={setGlobalSearch}
      selectedLocation={selectedLocation}
      onLocationChange={setSelectedLocation}
      locations={locations}
      onNewOrderClick={() => setNewOrderDrawerOpen(true)}
      userName={userName}
      userRole={userRole}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "clamp(16px, 2.5vw, 24px)" }}>
        {/* ─── 1. GREETING & OPERATIONS HEADER ─── */}
        <div
          style={{
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "clamp(20px, 2.5vw, 26px)",
                fontWeight: 700,
                color: colors.textPrimary,
                margin: 0,
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
              }}
            >
              Good morning, {userName.split(" ")[0]}
            </h1>
            <p
              style={{
                fontSize: "clamp(13px, 1.5vw, 14px)",
                color: colors.textSecondary,
                margin: "4px 0 0 0",
              }}
            >
              Here's what's happening across your operations.
            </p>
          </div>

          {/* Quick Date Range & Location Chips */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            {selectedLocation !== "ALL" && (
              <div
                style={{
                  fontSize: "12px",
                  fontWeight: 600,
                  backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.12)" : colors.accentBg,
                  color: isDarkMode ? "#2DD4BF" : colors.accent,
                  padding: "4px 10px",
                  borderRadius: "6px",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <span>Filter: {locations.find((l: any) => l.id === selectedLocation)?.name}</span>
                <button
                  onClick={() => setSelectedLocation("ALL")}
                  style={{ background: "none", border: "none", color: "inherit", cursor: "pointer", padding: 0 }}
                >
                  <Icons.Close size={12} />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={loadDashboardData}
              aria-label="Sync dashboard metrics"
              style={{
                background: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "6px",
                padding: "7px 12px",
                minHeight: "36px",
                fontSize: "12px",
                fontWeight: 500,
                color: colors.textSecondary,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <Icons.Refresh size={13} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* ─── MINIMAL QUICK ACTIONS STRIP ─── */}
        <div
          role="toolbar"
          aria-label="Quick operational actions"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 200px), 1fr))",
            gap: "10px",
          }}
        >
          {[
            {
              label: "Book Counter Order",
              sub: "Thermal billing & tags",
              shortcut: "F1",
              icon: <Icons.POS size={16} />,
              onClick: () => router.push("/pos"),
              primary: true,
            },
            {
              label: "Scan Garment / QC",
              sub: "Floor reader & verify",
              shortcut: "F2",
              icon: <Icons.Camera size={16} />,
              onClick: () => router.push("/factory?tab=scan"),
              primary: false,
            },
            {
              label: "Daily Till & Close",
              sub: "Cash drawer & UPI chit",
              shortcut: "F3",
              icon: <Icons.Rupee size={16} />,
              onClick: () => setDailyTillModalOpen(true),
              primary: false,
            },
            {
              label: "B2B Corporate Order",
              sub: "Bulk linens & GST",
              shortcut: "F4",
              icon: <Icons.Building size={16} />,
              onClick: () => setB2bDrawerOpen(true),
              primary: false,
            },
          ].map((act) => (
            <button
              key={act.shortcut}
              type="button"
              onClick={act.onClick}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "11px 14px",
                minHeight: "48px",
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "8px",
                cursor: "pointer",
                textAlign: "left",
                transition: "border-color 0.15s ease, background-color 0.15s ease",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = colors.borderSubtle;
                e.currentTarget.style.backgroundColor = colors.cardSubtle;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = colors.border;
                e.currentTarget.style.backgroundColor = colors.card;
              }}
            >
              <span
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "6px",
                  backgroundColor: act.primary ? colors.accentBg : colors.cardSubtle,
                  color: act.primary ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                {act.icon}
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {act.label}
                  </span>
                  <span
                    className="fabricare-desktop-only"
                    style={{
                      fontSize: "10px",
                      fontWeight: 600,
                      color: colors.textMuted,
                      backgroundColor: colors.cardSubtle,
                      padding: "1px 5px",
                      borderRadius: "4px",
                      flexShrink: 0,
                    }}
                  >
                    {act.shortcut}
                  </span>
                </span>
                <span style={{ display: "block", fontSize: "11px", color: colors.textMuted, marginTop: "1px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {act.sub}
                </span>
              </span>
            </button>
          ))}
        </div>

        {/* ─── 2. KPI CARDS (4 IN ONE ROW ON DESKTOP) ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
            gap: "12px",
          }}
        >
          {/* Total Orders */}
          <KpiCard
            title="Total Orders"
            value={isLoading ? "..." : kpis.totalOrders}
            changeText="+12.4% vs last period"
            isPositive={true}
            icon={<Icons.Orders size={18} />}
            isActive={activeStageFilter === "ALL"}
            onClick={() => setActiveStageFilter("ALL")}
          />

          {/* In Processing */}
          <KpiCard
            title="In Processing"
            value={isLoading ? "..." : kpis.inProcessing}
            changeText="Active on floor"
            isPositive={true}
            icon={<Icons.Factory size={18} />}
            isActive={activeStageFilter === "PROCESSING"}
            onClick={() => setActiveStageFilter("PROCESSING")}
          />

          {/* Ready for Pickup */}
          <KpiCard
            title="Ready for Pickup"
            value={isLoading ? "..." : kpis.readyForPickup}
            changeText="Chits ready in stores"
            isPositive={true}
            icon={<Icons.CheckCircle size={18} />}
            isActive={activeStageFilter === "READY"}
            onClick={() => setActiveStageFilter("READY")}
          />

          {/* Today's Revenue */}
          <KpiCard
            title="Today's Revenue"
            value={isLoading ? "..." : formatRupees(kpis.todayRevenuePaise)}
            changeText="+8.2% vs yesterday"
            isPositive={true}
            icon={<Icons.Rupee size={18} />}
            onClick={() => {}}
          />
        </div>

        {/* ─── 3. ANALYTICS: TREND CHART & STATUS DISTRIBUTION ─── */}
        <AnalyticsSection
          trendDays={trendDays}
          statusMap={statusMap}
          totalOrders={kpis.totalOrders}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
        />

        {/* ─── 4. PICKUP POINTS & FACTORY PIPELINE SIDE BY SIDE ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
            gap: "16px",
          }}
        >
          {/* Dynamic Pickup Points Overview */}
          <PickupPointsOverview
            pickupPoints={pickupPoints}
            selectedLocationId={selectedLocation}
            onSelectLocation={setSelectedLocation}
          />

          {/* Factory Floor Production Pipeline */}
          <FactoryPipelineOverview pipeline={factoryPipeline} />
        </div>

        {/* ─── 5. RECENT ORDERS TABLE ─── */}
        <OrdersTable
          orders={displayOrders}
          selectedStageFilter={activeStageFilter}
          onSelectStageFilter={setActiveStageFilter}
          onInspectOrder={(ord) => setInspectOrder(ord)}
        />
      </div>

      {/* ─── 6. INTERACTIVE DRAWERS & MODALS ─── */}
      <NewOrderDrawer
        isOpen={newOrderDrawerOpen}
        onClose={() => setNewOrderDrawerOpen(false)}
        locations={locations}
        onOrderCreated={() => {
          loadDashboardData();
        }}
      />

      <B2BOrderDrawer
        open={b2bDrawerOpen}
        onClose={() => setB2bDrawerOpen(false)}
        locations={locations}
        onCreated={() => {
          loadDashboardData();
        }}
      />

      <DailyTillModal
        isOpen={dailyTillModalOpen}
        onClose={() => setDailyTillModalOpen(false)}
        systemCashPaise={kpis.todayRevenuePaise}
        systemUpiPaise={Math.round(kpis.todayRevenuePaise * 1.5)}
        locationName={
          selectedLocation !== "ALL"
            ? locations.find((l: any) => l.id === selectedLocation)?.name || "Main Central Store"
            : "Enterprise Network (All Locations)"
        }
      />

      <OrderDetailDrawer
        order={inspectOrder}
        onClose={() => setInspectOrder(null)}
      />
    </AppShell>
  );
}
