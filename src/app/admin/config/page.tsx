"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

type ConfigTab =
  | "general"
  | "branding"
  | "locations"
  | "services"
  | "pricing"
  | "orders"
  | "factory"
  | "logistics"
  | "invoices"
  | "tax"
  | "hrm"
  | "roles"
  | "automations"
  | "smtp"
  | "data";

export default function ConfigurationCentrePage() {
  const { isDarkMode, colors, setBrandColors } = useTheme();

  // Tab State
  const [activeTab, setActiveTab] = useState<ConfigTab>("general");

  // Server Data
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form States (mirrored from data.config)
  const [generalForm, setGeneralForm] = useState<any>({});
  const [brandingForm, setBrandingForm] = useState<any>({});
  const [smtpForm, setSmtpForm] = useState<any>({
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    smtpEncryption: "TLS",
    smtpSenderEmail: "",
    smtpSenderName: "Fabricare Cleaners",
    smtpCcAllEmails: "",
  });
  const [smtpTesting, setSmtpTesting] = useState(false);
  const [smtpTestMsg, setSmtpTestMsg] = useState<string | null>(null);
  const [showSmtpPassword, setShowSmtpPassword] = useState(false);
  const [orderTagForm, setOrderTagForm] = useState<any>({});
  const [invoiceForm, setInvoiceForm] = useState<any>({});
  const [taxForm, setTaxForm] = useState<any>({});
  const [productionStages, setProductionStages] = useState<any[]>([]);
  const [logisticsSchedules, setLogisticsSchedules] = useState<any[]>([]);
  const [hrmConfig, setHrmConfig] = useState<any>({});
  const [payrollConfig, setPayrollConfig] = useState<any>({});
  const [roleMatrix, setRoleMatrix] = useState<any>({});
  const [notificationTemplates, setNotificationTemplates] = useState<any[]>([]);
  const [automationRules, setAutomationRules] = useState<any[]>([]);

  // Rate card editing state
  const [rateCardGrid, setRateCardGrid] = useState<Record<string, Record<string, number>>>({});
  const [selectedPriceListId, setSelectedPriceListId] = useState<string>("");
  const [isMarkupModalOpen, setIsMarkupModalOpen] = useState(false);
  const [markupPercent, setMarkupPercent] = useState<number>(40);
  const [isNewPriceListModalOpen, setIsNewPriceListModalOpen] = useState(false);
  const [newPriceListForm, setNewPriceListForm] = useState<{ name: string; tierType: "LOCAL" | "POSH"; markupPercent: number; copyFromId: string }>({
    name: "",
    tierType: "LOCAL",
    markupPercent: 0,
    copyFromId: "",
  });

  // Modals
  const [locationModal, setLocationModal] = useState<any | null>(null);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [categoryModal, setCategoryModal] = useState<any | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [serviceModal, setServiceModal] = useState<any | null>(null);
  const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
  const [branchCredModal, setBranchCredModal] = useState<any | null>(null);
  const [isBranchCredModalOpen, setIsBranchCredModalOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Active rate cards
  const activePriceList =
    data?.priceLists?.find((pl: any) => pl.id === selectedPriceListId) ||
    data?.priceLists?.[0];
  const activePlId = activePriceList?.id || data?.priceListId;
  const localList = data?.priceLists?.find((pl: any) => pl.tierType === "LOCAL");

  // Load Data
  const loadConfigData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/config");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        const c = json.config || {};
        setGeneralForm({
          businessName: c.businessName || "",
          legalName: c.legalName || "",
          phone: c.phone || "",
          email: c.email || "",
          website: c.website || "",
          address: c.address || "",
          gstin: c.gstin || "",
          businessRegNumber: c.businessRegNumber || "",
          businessDescription: c.businessDescription || "",
          currency: c.currency || "INR",
          currencySymbol: c.currencySymbol || "₹",
          timezone: c.timezone || "Asia/Kolkata",
          dateFormat: c.dateFormat || "DD/MM/YYYY",
          timeFormat: c.timeFormat || "12h",
          language: c.language || "en",
          operatingHours: c.operatingHours || "08:30 - 21:00",
        });

        setBrandingForm({
          primaryColor: c.primaryColor || "#173D32",
          secondaryColor: c.secondaryColor || "#245648",
          accentColor: c.accentColor || "#2DD4BF",
          sidebarTheme: c.sidebarTheme || "default",
          defaultTheme: c.defaultTheme || "light",
          loginBrandingText: c.loginBrandingText || "",
          emailBrandingText: c.emailBrandingText || "",
          logoUrl: c.logoUrl || "",
        });

        setSmtpForm({
          smtpHost: c.smtpHost || "",
          smtpPort: c.smtpPort || 587,
          smtpUser: c.smtpUser || "",
          smtpPassword: c.smtpPassword || "",
          smtpEncryption: c.smtpEncryption || "TLS",
          smtpSenderEmail: c.smtpSenderEmail || "",
          smtpSenderName: c.smtpSenderName || "Fabricare Cleaners",
          smtpCcAllEmails: c.smtpCcAllEmails || "",
        });

        setOrderTagForm({
          orderPrefix: c.orderPrefix || "FAB",
          orderSequenceStart: c.orderSequenceStart || 1001,
          defaultDeliveryHours: c.defaultDeliveryHours || 72,
          expressTurnaroundHours: c.expressTurnaroundHours || 24,
          expressSurchargePercent: c.expressSurchargePercent || 50,
          minOrderAmountPaise: c.minOrderAmountPaise || 0,
          advancePaymentRequired: c.advancePaymentRequired || false,
          partialPaymentAllowed: c.partialPaymentAllowed !== false,
          garmentTagFormat: c.garmentTagFormat || "QR_CODE",
          tagDimensions: c.tagDimensions || "50x25mm",
          showLogoOnTags: c.showLogoOnTags !== false,
          showCustomerOnTags: c.showCustomerOnTags !== false,
          showOrderOnTags: c.showOrderOnTags !== false,
          showServiceOnTags: c.showServiceOnTags !== false,
          mandatoryFactoryScan: c.mandatoryFactoryScan !== false,
          mandatoryDispatchScan: c.mandatoryDispatchScan !== false,
        });

        setInvoiceForm({
          invoicePrefix: c.invoicePrefix || "INV-CBE",
          invoiceSequenceStart: c.invoiceSequenceStart || 1001,
          invoicePaperSize: c.invoicePaperSize || "A4",
          bankName: c.bankName || "",
          accountNumber: c.accountNumber || "",
          ifscCode: c.ifscCode || "",
          upiId: c.upiId || "",
          invoiceTerms: c.invoiceTerms || "",
          invoiceFooter: c.invoiceFooter || "",
          showGstBreakdown: c.showGstBreakdown !== false,
          showDiscounts: c.showDiscounts !== false,
          showPaymentInfo: c.showPaymentInfo !== false,
        });

        setTaxForm({
          taxRatePercent: c.taxRatePercent || 18.0,
          isTaxInclusive: c.isTaxInclusive || false,
          cgstRate: c.cgstRate || 9.0,
          sgstRate: c.sgstRate || 9.0,
          igstRate: c.igstRate || 18.0,
        });

        setProductionStages(c.productionStages || []);
        setLogisticsSchedules(c.logisticsSchedules || []);
        setHrmConfig(c.hrmConfig || {});
        setPayrollConfig(c.payrollConfig || {});
        setRoleMatrix(c.rolePermissionsMatrix || {});
        setNotificationTemplates(c.notificationTemplates || []);
        setAutomationRules(c.automationRules || []);
        setRateCardGrid(json.rateCardMatrix || {});
        setSelectedPriceListId((prev) => prev || json.priceListId || (json.priceLists?.[0]?.id ?? ""));
      }
    } catch (e) {
      console.error("Config fetch error:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadConfigData();
  }, []);

  // Post Action Helper
  const postAction = async (action: string, payload: any) => {
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, payload }),
      });
      const resJson = await res.json();
      if (res.ok) {
        setSaveStatus("Configuration saved successfully.");
        if (action === "save_branding") {
          setBrandColors(payload.accentColor, payload.primaryColor);
        }
        await loadConfigData();
      } else {
        setSaveStatus(`Failed to save: ${resJson.error || "Unknown error"}`);
      }
    } catch (e: any) {
      setSaveStatus(`Network error: ${e.message}`);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 4000);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpTesting(true);
    setSmtpTestMsg(null);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_smtp", payload: smtpForm }),
      });
      const json = await res.json();
      if (res.ok) {
        setSmtpTestMsg(`Verified: ${json.message}`);
      } else {
        setSmtpTestMsg(`Failed: ${json.error || "Could not connect to SMTP server"}`);
      }
    } catch (err: any) {
      setSmtpTestMsg(`Error: ${err.message}`);
    } finally {
      setSmtpTesting(false);
    }
  };

  const formatRupees = (paise: number) => {
    return "₹" + (paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  // Nav categories matching user specification
  const navItems: Array<{ id: ConfigTab; label: string; icon: React.ReactNode }> = [
    { id: "general", label: "General Profile", icon: <Icons.Building size={16} /> },
    { id: "branding", label: "Branding & Theme", icon: <Icons.Palette size={16} /> },
    { id: "locations", label: "Multi-Location", icon: <Icons.Store size={16} /> },
    { id: "services", label: "Garments & Services", icon: <Icons.Shirt size={16} /> },
    { id: "pricing", label: "Rate Card Matrix", icon: <Icons.Table size={16} /> },
    { id: "orders", label: "Orders & Garment Tags", icon: <Icons.Tag size={16} /> },
    { id: "factory", label: "Factory Pipeline", icon: <Icons.Factory size={16} /> },
    { id: "logistics", label: "Logistics Schedules", icon: <Icons.Truck size={16} /> },
    { id: "invoices", label: "Invoices & Receipts", icon: <Icons.Invoices size={16} /> },
    { id: "tax", label: "Tax & Accounting", icon: <Icons.Rupee size={16} /> },
    { id: "hrm", label: "HRM & Payroll", icon: <Icons.HRM size={16} /> },
    { id: "roles", label: "Roles & Permissions", icon: <Icons.Key size={16} /> },
    { id: "automations", label: "Notifications & Rules", icon: <Icons.Automations size={16} /> },
    { id: "smtp", label: "SMTP & Outgoing Mail", icon: <Icons.Mail size={16} /> },
    { id: "data", label: "Data & System Audit", icon: <Icons.Database size={16} /> },
  ];

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Configuration Centre" }]}
      headerActions={
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Link
            href="/admin/locations"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              border: `1px solid ${colors.border}`,
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "500",
              textDecoration: "none",
            }}
          >
            <Icons.Store size={14} />
            <span>Locations</span>
          </Link>
          <Link
            href="/admin/automations"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              border: `1px solid ${colors.border}`,
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "500",
              textDecoration: "none",
            }}
          >
            <Icons.Automations size={14} />
            <span>Automations</span>
          </Link>
          <Link
            href="/admin/qa"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              border: `1px solid ${colors.border}`,
              padding: "6px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: "500",
              textDecoration: "none",
            }}
          >
            <Icons.Shield size={14} />
            <span>QA Audit</span>
          </Link>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              backgroundColor: isDarkMode ? "rgba(52, 211, 153, 0.15)" : colors.successLight,
              color: colors.success,
              fontWeight: 600,
            }}
          >
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: colors.success }} />
            PostgreSQL Live
          </div>
        </div>
      }
    >
      <div style={{ maxWidth: "1400px", margin: "0 auto", paddingBottom: "60px" }}>
        {/* Top Header Banner */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "24px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <h1
              style={{
                fontSize: "24px",
                fontWeight: 700,
                color: colors.textPrimary,
                margin: "0 0 4px 0",
                letterSpacing: "-0.02em",
              }}
            >
              Fabricare Configuration Centre
            </h1>
            <p style={{ margin: 0, fontSize: "14px", color: colors.textSecondary }}>
              Business-owner master controls for branding, rate cards, pickup points, factory pipeline, and compliance.
            </p>
          </div>

          {saveStatus && (
            <div
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                backgroundColor: saveStatus.includes("Failed") ? colors.dangerLight : colors.successLight,
                color: saveStatus.includes("Failed") ? colors.danger : colors.success,
                fontSize: "13px",
                fontWeight: 600,
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Icons.Check size={16} />
              {saveStatus}
            </div>
          )}
        </div>

        {/* Navigation Category Pill Bar */}
        <div
          style={{
            display: "flex",
            gap: "6px",
            overflowX: "auto",
            paddingBottom: "8px",
            marginBottom: "20px",
            borderBottom: `1px solid ${colors.border}`,
          }}
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "8px 14px",
                  borderRadius: "8px",
                  border: `1px solid ${isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.border}`,
                  backgroundColor: isActive
                    ? isDarkMode
                      ? "rgba(45, 212, 191, 0.12)"
                      : colors.accentBg
                    : colors.card,
                  color: isActive ? (isDarkMode ? "#2DD4BF" : colors.accent) : colors.textSecondary,
                  fontSize: "13px",
                  fontWeight: isActive ? 600 : 500,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB CONTENTS */}
        {isLoading ? (
          <div style={{ padding: "60px 0", textAlign: "center", color: colors.textMuted }}>
            <Icons.Refresh size={24} style={{ animation: "spin 1s linear infinite" }} />
            <div style={{ marginTop: "12px", fontSize: "14px" }}>Loading Configuration Matrix...</div>
          </div>
        ) : (
          <div>
            {/* ───────────── 1. GENERAL PROFILE ───────────── */}
            {activeTab === "general" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Business Profile & Localization
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Operating identity, tax registration, and region formatting rules.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Trading Brand Name</label>
                    <input
                      value={generalForm.businessName}
                      onChange={(e) => setGeneralForm({ ...generalForm, businessName: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Legal Entity Name</label>
                    <input
                      value={generalForm.legalName}
                      onChange={(e) => setGeneralForm({ ...generalForm, legalName: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>GSTIN (India Tax ID)</label>
                    <input
                      value={generalForm.gstin}
                      onChange={(e) => setGeneralForm({ ...generalForm, gstin: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Company Reg Number (CIN / Udyam)</label>
                    <input
                      value={generalForm.businessRegNumber}
                      onChange={(e) => setGeneralForm({ ...generalForm, businessRegNumber: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Central Helpline Phone</label>
                    <input
                      value={generalForm.phone}
                      onChange={(e) => setGeneralForm({ ...generalForm, phone: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Customer Care Email</label>
                    <input
                      value={generalForm.email}
                      onChange={(e) => setGeneralForm({ ...generalForm, email: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Website URL</label>
                    <input
                      value={generalForm.website}
                      onChange={(e) => setGeneralForm({ ...generalForm, website: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Operating Hours</label>
                    <input
                      value={generalForm.operatingHours}
                      onChange={(e) => setGeneralForm({ ...generalForm, operatingHours: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Currency</label>
                    <select
                      value={generalForm.currency}
                      onChange={(e) => setGeneralForm({ ...generalForm, currency: e.target.value, currencySymbol: e.target.value === "INR" ? "₹" : "$" })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="INR">Indian Rupee (INR - ₹)</option>
                      <option value="USD">US Dollar (USD - $)</option>
                      <option value="AED">UAE Dirham (AED - د.إ)</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>System Timezone</label>
                    <select
                      value={generalForm.timezone}
                      onChange={(e) => setGeneralForm({ ...generalForm, timezone: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                      <option value="Asia/Dubai">Asia/Dubai (GST +4:00)</option>
                      <option value="Asia/Singapore">Asia/Singapore (SGT +8:00)</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: "16px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Registered Office Address</label>
                  <textarea
                    rows={2}
                    value={generalForm.address}
                    onChange={(e) => setGeneralForm({ ...generalForm, address: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "9px 12px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_general", generalForm)}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving Changes..." : "Save Business Profile"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 2. BRANDING & THEME ───────────── */}
            {activeTab === "branding" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Brand Palette & Visual Identity
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Customize company logo from your local drive, client-facing colors, receipts, login branding, and default color themes.
                  </p>
                </div>

                {/* Local Drive Logo Upload Section */}
                <div
                  style={{
                    padding: "20px",
                    borderRadius: "10px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    marginBottom: "24px",
                  }}
                >
                  <label style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary, display: "block", marginBottom: "6px" }}>
                    Company Logo (Local Drive Upload)
                  </label>
                  <p style={{ margin: "0 0 14px 0", fontSize: "12px", color: colors.textSecondary }}>
                    Upload your high-resolution brand logo directly from your computer. Used on thermal receipts, customer invoices, and the top navigation shell.
                  </p>

                  <div style={{ display: "flex", alignItems: "center", gap: "20px", flexWrap: "wrap" }}>
                    {/* Logo Preview Container */}
                    <div
                      style={{
                        width: "160px",
                        height: "70px",
                        borderRadius: "8px",
                        border: `1px dashed ${colors.border}`,
                        backgroundColor: colors.card,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        padding: "6px",
                      }}
                    >
                      {brandingForm.logoUrl ? (
                        <img
                          src={brandingForm.logoUrl}
                          alt="Brand Logo Preview"
                          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                        />
                      ) : (
                        <div style={{ fontSize: "11px", color: colors.textMuted, textAlign: "center" }}>
                          No Logo Uploaded
                        </div>
                      )}
                    </div>

                    {/* File Input Controls */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <label
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "8px 16px",
                            borderRadius: "8px",
                            backgroundColor: colors.cardSubtle,
                            color: colors.textPrimary,
                            border: `1px solid ${colors.border}`,
                            fontSize: "13px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          <Icons.Upload size={16} />
                          <span>Choose File from Local Drive</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                            style={{ display: "none" }}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === "string") {
                                    setBrandingForm({ ...brandingForm, logoUrl: reader.result });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                        </label>

                        {brandingForm.logoUrl && (
                          <button
                            type="button"
                            onClick={() => setBrandingForm({ ...brandingForm, logoUrl: "" })}
                            style={{
                              padding: "8px 14px",
                              borderRadius: "8px",
                              border: `1px solid ${colors.danger}`,
                              backgroundColor: "transparent",
                              color: colors.danger,
                              fontSize: "12px",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            Remove Logo
                          </button>
                        )}
                      </div>
                      <span style={{ fontSize: "11px", color: colors.textMuted }}>
                        Supported formats: PNG (recommended transparent), SVG, WEBP, or JPG. Max recommended size: 2MB.
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Primary Brand Color</label>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "4px" }}>
                      <input
                        type="color"
                        value={brandingForm.primaryColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrandingForm({ ...brandingForm, primaryColor: val });
                          setBrandColors(brandingForm.accentColor, val);
                        }}
                        style={{ width: "40px", height: "38px", padding: 0, border: "none", borderRadius: "6px", cursor: "pointer" }}
                      />
                      <input
                        value={brandingForm.primaryColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrandingForm({ ...brandingForm, primaryColor: val });
                          setBrandColors(brandingForm.accentColor, val);
                        }}
                        style={{
                          flex: 1,
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Accent Interactive Color</label>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "4px" }}>
                      <input
                        type="color"
                        value={brandingForm.accentColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrandingForm({ ...brandingForm, accentColor: val });
                          setBrandColors(val, brandingForm.primaryColor);
                        }}
                        style={{ width: "40px", height: "38px", padding: 0, border: "none", borderRadius: "6px", cursor: "pointer" }}
                      />
                      <input
                        value={brandingForm.accentColor}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBrandingForm({ ...brandingForm, accentColor: val });
                          setBrandColors(val, brandingForm.primaryColor);
                        }}
                        style={{
                          flex: 1,
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Default Theme Mode</label>
                    <select
                      value={brandingForm.defaultTheme}
                      onChange={(e) => setBrandingForm({ ...brandingForm, defaultTheme: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="light">Crisp Light Surface (Recommended)</option>
                      <option value="dark">Stealth Dark Slate</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: "20px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Customer Login Tagline</label>
                    <input
                      value={brandingForm.loginBrandingText}
                      onChange={(e) => setBrandingForm({ ...brandingForm, loginBrandingText: e.target.value })}
                      placeholder="e.g. Coimbatore's Premier Dry Cleaners"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Receipt & Notification Subtext</label>
                    <input
                      value={brandingForm.emailBrandingText}
                      onChange={(e) => setBrandingForm({ ...brandingForm, emailBrandingText: e.target.value })}
                      placeholder="e.g. Eco-friendly Hydrocarbon Technology"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                {/* Live Preview Card */}
                <div
                  style={{
                    marginTop: "24px",
                    padding: "16px",
                    borderRadius: "10px",
                    border: `1px dashed ${colors.border}`,
                    backgroundColor: colors.bg,
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textMuted, marginBottom: "8px" }}>
                    LIVE PREVIEW (BUTTON & BADGE TOKENS)
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <div
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        backgroundColor: brandingForm.primaryColor,
                        color: "#FFFFFF",
                        fontWeight: 600,
                        fontSize: "13px",
                      }}
                    >
                      Primary Button
                    </div>
                    <div
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        backgroundColor: brandingForm.accentColor,
                        color: "#0B100E",
                        fontWeight: 600,
                        fontSize: "13px",
                      }}
                    >
                      Accent Action
                    </div>
                    <div
                      style={{
                        padding: "4px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${brandingForm.primaryColor}`,
                        color: brandingForm.primaryColor,
                        fontWeight: 600,
                        fontSize: "12px",
                      }}
                    >
                      {generalForm.businessName || "Fabricare"}
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => {
                      setBrandColors(brandingForm.accentColor, brandingForm.primaryColor);
                      postAction("save_branding", brandingForm);
                    }}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Apply Branding & Live Theme"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 3. MULTI-LOCATION MANAGEMENT ───────────── */}
            {activeTab === "locations" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "20px",
                    borderBottom: `1px solid ${colors.borderSubtle}`,
                    paddingBottom: "12px",
                  }}
                >
                  <div>
                    <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                      Multi-Location & Factory Network
                    </h2>
                    <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                      Manage pickup points connected to the central factory. Deactivating a location preserves historical data.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setLocationModal({
                        id: null,
                        code: `PP-CBE-0${(data?.locations?.length || 0) + 1}`,
                        name: "",
                        locationType: "PICKUP_POINT",
                        address: "",
                        phones: "",
                        pincodes: "",
                        isActive: true,
                        branchTier: "LOCAL",
                        brandName: "Fabricare Essentials",
                        brandTagline: "Everyday Quality Garment Care",
                        brandColor: "#059669",
                        priceListId: data?.priceLists?.find((pl: any) => pl.tierType === "LOCAL")?.id || data?.priceListId || "",
                      });
                      setIsLocationModalOpen(true);
                    }}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "8px",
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
                    <Icons.Plus size={16} />
                    Add Pickup Point
                  </button>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                        <th style={{ padding: "10px 12px" }}>Code</th>
                        <th style={{ padding: "10px 12px" }}>Location Name</th>
                        <th style={{ padding: "10px 12px" }}>Type</th>
                        <th style={{ padding: "10px 12px" }}>Tier & Brand</th>
                        <th style={{ padding: "10px 12px" }}>Rate Card</th>
                        <th style={{ padding: "10px 12px" }}>Address</th>
                        <th style={{ padding: "10px 12px" }}>Terminal Login & PIN</th>
                        <th style={{ padding: "10px 12px" }}>Status</th>
                        <th style={{ padding: "10px 12px", textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data?.locations?.map((loc: any) => {
                        const primaryUser = loc.userLinks?.[0]?.user;
                        return (
                        <tr key={loc.id} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                          <td style={{ padding: "12px", fontFamily: "monospace", fontWeight: 700, color: colors.textPrimary }}>
                            {loc.code}
                          </td>
                          <td style={{ padding: "12px", fontWeight: 600, color: colors.textPrimary }}>
                            {loc.name}
                          </td>
                          <td style={{ padding: "12px" }}>
                            <span
                              style={{
                                padding: "3px 8px",
                                borderRadius: "4px",
                                fontSize: "11px",
                                fontWeight: 600,
                                backgroundColor: loc.locationType === "FACTORY" ? colors.tagBg : colors.accentBg,
                                color: loc.locationType === "FACTORY" ? colors.textPrimary : colors.accent,
                              }}
                            >
                              {loc.locationType}
                            </span>
                          </td>
                          <td style={{ padding: "12px" }}>
                            <div>
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  padding: "2px 7px",
                                  borderRadius: "4px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  backgroundColor: loc.branchTier === "POSH" ? "rgba(217, 119, 6, 0.15)" : "rgba(5, 150, 105, 0.15)",
                                  color: loc.branchTier === "POSH" ? "#B45309" : "#059669",
                                  border: `1px solid ${loc.branchTier === "POSH" ? "rgba(217, 119, 6, 0.3)" : "rgba(5, 150, 105, 0.3)"}`,
                                }}
                              >
                                {loc.branchTier === "POSH" ? "POSH / LUXURY" : "LOCAL / VALUE"}
                              </span>
                              <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textPrimary, marginTop: "3px" }}>
                                {loc.brandName || (loc.branchTier === "POSH" ? "Fabricare Signature" : "Fabricare Essentials")}
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "12px" }}>
                            <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary }}>
                              {loc.priceList?.name || (loc.branchTier === "POSH" ? "Signature Luxe Rate Card" : "Standard Rate Card")}
                            </div>
                            <div style={{ fontSize: "10px", color: colors.textMuted }}>
                              {loc.branchTier === "POSH" ? "Posh Area Tariff" : "Neighborhood Tariff"}
                            </div>
                          </td>
                          <td style={{ padding: "12px", color: colors.textSecondary, maxWidth: "200px" }}>
                            {loc.address || "Main City Commercial Centre"}
                          </td>
                          <td style={{ padding: "12px" }}>
                            <div>
                              <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary, fontFamily: "monospace" }}>
                                {primaryUser?.mobile || loc.phones?.[0] || "+91 98430 10001"}
                              </div>
                              <div style={{ display: "flex", gap: "6px", alignItems: "center", marginTop: "3px" }}>
                                <span style={{ fontSize: "11px", color: colors.textMuted }}>{primaryUser?.name || "Terminal User"}</span>
                                <span style={{ padding: "1px 6px", borderRadius: "3px", backgroundColor: colors.cardSubtle, border: `1px solid ${colors.border}`, fontSize: "10px", fontWeight: 700, color: colors.accent, fontFamily: "monospace" }}>
                                  PIN: {primaryUser?.pinCode || "1234"}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "12px" }}>
                            <span
                              style={{
                                padding: "3px 8px",
                                borderRadius: "4px",
                                fontSize: "11px",
                                fontWeight: 700,
                                backgroundColor: loc.isActive ? colors.successLight : colors.dangerLight,
                                color: loc.isActive ? colors.success : colors.danger,
                              }}
                            >
                              {loc.isActive ? "ACTIVE" : "INACTIVE"}
                            </span>
                          </td>
                          <td style={{ padding: "12px", textAlign: "right" }}>
                            <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                              <button
                                onClick={() => {
                                  setBranchCredModal({
                                    locationId: loc.id,
                                    locationCode: loc.code,
                                    locationName: loc.name,
                                    mobile: primaryUser?.mobile || loc.phones?.[0] || "+919843010001",
                                    pinCode: primaryUser?.pinCode || "1234",
                                    staffName: primaryUser?.name || `${loc.name} Terminal Operator`,
                                    roleId: loc.userLinks?.[0]?.roleId || "",
                                  });
                                  setIsBranchCredModalOpen(true);
                                }}
                                style={{
                                  padding: "5px 9px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: isDarkMode ? "#1A2E26" : "#E8F5E9",
                                  color: isDarkMode ? "#34D399" : "#0D9488",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Icons.Lock size={12} />
                                Credentials
                              </button>
                              <button
                                onClick={() => {
                                  setLocationModal({
                                    id: loc.id,
                                    code: loc.code,
                                    name: loc.name,
                                    locationType: loc.locationType,
                                    address: loc.address || "",
                                    phones: loc.phones?.join(", ") || "",
                                    pincodes: loc.pincodes?.join(", ") || "",
                                    isActive: loc.isActive,
                                    branchTier: loc.branchTier || "LOCAL",
                                    brandName: loc.brandName || (loc.branchTier === "POSH" ? "Fabricare Signature" : "Fabricare Essentials"),
                                    brandTagline: loc.brandTagline || (loc.branchTier === "POSH" ? "Artisan White-Glove Couture Care" : "Everyday Quality Garment Care"),
                                    brandColor: loc.brandColor || (loc.branchTier === "POSH" ? "#B45309" : "#059669"),
                                    priceListId: loc.priceListId || loc.priceList?.id || "",
                                  });
                                  setIsLocationModalOpen(true);
                                }}
                                style={{
                                  padding: "5px 9px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: colors.card,
                                  color: colors.textPrimary,
                                  fontSize: "11px",
                                  cursor: "pointer",
                                }}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() =>
                                  postAction("toggle_location_status", {
                                    id: loc.id,
                                    isActive: !loc.isActive,
                                  })
                                }
                                style={{
                                  padding: "5px 9px",
                                  borderRadius: "6px",
                                  border: `1px solid ${colors.border}`,
                                  backgroundColor: colors.bg,
                                  color: loc.isActive ? colors.danger : colors.success,
                                  fontSize: "11px",
                                  cursor: "pointer",
                                }}
                              >
                                {loc.isActive ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ───────────── 4. SERVICES & GARMENT CATEGORIES ───────────── */}
            {activeTab === "services" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                {/* Garment Categories */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                      borderBottom: `1px solid ${colors.borderSubtle}`,
                      paddingBottom: "10px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: "0 0 2px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                        Configurable Garment Categories
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: colors.textSecondary }}>
                        Never hardcoded; configure order intake garment types.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setCategoryModal({
                          id: null,
                          key: "",
                          name: "",
                          iconKey: "Shirt",
                          sortOrder: (data?.garmentCategories?.length || 0) + 1,
                          minTurnaroundHours: 24,
                          defectPresets: "Missing Button, Color Bleed Risk, Pre-existing Stain, Torn Hem",
                          carePresets: "Delicate Wash, Low Heat Press, Hang On Hanger",
                        });
                        setIsCategoryModalOpen(true);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                        color: isDarkMode ? "#0B100E" : "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Add Category
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {data?.garmentCategories?.map((c: any) => (
                      <div
                        key={c.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: colors.bg,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <Icons.Tag size={16} style={{ color: colors.accent }} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>{c.name}</div>
                            <div style={{ fontSize: "11px", color: colors.textMuted, fontFamily: "monospace" }}>
                              KEY: {c.key} • SLA: {c.minTurnaroundHours || 24}h
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setCategoryModal({
                              id: c.id,
                              key: c.key,
                              name: c.name,
                              iconKey: c.iconKey || "Shirt",
                              sortOrder: c.sortOrder,
                              minTurnaroundHours: c.minTurnaroundHours || 24,
                              defectPresets: Array.isArray(c.defectPresets) ? c.defectPresets.join(", ") : (c.defectPresets || ""),
                              carePresets: Array.isArray(c.carePresets) ? c.carePresets.join(", ") : (c.carePresets || ""),
                            });
                            setIsCategoryModalOpen(true);
                          }}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.card,
                            color: colors.textPrimary,
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Services Types */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                      borderBottom: `1px solid ${colors.borderSubtle}`,
                      paddingBottom: "10px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: "0 0 2px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                        Configurable Service Types
                      </h3>
                      <p style={{ margin: 0, fontSize: "12px", color: colors.textSecondary }}>
                        Turnaround promises, minimum quantities, and tax rates.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setServiceModal({
                          id: null,
                          key: "",
                          name: "",
                          description: "",
                          defaultTurnaroundHours: 48,
                          minQuantity: 1,
                          taxPercent: 18.0,
                          sortOrder: (data?.services?.length || 0) + 1,
                        });
                        setIsServiceModalOpen(true);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                        color: isDarkMode ? "#0B100E" : "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Add Service
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {data?.services?.map((s: any) => (
                      <div
                        key={s.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: colors.bg,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>{s.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>
                            Turnaround: {s.defaultTurnaroundHours}h • Min Qty: {s.minQuantity} • Tax: {s.taxPercent}%
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            setServiceModal({
                              id: s.id,
                              key: s.key,
                              name: s.name,
                              description: s.description || "",
                              defaultTurnaroundHours: s.defaultTurnaroundHours,
                              minQuantity: s.minQuantity,
                              taxPercent: s.taxPercent,
                              sortOrder: s.sortOrder,
                            });
                            setIsServiceModalOpen(true);
                          }}
                          style={{
                            padding: "4px 8px",
                            borderRadius: "4px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.card,
                            color: colors.textPrimary,
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ───────────── 5. PRICING & MULTI-TIER RATE CARDS ───────────── */}
            {activeTab === "pricing" && (() => {
              const activePriceList =
                data?.priceLists?.find((pl: any) => pl.id === selectedPriceListId) ||
                data?.priceLists?.[0];
              const activePlId = activePriceList?.id || data?.priceListId;
              const localList = data?.priceLists?.find((pl: any) => pl.tierType === "LOCAL");

              return (
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "24px",
                  }}
                >
                  {/* Tab Header & Action Controls */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      marginBottom: "20px",
                      borderBottom: `1px solid ${colors.borderSubtle}`,
                      paddingBottom: "16px",
                      flexWrap: "wrap",
                      gap: "12px",
                    }}
                  >
                    <div>
                      <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                        Multi-Tier Rate Cards & Service Tariffs
                      </h2>
                      <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                        Separate rate cards for Locals (Everyday Value) and Posh Areas (Signature Luxury). Direct price edits apply instantly to all branches assigned to the card.
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {activePriceList?.tierType === "POSH" && localList && (
                        <button
                          onClick={() => setIsMarkupModalOpen(true)}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "6px",
                            backgroundColor: isDarkMode ? "#374151" : "#FEF3C7",
                            color: isDarkMode ? "#FBBF24" : "#B45309",
                            border: `1px solid ${isDarkMode ? "#4B5563" : "#FDE68A"}`,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <Icons.Zap size={13} />
                          Sync from Local with Markup
                        </button>
                      )}

                      <button
                        onClick={() => {
                          setNewPriceListForm({
                            name: "",
                            tierType: "LOCAL",
                            markupPercent: 0,
                            copyFromId: localList?.id || "",
                          });
                          setIsNewPriceListModalOpen(true);
                        }}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "6px",
                          backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                          color: isDarkMode ? "#0B100E" : "#FFFFFF",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                        }}
                      >
                        <Icons.Plus size={14} />
                        New Rate Card
                      </button>
                    </div>
                  </div>

                  {/* Segmented Rate Card Switcher */}
                  <div
                    style={{
                      display: "flex",
                      gap: "8px",
                      marginBottom: "16px",
                      overflowX: "auto",
                      paddingBottom: "4px",
                    }}
                  >
                    {data?.priceLists?.map((pl: any) => {
                      const isSelected = pl.id === activePlId;
                      const isPosh = pl.tierType === "POSH";
                      return (
                        <button
                          key={pl.id}
                          onClick={() => {
                            setSelectedPriceListId(pl.id);
                            if (data?.allRateCardMatrices?.[pl.id]) {
                              setRateCardGrid(data.allRateCardMatrices[pl.id]);
                            }
                          }}
                          style={{
                            padding: "10px 16px",
                            borderRadius: "8px",
                            border: `2px solid ${isSelected ? (isPosh ? "#D97706" : "#059669") : colors.border}`,
                            backgroundColor: isSelected
                              ? isPosh
                                ? isDarkMode
                                  ? "rgba(217, 119, 6, 0.15)"
                                  : "#FFFBEB"
                                : isDarkMode
                                ? "rgba(5, 150, 105, 0.15)"
                                : "#ECFDF5"
                              : colors.cardSubtle,
                            textAlign: "left",
                            cursor: "pointer",
                            minWidth: "220px",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 700,
                                padding: "2px 6px",
                                borderRadius: "3px",
                                backgroundColor: isPosh ? "#FEF3C7" : "#D1FAE5",
                                color: isPosh ? "#92400E" : "#065F46",
                              }}
                            >
                              {isPosh ? "POSH TIER" : "LOCAL TIER"}
                            </span>
                            {pl.markupPercent ? (
                              <span style={{ fontSize: "11px", fontWeight: 700, color: "#D97706" }}>
                                +{pl.markupPercent}%
                              </span>
                            ) : null}
                          </div>

                          <div
                            style={{
                              fontSize: "13px",
                              fontWeight: 700,
                              color: isSelected ? (isPosh ? "#B45309" : "#059669") : colors.textPrimary,
                              marginTop: "6px",
                            }}
                          >
                            {pl.name}
                          </div>

                          <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                            Assigned to {pl.locations?.length || 0} branches
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Rate Card Banner & Branches Using It */}
                  <div
                    style={{
                      backgroundColor: activePriceList?.tierType === "POSH"
                        ? isDarkMode ? "rgba(217, 119, 6, 0.1)" : "#FFFBEB"
                        : isDarkMode ? "rgba(5, 150, 105, 0.1)" : "#F0FDF4",
                      border: `1px solid ${activePriceList?.tierType === "POSH" ? "rgba(217, 119, 6, 0.3)" : "rgba(5, 150, 105, 0.3)"}`,
                      borderRadius: "8px",
                      padding: "12px 16px",
                      marginBottom: "16px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "10px",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: 700, color: colors.textPrimary }}>
                        Editing: <span style={{ color: activePriceList?.tierType === "POSH" ? "#B45309" : "#059669" }}>{activePriceList?.name}</span>
                      </div>
                      <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                        {activePriceList?.tierType === "POSH"
                          ? "Higher margin luxury boutique rate card. Premium packaging & delicate garment preservation included."
                          : "Neighborhood value rate card. Competitive pricing for everyday volume laundry and dry cleaning."}
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted }}>Used by branches:</span>
                      {activePriceList?.locations?.length > 0 ? (
                        activePriceList.locations.map((l: any) => (
                          <span
                            key={l.id}
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "2px 7px",
                              borderRadius: "4px",
                              backgroundColor: colors.card,
                              border: `1px solid ${colors.border}`,
                              color: colors.textPrimary,
                            }}
                          >
                            {l.code} • {l.name}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: "11px", color: colors.textMuted, fontStyle: "italic" }}>
                          No branches currently assigned (link in Locations tab)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pricing Matrix Table */}
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                      <thead>
                        <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                          <th style={{ padding: "10px 12px" }}>Garment Category</th>
                          {data?.services?.slice(0, 5).map((srv: any) => (
                            <th key={srv.id} style={{ padding: "10px 12px", textAlign: "right" }}>
                              {srv.name} (₹)
                            </th>
                          ))}
                          <th style={{ padding: "10px 12px", textAlign: "center" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data?.garmentCategories?.map((cat: any) => (
                          <tr key={cat.id} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                            <td style={{ padding: "12px", fontWeight: 600, color: colors.textPrimary }}>
                              {cat.name}
                            </td>
                            {data?.services?.slice(0, 5).map((srv: any) => {
                              const currentPaise = rateCardGrid[cat.key]?.[srv.id] || 0;
                              return (
                                <td key={srv.id} style={{ padding: "12px", textAlign: "right" }}>
                                  <input
                                    type="number"
                                    value={currentPaise ? currentPaise / 100 : ""}
                                    placeholder="—"
                                    onChange={(e) => {
                                      const val = Number(e.target.value) * 100;
                                      setRateCardGrid((prev) => ({
                                        ...prev,
                                        [cat.key]: {
                                          ...(prev[cat.key] || {}),
                                          [srv.id]: val,
                                        },
                                      }));
                                    }}
                                    style={{
                                      width: "80px",
                                      padding: "6px 8px",
                                      borderRadius: "6px",
                                      border: `1px solid ${colors.border}`,
                                      backgroundColor: colors.bg,
                                      color: colors.textPrimary,
                                      fontSize: "13px",
                                      textAlign: "right",
                                      fontWeight: currentPaise ? 600 : 400,
                                    }}
                                  />
                                </td>
                              );
                            })}
                            <td style={{ padding: "12px", textAlign: "center" }}>
                              <button
                                onClick={() => {
                                  // Save all services for this category to the active rate card
                                  data?.services?.slice(0, 5).forEach((srv: any) => {
                                    const p = rateCardGrid[cat.key]?.[srv.id];
                                    if (p !== undefined) {
                                      postAction("update_rate_card_item", {
                                        priceListId: activePlId,
                                        serviceId: srv.id,
                                        garmentType: cat.key,
                                        pricePaise: p,
                                      });
                                    }
                                  });
                                }}
                                style={{
                                  padding: "5px 12px",
                                  borderRadius: "4px",
                                  backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                                  color: isDarkMode ? "#0B100E" : "#FFFFFF",
                                  border: "none",
                                  fontSize: "11px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                }}
                              >
                                Save Row
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* ───────────── 6. ORDERS & GARMENT TAGS ───────────── */}
            {activeTab === "orders" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Order Numbering & Garment Tag Customization
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Control order prefixes, thermal tag barcode/QR specifications, and mandatory scan gates.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Order Number Prefix</label>
                    <input
                      value={orderTagForm.orderPrefix}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, orderPrefix: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Starting Sequence Number</label>
                    <input
                      type="number"
                      value={orderTagForm.orderSequenceStart}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, orderSequenceStart: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Garment Tag Format</label>
                    <select
                      value={orderTagForm.garmentTagFormat}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, garmentTagFormat: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="QR_CODE">2D QR Code (Optimal for high density)</option>
                      <option value="BARCODE_128">1D Code 128 Linear Barcode</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Tag Physical Dimensions</label>
                    <select
                      value={orderTagForm.tagDimensions}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, tagDimensions: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    >
                      <option value="50x25mm">Standard 50mm x 25mm (Thermal Roll)</option>
                      <option value="75x50mm">Heavy Duty 75mm x 50mm</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginTop: "24px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", cursor: "pointer", color: colors.textPrimary }}>
                    <input
                      type="checkbox"
                      checked={orderTagForm.showLogoOnTags}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, showLogoOnTags: e.target.checked })}
                    />
                    Print Business Logo on Thermal Tags
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", cursor: "pointer", color: colors.textPrimary }}>
                    <input
                      type="checkbox"
                      checked={orderTagForm.showCustomerOnTags}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, showCustomerOnTags: e.target.checked })}
                    />
                    Display Customer Name & Masked Mobile
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", cursor: "pointer", color: colors.textPrimary }}>
                    <input
                      type="checkbox"
                      checked={orderTagForm.mandatoryFactoryScan}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, mandatoryFactoryScan: e.target.checked })}
                    />
                    Mandatory Scan Gate at Factory Intake
                  </label>

                  <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", cursor: "pointer", color: colors.textPrimary }}>
                    <input
                      type="checkbox"
                      checked={orderTagForm.mandatoryDispatchScan}
                      onChange={(e) => setOrderTagForm({ ...orderTagForm, mandatoryDispatchScan: e.target.checked })}
                    />
                    Mandatory Scan Gate Before Van Dispatch
                  </label>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_order_tag_settings", orderTagForm)}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Save Order & Tag Rules"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 7. FACTORY WORKFLOW ───────────── */}
            {activeTab === "factory" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Factory Production Pipeline Stages
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Visual stage sequencing, department ownership, and quality check audit gates.
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {productionStages.map((stage, idx) => (
                    <div
                      key={stage.id || idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        padding: "12px 16px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: colors.bg,
                      }}
                    >
                      <div
                        style={{
                          width: "28px",
                          height: "28px",
                          borderRadius: "50%",
                          backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.15)" : colors.accentBg,
                          color: colors.accent,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: 700,
                        }}
                      >
                        {idx + 1}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <span style={{ fontWeight: 700, fontSize: "13px", color: colors.textPrimary }}>{stage.name}</span>
                          <span style={{ fontSize: "11px", color: colors.textMuted, fontFamily: "monospace" }}>({stage.key})</span>
                          {stage.mandatoryQc && (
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
                              QC GATE
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                          Department: {stage.department} • Standard Duration: {stage.turnaroundMins} mins
                        </div>
                      </div>

                      <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: colors.textSecondary }}>
                        <input
                          type="checkbox"
                          checked={stage.mandatoryQc}
                          onChange={(e) => {
                            const updated = [...productionStages];
                            updated[idx].mandatoryQc = e.target.checked;
                            setProductionStages(updated);
                          }}
                        />
                        Mandatory QC Gate
                      </label>
                    </div>
                  ))}
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_factory_workflow", { productionStages })}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Save Factory Pipeline"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 8. LOGISTICS SCHEDULES ───────────── */}
            {activeTab === "logistics" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Branch Van Collection & Dispatch Schedules
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Scheduled transit cutoff times and vehicle routing per pickup location.
                  </p>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                        <th style={{ padding: "10px 12px" }}>Branch Code</th>
                        <th style={{ padding: "10px 12px" }}>Location Name</th>
                        <th style={{ padding: "10px 12px" }}>Morning Collection</th>
                        <th style={{ padding: "10px 12px" }}>Evening Cutoff</th>
                        <th style={{ padding: "10px 12px" }}>Assigned Van</th>
                        <th style={{ padding: "10px 12px" }}>QR Verification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {logisticsSchedules.map((sched, idx) => (
                        <tr key={idx} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                          <td style={{ padding: "12px", fontWeight: 700, fontFamily: "monospace", color: colors.textPrimary }}>
                            {sched.locationCode}
                          </td>
                          <td style={{ padding: "12px", fontWeight: 600, color: colors.textPrimary }}>
                            {sched.name}
                          </td>
                          <td style={{ padding: "12px" }}>
                            <input
                              value={sched.morningCutoff}
                              onChange={(e) => {
                                const up = [...logisticsSchedules];
                                up[idx].morningCutoff = e.target.value;
                                setLogisticsSchedules(up);
                              }}
                              style={{
                                width: "90px",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.bg,
                                color: colors.textPrimary,
                                fontSize: "12px",
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px" }}>
                            <input
                              value={sched.eveningCutoff}
                              onChange={(e) => {
                                const up = [...logisticsSchedules];
                                up[idx].eveningCutoff = e.target.value;
                                setLogisticsSchedules(up);
                              }}
                              style={{
                                width: "90px",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.bg,
                                color: colors.textPrimary,
                                fontSize: "12px",
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px" }}>
                            <input
                              value={sched.assignedVan}
                              onChange={(e) => {
                                const up = [...logisticsSchedules];
                                up[idx].assignedVan = e.target.value;
                                setLogisticsSchedules(up);
                              }}
                              style={{
                                width: "120px",
                                padding: "6px 8px",
                                borderRadius: "6px",
                                border: `1px solid ${colors.border}`,
                                backgroundColor: colors.bg,
                                color: colors.textPrimary,
                                fontSize: "12px",
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: colors.textSecondary }}>
                              <input
                                type="checkbox"
                                checked={sched.qrMandatory}
                                onChange={(e) => {
                                  const up = [...logisticsSchedules];
                                  up[idx].qrMandatory = e.target.checked;
                                  setLogisticsSchedules(up);
                                }}
                              />
                              Mandatory
                            </label>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_logistics_schedules", { logisticsSchedules })}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Save Schedules"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 9. INVOICES & RECEIPTS ───────────── */}
            {activeTab === "invoices" && (
              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "20px" }}>
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "24px",
                  }}
                >
                  <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                    <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                      Invoice & Receipt Templates
                    </h2>
                    <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                      Tax invoice numbering, paper formats, and bank payment details.
                    </p>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Invoice Prefix</label>
                      <input
                        value={invoiceForm.invoicePrefix}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, invoicePrefix: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Paper Format</label>
                      <select
                        value={invoiceForm.invoicePaperSize}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, invoicePaperSize: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      >
                        <option value="A4">Standard A4 Tax Invoice</option>
                        <option value="A5">Compact A5 Slip</option>
                        <option value="THERMAL_80MM">Thermal 80mm Roll (Counter POS)</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Bank Name</label>
                      <input
                        value={invoiceForm.bankName}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, bankName: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>A/C Number & IFSC</label>
                      <input
                        value={invoiceForm.accountNumber}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, accountNumber: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>

                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>UPI Merchant ID / VPA</label>
                      <input
                        value={invoiceForm.upiId}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, upiId: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>

                    <div style={{ gridColumn: "1 / -1" }}>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Invoice Footer Note</label>
                      <input
                        value={invoiceForm.invoiceFooter}
                        onChange={(e) => setInvoiceForm({ ...invoiceForm, invoiceFooter: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      disabled={isSaving}
                      onClick={() => postAction("save_invoice_settings", invoiceForm)}
                      style={{
                        padding: "10px 20px",
                        borderRadius: "8px",
                        backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                        color: isDarkMode ? "#0B100E" : "#FFFFFF",
                        border: "none",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <Icons.Check size={16} />
                      {isSaving ? "Saving..." : "Save Invoice Config"}
                    </button>
                  </div>
                </div>

                {/* Live Invoice Preview */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "24px",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: 700, color: colors.textMuted, marginBottom: "16px" }}>
                    DOCUMENT PREVIEW ({invoiceForm.invoicePaperSize})
                  </div>
                  <div
                    style={{
                      border: `1px solid ${colors.border}`,
                      borderRadius: "8px",
                      padding: "20px",
                      backgroundColor: colors.bg,
                      fontFamily: "monospace",
                      fontSize: "12px",
                      color: colors.textPrimary,
                      lineHeight: "1.6",
                    }}
                  >
                    <div style={{ textAlign: "center", borderBottom: `1px dashed ${colors.border}`, paddingBottom: "10px" }}>
                      <div style={{ fontWeight: 800, fontSize: "14px" }}>{generalForm.businessName}</div>
                      <div>{generalForm.address?.slice(0, 40)}...</div>
                      <div>GSTIN: {generalForm.gstin}</div>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", margin: "12px 0" }}>
                      <span>INV: {invoiceForm.invoicePrefix}-2610-1001</span>
                      <span>DATE: 30/10/2026</span>
                    </div>
                    <div style={{ borderBottom: `1px solid ${colors.border}`, paddingBottom: "6px" }}>
                      1x Silk Saree [Dry Clean] ...... ₹280.00
                      <br />
                      2x Men Shirts [Steam Press] .... ₹60.00
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "8px", fontWeight: 700 }}>
                      <span>Subtotal</span>
                      <span>₹340.00</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: colors.textMuted }}>
                      <span>CGST (9%) + SGST (9%)</span>
                      <span>₹61.20</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "13px", marginTop: "4px" }}>
                      <span>Grand Total</span>
                      <span>₹401.20</span>
                    </div>
                    <div style={{ textAlign: "center", marginTop: "14px", fontSize: "11px", color: colors.textMuted }}>
                      UPI: {invoiceForm.upiId || "pay@fabricare"}
                      <br />
                      {invoiceForm.invoiceFooter}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ───────────── 10. TAX & ACCOUNTS ───────────── */}
            {activeTab === "tax" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Indian GST & Statutory Tax Configuration
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Tax-inclusive vs exclusive rate calculations and CGST/SGST/IGST compliance rules.
                  </p>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Standard GST Rate (%)</label>
                    <input
                      type="number"
                      value={taxForm.taxRatePercent}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setTaxForm({
                          ...taxForm,
                          taxRatePercent: val,
                          cgstRate: val / 2,
                          sgstRate: val / 2,
                          igstRate: val,
                        });
                      }}
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>CGST Rate (%) - Intra-State</label>
                    <input
                      type="number"
                      value={taxForm.cgstRate}
                      disabled
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardSubtle,
                        color: colors.textMuted,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>SGST Rate (%) - Intra-State</label>
                    <input
                      type="number"
                      value={taxForm.sgstRate}
                      disabled
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.cardSubtle,
                        color: colors.textMuted,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "20px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", cursor: "pointer", color: colors.textPrimary }}>
                    <input
                      type="checkbox"
                      checked={taxForm.isTaxInclusive}
                      onChange={(e) => setTaxForm({ ...taxForm, isTaxInclusive: e.target.checked })}
                    />
                    Prices entered on Rate Cards are Tax-Inclusive (Customer pays exact sticker price)
                  </label>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_tax_accounts", taxForm)}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Save Tax Settings"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 11. HRM & PAYROLL ───────────── */}
            {activeTab === "hrm" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                    Plant & Store Shift Timings
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {hrmConfig.shifts?.map((shift: any, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          backgroundColor: colors.bg,
                          border: `1px solid ${colors.borderSubtle}`,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: "13px", color: colors.textPrimary }}>{shift.name}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>Grace: {shift.graceMins} mins</div>
                        </div>
                        <span style={{ fontWeight: 700, fontSize: "12px", color: colors.accent }}>
                          {shift.start} — {shift.end}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                    Configurable Salary Structure
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {payrollConfig.salaryComponents?.map((comp: any, idx: number) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          backgroundColor: colors.bg,
                          fontSize: "12px",
                        }}
                      >
                        <span style={{ fontWeight: 600, color: colors.textPrimary }}>{comp.name}</span>
                        <span
                          style={{
                            fontWeight: 700,
                            color: comp.type === "DEDUCTION" ? colors.danger : colors.success,
                          }}
                        >
                          {comp.type} {comp.percentage ? `(${comp.percentage}%)` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ───────────── 12. ROLES & PERMISSIONS MATRIX ───────────── */}
            {activeTab === "roles" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Visual User Roles & Access Control Matrix
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Owner-controlled permissions independently verified by backend API security guards.
                  </p>
                </div>

                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                        <th style={{ padding: "10px 12px" }}>Staff Role</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>All Locations</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Create Orders</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Garment Intake</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Staff Mgmt</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Payroll</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Invoices</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Finance</th>
                        <th style={{ padding: "10px 12px", textAlign: "center" }}>Settings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(roleMatrix).map(([roleKey, perms]: [string, any]) => (
                        <tr key={roleKey} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                          <td style={{ padding: "12px", fontWeight: 700, color: colors.textPrimary }}>
                            {roleKey.replace("_", " ")}
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.viewAllLocations}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, viewAllLocations: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.createOrders}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, createOrders: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.updateGarments}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, updateGarments: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.manageStaff}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, manageStaff: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.managePayroll}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, managePayroll: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.manageInvoices}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, manageInvoices: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.viewFinance}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, viewFinance: e.target.checked },
                                });
                              }}
                            />
                          </td>
                          <td style={{ padding: "12px", textAlign: "center" }}>
                            <input
                              type="checkbox"
                              checked={perms.manageSettings}
                              onChange={(e) => {
                                setRoleMatrix({
                                  ...roleMatrix,
                                  [roleKey]: { ...perms, manageSettings: e.target.checked },
                                });
                              }}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end" }}>
                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_role_permissions", { rolePermissionsMatrix: roleMatrix })}
                    style={{
                      padding: "10px 20px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    {isSaving ? "Saving..." : "Save Permission Matrix"}
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 13. NOTIFICATIONS & AUTOMATIONS ───────────── */}
            {activeTab === "automations" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                {/* Notification Templates */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                    Customer Communication Templates
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {notificationTemplates.map((nt, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: "12px",
                          borderRadius: "8px",
                          backgroundColor: colors.bg,
                          border: `1px solid ${colors.borderSubtle}`,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <span style={{ fontWeight: 700, fontSize: "12px", color: colors.textPrimary }}>
                            {nt.trigger}
                          </span>
                          <span
                            style={{
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: colors.accentBg,
                              color: colors.accent,
                              fontSize: "10px",
                              fontWeight: 700,
                            }}
                          >
                            {nt.channel}
                          </span>
                        </div>
                        <textarea
                          rows={3}
                          value={nt.template}
                          onChange={(e) => {
                            const up = [...notificationTemplates];
                            up[idx].template = e.target.value;
                            setNotificationTemplates(up);
                          }}
                          style={{
                            width: "100%",
                            padding: "6px 8px",
                            borderRadius: "6px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: colors.card,
                            color: colors.textPrimary,
                            fontSize: "12px",
                            fontFamily: "inherit",
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Automation Rules */}
                <div
                  style={{
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                  }}
                >
                  <h3 style={{ margin: "0 0 12px 0", fontSize: "15px", fontWeight: 700, color: colors.textPrimary }}>
                    Automated Business Rules
                  </h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {automationRules.map((ar, idx) => (
                      <div
                        key={ar.id || idx}
                        style={{
                          padding: "12px",
                          borderRadius: "8px",
                          backgroundColor: colors.bg,
                          border: `1px solid ${colors.borderSubtle}`,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: 700, fontSize: "13px", color: colors.textPrimary }}>{ar.name}</span>
                          <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: colors.textSecondary }}>
                            <input
                              type="checkbox"
                              checked={ar.isActive}
                              onChange={(e) => {
                                const up = [...automationRules];
                                up[idx].isActive = e.target.checked;
                                setAutomationRules(up);
                              }}
                            />
                            Active
                          </label>
                        </div>
                        <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px", fontFamily: "monospace" }}>
                          Trigger: {ar.trigger} &rarr; Action: {ar.action}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      disabled={isSaving}
                      onClick={() =>
                        postAction("save_notifications_automations", {
                          notificationTemplates,
                          automationRules,
                        })
                      }
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                        color: isDarkMode ? "#0B100E" : "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Save Automations
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ───────────── 13B. SMTP & OUTGOING EMAIL ───────────── */}
            {activeTab === "smtp" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    SMTP Gateway & Outbound Email Dispatch
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    Configure external mail server credentials, sender name, encryption, and automatic CC routing for operational compliance.
                  </p>
                </div>

                {smtpTestMsg && (
                  <div
                    style={{
                      padding: "12px 16px",
                      borderRadius: "8px",
                      marginBottom: "20px",
                      backgroundColor: smtpTestMsg.startsWith("Verified") ? colors.successLight : colors.dangerLight,
                      color: smtpTestMsg.startsWith("Verified") ? colors.success : colors.danger,
                      fontSize: "13px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                    }}
                  >
                    <Icons.Check size={18} />
                    <span>{smtpTestMsg}</span>
                  </div>
                )}

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "20px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>SMTP Host Server</label>
                    <input
                      value={smtpForm.smtpHost}
                      onChange={(e) => setSmtpForm({ ...smtpForm, smtpHost: e.target.value })}
                      placeholder="e.g. smtp.resend.com or smtp.gmail.com"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Port</label>
                      <input
                        type="number"
                        value={smtpForm.smtpPort}
                        onChange={(e) => setSmtpForm({ ...smtpForm, smtpPort: e.target.value })}
                        placeholder="587"
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Encryption</label>
                      <select
                        value={smtpForm.smtpEncryption}
                        onChange={(e) => setSmtpForm({ ...smtpForm, smtpEncryption: e.target.value })}
                        style={{
                          width: "100%",
                          padding: "9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                        }}
                      >
                        <option value="TLS">STARTTLS (587)</option>
                        <option value="SSL">SSL / TLS (465)</option>
                        <option value="NONE">None (25)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>SMTP Username</label>
                    <input
                      value={smtpForm.smtpUser}
                      onChange={(e) => setSmtpForm({ ...smtpForm, smtpUser: e.target.value })}
                      placeholder="e.g. resend or api_user@company.com"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>SMTP Password / API Key</label>
                    <div style={{ position: "relative", marginTop: "4px" }}>
                      <input
                        type={showSmtpPassword ? "text" : "password"}
                        value={smtpForm.smtpPassword}
                        onChange={(e) => setSmtpForm({ ...smtpForm, smtpPassword: e.target.value })}
                        placeholder="••••••••••••••••"
                        style={{
                          width: "100%",
                          padding: "9px 38px 9px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowSmtpPassword(!showSmtpPassword)}
                        style={{
                          position: "absolute",
                          right: "8px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          color: colors.textMuted,
                          padding: "4px",
                        }}
                      >
                        <Icons.Eye size={16} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Sender From Email</label>
                    <input
                      value={smtpForm.smtpSenderEmail}
                      onChange={(e) => setSmtpForm({ ...smtpForm, smtpSenderEmail: e.target.value })}
                      placeholder="e.g. notifications@fabricare.com"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Sender Display Name</label>
                    <input
                      value={smtpForm.smtpSenderName}
                      onChange={(e) => setSmtpForm({ ...smtpForm, smtpSenderName: e.target.value })}
                      placeholder="e.g. Fabricare Cleaners & Laundry"
                      style={{
                        width: "100%",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>

                {/* CC to All Outgoing Emails Field */}
                <div
                  style={{
                    marginTop: "20px",
                    padding: "16px",
                    borderRadius: "10px",
                    backgroundColor: colors.bg,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  <label style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary, display: "block" }}>
                    CC to All Outgoing Emails (Compliance & Audit)
                  </label>
                  <p style={{ margin: "2px 0 10px 0", fontSize: "12px", color: colors.textSecondary }}>
                    Comma-separated list of company email addresses. Every customer tax invoice, ready notification, and end-of-day digest will automatically copy (BCC/CC) these inboxes.
                  </p>
                  <input
                    value={smtpForm.smtpCcAllEmails}
                    onChange={(e) => setSmtpForm({ ...smtpForm, smtpCcAllEmails: e.target.value })}
                    placeholder="e.g. audits@fabricare.com, finance@fabricare.com, owner@fabricare.com"
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.card,
                      color: colors.textPrimary,
                      fontSize: "13px",
                    }}
                  />
                </div>

                <div style={{ marginTop: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
                  <button
                    type="button"
                    disabled={smtpTesting}
                    onClick={handleTestSmtp}
                    style={{
                      padding: "10px 18px",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.cardSubtle,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Send size={16} />
                    <span>{smtpTesting ? "Pinging SMTP Server..." : "Test SMTP Connection"}</span>
                  </button>

                  <button
                    disabled={isSaving}
                    onClick={() => postAction("save_smtp", smtpForm)}
                    style={{
                      padding: "10px 22px",
                      borderRadius: "8px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <Icons.Check size={16} />
                    <span>{isSaving ? "Saving..." : "Save SMTP Settings"}</span>
                  </button>
                </div>
              </div>
            )}

            {/* ───────────── 14. DATA & SYSTEM AUDIT ───────────── */}
            {activeTab === "data" && (
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  padding: "24px",
                }}
              >
                <div style={{ marginBottom: "20px", borderBottom: `1px solid ${colors.borderSubtle}`, paddingBottom: "12px" }}>
                  <h2 style={{ margin: "0 0 4px 0", fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Data Portability & Configuration Audit Trail
                  </h2>
                  <p style={{ margin: 0, fontSize: "13px", color: colors.textSecondary }}>
                    1-click CSV data export and immutable record of who changed settings and when.
                  </p>
                </div>

                {/* 1-Click Exports */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                  <div style={{ padding: "16px", borderRadius: "8px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg }}>
                    <div style={{ fontWeight: 700, fontSize: "13px", color: colors.textPrimary, marginBottom: "4px" }}>
                      Customers Directory
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "12px" }}>
                      Wardrobe preferences, loyalty tiers, phone, wallet balances.
                    </div>
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/admin/config", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "export_data", payload: { entity: "customers" } }),
                        });
                        const j = await res.json();
                        setExportNotice(`Exported ${j.count} customer records.`);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: colors.card,
                        border: `1px solid ${colors.border}`,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Download size={14} />
                      Export Customers CSV
                    </button>
                  </div>

                  <div style={{ padding: "16px", borderRadius: "8px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg }}>
                    <div style={{ fontWeight: 700, fontSize: "13px", color: colors.textPrimary, marginBottom: "4px" }}>
                      Rate Card Matrix
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "12px" }}>
                      Complete tariff sheet per garment and service category.
                    </div>
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/admin/config", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "export_data", payload: { entity: "rate_card" } }),
                        });
                        const j = await res.json();
                        setExportNotice(`Exported ${j.count} rate card items.`);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: colors.card,
                        border: `1px solid ${colors.border}`,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Download size={14} />
                      Export Rate Card CSV
                    </button>
                  </div>

                  <div style={{ padding: "16px", borderRadius: "8px", border: `1px solid ${colors.border}`, backgroundColor: colors.bg }}>
                    <div style={{ fontWeight: 700, fontSize: "13px", color: colors.textPrimary, marginBottom: "4px" }}>
                      Pickup Locations
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginBottom: "12px" }}>
                      Addresses, operating hours, transit schedules.
                    </div>
                    <button
                      onClick={async () => {
                        const res = await fetch("/api/admin/config", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ action: "export_data", payload: { entity: "locations" } }),
                        });
                        const j = await res.json();
                        setExportNotice(`Exported ${j.count} locations.`);
                      }}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "6px",
                        backgroundColor: colors.card,
                        border: `1px solid ${colors.border}`,
                        color: colors.textPrimary,
                        fontSize: "12px",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Download size={14} />
                      Export Locations CSV
                    </button>
                  </div>
                </div>

                {exportNotice && (
                  <div
                    style={{
                      padding: "8px 12px",
                      borderRadius: "6px",
                      backgroundColor: colors.successLight,
                      color: colors.success,
                      fontSize: "12px",
                      fontWeight: 600,
                      marginBottom: "20px",
                    }}
                  >
                    {exportNotice}
                  </div>
                )}

                {/* Audit Logs Table */}
                <h3 style={{ margin: "0 0 12px 0", fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                  Recent Configuration Audit Logs
                </h3>
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${colors.border}`, textAlign: "left", color: colors.textMuted }}>
                        <th style={{ padding: "8px 10px" }}>Timestamp</th>
                        <th style={{ padding: "8px 10px" }}>Action</th>
                        <th style={{ padding: "8px 10px" }}>Target Entity</th>
                        <th style={{ padding: "8px 10px" }}>Actor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data?.auditLogs?.map((log: any) => (
                        <tr key={log.id} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                          <td style={{ padding: "10px", color: colors.textSecondary, fontFamily: "monospace" }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                          <td style={{ padding: "10px", fontWeight: 600, color: colors.textPrimary }}>
                            {log.action}
                          </td>
                          <td style={{ padding: "10px", color: colors.textSecondary }}>
                            {log.entity}
                          </td>
                          <td style={{ padding: "10px", color: colors.textMuted }}>
                            {log.userId || "Super Admin"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ───────────── LOCATION ADD/EDIT MODAL ───────────── */}
        {isLocationModalOpen && locationModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "500px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  {locationModal.id ? "Edit Pickup Point" : "New Pickup Point"}
                </h3>
                <button
                  onClick={() => setIsLocationModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Location Code</label>
                  <input
                    value={locationModal.code}
                    disabled={!!locationModal.id}
                    onChange={(e) => setLocationModal({ ...locationModal, code: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: locationModal.id ? colors.cardSubtle : colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Location Name</label>
                  <input
                    value={locationModal.name}
                    onChange={(e) => setLocationModal({ ...locationModal, name: e.target.value })}
                    placeholder="e.g. Saravanampatti Branch"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Address</label>
                  <input
                    value={locationModal.address}
                    onChange={(e) => setLocationModal({ ...locationModal, address: e.target.value })}
                    placeholder="Street, locality, city"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Contact Phone(s)</label>
                  <input
                    value={locationModal.phones}
                    onChange={(e) => setLocationModal({ ...locationModal, phones: e.target.value })}
                    placeholder="+91 98422 12345"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                {/* ── Operational Tier Selector (Locals vs Posh) ── */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "6px" }}>
                    Branch Operational Tier
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => {
                        const localPl = data?.priceLists?.find((p: any) => p.tierType === "LOCAL");
                        setLocationModal({
                          ...locationModal,
                          branchTier: "LOCAL",
                          brandName: locationModal.brandName && locationModal.brandName !== "Fabricare Signature" ? locationModal.brandName : "Fabricare Essentials",
                          brandTagline: "Everyday Quality Garment Care",
                          brandColor: "#059669",
                          priceListId: localPl?.id || locationModal.priceListId,
                        });
                      }}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: `2px solid ${locationModal.branchTier === "LOCAL" ? "#059669" : colors.border}`,
                        backgroundColor: locationModal.branchTier === "LOCAL" ? (isDarkMode ? "rgba(5, 150, 105, 0.15)" : "#ECFDF5") : colors.bg,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: 700, color: locationModal.branchTier === "LOCAL" ? "#059669" : colors.textPrimary }}>
                        Local / Everyday
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                        Neighborhood value pricing & standard packaging
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const poshPl = data?.priceLists?.find((p: any) => p.tierType === "POSH");
                        setLocationModal({
                          ...locationModal,
                          branchTier: "POSH",
                          brandName: locationModal.brandName && locationModal.brandName !== "Fabricare Essentials" ? locationModal.brandName : "Fabricare Signature",
                          brandTagline: "Artisan White-Glove Couture Care",
                          brandColor: "#B45309",
                          priceListId: poshPl?.id || locationModal.priceListId,
                        });
                      }}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: `2px solid ${locationModal.branchTier === "POSH" ? "#D97706" : colors.border}`,
                        backgroundColor: locationModal.branchTier === "POSH" ? (isDarkMode ? "rgba(217, 119, 6, 0.15)" : "#FFFBEB") : colors.bg,
                        textAlign: "left",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: 700, color: locationModal.branchTier === "POSH" ? "#B45309" : colors.textPrimary }}>
                        Posh / Luxury Enclave
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textSecondary, marginTop: "2px" }}>
                        High-ticket boutique with white-glove packaging
                      </div>
                    </button>
                  </div>
                </div>

                {/* ── Assigned Price Card ── */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Assigned Rate Card</label>
                  <select
                    value={locationModal.priceListId || ""}
                    onChange={(e) => setLocationModal({ ...locationModal, priceListId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                      cursor: "pointer",
                    }}
                  >
                    <option value="">Default ({locationModal.branchTier === "POSH" ? "Signature Luxe Card" : "Standard Local Card"})</option>
                    {data?.priceLists?.map((pl: any) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name} ({pl.tierType === "POSH" ? "Posh Tier" : "Local Tier"} • {pl.itemsCount || 0} items)
                      </option>
                    ))}
                  </select>
                </div>

                {/* ── Store Brand Display Name & Tagline ── */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Brand Display Name</label>
                    <input
                      value={locationModal.brandName || ""}
                      onChange={(e) => setLocationModal({ ...locationModal, brandName: e.target.value })}
                      placeholder="e.g. Fabricare Signature"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Brand Subtitle / Tagline</label>
                    <input
                      value={locationModal.brandTagline || ""}
                      onChange={(e) => setLocationModal({ ...locationModal, brandTagline: e.target.value })}
                      placeholder="e.g. White-Glove Couture Care"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsLocationModalOpen(false)}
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
                  onClick={async () => {
                    await postAction("save_location", locationModal);
                    setIsLocationModalOpen(false);
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Save Location
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── BRANCH TERMINAL CREDENTIALS MODAL ───────────── */}
        {isBranchCredModalOpen && branchCredModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.65)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "520px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                    Branch Terminal Login Credentials
                  </h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.accent, fontWeight: 600 }}>
                    {branchCredModal.locationCode} • {branchCredModal.locationName}
                  </p>
                </div>
                <button
                  onClick={() => setIsBranchCredModalOpen(false)}
                  style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Terminal Operator / Staff Name *
                  </label>
                  <input
                    value={branchCredModal.staffName}
                    onChange={(e) => setBranchCredModal({ ...branchCredModal, staffName: e.target.value })}
                    placeholder="e.g. Ramesh Kumar (Store In-Charge)"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Terminal Login Mobile Number *
                    </label>
                    <input
                      value={branchCredModal.mobile}
                      onChange={(e) => setBranchCredModal({ ...branchCredModal, mobile: e.target.value })}
                      placeholder="+91 98430 10001"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                        boxSizing: "border-box",
                        fontFamily: "monospace",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Terminal Access PIN *
                    </label>
                    <input
                      maxLength={6}
                      value={branchCredModal.pinCode}
                      onChange={(e) => setBranchCredModal({ ...branchCredModal, pinCode: e.target.value })}
                      placeholder="1234"
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                        boxSizing: "border-box",
                        fontFamily: "monospace",
                        letterSpacing: "2px",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    fontSize: "12px",
                    color: colors.textSecondary,
                    lineHeight: "1.5",
                  }}
                >
                  <strong style={{ color: colors.textPrimary }}>Super Admin Security Note:</strong>
                  <div>
                    Counter staff and store managers use this mobile number and 4-digit PIN to authenticate into this branch's POS and pickup terminal. Super Admin can rotate or update this PIN at any time.
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <a
                  href={`/pos`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    fontSize: "12px",
                    color: colors.accent,
                    textDecoration: "none",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Icons.ExternalLink size={13} />
                  Open Branch Terminal →
                </a>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    onClick={() => setIsBranchCredModalOpen(false)}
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
                    onClick={async () => {
                      await postAction("save_branch_credentials", {
                        locationId: branchCredModal.locationId,
                        mobile: branchCredModal.mobile,
                        pinCode: branchCredModal.pinCode,
                        staffName: branchCredModal.staffName,
                        roleId: branchCredModal.roleId,
                      });
                      setIsBranchCredModalOpen(false);
                      await loadConfigData();
                    }}
                    style={{
                      padding: "8px 18px",
                      borderRadius: "6px",
                      backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                      color: isDarkMode ? "#0B100E" : "#FFFFFF",
                      border: "none",
                      fontSize: "13px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    Save Credentials
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── CATEGORY ADD/EDIT MODAL ───────────── */}
        {isCategoryModalOpen && categoryModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "440px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  {categoryModal.id ? "Edit Category" : "New Garment Category"}
                </h3>
                <button
                  onClick={() => setIsCategoryModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>System Key (Uppercase)</label>
                  <input
                    value={categoryModal.key}
                    disabled={!!categoryModal.id}
                    onChange={(e) => setCategoryModal({ ...categoryModal, key: e.target.value })}
                    placeholder="e.g. CURTAIN"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: categoryModal.id ? colors.cardSubtle : colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Display Name</label>
                  <input
                    value={categoryModal.name}
                    onChange={(e) => setCategoryModal({ ...categoryModal, name: e.target.value })}
                    placeholder="e.g. Heavy Drapes & Curtains"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Minimum Turnaround SLA (Hours)
                  </label>
                  <input
                    type="number"
                    min={12}
                    step={12}
                    value={categoryModal.minTurnaroundHours || 24}
                    onChange={(e) => setCategoryModal({ ...categoryModal, minTurnaroundHours: Number(e.target.value) })}
                    placeholder="24"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    One-Tap Defect & Damage Presets (Comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={categoryModal.defectPresets || ""}
                    onChange={(e) => setCategoryModal({ ...categoryModal, defectPresets: e.target.value })}
                    placeholder="e.g. Missing Button, Collar Fraying, Color Bleed Risk, Food Stain, Torn Hem"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                  <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "2px" }}>
                    Shown as 1-tap badges during counter POS intake to eliminate customer dispute claims.
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                    Care Instruction Presets (Comma-separated)
                  </label>
                  <textarea
                    rows={2}
                    value={categoryModal.carePresets || ""}
                    onChange={(e) => setCategoryModal({ ...categoryModal, carePresets: e.target.value })}
                    placeholder="e.g. Delicate Silk Wash, Low Heat Press, Hang On Hanger, No Starch"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "12px",
                      marginTop: "4px",
                    }}
                  />
                </div>
              </div>

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsCategoryModalOpen(false)}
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
                  onClick={async () => {
                    const defects = typeof categoryModal.defectPresets === "string"
                      ? categoryModal.defectPresets.split(",").map((s: string) => s.trim()).filter(Boolean)
                      : categoryModal.defectPresets;
                    const care = typeof categoryModal.carePresets === "string"
                      ? categoryModal.carePresets.split(",").map((s: string) => s.trim()).filter(Boolean)
                      : categoryModal.carePresets;

                    await postAction("save_garment_category", {
                      ...categoryModal,
                      defectPresets: defects,
                      carePresets: care,
                      minTurnaroundHours: Number(categoryModal.minTurnaroundHours) || 24,
                    });
                    setIsCategoryModalOpen(false);
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Save Category
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── SERVICE ADD/EDIT MODAL ───────────── */}
        {isServiceModalOpen && serviceModal && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  {serviceModal.id ? "Edit Service" : "New Service Type"}
                </h3>
                <button
                  onClick={() => setIsServiceModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Service Key</label>
                  <input
                    value={serviceModal.key}
                    disabled={!!serviceModal.id}
                    onChange={(e) => setServiceModal({ ...serviceModal, key: e.target.value })}
                    placeholder="e.g. STAIN_REMOVAL"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: serviceModal.id ? colors.cardSubtle : colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Service Name</label>
                  <input
                    value={serviceModal.name}
                    onChange={(e) => setServiceModal({ ...serviceModal, name: e.target.value })}
                    placeholder="e.g. Protein Spotting & Stain Removal"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Turnaround (Hours)</label>
                    <input
                      type="number"
                      value={serviceModal.defaultTurnaroundHours}
                      onChange={(e) => setServiceModal({ ...serviceModal, defaultTurnaroundHours: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Min Quantity</label>
                    <input
                      type="number"
                      value={serviceModal.minQuantity}
                      onChange={(e) => setServiceModal({ ...serviceModal, minQuantity: Number(e.target.value) })}
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ marginTop: "20px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsServiceModalOpen(false)}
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
                  onClick={async () => {
                    await postAction("save_service", serviceModal);
                    setIsServiceModalOpen(false);
                  }}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Save Service
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── SYNC FROM LOCAL WITH MARKUP MODAL ───────────── */}
        {isMarkupModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "480px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "6px",
                      backgroundColor: isDarkMode ? "#374151" : "#FEF3C7",
                      color: isDarkMode ? "#FBBF24" : "#D97706",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icons.Zap size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                      Sync Rate Card with Markup
                    </h3>
                    <p style={{ margin: 0, fontSize: "11px", color: colors.textMuted }}>
                      Batch-generate luxury pricing from base rates
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMarkupModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div
                style={{
                  padding: "12px 14px",
                  borderRadius: "8px",
                  backgroundColor: isDarkMode ? "rgba(217, 119, 6, 0.12)" : "#FFFBEB",
                  border: `1px solid ${isDarkMode ? "rgba(217, 119, 6, 0.3)" : "#FDE68A"}`,
                  marginBottom: "16px",
                  fontSize: "12px",
                  color: isDarkMode ? "#FBBF24" : "#92400E",
                  lineHeight: 1.5,
                }}
              >
                Takes all garment × service rates from your <strong>Local Everyday Card</strong>, applies your markup percentage, and rounds cleanly to the nearest ₹10 for premium guest bills.
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Target Rate Card</label>
                  <div
                    style={{
                      marginTop: "4px",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      backgroundColor: colors.cardSubtle,
                      border: `1px solid ${colors.border}`,
                      fontSize: "13px",
                      fontWeight: 600,
                      color: colors.textPrimary,
                    }}
                  >
                    {activePriceList?.name || "Posh Signature Enclave"} ({activePriceList?.tierType || "POSH"})
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Markup Percentage (%)</label>
                  <div style={{ display: "flex", gap: "8px", marginTop: "4px" }}>
                    <input
                      type="number"
                      value={markupPercent}
                      onChange={(e) => setMarkupPercent(Number(e.target.value))}
                      placeholder="e.g. 40"
                      min={0}
                      max={200}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "14px",
                        fontWeight: 600,
                      }}
                    />
                    <div style={{ display: "flex", gap: "4px" }}>
                      {[25, 40, 50, 75].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setMarkupPercent(preset)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: "6px",
                            border: `1px solid ${markupPercent === preset ? (isDarkMode ? "#FBBF24" : "#D97706") : colors.border}`,
                            backgroundColor: markupPercent === preset ? (isDarkMode ? "rgba(217, 119, 6, 0.2)" : "#FEF3C7") : colors.card,
                            color: markupPercent === preset ? (isDarkMode ? "#FBBF24" : "#92400E") : colors.textSecondary,
                            fontSize: "12px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          +{preset}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <span style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px", display: "block" }}>
                    Example: ₹120 shirt dry clean with +40% = ₹168 → rounded to ₹170.
                  </span>
                </div>
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsMarkupModalOpen(false)}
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
                  disabled={isSaving}
                  onClick={async () => {
                    const srcList = localList || data?.priceLists?.[0];
                    if (!srcList || !activePriceList) return;
                    await postAction("sync_tier_markup", {
                      sourcePriceListId: srcList.id,
                      targetPriceListId: activePriceList.id,
                      markupPercent: Number(markupPercent),
                    });
                    setIsMarkupModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#FBBF24" : "#D97706",
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: isSaving ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Icons.Zap size={14} />
                  {isSaving ? "Calculating..." : `Apply +${markupPercent}% Markup`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── CREATE NEW RATE CARD MODAL ───────────── */}
        {isNewPriceListModalOpen && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0, 0, 0, 0.6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
          >
            <div
              style={{
                width: "100%",
                maxWidth: "480px",
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                padding: "24px",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                  Create New Rate Card
                </h3>
                <button
                  onClick={() => setIsNewPriceListModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: colors.textMuted }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Rate Card Name</label>
                  <input
                    value={newPriceListForm.name}
                    onChange={(e) => setNewPriceListForm({ ...newPriceListForm, name: e.target.value })}
                    placeholder="e.g. Airport & Resort Outlets"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Operational Tier</label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "4px" }}>
                    <button
                      type="button"
                      onClick={() => setNewPriceListForm({ ...newPriceListForm, tierType: "LOCAL" })}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: `2px solid ${newPriceListForm.tierType === "LOCAL" ? "#059669" : colors.border}`,
                        backgroundColor: newPriceListForm.tierType === "LOCAL" ? (isDarkMode ? "rgba(5, 150, 105, 0.15)" : "#ECFDF5") : colors.card,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: 700, color: newPriceListForm.tierType === "LOCAL" ? "#059669" : colors.textPrimary }}>
                        Local / Everyday
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>
                        Standard volume rates
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setNewPriceListForm({ ...newPriceListForm, tierType: "POSH" })}
                      style={{
                        padding: "10px",
                        borderRadius: "8px",
                        border: `2px solid ${newPriceListForm.tierType === "POSH" ? "#D97706" : colors.border}`,
                        backgroundColor: newPriceListForm.tierType === "POSH" ? (isDarkMode ? "rgba(217, 119, 6, 0.15)" : "#FFFBEB") : colors.card,
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: 700, color: newPriceListForm.tierType === "POSH" ? "#D97706" : colors.textPrimary }}>
                        Posh / Luxury
                      </div>
                      <div style={{ fontSize: "11px", color: colors.textMuted }}>
                        Premium enclave tariffs
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Clone Rates From</label>
                  <select
                    value={newPriceListForm.copyFromId}
                    onChange={(e) => setNewPriceListForm({ ...newPriceListForm, copyFromId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.border}`,
                      backgroundColor: colors.bg,
                      color: colors.textPrimary,
                      fontSize: "13px",
                      marginTop: "4px",
                    }}
                  >
                    <option value="">Start Empty (Enter rates manually)</option>
                    {data?.priceLists?.map((pl: any) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name} ({pl.tierType})
                      </option>
                    ))}
                  </select>
                </div>

                {newPriceListForm.copyFromId && (
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>Markup on Cloned Rates (%)</label>
                    <input
                      type="number"
                      value={newPriceListForm.markupPercent}
                      onChange={(e) => setNewPriceListForm({ ...newPriceListForm, markupPercent: Number(e.target.value) })}
                      placeholder="0 for identical copy, or 20, 30, etc."
                      style={{
                        width: "100%",
                        padding: "8px 10px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.border}`,
                        backgroundColor: colors.bg,
                        color: colors.textPrimary,
                        fontSize: "13px",
                        marginTop: "4px",
                      }}
                    />
                  </div>
                )}
              </div>

              <div style={{ marginTop: "24px", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  onClick={() => setIsNewPriceListModalOpen(false)}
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
                  disabled={!newPriceListForm.name.trim() || isSaving}
                  onClick={async () => {
                    await postAction("create_price_list", newPriceListForm);
                    setIsNewPriceListModalOpen(false);
                  }}
                  style={{
                    padding: "8px 18px",
                    borderRadius: "6px",
                    backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                    color: isDarkMode ? "#0B100E" : "#FFFFFF",
                    border: "none",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: !newPriceListForm.name.trim() || isSaving ? "not-allowed" : "pointer",
                  }}
                >
                  {isSaving ? "Creating..." : "Create Rate Card"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
