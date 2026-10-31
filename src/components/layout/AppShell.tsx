"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

export interface LocationOption {
  id: string;
  code: string;
  name: string;
  locationType?: string;
}

interface AppShellProps {
  children: React.ReactNode;
  headerActions?: React.ReactNode;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  selectedLocation?: string;
  onLocationChange?: (locId: string) => void;
  locations?: LocationOption[];
  onNewOrderClick?: () => void;
  userName?: string;
  userRole?: string;
}

export function AppShell({
  children,
  headerActions,
  breadcrumbs = [{ label: "Operations", href: "/admin" }, { label: "Overview" }],
  searchValue = "",
  onSearchChange,
  selectedLocation = "ALL",
  onLocationChange,
  locations = [],
  onNewOrderClick,
  userName = "Stalin Kumar",
  userRole = "Super Admin",
}: AppShellProps) {
  const { isDarkMode, toggleTheme, colors } = useTheme();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchExpandedMobile, setSearchExpandedMobile] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [mobileDrawerOpen]);

  // Consolidated 6 Enterprise Operational Hubs + Master Configuration
  const navSections = [
    {
      title: "OPERATIONAL HUBS",
      items: [
        {
          label: "Dashboard",
          href: "/admin",
          icon: <Icons.Dashboard size={18} />,
          badge: "HQ",
          isActive: (p: string) => p === "/admin",
        },
        {
          label: "Counter POS",
          href: "/pos",
          icon: <Icons.POS size={18} />,
          badge: "Desk",
          isActive: (p: string) => p.startsWith("/pos") || p.startsWith("/pickup-point"),
        },
        {
          label: "Orders & CRM",
          href: "/admin/orders",
          icon: <Icons.Orders size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/orders") ||
            p.startsWith("/admin/customers") ||
            p.startsWith("/admin/invoices"),
        },
        {
          label: "Factory & Logistics",
          href: "/factory",
          icon: <Icons.Factory size={18} />,
          badge: "Floor",
          isActive: (p: string) =>
            p.startsWith("/factory") ||
            p.startsWith("/driver") ||
            p.startsWith("/admin/inventory"),
        },
        {
          label: "Workforce Hub",
          href: "/admin/hrm",
          icon: <Icons.HRM size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/hrm") ||
            p.startsWith("/admin/attendance") ||
            p.startsWith("/admin/tasks") ||
            p.startsWith("/admin/marketing"),
        },
        {
          label: "Finance & Reports",
          href: "/admin/finance",
          icon: <Icons.Rupee size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/finance") ||
            p.startsWith("/admin/reports"),
        },
        {
          label: "B2B Affiliates",
          href: "/admin/affiliates",
          icon: <Icons.Briefcase size={18} />,
          isActive: (p: string) => p.startsWith("/admin/affiliates"),
        },
      ],
    },
    {
      title: "SYSTEM & CONTROL",
      items: [
        {
          label: "Master Settings",
          href: "/admin/config",
          icon: <Icons.Settings size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/config") ||
            p.startsWith("/admin/locations") ||
            p.startsWith("/admin/controls") ||
            p.startsWith("/admin/automations") ||
            p.startsWith("/admin/qa"),
        },
      ],
    },
  ];

  const renderNavLinks = (isMobileMenu: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", padding: "16px 12px" }}>
      {navSections.map((sec, sIdx) => (
        <div key={sIdx}>
          {(!collapsed || isMobileMenu) && (
            <div
              style={{
                fontSize: "11px",
                fontWeight: 600,
                color: colors.textMuted,
                letterSpacing: "0.06em",
                padding: "0 10px 8px 10px",
                textTransform: "uppercase",
              }}
            >
              {sec.title}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
            {sec.items.map((item, iIdx) => {
              const isSelected = item.isActive
                ? item.isActive(pathname || "")
                : item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || (pathname ? pathname.startsWith(item.href + "/") : false);

              return (
                <Link
                  key={iIdx}
                  href={item.href}
                  onClick={() => {
                    if (isMobileMenu) setMobileDrawerOpen(false);
                  }}
                  title={collapsed && !isMobileMenu ? item.label : undefined}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: collapsed && !isMobileMenu ? "9px 0" : "9px 12px",
                    justifyContent: collapsed && !isMobileMenu ? "center" : "flex-start",
                    borderRadius: "8px",
                    textDecoration: "none",
                    color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                    backgroundColor: isSelected ? (isDarkMode ? "rgba(45, 212, 191, 0.12)" : colors.accentBg) : "transparent",
                    fontWeight: isSelected ? 600 : 500,
                    fontSize: "13.5px",
                    transition: "all 0.15s ease",
                    minHeight: "40px",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
                    }}
                  >
                    {item.icon}
                  </span>
                  {(!collapsed || isMobileMenu) && (
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flex: 1, minWidth: 0, gap: "6px" }}>
                      <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.label}
                      </span>
                      {item.badge && (
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 600,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            backgroundColor: isSelected
                              ? (isDarkMode ? "rgba(45, 212, 191, 0.2)" : colors.accentBg)
                              : colors.cardSubtle,
                            color: isSelected ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
                            border: `1px solid ${isSelected ? (isDarkMode ? "rgba(45, 212, 191, 0.3)" : colors.border) : colors.border}`,
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: colors.bg,
        color: colors.textPrimary,
        fontFamily: "'Inter', 'Poppins', -apple-system, sans-serif",
      }}
    >
      {/* ─── DESKTOP & TABLET SIDEBAR ─── */}
      <aside
        className="fabricare-sidebar"
        style={{
          width: collapsed ? "68px" : "230px",
          minWidth: collapsed ? "68px" : "230px",
          backgroundColor: colors.card,
          borderRight: `1px solid ${colors.border}`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          transition: "width 0.2s ease, min-width 0.2s ease",
          position: "sticky",
          top: 0,
          height: "100vh",
          boxSizing: "border-box",
          zIndex: 40,
        }}
      >
        <div>
          {/* Logo & Application Name */}
          <div
            style={{
              height: "60px",
              padding: collapsed ? "0 14px" : "0 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: collapsed ? "center" : "space-between",
              borderBottom: `1px solid ${colors.border}`,
            }}
          >
            <Link
              href="/admin"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  backgroundColor: colors.accent,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "15px",
                  letterSpacing: "-0.5px",
                  flexShrink: 0,
                }}
              >
                F
              </div>
              {!collapsed && (
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 700, letterSpacing: "-0.2px", lineHeight: "1.2" }}>
                    Fabricare
                  </div>
                  <div style={{ fontSize: "11px", color: colors.textMuted, lineHeight: "1.2" }}>
                    Enterprise SaaS
                  </div>
                </div>
              )}
            </Link>

            {!collapsed && (
              <button
                onClick={() => setCollapsed(true)}
                title="Collapse sidebar"
                style={{
                  background: "transparent",
                  border: "none",
                  color: colors.textMuted,
                  cursor: "pointer",
                  padding: "4px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "4px",
                }}
              >
                <Icons.ArrowLeft size={15} />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <div style={{ overflowY: "auto", maxHeight: "calc(100vh - 128px)" }}>
            {renderNavLinks(false)}
          </div>
        </div>

        {/* Sidebar Footer: Expand button or System Status */}
        <div
          style={{
            padding: collapsed ? "12px 8px" : "12px 16px",
            borderTop: `1px solid ${colors.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            fontSize: "12px",
            color: colors.textMuted,
          }}
        >
          {collapsed ? (
            <button
              onClick={() => setCollapsed(false)}
              title="Expand sidebar"
              style={{
                background: "transparent",
                border: "none",
                color: colors.textMuted,
                cursor: "pointer",
                padding: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "6px",
              }}
            >
              <Icons.ArrowRight size={16} />
            </button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100%" }}>
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  backgroundColor: colors.success,
                }}
              />
              <div style={{ flex: 1, fontSize: "12px", fontWeight: 500, color: colors.textSecondary }}>
                System Online
              </div>
              <span style={{ fontSize: "11px", color: colors.textMuted }}>v2.4</span>
            </div>
          )}
        </div>
      </aside>

      {/* ─── MOBILE DRAWER (Below 768px) ─── */}
      {mobileDrawerOpen && (
        <div
          className="fabricare-mobile-overlay"
          onClick={() => setMobileDrawerOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.45)",
            backdropFilter: "blur(2px)",
            zIndex: 9998,
          }}
        />
      )}

      <div
        className="fabricare-mobile-drawer"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          width: "270px",
          backgroundColor: colors.card,
          borderRight: `1px solid ${colors.border}`,
          zIndex: 9999,
          transform: mobileDrawerOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{
              height: "60px",
              padding: "0 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "30px",
                  height: "30px",
                  borderRadius: "8px",
                  backgroundColor: colors.accent,
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 700,
                  fontSize: "15px",
                }}
              >
                F
              </div>
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700 }}>Fabricare</div>
                <div style={{ fontSize: "11px", color: colors.textMuted }}>Enterprise Operations</div>
              </div>
            </div>
            <button
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation"
              style={{
                background: "transparent",
                border: "none",
                color: colors.textMuted,
                padding: "8px",
                cursor: "pointer",
              }}
            >
              <Icons.Close size={18} />
            </button>
          </div>
          <div style={{ overflowY: "auto", maxHeight: "calc(100vh - 120px)" }}>
            {renderNavLinks(true)}
          </div>
        </div>

        <div style={{ padding: "16px", borderTop: `1px solid ${colors.border}` }}>
          <div style={{ fontSize: "12px", color: colors.textMuted }}>
            Connected to 1 Central Factory
          </div>
        </div>
      </div>

      {/* ─── MAIN CONTENT AREA ─── */}
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          overflowX: "hidden",
        }}
      >
        {/* ─── TOPBAR ─── */}
        <header
          style={{
            height: "60px",
            backgroundColor: colors.card,
            borderBottom: `1px solid ${colors.border}`,
            padding: "0 clamp(12px, 3vw, 24px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "sticky",
            top: 0,
            zIndex: 30,
            boxSizing: "border-box",
            gap: "12px",
          }}
        >
          {/* Left: Mobile Menu Toggle & Breadcrumb */}
          <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
            {/* Hamburger button visible on mobile (< 768px) */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="fabricare-hamburger-btn"
              aria-label="Open navigation menu"
              style={{
                background: "transparent",
                border: "none",
                color: colors.textPrimary,
                padding: "8px",
                cursor: "pointer",
                display: "none",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "6px",
              }}
            >
              <Icons.Menu size={20} />
            </button>

            {/* Breadcrumb */}
            <nav
              aria-label="Breadcrumb"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: 500,
                color: colors.textMuted,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {breadcrumbs.map((b, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <Icons.ChevronRight size={12} style={{ color: colors.textMuted }} />}
                  {b.href && idx < breadcrumbs.length - 1 ? (
                    <Link
                      href={b.href}
                      style={{
                        color: colors.textSecondary,
                        textDecoration: "none",
                        transition: "color 0.15s ease",
                      }}
                    >
                      {b.label}
                    </Link>
                  ) : (
                    <span style={{ color: colors.textPrimary, fontWeight: 600 }}>{b.label}</span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          {/* Center/Right: Dedicated Dashboards Switcher */}
          <div
            className="fabricare-dashboards-switcher"
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: colors.cardSubtle,
              borderRadius: "8px",
              padding: "3px",
              border: `1px solid ${colors.border}`,
              gap: "2px",
            }}
          >
            <Link
              href="/admin"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: pathname === "/admin" ? 600 : 500,
                backgroundColor: pathname === "/admin" ? colors.card : "transparent",
                color: pathname === "/admin" ? colors.accent : colors.textMuted,
                textDecoration: "none",
                boxShadow: pathname === "/admin" ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icons.Dashboard size={13} />
              <span>Admin HQ</span>
            </Link>

            <Link
              href="/pos"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? 600 : 500,
                backgroundColor: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? colors.card : "transparent",
                color: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? colors.accent : colors.textMuted,
                textDecoration: "none",
                boxShadow: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icons.POS size={13} />
              <span>Counter POS</span>
            </Link>

            <Link
              href="/factory"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                padding: "4px 10px",
                borderRadius: "6px",
                fontSize: "12px",
                fontWeight: pathname?.startsWith("/factory") ? 600 : 500,
                backgroundColor: pathname?.startsWith("/factory") ? colors.card : "transparent",
                color: pathname?.startsWith("/factory") ? colors.accent : colors.textMuted,
                textDecoration: "none",
                boxShadow: pathname?.startsWith("/factory") ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icons.Factory size={13} />
              <span>Central Factory</span>
            </Link>
          </div>

          {/* Right: Search, Location Filter, Notifications, Theme, Profile, New Order */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
            {/* Global Search Input */}
            {onSearchChange && (
              <div
                className="fabricare-topbar-search"
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "10px",
                    display: "flex",
                    alignItems: "center",
                    pointerEvents: "none",
                    color: colors.textMuted,
                  }}
                >
                  <Icons.Search size={15} />
                </div>
                <input
                  type="text"
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Global search (order #, phone)..."
                  style={{
                    width: "220px",
                    padding: "7px 12px 7px 32px",
                    fontSize: "13px",
                    borderRadius: "8px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    outline: "none",
                    transition: "border-color 0.15s ease, width 0.2s ease",
                  }}
                />
              </div>
            )}

            {/* Dynamic Location Filter */}
            {onLocationChange && locations.length > 0 && (
              <div
                className="fabricare-location-select"
                style={{
                  display: "flex",
                  alignItems: "center",
                  position: "relative",
                }}
              >
                <select
                  value={selectedLocation}
                  onChange={(e) => onLocationChange(e.target.value)}
                  aria-label="Filter by location"
                  style={{
                    padding: "7px 28px 7px 10px",
                    fontSize: "13px",
                    fontWeight: 500,
                    borderRadius: "8px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.card,
                    color: colors.textPrimary,
                    cursor: "pointer",
                    outline: "none",
                    appearance: "none",
                    WebkitAppearance: "none",
                    maxWidth: "180px",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  <option value="ALL">All Pickup Points ({locations.filter(l => l.locationType === "PICKUP_POINT").length})</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
                <span
                  style={{
                    position: "absolute",
                    right: "10px",
                    pointerEvents: "none",
                    color: colors.textMuted,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <Icons.ChevronDown size={13} />
                </span>
              </div>
            )}

            {/* Notifications Button */}
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              title="Notifications"
              aria-label="View notifications"
              style={{
                background: "transparent",
                border: `1px solid ${colors.border}`,
                borderRadius: "8px",
                width: "34px",
                height: "34px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: colors.textSecondary,
                cursor: "pointer",
                position: "relative",
              }}
            >
              <Icons.Bell size={16} />
              <span
                style={{
                  position: "absolute",
                  top: "6px",
                  right: "6px",
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  backgroundColor: colors.accent,
                }}
              />
            </button>

            {/* Universal Light/Dark Theme Switch */}
            <div
              onClick={toggleTheme}
              title={`Switch to ${isDarkMode ? "Light" : "Dark"} mode`}
              style={{
                display: "flex",
                alignItems: "center",
                backgroundColor: colors.cardSubtle,
                border: `1px solid ${colors.border}`,
                borderRadius: "20px",
                padding: "3px",
                cursor: "pointer",
                gap: "2px",
              }}
            >
              <div
                style={{
                  padding: "4px 7px",
                  borderRadius: "14px",
                  backgroundColor: !isDarkMode ? colors.card : "transparent",
                  color: !isDarkMode ? colors.accent : colors.textMuted,
                  display: "flex",
                  alignItems: "center",
                  boxShadow: !isDarkMode ? "0 1px 2px rgba(0,0,0,0.06)" : "none",
                }}
              >
                <Icons.Sun size={13} />
              </div>
              <div
                style={{
                  padding: "4px 7px",
                  borderRadius: "14px",
                  backgroundColor: isDarkMode ? colors.card : "transparent",
                  color: isDarkMode ? colors.accent : colors.textMuted,
                  display: "flex",
                  alignItems: "center",
                  boxShadow: isDarkMode ? "0 1px 2px rgba(0,0,0,0.3)" : "none",
                }}
              >
                <Icons.Moon size={13} />
              </div>
            </div>

            {/* User Profile Chip */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "4px 8px 4px 4px",
                borderRadius: "8px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
              }}
            >
              <div
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "6px",
                  backgroundColor: isDarkMode ? "#173D32" : colors.accentBg,
                  color: isDarkMode ? "#34D399" : colors.accent,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 600,
                  fontSize: "11px",
                }}
              >
                {userName.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </div>
              <div className="fabricare-user-name" style={{ display: "flex", flexDirection: "column", lineHeight: "1.1" }}>
                <span style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary }}>
                  {userName}
                </span>
                <span style={{ fontSize: "10px", color: colors.textMuted }}>
                  {userRole}
                </span>
              </div>
            </div>

            {/* "New Order" Primary Action Button (Forest Green #173D32) */}
            {onNewOrderClick && (
              <button
                onClick={onNewOrderClick}
                style={{
                  padding: "7px 14px",
                  borderRadius: "8px",
                  backgroundColor: colors.accent, // #173D32
                  color: "#ffffff",
                  border: "none",
                  fontWeight: 600,
                  fontSize: "13px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  transition: "background-color 0.15s ease",
                  boxShadow: "0 1px 2px rgba(23, 61, 50, 0.2)",
                  minHeight: "36px",
                }}
                onMouseOver={(e) => (e.currentTarget.style.backgroundColor = colors.accentHover)}
                onMouseOut={(e) => (e.currentTarget.style.backgroundColor = colors.accent)}
              >
                <Icons.Plus size={15} />
                <span className="fabricare-new-order-text">New Order</span>
              </button>
            )}

            {headerActions}
          </div>
        </header>

        {/* Mobile Location Selector Bar (< 768px) */}
        {onLocationChange && locations.length > 0 && (
          <div
            className="fabricare-mobile-subbar"
            style={{
              display: "none",
              padding: "8px 14px",
              backgroundColor: colors.card,
              borderBottom: `1px solid ${colors.border}`,
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center" }}>
              <select
                value={selectedLocation}
                onChange={(e) => onLocationChange(e.target.value)}
                aria-label="Filter location mobile"
                style={{
                  width: "100%",
                  padding: "7px 26px 7px 10px",
                  fontSize: "12.5px",
                  fontWeight: 500,
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: colors.bg,
                  color: colors.textPrimary,
                  outline: "none",
                  appearance: "none",
                }}
              >
                <option value="ALL">All Pickup Points ({locations.filter(l => l.locationType === "PICKUP_POINT").length})</option>
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code})
                  </option>
                ))}
              </select>
              <span
                style={{
                  position: "absolute",
                  right: "10px",
                  pointerEvents: "none",
                  color: colors.textMuted,
                  display: "flex",
                }}
              >
                <Icons.ChevronDown size={12} />
              </span>
            </div>
          </div>
        )}

        {/* ─── PAGE MAIN ─── */}
        <main
          style={{
            flex: 1,
            padding: "clamp(14px, 2.5vw, 24px)",
            boxSizing: "border-box",
            width: "100%",
            maxWidth: "1600px",
            margin: "0 auto",
          }}
        >
          {children}
        </main>
      </div>

      {/* ─── MOBILE BOTTOM APP DOCK (NATIVE APP FEEL) ─── */}
      <nav
        className="fabricare-mobile-dock"
        aria-label="Mobile Navigation Dock"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: "calc(58px + env(safe-area-inset-bottom, 0px))",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          backgroundColor: colors.card,
          borderTop: `1px solid ${colors.border}`,
          display: "none",
          alignItems: "center",
          justifyContent: "space-around",
          zIndex: 50,
          boxShadow: "0 -2px 12px rgba(0, 0, 0, 0.08)",
        }}
      >
        {/* Tab 1: Dashboard */}
        <Link
          href="/admin"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            textDecoration: "none",
            color: pathname === "/admin" ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
            fontSize: "10px",
            fontWeight: pathname === "/admin" ? 600 : 500,
            padding: "6px 12px",
            minWidth: "54px",
          }}
        >
          <Icons.Dashboard size={19} />
          <span>HQ</span>
        </Link>

        {/* Tab 2: POS */}
        <Link
          href="/pos"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            textDecoration: "none",
            color: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
            fontSize: "10px",
            fontWeight: (pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? 600 : 500,
            padding: "6px 12px",
            minWidth: "54px",
          }}
        >
          <Icons.POS size={19} />
          <span>POS</span>
        </Link>

        {/* Tab 3: Center Elevated Action (+ Intake) */}
        <button
          onClick={() => {
            if (onNewOrderClick) onNewOrderClick();
            else window.location.href = "/pos";
          }}
          style={{
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
            color: isDarkMode ? "#0B100E" : "#FFFFFF",
            border: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.25)",
            cursor: "pointer",
            marginTop: "-16px",
            flexShrink: 0,
          }}
          title="New Order Intake"
        >
          <Icons.Plus size={22} />
        </button>

        {/* Tab 4: Orders */}
        <Link
          href="/admin/orders"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            textDecoration: "none",
            color: (pathname?.startsWith("/admin/orders") || pathname?.startsWith("/admin/customers")) ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textMuted,
            fontSize: "10px",
            fontWeight: (pathname?.startsWith("/admin/orders") || pathname?.startsWith("/admin/customers")) ? 600 : 500,
            padding: "6px 12px",
            minWidth: "54px",
          }}
        >
          <Icons.Orders size={19} />
          <span>Orders</span>
        </Link>

        {/* Tab 5: More Hubs Drawer */}
        <button
          onClick={() => setMobileDrawerOpen(true)}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "3px",
            background: "transparent",
            border: "none",
            color: colors.textMuted,
            fontSize: "10px",
            fontWeight: 500,
            padding: "6px 12px",
            minWidth: "54px",
            cursor: "pointer",
          }}
        >
          <Icons.Menu size={19} />
          <span>Hubs</span>
        </button>
      </nav>

      <style jsx global>{`
        @media (max-width: 767px) {
          .fabricare-sidebar {
            display: none !important;
          }
          .fabricare-hamburger-btn {
            display: flex !important;
          }
          .fabricare-topbar-search {
            display: none !important;
          }
          .fabricare-user-name {
            display: none !important;
          }
          .fabricare-location-select {
            display: none !important;
          }
          .fabricare-new-order-text {
            display: none !important;
          }
          .fabricare-mobile-subbar {
            display: flex !important;
          }
          .fabricare-mobile-dock {
            display: flex !important;
          }
          main {
            padding-bottom: calc(76px + env(safe-area-inset-bottom, 0px)) !important;
          }
        }
        @media (min-width: 768px) and (max-width: 1023px) {
          .fabricare-sidebar {
            width: 68px !important;
            min-width: 68px !important;
          }
        }
        @media (min-width: 768px) {
          .fabricare-mobile-drawer, .fabricare-mobile-overlay {
            display: none !important;
          }
          .fabricare-mobile-subbar {
            display: none !important;
          }
          .fabricare-mobile-dock {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
}
