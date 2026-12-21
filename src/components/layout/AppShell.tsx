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
  const [roleKey, setRoleKey] = useState<string | null>(null);
  const [userLocationId, setUserLocationId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.roleKey) setRoleKey(d.user.roleKey);
        if (d?.user?.locationId) setUserLocationId(d.user.locationId);
      })
      .catch(() => {});
  }, []);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<{ text: string; error: boolean } | null>(null);
  const [pwLoading, setPwLoading] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwMsg({ text: data.error || "Failed to change password", error: true });
      } else {
        setPwMsg({ text: "Password updated successfully.", error: false });
        setCurrentPassword("");
        setNewPassword("");
        setTimeout(() => {
          setChangePwOpen(false);
          setPwMsg(null);
        }, 1200);
      }
    } catch {
      setPwMsg({ text: "Network error", error: true });
    } finally {
      setPwLoading(false);
    }
  };

  const handleLogout = async () => {
    if (userLocationId && roleKey !== "SUPER_ADMIN" && roleKey !== "ADMIN") {
      try {
        const res = await fetch(`/api/finance/cash-drawer?locationId=${userLocationId}`);
        if (res.ok) {
          const d = await res.json();
          if (d.hasActiveSession) {
            alert("Please close your EOD shift cash drawer before signing out.");
            return;
          }
        }
      } catch {
        // proceed if check fails
      }
    }
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };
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
  // Consolidated Enterprise Hubs
  const allNavSections = [
    {
      title: "OPERATIONS",
      items: [
        {
          label: "Dashboard",
          href: "/admin",
          icon: <Icons.Dashboard size={18} />,
          badge: "HQ",
          isActive: (p: string) => p === "/admin",
        },
        {
          label: "POS",
          href: "/pos",
          icon: <Icons.POS size={18} />,
          badge: "Desk",
          isActive: (p: string) => p.startsWith("/pos"),
        },
        {
          label: "Branch",
          href: "/pickup-point",
          icon: <Icons.Store size={18} />,
          badge: "Counter",
          isActive: (p: string) => p.startsWith("/pickup-point"),
        },
        {
          label: "Orders",
          href: "/admin/orders",
          icon: <Icons.Orders size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/orders") ||
            p.startsWith("/admin/customers") ||
            p.startsWith("/admin/invoices"),
        },
        {
          label: "Factory",
          href: "/factory",
          icon: <Icons.Factory size={18} />,
          badge: "Floor",
          isActive: (p: string) =>
            p.startsWith("/factory") ||
            p.startsWith("/admin/inventory"),
        },
        {
          label: "Delivery",
          href: "/driver",
          icon: <Icons.Truck size={18} />,
          badge: "Fleet",
          isActive: (p: string) => p.startsWith("/driver"),
        },
        {
          label: "Staff",
          href: "/admin/hrm",
          icon: <Icons.HRM size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/hrm") ||
            p.startsWith("/admin/attendance") ||
            p.startsWith("/admin/tasks") ||
            p.startsWith("/admin/marketing"),
        },
        {
          label: "Finance",
          href: "/admin/finance",
          icon: <Icons.Rupee size={18} />,
          isActive: (p: string) =>
            p.startsWith("/admin/finance") ||
            p.startsWith("/admin/reports"),
        },
        {
          label: "Affiliates",
          href: "/admin/affiliates",
          icon: <Icons.Briefcase size={18} />,
          isActive: (p: string) => p.startsWith("/admin/affiliates"),
        },
      ],
    },
    {
      title: "SYSTEM",
      items: [
        {
          label: "Settings",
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

  const isAdminUser = roleKey === "SUPER_ADMIN" || roleKey === "ADMIN";
  const isFactoryUser = roleKey === "FACTORY" || roleKey === "PLANT_OPERATOR";
  const isDriverUser = roleKey === "DRIVER" || roleKey === "LOGISTICS";

  const navSections = isAdminUser
    ? allNavSections
    : allNavSections
        .map((sec) => ({
          ...sec,
          items: sec.items.filter((item) => {
            if (isFactoryUser) return item.href.startsWith("/factory");
            if (isDriverUser) return item.href.startsWith("/driver");
            return item.href === "/pos" || item.href.startsWith("/pickup-point");
          }),
        }))
        .filter((sec) => sec.items.length > 0);

  const renderNavLinks = (isMobileMenu: boolean) => (
    <nav aria-label={isMobileMenu ? "Mobile menu" : "Primary"} style={{ display: "flex", flexDirection: "column", gap: "20px", padding: "16px 12px" }}>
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
                  aria-current={isSelected ? "page" : undefined}
                  aria-label={collapsed && !isMobileMenu ? item.label : undefined}
                  onClick={() => {
                    if (isMobileMenu) setMobileDrawerOpen(false);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: collapsed && !isMobileMenu ? "9px 0" : "9px 12px",
                    justifyContent: collapsed && !isMobileMenu ? "center" : "flex-start",
                    borderRadius: "6px",
                    textDecoration: "none",
                    color: isSelected ? colors.accent : colors.textSecondary,
                    backgroundColor: isSelected ? colors.accentBg : "transparent",
                    fontWeight: isSelected ? 600 : 500,
                    fontSize: "13.5px",
                    transition: "background-color 0.15s ease, color 0.15s ease",
                    minHeight: isMobileMenu ? "44px" : "40px",
                  }}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: isSelected ? colors.accent : colors.textMuted,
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
                              ? colors.accentBg
                              : colors.cardSubtle,
                            color: isSelected ? colors.accent : colors.textMuted,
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
    </nav>
  );

  return (
    <div
      style={{
        display: "flex",
        minHeight: "100vh",
        backgroundColor: colors.bg,
        color: colors.textPrimary,
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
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
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                style={{
                  background: "transparent",
                  border: "none",
                  color: colors.textMuted,
                  cursor: "pointer",
                  padding: "6px",
                  minWidth: "32px",
                  minHeight: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: "6px",
                }}
              >
                <Icons.ArrowLeft size={15} />
              </button>
            )}
          </div>

          {/* Navigation Links */}
          <div style={{ overflowY: "auto", overscrollBehavior: "contain", maxHeight: "calc(100dvh - 128px)" }}>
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
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              style={{
                background: "transparent",
                border: "none",
                color: colors.textMuted,
                cursor: "pointer",
                padding: "8px",
                minWidth: "36px",
                minHeight: "36px",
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
        {/* ─── CLEAN MINIMAL TOPBAR (Logo + Single-Icon Theme Toggle Only) ─── */}
        <header
          style={{
            height: "56px",
            backgroundColor: colors.card,
            borderBottom: `1px solid ${colors.border}`,
            padding: "0 clamp(14px, 3vw, 24px)",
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
          {/* Left: Brand Logo */}
          <Link
            href="/admin"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              color: colors.textPrimary,
              minWidth: 0,
            }}
          >
            <div
              style={{
                width: "30px",
                height: "30px",
                borderRadius: "6px",
                backgroundColor: colors.accent,
                color: "#FFFFFF",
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
            <span
              style={{
                fontSize: "15px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1.2,
                whiteSpace: "nowrap",
              }}
            >
              Fabricare
            </span>
          </Link>

          {/* Right: Change Password + Sign Out + Theme Toggle + Mobile Menu Trigger */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              onClick={() => setChangePwOpen(true)}
              aria-label="Change password"
              title="Change password"
              style={{
                height: "38px",
                padding: "0 10px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 500,
              }}
            >
              <Icons.Shield size={15} />
              <span>Password</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              style={{
                height: "38px",
                padding: "0 10px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                cursor: "pointer",
                fontSize: "12px",
                fontWeight: 500,
              }}
            >
              <span>Sign Out</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
                transition: "background-color 0.15s ease, border-color 0.15s ease",
              }}
            >
              {isDarkMode ? <Icons.Sun size={17} /> : <Icons.Moon size={17} />}
            </button>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="fabricare-mobile-menu-trigger"
              aria-label="Open navigation menu"
              aria-expanded={mobileDrawerOpen}
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "6px",
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.cardSubtle,
                color: colors.textPrimary,
                display: "none",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <Icons.Menu size={18} />
            </button>
          </div>
        </header>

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
          {((onLocationChange && locations.length > 0) || headerActions) && (
            <div
              style={{
                marginBottom: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: "10px",
                minWidth: 0,
                maxWidth: "100%",
              }}
            >
              {onLocationChange && locations.length > 0 ? (
                <div style={{ flex: "1 1 180px", maxWidth: "260px", minWidth: 0, position: "relative", display: "flex", alignItems: "center" }}>
                  <select
                    value={selectedLocation}
                    onChange={(e) => onLocationChange(e.target.value)}
                    aria-label="Filter by pickup point"
                    style={{
                      width: "100%",
                      minWidth: 0,
                      maxWidth: "100%",
                      padding: "8px 28px 8px 12px",
                      fontSize: "13px",
                      fontWeight: 500,
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.card,
                      color: colors.textPrimary,
                      outline: "none",
                      appearance: "none",
                      WebkitAppearance: "none",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <option value="ALL">All Pickup Points</option>
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name || loc.code}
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
              ) : (
                <div />
              )}

              {headerActions && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minWidth: 0, maxWidth: "100%" }}>
                  {headerActions}
                </div>
              )}
            </div>
          )}
          {children}
        </main>
      </div>

      {/* ─── MOBILE BOTTOM APP DOCK (POS CENTER FAB) ─── */}
      <nav
        className="fabricare-mobile-dock"
        aria-label="Mobile dock"
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: "calc(60px + env(safe-area-inset-bottom, 0px))",
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          backgroundColor: colors.card,
          borderTop: `1px solid ${colors.border}`,
          display: "none",
          gridTemplateColumns: "repeat(5, 1fr)",
          alignItems: "center",
          justifyItems: "center",
          zIndex: 50,
        }}
      >
        {/* Slot 1: Dashboard (HQ) */}
        <Link
          href="/admin"
          aria-current={pathname === "/admin" ? "page" : undefined}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            textDecoration: "none",
            color: pathname === "/admin" ? colors.accent : colors.textMuted,
            fontSize: "10px",
            fontWeight: pathname === "/admin" ? 600 : 500,
            padding: "4px 6px",
            minWidth: "48px",
            minHeight: "44px",
          }}
        >
          <Icons.Dashboard size={18} />
          <span>HQ</span>
        </Link>

        {/* Slot 2: Orders */}
        <Link
          href="/admin/orders"
          aria-current={(pathname?.startsWith("/admin/orders") || pathname?.startsWith("/admin/customers")) ? "page" : undefined}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            textDecoration: "none",
            color: (pathname?.startsWith("/admin/orders") || pathname?.startsWith("/admin/customers")) ? colors.accent : colors.textMuted,
            fontSize: "10px",
            fontWeight: (pathname?.startsWith("/admin/orders") || pathname?.startsWith("/admin/customers")) ? 600 : 500,
            padding: "4px 6px",
            minWidth: "48px",
            minHeight: "44px",
          }}
        >
          <Icons.Orders size={18} />
          <span>Orders</span>
        </Link>

        {/* Slot 3: Center POS FAB Button */}
        <Link
          href="/pos"
          aria-current={(pathname?.startsWith("/pos") || pathname?.startsWith("/pickup-point")) ? "page" : undefined}
          aria-label="Open POS terminal"
          style={{
            height: "44px",
            minWidth: "64px",
            padding: "0 14px",
            borderRadius: "8px",
            backgroundColor: colors.accent,
            color: isDarkMode ? "#0B100E" : "#FFFFFF",
            textDecoration: "none",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
            fontSize: "12px",
            fontWeight: 700,
            flexShrink: 0,
            minHeight: "44px",
          }}
        >
          <Icons.POS size={17} />
          <span>POS</span>
        </Link>

        {/* Slot 4: Factory */}
        <Link
          href="/factory"
          aria-current={pathname?.startsWith("/factory") ? "page" : undefined}
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            textDecoration: "none",
            color: pathname?.startsWith("/factory") ? colors.accent : colors.textMuted,
            fontSize: "10px",
            fontWeight: pathname?.startsWith("/factory") ? 600 : 500,
            padding: "4px 6px",
            minWidth: "48px",
            minHeight: "44px",
          }}
        >
          <Icons.Factory size={18} />
          <span>Factory</span>
        </Link>

        {/* Slot 5: Delivery Fleet */}
        <Link
          href="/driver"
          aria-current={pathname?.startsWith("/driver") ? "page" : undefined}
          aria-label="Delivery fleet"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "2px",
            textDecoration: "none",
            color: pathname?.startsWith("/driver") ? colors.accent : colors.textMuted,
            fontSize: "10px",
            fontWeight: pathname?.startsWith("/driver") ? 600 : 500,
            padding: "4px 6px",
            minWidth: "48px",
            minHeight: "44px",
          }}
        >
          <Icons.Truck size={18} />
          <span>Delivery</span>
        </Link>
      </nav>

      <style jsx global>{`
        @media (max-width: 767px) {
          .fabricare-sidebar {
            display: none !important;
          }
          .fabricare-mobile-dock {
            display: grid !important;
          }
          .fabricare-mobile-menu-trigger {
            display: inline-flex !important;
          }
          main {
            padding-bottom: calc(80px + env(safe-area-inset-bottom, 0px)) !important;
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
          .fabricare-mobile-dock {
            display: none !important;
          }
        }
      `}</style>

      {changePwOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Change Password"
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "380px",
              backgroundColor: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: "8px",
              padding: "24px",
              color: colors.textPrimary,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 600 }}>Change Password</h3>
              <button
                type="button"
                onClick={() => { setChangePwOpen(false); setPwMsg(null); }}
                aria-label="Close"
                style={{ background: "none", border: "none", color: colors.textSecondary, cursor: "pointer", fontSize: "18px", lineHeight: 1 }}
              >
                ×
              </button>
            </div>
            {pwMsg && (
              <div
                style={{
                  marginBottom: "12px",
                  padding: "8px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  border: `1px solid ${pwMsg.error ? colors.danger : colors.accent}`,
                  color: pwMsg.error ? colors.danger : colors.accent,
                }}
              >
                {pwMsg.text}
              </div>
            )}
            <form onSubmit={handleChangePassword} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: colors.textSecondary, marginBottom: "4px" }}>
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    boxSizing: "border-box",
                  }}
                />
              </div>
              <button
                type="submit"
                disabled={pwLoading}
                style={{
                  marginTop: "4px",
                  padding: "10px 14px",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: colors.accent,
                  color: "#FFFFFF",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: pwLoading ? "not-allowed" : "pointer",
                }}
              >
                {pwLoading ? "Updating..." : "Update Password"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
