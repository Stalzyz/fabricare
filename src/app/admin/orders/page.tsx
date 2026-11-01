"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { OrdersTable, OrderRow } from "@/components/dashboard/OrdersTable";
import { OrderDetailDrawer } from "@/components/dashboard/OrderDetailDrawer";
import { NewOrderDrawer } from "@/components/dashboard/NewOrderDrawer";
import { B2BOrderDrawer } from "@/components/dashboard/B2BOrderDrawer";

export default function OrdersManagementPage() {
  const { colors, isDarkMode } = useTheme();

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [activeStageFilter, setActiveStageFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [inspectOrder, setInspectOrder] = useState<OrderRow | null>(null);
  const [newOrderDrawerOpen, setNewOrderDrawerOpen] = useState(false);
  const [b2bDrawerOpen, setB2bDrawerOpen] = useState(false);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedLocation !== "ALL") params.append("locationId", selectedLocation);

      const res = await fetch(`/api/admin/overview?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
        setLocations(data.locations || []);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [selectedLocation]);

  const filteredOrders = orders.filter((o) => {
    if (activeStageFilter !== "ALL") {
      if (activeStageFilter === "PROCESSING" && !["PROCESSING", "WASHING", "IRONING", "QC"].includes(o.status)) {
        return false;
      }
      if (activeStageFilter === "READY" && o.status !== "READY_FOR_PICKUP") {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchNum = o.orderNumber.toLowerCase().includes(q);
      const matchCust = o.customer?.name?.toLowerCase().includes(q);
      const matchPhone = o.customer?.mobile?.includes(q);
      return matchNum || matchCust || matchPhone;
    }
    return true;
  });

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Orders Management" }]}
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      selectedLocation={selectedLocation}
      onLocationChange={setSelectedLocation}
      locations={locations}
      onNewOrderClick={() => setNewOrderDrawerOpen(true)}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            onClick={() => setB2bDrawerOpen(true)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              border: "none",
              borderRadius: "6px",
              padding: "7px 12px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <Icons.Building size={14} />
            <span>+ B2B</span>
          </button>
        </div>
      }
    >
      <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "40px" }}>
        {/* Header Title */}
        <div style={{ marginBottom: "20px" }}>
          <h1
            style={{
              fontSize: "22px",
              fontWeight: 600,
              color: colors.textPrimary,
              margin: 0,
              letterSpacing: "-0.02em",
            }}
          >
            Orders
          </h1>
          <p
            style={{
              fontSize: "13px",
              color: colors.textSecondary,
              margin: "4px 0 0 0",
            }}
          >
            Intake log, garment tracking, plant stages, and handover delivery statuses.
          </p>
        </div>

        {/* Hub Sub-Navigation */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            marginBottom: "20px",
            borderBottom: `1px solid ${colors.border}`,
            paddingBottom: "10px",
          }}
        >
          <Link
            href="/admin/orders"
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 600,
              backgroundColor: colors.accentBg,
              color: colors.accent,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Icons.Orders size={15} />
            <span>Orders</span>
          </Link>
          <Link
            href="/admin/customers"
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 500,
              backgroundColor: "transparent",
              color: colors.textSecondary,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Icons.Customers size={15} />
            <span>Customers</span>
          </Link>
          <Link
            href="/admin/invoices"
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 500,
              backgroundColor: "transparent",
              color: colors.textSecondary,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Icons.Invoices size={15} />
            <span>Invoices</span>
          </Link>
        </div>

        {/* Filter Controls Bar */}
        <div
          style={{
            backgroundColor: colors.card,
            border: `1px solid ${colors.borderSubtle}`,
            borderRadius: "8px",
            padding: "14px 18px",
            marginBottom: "20px",
            display: "flex",
            flexWrap: "wrap",
            gap: "14px",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
            <span style={{ fontSize: "13px", color: colors.textSecondary, fontWeight: 500 }}>
              Location:
            </span>
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              style={{
                backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "13px",
              }}
            >
              <option value="ALL">All Pickup Points</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name || loc.code}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={fetchOrders}
              style={{
                backgroundColor: "transparent",
                color: colors.textSecondary,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "6px",
                padding: "6px 12px",
                fontSize: "12px",
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <Icons.Refresh size={14} />
              Sync
            </button>
          </div>
        </div>

        {/* Orders Table */}
        <OrdersTable
          orders={filteredOrders}
          selectedStageFilter={activeStageFilter}
          onSelectStageFilter={setActiveStageFilter}
          onInspectOrder={(ord) => setInspectOrder(ord)}
        />
      </div>

      <NewOrderDrawer
        isOpen={newOrderDrawerOpen}
        onClose={() => setNewOrderDrawerOpen(false)}
        locations={locations}
        onOrderCreated={() => fetchOrders()}
      />

      <OrderDetailDrawer order={inspectOrder} onClose={() => setInspectOrder(null)} />

      <B2BOrderDrawer
        open={b2bDrawerOpen}
        onClose={() => setB2bDrawerOpen(false)}
        onCreated={() => fetchOrders()}
        locations={locations}
      />
    </AppShell>
  );
}
