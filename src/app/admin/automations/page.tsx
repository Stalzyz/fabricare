"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "@/lib/theme/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { Icons } from "@/components/ui/Icons";

export default function AutomationsPage() {
  const { isDarkMode, colors } = useTheme();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"overview" | "email" | "whatsapp">("overview");

  // Email Templates State
  const [emailTemplates, setEmailTemplates] = useState<any[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<any | null>(null);
  const [emailCategoryFilter, setEmailCategoryFilter] = useState<string>("ALL");
  const [htmlViewMode, setHtmlViewMode] = useState<"split" | "code" | "preview">("split");

  // WhatsApp Templates State
  const [whatsappTemplates, setWhatsappTemplates] = useState<any[]>([]);
  const [selectedWa, setSelectedWa] = useState<any | null>(null);

  // Status & Modals
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testMobile, setTestMobile] = useState("");
  const [testTemplate, setTestTemplate] = useState("order.booked");
  const [testStatus, setTestStatus] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const fetchAutomations = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/automations");
      if (res.ok) {
        const json = await res.json();
        setData(json);
        setEmailTemplates(json.emailTemplates || []);
        setWhatsappTemplates(json.whatsappTemplates || []);
        if (json.emailTemplates && json.emailTemplates.length > 0 && !selectedEmail) {
          setSelectedEmail(json.emailTemplates[0]);
        }
        if (json.whatsappTemplates && json.whatsappTemplates.length > 0 && !selectedWa) {
          setSelectedWa(json.whatsappTemplates[0]);
        }
      }
    } catch {
      // handled
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAutomations();
  }, []);

  const handleSaveEmailTemplate = async () => {
    if (!selectedEmail) return;
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/admin/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_single_email_template",
          template: selectedEmail,
        }),
      });
      if (res.ok) {
        setSaveStatus("Email template saved successfully.");
        // update local list
        setEmailTemplates((prev) => prev.map((t) => (t.id === selectedEmail.id ? selectedEmail : t)));
      } else {
        setSaveStatus("Failed to save template.");
      }
    } catch (e: any) {
      setSaveStatus(`Error: ${e.message}`);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleSaveWhatsappTemplate = async () => {
    if (!selectedWa) return;
    setIsSaving(true);
    setSaveStatus(null);
    try {
      const updatedList = whatsappTemplates.map((w) => (w.id === selectedWa.id ? selectedWa : w));
      const res = await fetch("/api/admin/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_whatsapp_templates",
          whatsappTemplates: updatedList,
        }),
      });
      if (res.ok) {
        setSaveStatus("WhatsApp template saved successfully.");
        setWhatsappTemplates(updatedList);
      } else {
        setSaveStatus("Failed to save WhatsApp template.");
      }
    } catch (e: any) {
      setSaveStatus(`Error: ${e.message}`);
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleResetDefaults = async () => {
    if (!confirm("Reset all email and WhatsApp templates to factory defaults?")) return;
    setIsSaving(true);
    try {
      const res = await fetch("/api/admin/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_templates_default" }),
      });
      if (res.ok) {
        const json = await res.json();
        setEmailTemplates(json.emailTemplates);
        setWhatsappTemplates(json.whatsappTemplates);
        if (json.emailTemplates?.length) setSelectedEmail(json.emailTemplates[0]);
        if (json.whatsappTemplates?.length) setSelectedWa(json.whatsappTemplates[0]);
        setSaveStatus("Templates reset to defaults.");
      }
    } finally {
      setIsSaving(false);
      setTimeout(() => setSaveStatus(null), 3000);
    }
  };

  const handleTestSend = async () => {
    if (!testMobile) return;
    setTestStatus("Sending test dispatch...");
    try {
      const res = await fetch("/api/admin/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_dispatch",
          recipientMobile: testMobile,
          templateKey: testTemplate,
        }),
      });
      const result = await res.json();
      if (res.ok) {
        setTestStatus("Dispatched successfully. Check recipient inbox/phone.");
        fetchAutomations();
        setTimeout(() => {
          setTestModalOpen(false);
          setTestStatus(null);
        }, 2000);
      } else {
        setTestStatus(`Error: ${result.error || "Failed to dispatch"}`);
      }
    } catch {
      setTestStatus("Error dispatching test event.");
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedWebhook(true);
    setTimeout(() => setCopiedWebhook(false), 2000);
  };

  // Helper to render preview HTML with mock variables
  const renderPreviewHtml = (html: string) => {
    if (!html) return "<div style='padding:20px;text-align:center;'>No HTML content provided.</div>";
    const mockVars: Record<string, string> = {
      customer_name: "Karthik Subramanian",
      order_number: "FC-CBE-2026-0894",
      item_count: "5",
      total_amount: "₹1,450.00",
      promised_date: "02 Nov 2026, 05:00 PM",
      pickup_location: "R.S. Puram Pickup Counter",
      store_address: "142 D.B. Road, R.S. Puram, Coimbatore - 641002",
      digital_bill_url: "https://fabricare.grekam.in/track/FC-CBE-2026-0894",
      business_name: "Fabricare Cleaners",
      pickup_otp: "8492",
      balance_due: "₹0.00 (Fully Paid)",
      driver_name: "M. Saravanan",
      driver_phone: "+91 98421 55210",
      delivery_slot: "04:00 PM - 06:00 PM",
      delivery_address: "Flat 4B, Emerald Heights, Race Course, Coimbatore",
      ticket_id: "TKT-4412",
      subject: "Stain treatment on silk saree",
      resolution_summary: "Red wine spot successfully treated via hydrocarbon ultrasonic bath. Garment steam-pressed and packaged in breathable muslin bag.",
      agent_name: "Priya V. (Quality Lead)",
      support_phone: "+91 94430 12345",
      manifest_number: "TRN-20261030-04",
      source_location: "R.S. Puram Counter",
      destination_location: "Central Hydrocarbon Plant, SIDCO",
      vehicle_number: "TN 38 CH 4410",
      hamper_count: "3 Hampers",
      garment_count: "48",
      dispatch_time: "30 Oct 2026, 08:30 PM",
      garment_type: "Pure Silk Kurta",
      barcode: "FC-894-03",
      defect_description: "Oil spot on left collar hem",
      inspector_name: "Anand R.",
      rework_station: "Ultrasonic Spotting Bay #2",
      audit_date: "30 Oct 2026",
      cashier_name: "R. Vignesh",
      opening_cash: "₹2,000.00",
      cash_collected: "₹8,450.00",
      upi_collected: "₹14,200.00",
      card_collected: "₹4,100.00",
      total_collections: "₹28,750.00",
      drawer_discrepancy: "₹0.00 (Balanced)",
    };

    let populated = html;
    for (const [key, val] of Object.entries(mockVars)) {
      populated = populated.split(`{{${key}}}`).join(val);
    }
    return populated;
  };

  const filteredEmailTemplates = emailTemplates.filter((t) => {
    if (emailCategoryFilter === "ALL") return true;
    return t.category === emailCategoryFilter;
  });

  const stats = data?.stats || {
    totalDispatches: 0,
    delivered: 0,
    failed: 0,
    queued: 0,
    deliveryRate: "100%",
  };

  return (
    <AppShell breadcrumbs={[{ label: "Management", href: "/admin" }, { label: "Automations & Templates" }]}>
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
          <h1 style={{ margin: 0, fontSize: "18px", fontWeight: "600", letterSpacing: "-0.2px" }}>
            Automations & Multi-Channel Communications
          </h1>
          <p style={{ margin: "2px 0 0", color: colors.textMuted, fontSize: "12px" }}>
            Editable branded email templates, custom HTML codes, and WhatsApp automated event dispatches
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {saveStatus && (
            <div
              style={{
                fontSize: "12px",
                fontWeight: 600,
                color: saveStatus.includes("Failed") || saveStatus.includes("Error") ? colors.danger : colors.success,
                padding: "6px 12px",
                borderRadius: "6px",
                backgroundColor: saveStatus.includes("Failed") || saveStatus.includes("Error") ? colors.dangerLight : colors.successLight,
              }}
            >
              {saveStatus}
            </div>
          )}

          <button
            onClick={() => setTestModalOpen(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.cardSubtle,
              color: colors.textPrimary,
              border: `1px solid ${colors.border}`,
              padding: "8px 14px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            <Icons.Send size={14} />
            <span>Simulate Event Send</span>
          </button>

          <button
            onClick={fetchAutomations}
            disabled={isLoading}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: colors.accent,
              color: "#FFFFFF",
              border: "none",
              padding: "8px 16px",
              borderRadius: "8px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 500,
            }}
          >
            <Icons.Refresh size={14} />
            <span>{isLoading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      {/* ─── Navigation Sub-Tabs ─── */}
      <div
        style={{
          padding: "16px 32px 0",
          backgroundColor: colors.card,
          borderBottom: `1px solid ${colors.border}`,
          display: "flex",
          gap: "8px",
        }}
      >
        <button
          onClick={() => setActiveTab("overview")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: activeTab === "overview" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
            backgroundColor: "transparent",
            color: activeTab === "overview" ? colors.textPrimary : colors.textMuted,
            fontSize: "13px",
            fontWeight: activeTab === "overview" ? 600 : 500,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Icons.Dashboard size={16} />
          <span>Overview & Live Triggers</span>
        </button>

        <button
          onClick={() => setActiveTab("email")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: activeTab === "email" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
            backgroundColor: "transparent",
            color: activeTab === "email" ? colors.textPrimary : colors.textMuted,
            fontSize: "13px",
            fontWeight: activeTab === "email" ? 600 : 500,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Icons.Mail size={16} />
          <span>Branded Email Templates & Custom HTML</span>
          <span
            style={{
              fontSize: "10px",
              padding: "2px 6px",
              borderRadius: "10px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              fontWeight: 700,
            }}
          >
            {emailTemplates.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("whatsapp")}
          style={{
            padding: "10px 18px",
            border: "none",
            borderBottom: activeTab === "whatsapp" ? `2px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "2px solid transparent",
            backgroundColor: "transparent",
            color: activeTab === "whatsapp" ? colors.textPrimary : colors.textMuted,
            fontSize: "13px",
            fontWeight: activeTab === "whatsapp" ? 600 : 500,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Icons.Phone size={16} />
          <span>WhatsApp Automation Studio</span>
          <span
            style={{
              fontSize: "10px",
              padding: "2px 6px",
              borderRadius: "10px",
              backgroundColor: colors.cardSubtle,
              color: colors.textSecondary,
              fontWeight: 700,
            }}
          >
            {whatsappTemplates.length}
          </span>
        </button>
      </div>

      <div style={{ padding: "28px 32px" }}>
        {/* ───────────── TAB 1: OVERVIEW & TRIGGERS ───────────── */}
        {activeTab === "overview" && (
          <div>
            {/* Metric Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "16px",
                marginBottom: "28px",
              }}
            >
              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Total Dispatches</span>
                  <span style={{ color: colors.accent }}><Icons.Send size={16} /></span>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.textPrimary }}>
                  {stats.totalDispatches}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  Across WhatsApp & Email channels
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Delivered Successfully</span>
                  <span style={{ color: "#0D9488" }}><Icons.CheckCircle size={16} /></span>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: "#0D9488" }}>
                  {stats.delivered}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  Confirmed delivery receipts
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Delivery Reliability</span>
                  <span style={{ color: colors.accent }}><Icons.TrendingUp size={16} /></span>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: colors.accent }}>
                  {stats.deliveryRate}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  Carrier SLA uptime
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.border}`,
                  borderRadius: "12px",
                  padding: "20px",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "12px", fontWeight: 500, color: colors.textMuted }}>Queued / In Flight</span>
                  <span style={{ color: "#D97706" }}><Icons.Clock size={16} /></span>
                </div>
                <div style={{ fontSize: "24px", fontWeight: "700", marginTop: "10px", color: "#D97706" }}>
                  {stats.queued}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  Processing in background queue
                </div>
              </div>
            </div>

            {/* Active Triggers List */}
            <div style={{ marginBottom: "28px" }}>
              <h2 style={{ fontSize: "15px", fontWeight: 600, margin: "0 0 12px" }}>Active Event Triggers</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {data?.automations?.map((auto: any) => (
                  <div
                    key={auto.id}
                    style={{
                      backgroundColor: colors.card,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "12px",
                      padding: "18px 22px",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "16px",
                    }}
                  >
                    <div style={{ flex: 1, minWidth: "260px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontWeight: 600, fontSize: "14px", color: colors.textPrimary }}>
                          {auto.name}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontWeight: 600,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            backgroundColor: auto.channel === "WHATSAPP" ? "#DCFCE7" : colors.cardSubtle,
                            color: auto.channel === "WHATSAPP" ? "#166534" : colors.textMuted,
                            border: `1px solid ${colors.border}`,
                          }}
                        >
                          {auto.channel}
                        </span>
                        <span
                          style={{
                            fontSize: "10px",
                            fontFamily: "monospace",
                            color: colors.textMuted,
                          }}
                        >
                          event: {auto.event}
                        </span>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "12px", color: colors.textMuted }}>
                        {auto.description}
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "10px", color: colors.textMuted }}>Provider</div>
                        <div style={{ fontSize: "12px", fontWeight: 500 }}>{auto.provider}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "10px", color: colors.textMuted }}>Success Rate</div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#0D9488" }}>{auto.successRate}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Webhook Endpoints */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                padding: "20px",
                marginBottom: "28px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: 600 }}>Inbound Webhook Listeners</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                    Public callback URLs for Meta Cloud WhatsApp, Grafty Delivery Status, and Resend
                  </p>
                </div>
                {copiedWebhook && (
                  <span style={{ fontSize: "11px", color: "#0D9488", fontWeight: 500 }}>Copied to clipboard!</span>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    padding: "10px 14px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>WhatsApp Inbound Webhook</div>
                    <div style={{ fontSize: "12px", fontFamily: "monospace", fontWeight: 600 }}>
                      /api/webhooks/whatsapp
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(`${window.location.origin}/api/webhooks/whatsapp`)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: colors.accent,
                      padding: "4px",
                    }}
                  >
                    <Icons.Copy size={16} />
                  </button>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    backgroundColor: colors.cardSubtle,
                    border: `1px solid ${colors.border}`,
                    borderRadius: "8px",
                    padding: "10px 14px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>Resend Email Webhook</div>
                    <div style={{ fontSize: "12px", fontFamily: "monospace", fontWeight: 600 }}>
                      /api/webhooks/resend
                    </div>
                  </div>
                  <button
                    onClick={() => copyToClipboard(`${window.location.origin}/api/webhooks/resend`)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: colors.accent,
                      padding: "4px",
                    }}
                  >
                    <Icons.Copy size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Notification Dispatch Logs */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                borderRadius: "12px",
                overflow: "hidden",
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
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "600" }}>Live Notification Dispatch Log</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: colors.textMuted }}>
                    Recent notification delivery attempts and provider message receipts
                  </p>
                </div>
                <span
                  style={{
                    fontSize: "11px",
                    padding: "4px 8px",
                    borderRadius: "6px",
                    backgroundColor: colors.cardSubtle,
                    color: colors.textMuted,
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  {data?.logs?.length || 0} Events
                </span>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${colors.border}`, backgroundColor: colors.cardSubtle }}>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Channel</th>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Recipient</th>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Template Key</th>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Delivery Status</th>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Provider Msg ID</th>
                      <th style={{ padding: "12px 20px", fontWeight: 600, color: colors.textMuted }}>Timestamp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.logs?.length > 0 ? (
                      data.logs.map((log: any) => (
                        <tr
                          key={log.id}
                          style={{
                            borderBottom: `1px solid ${colors.border}`,
                          }}
                        >
                          <td style={{ padding: "12px 20px" }}>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 600,
                                padding: "2px 6px",
                                borderRadius: "4px",
                                backgroundColor: log.channel === "WHATSAPP" ? "#DCFCE7" : colors.cardSubtle,
                                color: log.channel === "WHATSAPP" ? "#166534" : colors.textPrimary,
                              }}
                            >
                              {log.channel}
                            </span>
                          </td>
                          <td style={{ padding: "12px 20px", fontFamily: "monospace", color: colors.textPrimary }}>
                            {log.recipient}
                          </td>
                          <td style={{ padding: "12px 20px", color: colors.textMuted }}>
                            {log.templateKey}
                          </td>
                          <td style={{ padding: "12px 20px" }}>
                            <span
                              style={{
                                fontSize: "10px",
                                fontWeight: 600,
                                padding: "2px 8px",
                                borderRadius: "4px",
                                backgroundColor:
                                  log.status === "DELIVERED" || log.status === "SENT"
                                    ? colors.successLight
                                    : log.status === "FAILED"
                                    ? colors.dangerLight
                                    : colors.warningLight,
                                color:
                                  log.status === "DELIVERED" || log.status === "SENT"
                                    ? colors.success
                                    : log.status === "FAILED"
                                    ? colors.danger
                                    : colors.warning,
                              }}
                            >
                              {log.status}
                            </span>
                          </td>
                          <td style={{ padding: "12px 20px", fontFamily: "monospace", fontSize: "11px", color: colors.textMuted }}>
                            {log.providerMsgId || "—"}
                          </td>
                          <td style={{ padding: "12px 20px", color: colors.textMuted, whiteSpace: "nowrap" }}>
                            {new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} style={{ padding: "32px", textAlign: "center", color: colors.textMuted }}>
                          No notification dispatch logs recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ───────────── TAB 2: BRANDED EMAIL TEMPLATES & HTML ───────────── */}
        {activeTab === "email" && (
          <div>
            {/* Category Filter Pill Bar & Actions */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "12px",
                marginBottom: "20px",
              }}
            >
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {[
                  { id: "ALL", label: "All Templates" },
                  { id: "CUSTOMER", label: "Customer Notifications" },
                  { id: "CUSTOMER_SUPPORT", label: "Customer Support" },
                  { id: "INTERNAL_OPERATIONS", label: "Internal Operations" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setEmailCategoryFilter(cat.id)}
                    style={{
                      padding: "6px 14px",
                      borderRadius: "6px",
                      border: `1px solid ${emailCategoryFilter === cat.id ? colors.textPrimary : colors.border}`,
                      backgroundColor: emailCategoryFilter === cat.id ? colors.cardSubtle : colors.card,
                      color: colors.textPrimary,
                      fontSize: "12px",
                      fontWeight: emailCategoryFilter === cat.id ? 600 : 500,
                      cursor: "pointer",
                    }}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                onClick={handleResetDefaults}
                style={{
                  padding: "6px 12px",
                  borderRadius: "6px",
                  border: `1px solid ${colors.border}`,
                  backgroundColor: "transparent",
                  color: colors.textMuted,
                  fontSize: "12px",
                  cursor: "pointer",
                }}
              >
                Reset Templates to Factory Default
              </button>
            </div>

            {/* Template Studio Master-Detail Layout */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
                gap: "20px",
                alignItems: "start",
              }}
            >
              {/* Left Column: Template List */}
              <div
                style={{
                  backgroundColor: colors.card,
                  borderRadius: "12px",
                  border: `1px solid ${colors.border}`,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "14px 18px",
                    borderBottom: `1px solid ${colors.border}`,
                    fontSize: "13px",
                    fontWeight: 600,
                    color: colors.textPrimary,
                  }}
                >
                  Predefined Email Templates
                </div>

                <div style={{ display: "flex", flexDirection: "column" }}>
                  {filteredEmailTemplates.map((tpl) => {
                    const isSelected = selectedEmail?.id === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        onClick={() => setSelectedEmail(tpl)}
                        style={{
                          padding: "14px 18px",
                          borderBottom: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: isSelected ? colors.cardSubtle : "transparent",
                          borderLeft: isSelected ? `3px solid ${isDarkMode ? "#2DD4BF" : colors.accent}` : "3px solid transparent",
                          cursor: "pointer",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                            {tpl.name}
                          </span>
                          <span
                            style={{
                              fontSize: "9px",
                              fontWeight: 700,
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: tpl.category === "CUSTOMER" ? colors.accentBg : colors.cardSubtle,
                              color: tpl.category === "CUSTOMER" ? colors.accent : colors.textMuted,
                            }}
                          >
                            {tpl.category.replace("_", " ")}
                          </span>
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: "11px", color: colors.textMuted, lineHeight: 1.4 }}>
                          {tpl.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Code Editor & Live Preview */}
              {selectedEmail ? (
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
                      alignItems: "flex-start",
                      borderBottom: `1px solid ${colors.borderSubtle}`,
                      paddingBottom: "16px",
                      marginBottom: "20px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                        {selectedEmail.name}
                      </h3>
                      <p style={{ margin: "4px 0 0", fontSize: "12px", color: colors.textSecondary }}>
                        Trigger Key: <code style={{ backgroundColor: colors.cardSubtle, padding: "2px 6px", borderRadius: "4px" }}>{selectedEmail.eventKey}</code>
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div
                        style={{
                          display: "flex",
                          backgroundColor: colors.cardSubtle,
                          borderRadius: "8px",
                          padding: "2px",
                          border: `1px solid ${colors.border}`,
                        }}
                      >
                        <button
                          onClick={() => setHtmlViewMode("split")}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            border: "none",
                            backgroundColor: htmlViewMode === "split" ? colors.card : "transparent",
                            color: colors.textPrimary,
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Split View
                        </button>
                        <button
                          onClick={() => setHtmlViewMode("code")}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            border: "none",
                            backgroundColor: htmlViewMode === "code" ? colors.card : "transparent",
                            color: colors.textPrimary,
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          HTML Code
                        </button>
                        <button
                          onClick={() => setHtmlViewMode("preview")}
                          style={{
                            padding: "4px 10px",
                            borderRadius: "6px",
                            border: "none",
                            backgroundColor: htmlViewMode === "preview" ? colors.card : "transparent",
                            color: colors.textPrimary,
                            fontSize: "11px",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          Visual Preview
                        </button>
                      </div>

                      <button
                        disabled={isSaving}
                        onClick={handleSaveEmailTemplate}
                        style={{
                          padding: "8px 16px",
                          borderRadius: "8px",
                          backgroundColor: isDarkMode ? "#2DD4BF" : colors.accent,
                          color: isDarkMode ? "#0B100E" : "#FFFFFF",
                          border: "none",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                        }}
                      >
                        <Icons.Check size={14} />
                        <span>{isSaving ? "Saving..." : "Save Template"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Subject Line Input */}
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                      Email Subject Line
                    </label>
                    <input
                      value={selectedEmail.subject}
                      onChange={(e) => setSelectedEmail({ ...selectedEmail, subject: e.target.value })}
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

                  {/* Dynamic Merge Variables Chips */}
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted }}>
                      AVAILABLE MERGE VARIABLES (CLICK TO INSERT INTO HTML)
                    </label>
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "6px" }}>
                      {selectedEmail.variables?.map((v: string) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => {
                            const snippet = `{{${v}}}`;
                            setSelectedEmail({
                              ...selectedEmail,
                              htmlBody: selectedEmail.htmlBody + snippet,
                            });
                          }}
                          style={{
                            padding: "3px 8px",
                            borderRadius: "4px",
                            backgroundColor: colors.cardSubtle,
                            border: `1px solid ${colors.border}`,
                            color: colors.textPrimary,
                            fontFamily: "monospace",
                            fontSize: "11px",
                            cursor: "pointer",
                          }}
                        >
                          {`{{${v}}}`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Editor / Preview Area */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        htmlViewMode === "split" ? "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" : "1fr",
                      gap: "16px",
                    }}
                  >
                    {/* HTML Code Editor */}
                    {(htmlViewMode === "split" || htmlViewMode === "code") && (
                      <div>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted }}>
                            CUSTOM HTML CODE (WITH BRANDING & STYLES)
                          </span>
                        </div>
                        <textarea
                          value={selectedEmail.htmlBody}
                          onChange={(e) => setSelectedEmail({ ...selectedEmail, htmlBody: e.target.value })}
                          rows={24}
                          style={{
                            width: "100%",
                            padding: "12px",
                            borderRadius: "8px",
                            border: `1px solid ${colors.border}`,
                            backgroundColor: isDarkMode ? "#0B100E" : "#1E293B",
                            color: "#F8FAFC",
                            fontFamily: "monospace",
                            fontSize: "12px",
                            lineHeight: "1.5",
                            resize: "vertical",
                            boxSizing: "border-box",
                          }}
                        />
                      </div>
                    )}

                    {/* Live Visual Rendering Preview */}
                    {(htmlViewMode === "split" || htmlViewMode === "preview") && (
                      <div>
                        <div style={{ marginBottom: "6px" }}>
                          <span style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted }}>
                            LIVE EMAIL CLIENT PREVIEW (SAMPLE VALUES RENDERED)
                          </span>
                        </div>
                        <div
                          style={{
                            border: `1px solid ${colors.border}`,
                            borderRadius: "8px",
                            backgroundColor: "#FFFFFF",
                            height: htmlViewMode === "split" ? "520px" : "600px",
                            overflowY: "auto",
                          }}
                        >
                          <iframe
                            title="Email Visual Preview"
                            srcDoc={renderPreviewHtml(selectedEmail.htmlBody)}
                            style={{
                              width: "100%",
                              height: "100%",
                              border: "none",
                              backgroundColor: "#FFFFFF",
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: "48px",
                    textAlign: "center",
                    color: colors.textMuted,
                    backgroundColor: colors.card,
                    borderRadius: "12px",
                    border: `1px solid ${colors.border}`,
                  }}
                >
                  Select an email template from the left column to edit its HTML markup.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ───────────── TAB 3: WHATSAPP AUTOMATION STUDIO ───────────── */}
        {activeTab === "whatsapp" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
              gap: "20px",
              alignItems: "start",
            }}
          >
            {/* Left Column: WhatsApp Templates */}
            <div
              style={{
                backgroundColor: colors.card,
                borderRadius: "12px",
                border: `1px solid ${colors.border}`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "14px 18px",
                  borderBottom: `1px solid ${colors.border}`,
                  fontSize: "13px",
                  fontWeight: 600,
                  color: colors.textPrimary,
                }}
              >
                Predefined WhatsApp Templates
              </div>

              <div style={{ display: "flex", flexDirection: "column" }}>
                {whatsappTemplates.map((wa) => {
                  const isSelected = selectedWa?.id === wa.id;
                  return (
                    <div
                      key={wa.id}
                      onClick={() => setSelectedWa(wa)}
                      style={{
                        padding: "14px 18px",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isSelected ? colors.cardSubtle : "transparent",
                        borderLeft: isSelected ? `3px solid #25D366` : "3px solid transparent",
                        cursor: "pointer",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                          {wa.name}
                        </span>
                        <span
                          style={{
                            fontSize: "9px",
                            fontWeight: 700,
                            padding: "2px 6px",
                            borderRadius: "4px",
                            backgroundColor: "#DCFCE7",
                            color: "#166534",
                          }}
                        >
                          {wa.category}
                        </span>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "11px", color: colors.textMuted, lineHeight: 1.4 }}>
                        Trigger: {wa.eventKey}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: WhatsApp Editor & Bubble Preview */}
            {selectedWa ? (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
                  gap: "20px",
                }}
              >
                {/* Editor Panel */}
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
                      borderBottom: `1px solid ${colors.borderSubtle}`,
                      paddingBottom: "14px",
                      marginBottom: "18px",
                    }}
                  >
                    <div>
                      <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700, color: colors.textPrimary }}>
                        {selectedWa.name}
                      </h3>
                      <span style={{ fontSize: "11px", color: colors.textMuted }}>
                        Meta Cloud API Approved Schema
                      </span>
                    </div>

                    <button
                      disabled={isSaving}
                      onClick={handleSaveWhatsappTemplate}
                      style={{
                        padding: "8px 16px",
                        borderRadius: "8px",
                        backgroundColor: "#166534",
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      <Icons.Check size={14} />
                      <span>{isSaving ? "Saving..." : "Save Template"}</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Header Title (Bold Text)
                      </label>
                      <input
                        value={selectedWa.header || ""}
                        onChange={(e) => setSelectedWa({ ...selectedWa, header: e.target.value })}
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
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Message Body (with variables like {`{{1}}, {{2}}`})
                      </label>
                      <textarea
                        value={selectedWa.body}
                        onChange={(e) => setSelectedWa({ ...selectedWa, body: e.target.value })}
                        rows={6}
                        style={{
                          width: "100%",
                          padding: "10px 12px",
                          borderRadius: "8px",
                          border: `1px solid ${colors.border}`,
                          backgroundColor: colors.bg,
                          color: colors.textPrimary,
                          fontSize: "13px",
                          marginTop: "4px",
                          lineHeight: 1.5,
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary }}>
                        Footer Disclaimers
                      </label>
                      <input
                        value={selectedWa.footer || ""}
                        onChange={(e) => setSelectedWa({ ...selectedWa, footer: e.target.value })}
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

                    {/* Variables Guide */}
                    <div
                      style={{
                        padding: "12px 14px",
                        borderRadius: "8px",
                        backgroundColor: colors.cardSubtle,
                        border: `1px solid ${colors.border}`,
                      }}
                    >
                      <div style={{ fontSize: "11px", fontWeight: 600, color: colors.textMuted, marginBottom: "4px" }}>
                        POSITIONAL PARAMETERS MAPPING
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {selectedWa.variables?.map((v: string, i: number) => (
                          <span
                            key={v}
                            style={{
                              fontSize: "11px",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              backgroundColor: colors.card,
                              border: `1px solid ${colors.border}`,
                            }}
                          >
                            <strong>{`{{${i + 1}}}`}</strong>: {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Chat Bubble Live Mockup */}
                <div
                  style={{
                    backgroundColor: isDarkMode ? "#0B100E" : "#E5DDD5",
                    borderRadius: "16px",
                    border: `1px solid ${colors.border}`,
                    padding: "20px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      color: isDarkMode ? "#94A3B8" : "#4B5563",
                      marginBottom: "12px",
                      letterSpacing: "0.05em",
                    }}
                  >
                    WHATSAPP RECIPIENT SCREEN
                  </div>

                  {/* Chat Message Bubble */}
                  <div
                    style={{
                      width: "100%",
                      maxWidth: "280px",
                      backgroundColor: isDarkMode ? "#005C4B" : "#FFFFFF",
                      borderRadius: "8px",
                      border: `1px solid ${colors.border}`,
                      padding: "12px 14px",
                      position: "relative",
                    }}
                  >
                    {selectedWa.header && (
                      <div
                        style={{
                          fontSize: "12px",
                          fontWeight: 700,
                          color: isDarkMode ? "#E9EDEF" : "#111827",
                          marginBottom: "4px",
                        }}
                      >
                        {selectedWa.header}
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: "12px",
                        lineHeight: 1.45,
                        color: isDarkMode ? "#D1D7DB" : "#111827",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {selectedWa.body
                        .replace("{{1}}", "Karthik")
                        .replace("{{2}}", "FC-CBE-0894")
                        .replace("{{3}}", "5")
                        .replace("{{4}}", "₹1,450")
                        .replace("{{5}}", "R.S. Puram")
                        .replace("{{6}}", "02 Nov")
                        .replace("{{7}}", "fabricare.in/t/894")}
                    </div>

                    {selectedWa.footer && (
                      <div
                        style={{
                          fontSize: "10px",
                          color: isDarkMode ? "#8696A0" : "#667781",
                          marginTop: "6px",
                        }}
                      >
                        {selectedWa.footer}
                      </div>
                    )}

                    <div
                      style={{
                        fontSize: "9px",
                        color: isDarkMode ? "#8696A0" : "#667781",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        gap: "4px",
                        marginTop: "4px",
                      }}
                    >
                      <span>08:35 PM</span>
                      <span>&bull;</span>
                      <Icons.Check size={12} />
                    </div>

                    {/* Quick Reply Buttons */}
                    {selectedWa.buttons && selectedWa.buttons.length > 0 && (
                      <div
                        style={{
                          borderTop: `1px solid ${isDarkMode ? "rgba(255,255,255,0.1)" : "#E2E8F0"}`,
                          marginTop: "8px",
                          paddingTop: "6px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                        }}
                      >
                        {selectedWa.buttons.map((btn: string) => (
                          <div
                            key={btn}
                            style={{
                              textAlign: "center",
                              fontSize: "11px",
                              fontWeight: 600,
                              color: "#00A884",
                              padding: "4px",
                            }}
                          >
                            {btn}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* ─── Simulate Event Modal ─── */}
      {testModalOpen && (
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
            padding: "16px",
          }}
        >
          <div
            style={{
              backgroundColor: colors.card,
              borderRadius: "12px",
              border: `1px solid ${colors.border}`,
              width: "100%",
              maxWidth: "460px",
              padding: "24px",
            }}
          >
            <h3 style={{ margin: "0 0 8px 0", fontSize: "16px", fontWeight: "600" }}>
              Simulate Notification Dispatch
            </h3>
            <p style={{ margin: "0 0 16px 0", fontSize: "12px", color: colors.textMuted }}>
              Queue a simulated event payload to test provider delivery pipelines.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "12px", fontWeight: "500", color: colors.textMuted }}>Event Trigger</label>
                <select
                  value={testTemplate}
                  onChange={(e) => setTestTemplate(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                >
                  <option value="order.booked">Order Intake & Digital Receipt (order.booked)</option>
                  <option value="order.ready">Garments Ready for Pickup OTP (order.ready)</option>
                  <option value="payment.received">Payment Receipt (payment.received)</option>
                  <option value="manifest.dispatched">Inter-Branch Manifest (manifest.dispatched)</option>
                  <option value="drawer.closed">End of Day Cash Drawer (drawer.closed)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: "12px", fontWeight: "500", color: colors.textMuted }}>
                  Recipient Mobile / Email
                </label>
                <input
                  type="text"
                  placeholder="e.g. +91 98400 12345 or test@fabricare.com"
                  value={testMobile}
                  onChange={(e) => setTestMobile(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px 12px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: colors.bg,
                    color: colors.textPrimary,
                    fontSize: "13px",
                    marginTop: "4px",
                  }}
                />
              </div>

              {testStatus && (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: "6px",
                    backgroundColor: testStatus.includes("Error") ? colors.dangerLight : colors.successLight,
                    color: testStatus.includes("Error") ? colors.danger : colors.success,
                    fontSize: "12px",
                  }}
                >
                  {testStatus}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "12px" }}>
                <button
                  onClick={() => setTestModalOpen(false)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.border}`,
                    backgroundColor: "transparent",
                    color: colors.textMuted,
                    cursor: "pointer",
                    fontSize: "12px",
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleTestSend}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: colors.accent,
                    color: "#FFFFFF",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: "600",
                  }}
                >
                  Dispatch Test
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
