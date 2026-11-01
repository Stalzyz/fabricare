"use client";

import React, { useState, useMemo } from "react";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";
import { CleanCard } from "@/components/ui/CleanCard";

export interface OrderRow {
  id: string;
  orderNumber: string;
  status: string;
  isExpress?: boolean;
  originLocationId: string;
  locationName: string;
  locationCode: string;
  customer?: { id: string; name: string; mobile: string; email?: string | null };
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  createdAt: string | Date;
  promisedAt?: string | Date;
  garmentsCount?: number;
  garments?: any[];
  items?: any[];
}

interface OrdersTableProps {
  orders: OrderRow[];
  selectedStageFilter?: string;
  onSelectStageFilter?: (stage: string) => void;
  onInspectOrder?: (order: OrderRow) => void;
}

export function OrdersTable({
  orders = [],
  selectedStageFilter = "ALL",
  onSelectStageFilter,
  onInspectOrder,
}: OrdersTableProps) {
  const { isDarkMode, colors } = useTheme();

  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<"createdAt" | "orderNumber" | "totalPaise">("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const pageSize = 8;

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  const formatDate = (dateVal?: string | Date) => {
    if (!dateVal) return "-";
    const d = new Date(dateVal);
    return d.toLocaleDateString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RECEIVED_AT_PICKUP":
        return { label: "Store Intake", color: "#6366F1", bg: isDarkMode ? "rgba(99, 102, 241, 0.15)" : "#EEF2FF" };
      case "IN_COLLECTION_MANIFEST":
      case "IN_DISPATCH_MANIFEST":
        return { label: "In Transit", color: colors.warning, bg: colors.warningLight };
      case "AT_FACTORY":
        return { label: "At Factory", color: isDarkMode ? "#2DD4BF" : colors.accent, bg: isDarkMode ? "rgba(45, 212, 191, 0.12)" : colors.accentBg };
      case "IN_PROCESSING":
        return { label: "Processing", color: isDarkMode ? "#2DD4BF" : colors.accent, bg: isDarkMode ? "rgba(45, 212, 191, 0.12)" : colors.accentBg };
      case "QUALITY_CHECK":
        return { label: "QC Inspection", color: "#8B5CF6", bg: isDarkMode ? "rgba(139, 92, 246, 0.15)" : "#F5F3FF" };
      case "PACKED":
        return { label: "Packed", color: "#0284C7", bg: isDarkMode ? "rgba(2, 132, 199, 0.15)" : "#F0F9FF" };
      case "READY_AT_PICKUP":
        return { label: "Ready for Pickup", color: colors.success, bg: colors.successLight };
      case "COLLECTED":
        return { label: "Collected", color: colors.textSecondary, bg: colors.cardSubtle };
      case "CANCELLED":
        return { label: "Cancelled", color: colors.danger, bg: colors.dangerLight };
      default:
        return { label: status, color: colors.textMuted, bg: colors.cardSubtle };
    }
  };

  // Filtered & Sorted Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      // Stage filter
      if (selectedStageFilter === "INTAKE" && o.status !== "RECEIVED_AT_PICKUP") return false;
      if (selectedStageFilter === "TRANSIT" && !["IN_COLLECTION_MANIFEST", "IN_DISPATCH_MANIFEST"].includes(o.status)) return false;
      if (selectedStageFilter === "PROCESSING" && !["AT_FACTORY", "IN_PROCESSING", "QUALITY_CHECK", "PACKED"].includes(o.status)) return false;
      if (selectedStageFilter === "READY" && o.status !== "READY_AT_PICKUP") return false;
      if (selectedStageFilter === "COLLECTED" && o.status !== "COLLECTED") return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesNum = o.orderNumber.toLowerCase().includes(q);
        const matchesCust = o.customer?.name?.toLowerCase().includes(q);
        const matchesPhone = o.customer?.mobile?.includes(q);
        const matchesLoc = o.locationName.toLowerCase().includes(q);
        return matchesNum || matchesCust || matchesPhone || matchesLoc;
      }
      return true;
    });
  }, [orders, selectedStageFilter, searchQuery]);

  const sortedOrders = useMemo(() => {
    return [...filteredOrders].sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === "createdAt") {
        aVal = new Date(aVal).getTime();
        bVal = new Date(bVal).getTime();
      }
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [filteredOrders, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(sortedOrders.length / pageSize) || 1;
  const paginatedOrders = sortedOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleSort = (field: "createdAt" | "orderNumber" | "totalPaise") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  return (
    <CleanCard
      id="orders-table"
      noPadding
      title={`Network Orders (${filteredOrders.length})`}
      subtitle="Real-time multi-branch customer transactions and tracking chits"
      action={
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", width: "100%" }}>
          {/* Table Search */}
          <div style={{ position: "relative", display: "flex", alignItems: "center", flex: "1 1 160px" }}>
            <span style={{ position: "absolute", left: "10px", color: colors.textMuted, display: "flex", pointerEvents: "none" }}>
              <Icons.Search size={14} />
            </span>
            <input
              type="search"
              aria-label="Search orders"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search orders..."
              style={{
                padding: "7px 12px 7px 30px",
                minHeight: "36px",
                fontSize: "12.5px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.bg,
                color: colors.textPrimary,
                outline: "none",
                width: "100%",
              }}
            />
          </div>

          {/* Stage Filter Pills */}
          {onSelectStageFilter && (
            <div
              role="group"
              aria-label="Filter orders by stage"
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: colors.cardSubtle,
                borderRadius: "6px",
                padding: "2px",
                gap: "2px",
                overflowX: "auto",
                overscrollBehaviorX: "contain",
                maxWidth: "100%",
              }}
            >
              {[
                { id: "ALL", label: "All" },
                { id: "INTAKE", label: "Intake" },
                { id: "PROCESSING", label: "Processing" },
                { id: "READY", label: "Ready" },
                { id: "COLLECTED", label: "Collected" },
              ].map((pill) => {
                const active = selectedStageFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      onSelectStageFilter(pill.id);
                      setCurrentPage(1);
                    }}
                    style={{
                      background: active ? colors.card : "transparent",
                      color: active ? colors.textPrimary : colors.textMuted,
                      border: "none",
                      borderRadius: "4px",
                      padding: "5px 9px",
                      minHeight: "32px",
                      fontSize: "11px",
                      fontWeight: active ? 600 : 500,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      }
      style={{ overflow: "hidden" }}
    >

      {/* ─── DESKTOP DATA TABLE (Visible >= 768px) ─── */}
      <div className="fabricare-orders-table-desktop fabricare-table-scroll">
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
          <thead>
            <tr style={{ backgroundColor: colors.cardSubtle, borderBottom: `1px solid ${colors.border}` }}>
              <th
                scope="col"
                onClick={() => handleSort("orderNumber")}
                style={{
                  padding: "10px 16px",
                  fontWeight: 600,
                  fontSize: "11.5px",
                  color: colors.textSecondary,
                  letterSpacing: "0.02em",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>ORDER ID</span>
                  {sortField === "orderNumber" && (
                    <Icons.ChevronDown size={12} style={{ transform: sortDirection === "asc" ? "rotate(180deg)" : "none" }} />
                  )}
                </div>
              </th>
              <th scope="col" style={{ padding: "10px 16px", fontWeight: 600, fontSize: "11.5px", color: colors.textSecondary, letterSpacing: "0.02em" }}>
                CUSTOMER
              </th>
              <th scope="col" style={{ padding: "10px 16px", fontWeight: 600, fontSize: "11.5px", color: colors.textSecondary, letterSpacing: "0.02em" }}>
                PICKUP POINT
              </th>
              <th
                scope="col"
                onClick={() => handleSort("createdAt")}
                style={{
                  padding: "10px 16px",
                  fontWeight: 600,
                  fontSize: "11.5px",
                  color: colors.textSecondary,
                  letterSpacing: "0.02em",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>ORDER DATE</span>
                  {sortField === "createdAt" && (
                    <Icons.ChevronDown size={12} style={{ transform: sortDirection === "asc" ? "rotate(180deg)" : "none" }} />
                  )}
                </div>
              </th>
              <th scope="col" style={{ padding: "10px 16px", fontWeight: 600, fontSize: "11.5px", color: colors.textSecondary, letterSpacing: "0.02em" }}>
                DELIVERY DATE
              </th>
              <th
                scope="col"
                onClick={() => handleSort("totalPaise")}
                style={{
                  padding: "10px 16px",
                  fontWeight: 600,
                  fontSize: "11.5px",
                  color: colors.textSecondary,
                  letterSpacing: "0.02em",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>AMOUNT</span>
                  {sortField === "totalPaise" && (
                    <Icons.ChevronDown size={12} style={{ transform: sortDirection === "asc" ? "rotate(180deg)" : "none" }} />
                  )}
                </div>
              </th>
              <th scope="col" style={{ padding: "10px 16px", fontWeight: 600, fontSize: "11.5px", color: colors.textSecondary, letterSpacing: "0.02em" }}>
                STATUS
              </th>
              <th scope="col" style={{ padding: "10px 16px", fontWeight: 600, fontSize: "11.5px", color: colors.textSecondary, letterSpacing: "0.02em", textAlign: "right" }}>
                ACTIONS
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedOrders.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: "40px", textAlign: "center", color: colors.textMuted }}>
                  No orders found matching the filter criteria.
                </td>
              </tr>
            ) : (
              paginatedOrders.map((o) => {
                const badge = getStatusBadge(o.status);

                return (
                  <tr
                    key={o.id}
                    style={{
                      borderBottom: `1px solid ${colors.border}`,
                      transition: "background-color 0.15s ease",
                      cursor: "pointer",
                    }}
                    onClick={() => onInspectOrder && onInspectOrder(o)}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = colors.cardHover)}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    {/* Order ID */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 600, color: colors.textPrimary }}>
                          {o.orderNumber}
                        </span>
                        {o.isExpress && (
                          <span
                            style={{
                              fontSize: "9.5px",
                              fontWeight: 700,
                              color: colors.warning,
                              backgroundColor: colors.warningLight,
                              padding: "1px 5px",
                              borderRadius: "4px",
                            }}
                          >
                            EXP
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Customer */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 500, color: colors.textPrimary }}>
                        {o.customer?.name || "Walk-in Guest"}
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>
                        {o.customer?.mobile || "-"}
                      </div>
                    </td>

                    {/* Pickup Point */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                        <span style={{ color: colors.textMuted }}>
                          <Icons.Store size={14} />
                        </span>
                        <span style={{ color: colors.textSecondary }}>{o.locationName}</span>
                      </div>
                    </td>

                    {/* Order Date */}
                    <td style={{ padding: "12px 16px", color: colors.textSecondary }}>
                      {formatDate(o.createdAt)}
                    </td>

                    {/* Delivery Date */}
                    <td style={{ padding: "12px 16px", color: colors.textSecondary }}>
                      {formatDate(o.promisedAt)}
                    </td>

                    {/* Amount & Balance */}
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 600, color: colors.textPrimary }}>
                        {formatRupees(o.totalPaise)}
                      </div>
                      {o.balancePaise > 0 ? (
                        <div style={{ fontSize: "11px", color: colors.danger, fontWeight: 500 }}>
                          Due: {formatRupees(o.balancePaise)}
                        </div>
                      ) : (
                        <div style={{ fontSize: "11px", color: colors.success }}>
                          Paid in full
                        </div>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td style={{ padding: "12px 16px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          padding: "3px 8px",
                          borderRadius: "6px",
                          fontSize: "11.5px",
                          fontWeight: 600,
                          backgroundColor: badge.bg,
                          color: badge.color,
                        }}
                      >
                        <span style={{ width: "5px", height: "5px", borderRadius: "50%", backgroundColor: badge.color }} />
                        {badge.label}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectOrder && onInspectOrder(o);
                        }}
                        style={{
                          padding: "5px 10px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.card,
                          color: colors.textSecondary,
                          fontSize: "12px",
                          fontWeight: 500,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                      >
                        <Icons.Eye size={13} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ─── MOBILE CARD VIEW (Visible < 768px) ─── */}
      <div className="fabricare-orders-cards-mobile" style={{ display: "none", padding: "10px", gap: "10px", flexDirection: "column" }}>
        {paginatedOrders.length === 0 ? (
          <div style={{ padding: "30px", textAlign: "center", color: colors.textMuted, fontSize: "13px" }}>
            No orders found matching filter.
          </div>
        ) : (
          paginatedOrders.map((o) => {
            const badge = getStatusBadge(o.status);
            const isExpanded = expandedRowId === o.id;

            return (
              <div
                key={o.id}
                onClick={() => onInspectOrder && onInspectOrder(o)}
                style={{
                  borderRadius: "8px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.card,
                  padding: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                {/* Header row: Order ID, Express tag, Amount */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                      {o.orderNumber}
                    </span>
                    {o.isExpress && (
                      <span style={{ fontSize: "9px", fontWeight: 700, color: colors.warning, backgroundColor: colors.warningLight, padding: "1px 4px", borderRadius: "3px" }}>
                        EXP
                      </span>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontWeight: 700, fontSize: "14px", color: colors.textPrimary }}>
                      {formatRupees(o.totalPaise)}
                    </div>
                  </div>
                </div>

                {/* Second row: Customer and Status Badge */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "6px" }}>
                  <div>
                    <span style={{ fontSize: "13px", fontWeight: 500, color: colors.textPrimary }}>
                      {o.customer?.name || "Walk-in Guest"}
                    </span>
                    <span style={{ fontSize: "12px", color: colors.textMuted, marginLeft: "6px" }}>
                      ({o.customer?.mobile || "-"})
                    </span>
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "2px 7px",
                      borderRadius: "5px",
                      fontSize: "11px",
                      fontWeight: 600,
                      backgroundColor: badge.bg,
                      color: badge.color,
                    }}
                  >
                    <span style={{ width: "4px", height: "4px", borderRadius: "50%", backgroundColor: badge.color }} />
                    {badge.label}
                  </span>
                </div>

                {/* Third row: Pickup Point and Due status */}
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", color: colors.textSecondary, paddingTop: "6px", borderTop: `1px solid ${colors.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <Icons.Store size={13} style={{ color: colors.textMuted }} />
                    <span>{o.locationName}</span>
                  </div>
                  <div>
                    {o.balancePaise > 0 ? (
                      <span style={{ color: colors.danger, fontWeight: 600 }}>Due: {formatRupees(o.balancePaise)}</span>
                    ) : (
                      <span style={{ color: colors.success }}>Paid</span>
                    )}
                  </div>
                </div>

                {/* Inspect Action (touch target >= 44px) */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectOrder && onInspectOrder(o);
                  }}
                  style={{
                    width: "100%",
                    minHeight: "44px",
                    marginTop: "4px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.cardSubtle,
                    color: colors.textPrimary,
                    fontWeight: 600,
                    fontSize: "13px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.Eye size={15} />
                  <span>View</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* ─── Pagination Footer ─── */}
      <div
        style={{
          padding: "10px 16px",
          borderTop: `1px solid ${colors.border}`,
          backgroundColor: colors.cardSubtle,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "12px",
          color: colors.textSecondary,
        }}
      >
        <span>
          Showing {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, sortedOrders.length)} of {sortedOrders.length}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <button
            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: currentPage === 1 ? colors.textMuted : colors.textPrimary,
              cursor: currentPage === 1 ? "default" : "pointer",
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            Previous
          </button>
          <span style={{ fontWeight: 600, color: colors.textPrimary }}>
            {currentPage} / {totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            style={{
              padding: "4px 10px",
              borderRadius: "6px",
              border: `1px solid ${colors.border}`,
              backgroundColor: colors.card,
              color: currentPage === totalPages ? colors.textMuted : colors.textPrimary,
              cursor: currentPage === totalPages ? "default" : "pointer",
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            Next
          </button>
        </div>
      </div>

      <style jsx>{`
        @media (max-width: 767px) {
          .fabricare-orders-table-desktop {
            display: none !important;
          }
          .fabricare-orders-cards-mobile {
            display: flex !important;
          }
        }
      `}</style>
    </CleanCard>
  );
}
