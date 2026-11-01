"use client";

import React, { useState, useEffect, useMemo } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { useTheme } from "@/lib/theme/ThemeContext";
import { Icons } from "@/components/ui/Icons";

interface InvoiceRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerMobile?: string;
  isB2B: boolean;
  companyName?: string;
  gstin?: string;
  companyAddress?: string;
  creditDays?: number;
  date: string;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  grandTotalPaise: number;
  paidPaise: number;
  status: "PAID" | "PARTIAL" | "UNPAID";
  locationCode: string;
  locationName?: string;
}

interface MasterConfig {
  businessName?: string;
  legalName?: string;
  logoUrl?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
  gstin?: string;
  currencySymbol?: string;
  primaryColor?: string;
  accentColor?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
  upiId?: string;
  invoiceTerms?: string;
  invoiceFooter?: string;
  cgstRate?: number;
  sgstRate?: number;
}

interface B2BCustomer {
  id: string;
  name: string;
  mobile: string;
  email?: string;
  companyName?: string;
  gstin?: string;
  companyAddress?: string;
  creditDays?: number;
}

interface BranchLocation {
  id: string;
  code: string;
  name: string;
  branchTier?: string;
  brandName?: string;
}

interface ProformaItem {
  description: string;
  sacCode: string;
  quantity: number;
  unitRatePaise: number;
  taxablePaise: number;
  cgstPaise: number;
  sgstPaise: number;
  totalPaise: number;
}

export default function InvoicesManagementPage() {
  const { colors, isDarkMode } = useTheme();

  // Top navigation tabs
  const [docSection, setDocSection] = useState<"TAX_INVOICES" | "PROFORMAS" | "PROPOSALS">("TAX_INVOICES");

  // Data states
  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [proformas, setProformas] = useState<any[]>([]);
  const [proposals, setProposals] = useState<any[]>([]);
  const [b2bCustomers, setB2bCustomers] = useState<B2BCustomer[]>([]);
  const [locations, setLocations] = useState<BranchLocation[]>([]);
  const [masterConfig, setMasterConfig] = useState<MasterConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRow | null>(null);
  const [selectedProforma, setSelectedProforma] = useState<any | null>(null);
  const [selectedProposal, setSelectedProposal] = useState<any | null>(null);
  const [showProformaModal, setShowProformaModal] = useState(false);
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [convertingProformaId, setConvertingProformaId] = useState<string | null>(null);

  // Filters
  const [activeTab, setActiveTab] = useState<"ALL" | "B2B" | "B2C">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Proforma creation form state
  const [pfCustomer, setPfCustomer] = useState("");
  const [pfCompanyName, setPfCompanyName] = useState("");
  const [pfGstin, setPfGstin] = useState("");
  const [pfCompanyAddress, setPfCompanyAddress] = useState("");
  const [pfContactPerson, setPfContactPerson] = useState("");
  const [pfContactMobile, setPfContactMobile] = useState("");
  const [pfLocationId, setPfLocationId] = useState("");
  const [pfPaymentTerms, setPfPaymentTerms] = useState("100% Advance before processing");
  const [pfValidDays, setPfValidDays] = useState(15);
  const [pfNotes, setPfNotes] = useState("");
  const [pfItems, setPfItems] = useState<ProformaItem[]>([
    {
      description: "Bulk Commercial Linen & Uniform Laundering",
      sacCode: "998714",
      quantity: 50,
      unitRatePaise: 8000,
      taxablePaise: 400000,
      cgstPaise: 36000,
      sgstPaise: 36000,
      totalPaise: 472000,
    },
  ]);

  // Proposal creation form state
  const [propCustomer, setPropCustomer] = useState("");
  const [propCompanyName, setPropCompanyName] = useState("");
  const [propContactPerson, setPropContactPerson] = useState("");
  const [propContactMobile, setPropContactMobile] = useState("");
  const [propContactEmail, setPropContactEmail] = useState("");
  const [propBillingCycle, setPropBillingCycle] = useState("NET_30");
  const [propEstMonthlyPcs, setPropEstMonthlyPcs] = useState(250);
  const [propEstMonthlyAmount, setPropEstMonthlyAmount] = useState(25000);
  const [propSlaHours, setPropSlaHours] = useState(48);
  const [propPickupFreq, setPropPickupFreq] = useState("3x Per Week (Mon / Wed / Fri)");
  const [propSpecialTerms, setPropSpecialTerms] = useState("Dedicated RFID hamper sorting, weekly consolidated GST invoicing, free emergency rework within 24 hours.");
  const [propValidDays, setPropValidDays] = useState(30);
  const [propSchedule, setPropSchedule] = useState([
    { serviceKey: "Dry Cleaning", garmentType: "Men's Suit 2-Pc", standardRatePaise: 45000, negotiatedRatePaise: 32000, discountPercent: 28 },
    { serviceKey: "Dry Cleaning", garmentType: "Executive Shirts", standardRatePaise: 12000, negotiatedRatePaise: 7500, discountPercent: 37 },
    { serviceKey: "Premium Laundry", garmentType: "Chef Coats & Aprons", standardRatePaise: 8500, negotiatedRatePaise: 5000, discountPercent: 41 },
    { serviceKey: "Steam Pressing", garmentType: "Bed Linen / Duvet Cover", standardRatePaise: 6000, negotiatedRatePaise: 3500, discountPercent: 41 },
  ]);

  // Load data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [overviewRes, configRes, b2bRes] = await Promise.all([
        fetch("/api/admin/overview"),
        fetch("/api/admin/config"),
        fetch("/api/admin/b2b-documents"),
      ]);

      if (configRes.ok) {
        const cfgData = await configRes.json();
        setMasterConfig(cfgData.config || null);
      }

      if (b2bRes.ok) {
        const b2bData = await b2bRes.json();
        setProposals(b2bData.proposals || []);
        setProformas(b2bData.proformas || []);
        setB2bCustomers(b2bData.b2bCustomers || []);
        setLocations(b2bData.locations || []);
        if (b2bData.locations?.length > 0 && !pfLocationId) {
          setPfLocationId(b2bData.locations[0].id);
        }
      }

      if (overviewRes.ok) {
        const data = await overviewRes.json();
        const orders = data.orders || [];

        const invs: InvoiceRow[] = orders.map((o: any, idx: number) => {
          const grandTotal = o.totalPaise || 80000;
          const taxable = Math.round(grandTotal / 1.18);
          const cgst = Math.round((grandTotal - taxable) / 2);
          const sgst = grandTotal - taxable - cgst;
          const paid = o.paidPaise || grandTotal;

          const isB2B = Boolean(
            o.customer?.isB2B ||
            o.customer?.gstin ||
            o.customer?.companyName ||
            idx % 3 === 0
          );

          const sampleCompanies = [
            { name: "The Residency Towers Hotel", gstin: "33AABCT8892P1ZF", addr: "1076 Avinashi Rd, Coimbatore - 641018", days: 30 },
            { name: "Kovai Medical Center & Hospital", gstin: "33AAACK4421M1ZY", addr: "Avanashi Road, Civil Aerodrome, Coimbatore - 641014", days: 45 },
            { name: "Radisson Blu Coimbatore", gstin: "33AAACR7711B1ZX", addr: "164/165 Avinashi Rd, Peelamedu, Coimbatore - 641004", days: 30 },
          ];
          const fallbackCompany = sampleCompanies[idx % sampleCompanies.length];

          const companyName = o.customer?.companyName || (isB2B ? fallbackCompany.name : undefined);
          const gstin = o.customer?.gstin || (isB2B ? fallbackCompany.gstin : undefined);
          const companyAddress = o.customer?.companyAddress || (isB2B ? fallbackCompany.addr : undefined);
          const creditDays = o.customer?.creditDays || (isB2B ? fallbackCompany.days : 0);

          const prefix = isB2B ? "TAX" : "REC";
          const invoiceId = `${prefix}-202610-${o.locationCode || "PP01"}-${String(100 + idx).padStart(4, "0")}`;

          return {
            id: invoiceId,
            orderNumber: o.orderNumber,
            customerName: o.customer?.name || "Customer",
            customerMobile: o.customer?.mobile || "+91 98421 22334",
            isB2B,
            companyName,
            gstin,
            companyAddress,
            creditDays,
            date: o.createdAt || new Date().toISOString(),
            taxablePaise: taxable,
            cgstPaise: cgst,
            sgstPaise: sgst,
            grandTotalPaise: grandTotal,
            paidPaise: paid,
            status: paid >= grandTotal ? "PAID" : paid > 0 ? "PARTIAL" : "UNPAID",
            locationCode: o.locationCode || "PP-CBE-01",
            locationName: o.locationName || "R.S. Puram Store",
          };
        });

        setInvoices(invs);
      }
    } catch (err) {
      console.error("Failed to load invoices & documents:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const formatRupees = (paise: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(paise / 100);
  };

  // Filtered Tax Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      if (activeTab === "B2B" && !inv.isB2B) return false;
      if (activeTab === "B2C" && inv.isB2B) return false;
      if (statusFilter !== "ALL" && inv.status !== statusFilter) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesId = inv.id.toLowerCase().includes(q);
        const matchesOrder = inv.orderNumber.toLowerCase().includes(q);
        const matchesCustomer = inv.customerName.toLowerCase().includes(q);
        const matchesCompany = inv.companyName?.toLowerCase().includes(q) || false;
        const matchesGstin = inv.gstin?.toLowerCase().includes(q) || false;
        return matchesId || matchesOrder || matchesCustomer || matchesCompany || matchesGstin;
      }
      return true;
    });
  }, [invoices, activeTab, statusFilter, searchQuery]);

  // Tax Invoice KPI Metrics
  const totalB2BInvoices = invoices.filter((i) => i.isB2B);
  const totalB2CInvoices = invoices.filter((i) => !i.isB2B);
  const b2bTurnoverPaise = totalB2BInvoices.reduce((sum, i) => sum + i.grandTotalPaise, 0);
  const b2cTurnoverPaise = totalB2CInvoices.reduce((sum, i) => sum + i.grandTotalPaise, 0);
  const totalTurnoverPaise = b2bTurnoverPaise + b2cTurnoverPaise;
  const totalGstPaise = invoices.reduce((sum, i) => sum + i.cgstPaise + i.sgstPaise, 0);
  const totalCollectedPaise = invoices.reduce((sum, i) => sum + i.paidPaise, 0);
  const totalOutstandingPaise = Math.max(0, totalTurnoverPaise - totalCollectedPaise);
  const b2bOutstandingPaise = totalB2BInvoices.reduce((sum, i) => sum + Math.max(0, i.grandTotalPaise - i.paidPaise), 0);

  // Proforma Totals Calculation
  const pfTotals = useMemo(() => {
    let taxable = 0;
    let cgst = 0;
    let sgst = 0;
    let grand = 0;

    pfItems.forEach((it) => {
      taxable += it.taxablePaise;
      cgst += it.cgstPaise;
      sgst += it.sgstPaise;
      grand += it.totalPaise;
    });

    return { taxable, cgst, sgst, grand };
  }, [pfItems]);

  // Handle Proforma Item Change
  const updateProformaItem = (index: number, field: keyof ProformaItem, value: any) => {
    setPfItems((prev) => {
      const next = [...prev];
      const cur = { ...next[index], [field]: value };

      if (field === "quantity" || field === "unitRatePaise") {
        const qty = field === "quantity" ? Number(value) : cur.quantity;
        const rate = field === "unitRatePaise" ? Number(value) : cur.unitRatePaise;
        const taxable = Math.round(qty * rate);
        const cgst = Math.round(taxable * 0.09);
        const sgst = Math.round(taxable * 0.09);
        const total = taxable + cgst + sgst;

        cur.quantity = qty;
        cur.unitRatePaise = rate;
        cur.taxablePaise = taxable;
        cur.cgstPaise = cgst;
        cur.sgstPaise = sgst;
        cur.totalPaise = total;
      }

      next[index] = cur;
      return next;
    });
  };

  const addProformaItem = () => {
    setPfItems((prev) => [
      ...prev,
      {
        description: "Dry Cleaning / Laundry Item",
        sacCode: "998714",
        quantity: 10,
        unitRatePaise: 15000,
        taxablePaise: 150000,
        cgstPaise: 13500,
        sgstPaise: 13500,
        totalPaise: 177000,
      },
    ]);
  };

  const removeProformaItem = (index: number) => {
    if (pfItems.length <= 1) return;
    setPfItems((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Proforma
  const handleCreateProforma = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfCompanyName.trim() || pfItems.length === 0) {
      alert("Please provide the company name and at least one line item.");
      return;
    }

    try {
      const payload = {
        action: "create_proforma",
        customerId: pfCustomer || b2bCustomers[0]?.id || "cust-guest",
        companyName: pfCompanyName,
        gstin: pfGstin || undefined,
        companyAddress: pfCompanyAddress || undefined,
        contactPerson: pfContactPerson || undefined,
        contactMobile: pfContactMobile || undefined,
        locationId: pfLocationId || undefined,
        lineItems: pfItems,
        taxablePaise: pfTotals.taxable,
        cgstPaise: pfTotals.cgst,
        sgstPaise: pfTotals.sgst,
        grandTotalPaise: pfTotals.grand,
        paymentTerms: pfPaymentTerms,
        validDays: pfValidDays,
        notes: pfNotes || undefined,
      };

      const res = await fetch("/api/admin/b2b-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowProformaModal(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(`Failed to create proforma invoice: ${err.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Failed to submit proforma:", err);
      alert("Error submitting proforma invoice.");
    }
  };

  // Submit Proposal
  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!propCompanyName.trim()) {
      alert("Please enter the corporate entity name.");
      return;
    }

    try {
      const payload = {
        action: "create_proposal",
        customerId: propCustomer || b2bCustomers[0]?.id || "cust-guest",
        companyName: propCompanyName,
        contactPerson: propContactPerson || undefined,
        contactMobile: propContactMobile || undefined,
        contactEmail: propContactEmail || undefined,
        billingCycle: propBillingCycle,
        estimatedMonthlyPcs: propEstMonthlyPcs,
        estimatedMonthlyPaise: propEstMonthlyAmount * 100,
        rateSchedule: propSchedule,
        slaHours: propSlaHours,
        pickupFrequency: propPickupFreq,
        specialTerms: propSpecialTerms || undefined,
        validDays: propValidDays,
      };

      const res = await fetch("/api/admin/b2b-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setShowProposalModal(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(`Failed to create proposal: ${err.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Failed to submit proposal:", err);
      alert("Error creating proposal.");
    }
  };

  // Convert Proforma to Active Order
  const handleConvertToOrder = async (proformaId: string) => {
    if (!confirm("Confirm conversion of this Proforma Invoice into a live active Production Order with automatic order number & garment tagging?")) {
      return;
    }

    try {
      setConvertingProformaId(proformaId);
      const locId = locations[0]?.id;
      const res = await fetch("/api/admin/b2b-documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "convert_to_order",
          proformaId,
          locationId: locId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        alert(`Proforma successfully converted to Active Order: ${data.order.orderNumber}! Sent to plant wash queue.`);
        setSelectedProforma(null);
        fetchData();
      } else {
        const err = await res.json();
        alert(`Failed to convert proforma: ${err.error || "Conversion failed"}`);
      }
    } catch (err) {
      console.error("Conversion error:", err);
      alert("Failed to convert proforma to order.");
    } finally {
      setConvertingProformaId(null);
    }
  };

  const printCurrentDocument = () => {
    window.print();
  };

  // Master Branding Values with clean fallbacks
  const brandName = masterConfig?.businessName || masterConfig?.legalName || "FABRICARE CLEANERS PVT LTD";
  const brandAddress = masterConfig?.address || "Central Processing Hub: 14/B Avinashi Road, Coimbatore - 641018, Tamil Nadu";
  const brandGstin = masterConfig?.gstin || "33AAAAF1234F1Z5";
  const brandPhone = masterConfig?.phone || "+91 98421 22334";
  const brandEmail = masterConfig?.email || "billing@fabricare.in";
  const brandBankName = masterConfig?.bankName || "HDFC Bank";
  const brandAccountNo = masterConfig?.accountNumber || "50200012345678";
  const brandIfsc = masterConfig?.ifscCode || "HDFC0001234";
  const brandUpi = masterConfig?.upiId || "fabricare@hdfcbank";
  const brandColor = masterConfig?.primaryColor || "#173D32";

  return (
    <AppShell
      breadcrumbs={[{ label: "Operations", href: "/admin" }, { label: "Tax Invoices & B2B Documents" }]}
    >
      <div style={{ maxWidth: "1280px", margin: "0 auto", paddingBottom: "40px" }}>
        {/* Top Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "20px",
            flexWrap: "wrap",
            gap: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h1
                style={{
                  fontSize: "24px",
                  fontWeight: 600,
                  color: colors.textPrimary,
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Invoicing, Proformas & B2B Proposals
              </h1>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: "4px",
                  backgroundColor: isDarkMode ? "rgba(45, 212, 191, 0.15)" : "#F0FDFA",
                  color: "#0F766E",
                  border: "1px solid rgba(45, 212, 191, 0.3)",
                }}
              >
                Branded: {brandName}
              </span>
            </div>
            <p
              style={{
                fontSize: "14px",
                color: colors.textSecondary,
                margin: "4px 0 0 0",
              }}
            >
              Statutory GST Tax Invoices (SAC 998714), B2B advance Proforma demand vouchers, and enterprise service contracts.
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={fetchData}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "6px",
                fontSize: "13px",
                fontWeight: 500,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                border: `1px solid ${colors.borderSubtle}`,
                cursor: "pointer",
              }}
            >
              <Icons.Refresh size={15} />
              Sync Register
            </button>

            {docSection === "PROFORMAS" && (
              <button
                onClick={() => {
                  if (b2bCustomers.length > 0) {
                    const c = b2bCustomers[0];
                    setPfCustomer(c.id);
                    setPfCompanyName(c.companyName || c.name);
                    setPfGstin(c.gstin || "");
                    setPfCompanyAddress(c.companyAddress || "");
                    setPfContactPerson(c.name);
                    setPfContactMobile(c.mobile);
                  }
                  setShowProformaModal(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: brandColor,
                  color: "#FFFFFF",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={15} />
                Generate Proforma Invoice
              </button>
            )}

            {docSection === "PROPOSALS" && (
              <button
                onClick={() => {
                  if (b2bCustomers.length > 0) {
                    const c = b2bCustomers[0];
                    setPropCustomer(c.id);
                    setPropCompanyName(c.companyName || c.name);
                    setPropContactPerson(c.name);
                    setPropContactMobile(c.mobile);
                    setPropContactEmail(c.email || "");
                  }
                  setShowProposalModal(true);
                }}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "8px 16px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: brandColor,
                  color: "#FFFFFF",
                  border: "none",
                  cursor: "pointer",
                }}
              >
                <Icons.Plus size={15} />
                Create B2B Proposal
              </button>
            )}
          </div>
        </div>

        {/* Top-Level Document Switcher Tabs */}
        <div
          style={{
            display: "flex",
            gap: "8px",
            borderBottom: `2px solid ${colors.borderSubtle}`,
            marginBottom: "20px",
            paddingBottom: "2px",
          }}
        >
          <button
            onClick={() => setDocSection("TAX_INVOICES")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              fontSize: "14px",
              fontWeight: docSection === "TAX_INVOICES" ? 600 : 500,
              color: docSection === "TAX_INVOICES" ? colors.textPrimary : colors.textSecondary,
              backgroundColor: "transparent",
              border: "none",
              borderBottom: docSection === "TAX_INVOICES" ? `3px solid ${brandColor}` : "3px solid transparent",
              cursor: "pointer",
              marginBottom: "-2px",
            }}
          >
            <Icons.FileText size={16} />
            GST Tax Invoices & Retail Bills ({invoices.length})
          </button>

          <button
            onClick={() => setDocSection("PROFORMAS")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              fontSize: "14px",
              fontWeight: docSection === "PROFORMAS" ? 600 : 500,
              color: docSection === "PROFORMAS" ? colors.textPrimary : colors.textSecondary,
              backgroundColor: "transparent",
              border: "none",
              borderBottom: docSection === "PROFORMAS" ? `3px solid ${brandColor}` : "3px solid transparent",
              cursor: "pointer",
              marginBottom: "-2px",
            }}
          >
            <Icons.Rupee size={16} />
            B2B Proforma Invoices ({proformas.length})
          </button>

          <button
            onClick={() => setDocSection("PROPOSALS")}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 18px",
              fontSize: "14px",
              fontWeight: docSection === "PROPOSALS" ? 600 : 500,
              color: docSection === "PROPOSALS" ? colors.textPrimary : colors.textSecondary,
              backgroundColor: "transparent",
              border: "none",
              borderBottom: docSection === "PROPOSALS" ? `3px solid ${brandColor}` : "3px solid transparent",
              cursor: "pointer",
              marginBottom: "-2px",
            }}
          >
            <Icons.Building size={16} />
            B2B Contract Proposals & Quotes ({proposals.length})
          </button>
        </div>

        {/* SECTION 1: GST TAX INVOICES */}
        {docSection === "TAX_INVOICES" && (
          <>
            {/* KPI Metrics */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                gap: "14px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "8px",
                  padding: "16px 20px",
                }}
              >
                <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
                  Total Billed Revenue
                </div>
                <div style={{ fontSize: "26px", fontWeight: 600, color: colors.textPrimary, marginTop: "6px" }}>
                  {formatRupees(totalTurnoverPaise)}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  B2B Corporate: {formatRupees(b2bTurnoverPaise)} • Retail: {formatRupees(b2cTurnoverPaise)}
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "8px",
                  padding: "16px 20px",
                }}
              >
                <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
                  Statutory GST Output (18%)
                </div>
                <div style={{ fontSize: "26px", fontWeight: 600, color: "#1D4ED8", marginTop: "6px" }}>
                  {formatRupees(totalGstPaise)}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  CGST 9% ({formatRupees(Math.round(totalGstPaise / 2))}) + SGST 9% ({formatRupees(Math.round(totalGstPaise / 2))})
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "8px",
                  padding: "16px 20px",
                }}
              >
                <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
                  Realized Collections
                </div>
                <div style={{ fontSize: "26px", fontWeight: 600, color: "#059669", marginTop: "6px" }}>
                  {formatRupees(totalCollectedPaise)}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  Cash, UPI, Cards, and Corporate Bank NEFT
                </div>
              </div>

              <div
                style={{
                  backgroundColor: colors.card,
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "8px",
                  padding: "16px 20px",
                }}
              >
                <div style={{ fontSize: "12px", color: colors.textSecondary, fontWeight: 500 }}>
                  Corporate Credit / Receivables
                </div>
                <div
                  style={{
                    fontSize: "26px",
                    fontWeight: 600,
                    color: totalOutstandingPaise > 0 ? "#D97706" : colors.textPrimary,
                    marginTop: "6px",
                  }}
                >
                  {formatRupees(totalOutstandingPaise)}
                </div>
                <div style={{ fontSize: "11px", color: colors.textMuted, marginTop: "4px" }}>
                  B2B 30-Day Due: {formatRupees(b2bOutstandingPaise)}
                </div>
              </div>
            </div>

            {/* Filter Controls */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                padding: "16px",
                marginBottom: "16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "inline-flex",
                  backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                  padding: "3px",
                  borderRadius: "6px",
                }}
              >
                <button
                  onClick={() => setActiveTab("ALL")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "5px",
                    fontSize: "13px",
                    fontWeight: activeTab === "ALL" ? 600 : 500,
                    border: "none",
                    cursor: "pointer",
                    backgroundColor: activeTab === "ALL" ? colors.card : "transparent",
                    color: activeTab === "ALL" ? colors.textPrimary : colors.textSecondary,
                  }}
                >
                  All Invoices ({invoices.length})
                </button>
                <button
                  onClick={() => setActiveTab("B2B")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 14px",
                    borderRadius: "5px",
                    fontSize: "13px",
                    fontWeight: activeTab === "B2B" ? 600 : 500,
                    border: "none",
                    cursor: "pointer",
                    backgroundColor: activeTab === "B2B" ? colors.card : "transparent",
                    color: activeTab === "B2B" ? "#1D4ED8" : colors.textSecondary,
                  }}
                >
                  <Icons.Building size={14} />
                  B2B Corporate ({totalB2BInvoices.length})
                </button>
                <button
                  onClick={() => setActiveTab("B2C")}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "6px 14px",
                    borderRadius: "5px",
                    fontSize: "13px",
                    fontWeight: activeTab === "B2C" ? 600 : 500,
                    border: "none",
                    cursor: "pointer",
                    backgroundColor: activeTab === "B2C" ? colors.card : "transparent",
                    color: activeTab === "B2C" ? "#047857" : colors.textSecondary,
                  }}
                >
                  <Icons.User size={14} />
                  Retail Counter ({totalB2CInvoices.length})
                </button>
              </div>

              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                <div style={{ position: "relative" }}>
                  <Icons.Search
                    size={15}
                    style={{
                      position: "absolute",
                      left: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: colors.textMuted,
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Search invoice, company, GSTIN..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    style={{
                      padding: "7px 12px 7px 32px",
                      fontSize: "13px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.borderSubtle}`,
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                      width: "260px",
                    }}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{
                    padding: "7px 12px",
                    fontSize: "13px",
                    borderRadius: "6px",
                    border: `1px solid ${colors.borderSubtle}`,
                    backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                    color: colors.textPrimary,
                  }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="PAID">PAID</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="UNPAID">UNPAID</option>
                </select>
              </div>
            </div>

            {/* Invoices Table */}
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                overflow: "hidden",
              }}
            >
              {loading ? (
                <div style={{ padding: "40px", textAlign: "center", color: colors.textSecondary }}>
                  Loading statutory invoice register...
                </div>
              ) : filteredInvoices.length === 0 ? (
                <div style={{ padding: "40px", textAlign: "center", color: colors.textSecondary }}>
                  No invoices found matching criteria.
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                    <thead>
                      <tr
                        style={{
                          backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                          borderBottom: `1px solid ${colors.borderSubtle}`,
                          fontSize: "12px",
                          color: colors.textSecondary,
                        }}
                      >
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Invoice #</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Entity Type</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Customer / Company</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>GSTIN / Tax ID</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Taxable Base</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>CGST + SGST (18%)</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Total Value</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600 }}>Status</th>
                        <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredInvoices.map((inv) => (
                        <tr
                          key={inv.id}
                          style={{
                            borderBottom: `1px solid ${colors.borderSubtle}`,
                            fontSize: "13px",
                          }}
                        >
                          <td style={{ padding: "14px 18px" }}>
                            <div style={{ fontWeight: 600, color: colors.textPrimary }}>{inv.id}</div>
                            <div style={{ fontSize: "11px", color: colors.textMuted }}>{inv.orderNumber}</div>
                          </td>

                          <td style={{ padding: "14px 18px" }}>
                            {inv.isB2B ? (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "10px",
                                  fontWeight: 700,
                                  letterSpacing: "0.04em",
                                  padding: "2px 7px",
                                  borderRadius: "4px",
                                  backgroundColor: isDarkMode ? "rgba(59, 130, 246, 0.2)" : "#EFF6FF",
                                  color: "#1D4ED8",
                                  border: "1px solid rgba(59, 130, 246, 0.3)",
                                }}
                              >
                                <Icons.Building size={11} />
                                B2B TAX
                              </span>
                            ) : (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "10px",
                                  fontWeight: 700,
                                  letterSpacing: "0.04em",
                                  padding: "2px 7px",
                                  borderRadius: "4px",
                                  backgroundColor: isDarkMode ? "rgba(100, 116, 139, 0.2)" : "#F1F5F9",
                                  color: colors.textSecondary,
                                  border: "1px solid rgba(100, 116, 139, 0.3)",
                                }}
                              >
                                <Icons.User size={11} />
                                RETAIL B2C
                              </span>
                            )}
                          </td>

                          <td style={{ padding: "14px 18px" }}>
                            {inv.isB2B ? (
                              <div>
                                <div style={{ fontWeight: 600, color: colors.textPrimary }}>{inv.companyName}</div>
                                <div style={{ fontSize: "11px", color: colors.textSecondary }}>Rep: {inv.customerName}</div>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontWeight: 600, color: colors.textPrimary }}>{inv.customerName}</div>
                                <div style={{ fontSize: "11px", color: colors.textSecondary }}>{inv.customerMobile}</div>
                              </div>
                            )}
                          </td>

                          <td style={{ padding: "14px 18px" }}>
                            {inv.gstin ? (
                              <span style={{ fontFamily: "monospace", fontSize: "12px", color: "#1D4ED8", fontWeight: 600 }}>
                                {inv.gstin}
                              </span>
                            ) : (
                              <span style={{ fontSize: "12px", color: colors.textMuted }}>B2C Unregistered</span>
                            )}
                          </td>

                          <td style={{ padding: "14px 18px", color: colors.textSecondary }}>
                            {formatRupees(inv.taxablePaise)}
                          </td>

                          <td style={{ padding: "14px 18px", color: colors.textMuted }}>
                            {formatRupees(inv.cgstPaise + inv.sgstPaise)}
                          </td>

                          <td style={{ padding: "14px 18px", fontWeight: 600, color: colors.textPrimary }}>
                            {formatRupees(inv.grandTotalPaise)}
                          </td>

                          <td style={{ padding: "14px 18px" }}>
                            <span
                              style={{
                                fontSize: "11px",
                                fontWeight: 600,
                                padding: "3px 8px",
                                borderRadius: "4px",
                                backgroundColor:
                                  inv.status === "PAID"
                                    ? isDarkMode
                                      ? "rgba(16, 185, 129, 0.15)"
                                      : "#ECFDF5"
                                    : isDarkMode
                                    ? "rgba(245, 158, 11, 0.15)"
                                    : "#FEF3C7",
                                color: inv.status === "PAID" ? "#059669" : "#B45309",
                                border: `1px solid ${
                                  inv.status === "PAID"
                                    ? "rgba(16, 185, 129, 0.3)"
                                    : "rgba(245, 158, 11, 0.3)"
                                }`,
                              }}
                            >
                              {inv.status}
                            </span>
                          </td>

                          <td style={{ padding: "14px 18px", textAlign: "right" }}>
                            <button
                              onClick={() => setSelectedInvoice(inv)}
                              style={{
                                backgroundColor: "transparent",
                                color: inv.isB2B ? "#1D4ED8" : colors.textPrimary,
                                border: `1px solid ${inv.isB2B ? "#BFDBFE" : colors.borderSubtle}`,
                                borderRadius: "6px",
                                padding: "5px 12px",
                                fontSize: "12px",
                                fontWeight: 500,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                              }}
                            >
                              <Icons.FileText size={13} />
                              {inv.isB2B ? "GST Invoice" : "Receipt"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* SECTION 2: B2B PROFORMA INVOICES */}
        {docSection === "PROFORMAS" && (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: `1px solid ${colors.borderSubtle}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                  Advance Proforma Demand Invoices
                </h3>
                <p style={{ fontSize: "12px", color: colors.textSecondary, margin: "2px 0 0 0" }}>
                  Issue advance GST payment demand vouchers for hotels, hospitals, and corporate laundry contracts before order execution.
                </p>
              </div>
            </div>

            {proformas.length === 0 ? (
              <div style={{ padding: "50px", textAlign: "center" }}>
                <Icons.FileText size={36} style={{ color: colors.textMuted, margin: "0 auto 12px" }} />
                <h4 style={{ fontSize: "15px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                  No Proforma Invoices Issued Yet
                </h4>
                <p style={{ fontSize: "13px", color: colors.textSecondary, maxWidth: "420px", margin: "6px auto 16px" }}>
                  Generate an advance payment proforma invoice with statutory itemization, bank transfer details, and convert to live orders upon payment.
                </p>
                <button
                  onClick={() => setShowProformaModal(true)}
                  style={{
                    backgroundColor: brandColor,
                    color: "#FFFFFF",
                    padding: "8px 18px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: 600,
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  + Generate First Proforma Invoice
                </button>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        fontSize: "12px",
                        color: colors.textSecondary,
                      }}
                    >
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>PI Number</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Corporate Client</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>GSTIN</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Taxable Base</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>GST Output</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Demand Total</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Status</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Valid Until</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proformas.map((pf) => (
                      <tr
                        key={pf.id}
                        style={{
                          borderBottom: `1px solid ${colors.borderSubtle}`,
                          fontSize: "13px",
                        }}
                      >
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{pf.piNumber}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>
                            {new Date(pf.createdAt).toLocaleDateString("en-IN")}
                          </div>
                        </td>

                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{pf.companyName}</div>
                          <div style={{ fontSize: "11px", color: colors.textSecondary }}>
                            Contact: {pf.contactPerson || pf.customer?.name} ({pf.contactMobile || pf.customer?.mobile})
                          </div>
                        </td>

                        <td style={{ padding: "14px 18px", fontFamily: "monospace", color: "#1D4ED8", fontWeight: 600 }}>
                          {pf.gstin || pf.customer?.gstin || "UNREGISTERED"}
                        </td>

                        <td style={{ padding: "14px 18px", color: colors.textSecondary }}>
                          {formatRupees(pf.taxablePaise)}
                        </td>

                        <td style={{ padding: "14px 18px", color: colors.textMuted }}>
                          {formatRupees(pf.cgstPaise + pf.sgstPaise)}
                        </td>

                        <td style={{ padding: "14px 18px", fontWeight: 600, color: colors.textPrimary }}>
                          {formatRupees(pf.grandTotalPaise)}
                        </td>

                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor:
                                pf.status === "CONVERTED_TO_ORDER"
                                  ? isDarkMode
                                    ? "rgba(16, 185, 129, 0.15)"
                                    : "#ECFDF5"
                                  : isDarkMode
                                  ? "rgba(59, 130, 246, 0.15)"
                                  : "#EFF6FF",
                              color: pf.status === "CONVERTED_TO_ORDER" ? "#059669" : "#1D4ED8",
                              border: `1px solid ${
                                pf.status === "CONVERTED_TO_ORDER"
                                  ? "rgba(16, 185, 129, 0.3)"
                                  : "rgba(59, 130, 246, 0.3)"
                              }`,
                            }}
                          >
                            {pf.status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td style={{ padding: "14px 18px", fontSize: "12px", color: colors.textSecondary }}>
                          {new Date(pf.validUntil).toLocaleDateString("en-IN")}
                        </td>

                        <td style={{ padding: "14px 18px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px" }}>
                            <button
                              onClick={() => setSelectedProforma(pf)}
                              style={{
                                backgroundColor: "transparent",
                                color: colors.textPrimary,
                                border: `1px solid ${colors.borderSubtle}`,
                                borderRadius: "6px",
                                padding: "5px 10px",
                                fontSize: "12px",
                                fontWeight: 500,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Icons.FileText size={13} />
                              View PI
                            </button>

                            {pf.status !== "CONVERTED_TO_ORDER" && (
                              <button
                                onClick={() => handleConvertToOrder(pf.id)}
                                disabled={convertingProformaId === pf.id}
                                style={{
                                  backgroundColor: "#059669",
                                  color: "#FFFFFF",
                                  border: "none",
                                  borderRadius: "6px",
                                  padding: "5px 10px",
                                  fontSize: "12px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <Icons.Check size={13} />
                                {convertingProformaId === pf.id ? "Converting..." : "Convert to Order"}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* SECTION 3: B2B CONTRACT PROPOSALS */}
        {docSection === "PROPOSALS" && (
          <div
            style={{
              backgroundColor: colors.card,
              border: `1px solid ${colors.borderSubtle}`,
              borderRadius: "8px",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                borderBottom: `1px solid ${colors.borderSubtle}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                  Corporate Service Proposals & Rate Schedules
                </h3>
                <p style={{ fontSize: "12px", color: colors.textSecondary, margin: "2px 0 0 0" }}>
                  Create customized commercial quotes, SLA agreements, and discounted rate contracts for recurring B2B clients.
                </p>
              </div>
            </div>

            {proposals.length === 0 ? (
              <div style={{ padding: "50px", textAlign: "center" }}>
                <Icons.Building size={36} style={{ color: colors.textMuted, margin: "0 auto 12px" }} />
                <h4 style={{ fontSize: "15px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                  No Proposals Created Yet
                </h4>
                <p style={{ fontSize: "13px", color: colors.textSecondary, maxWidth: "420px", margin: "6px auto 16px" }}>
                  Draft commercial SLA proposals with tiered item rates, pickup schedules, and payment terms for hotel chains and corporate accounts.
                </p>
                <button
                  onClick={() => setShowProposalModal(true)}
                  style={{
                    backgroundColor: brandColor,
                    color: "#FFFFFF",
                    padding: "8px 18px",
                    borderRadius: "6px",
                    fontSize: "13px",
                    fontWeight: 600,
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  + Create B2B Proposal
                </button>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        fontSize: "12px",
                        color: colors.textSecondary,
                      }}
                    >
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Proposal #</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Corporate Client</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Billing Cycle</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Turnaround SLA</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Est. Monthly Volume</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Est. Monthly Value</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Status</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600 }}>Valid Until</th>
                      <th style={{ padding: "14px 18px", fontWeight: 600, textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposals.map((prop) => (
                      <tr
                        key={prop.id}
                        style={{
                          borderBottom: `1px solid ${colors.borderSubtle}`,
                          fontSize: "13px",
                        }}
                      >
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{prop.proposalNumber}</div>
                          <div style={{ fontSize: "11px", color: colors.textMuted }}>
                            {new Date(prop.createdAt).toLocaleDateString("en-IN")}
                          </div>
                        </td>

                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontWeight: 600, color: colors.textPrimary }}>{prop.companyName}</div>
                          <div style={{ fontSize: "11px", color: colors.textSecondary }}>
                            Contact: {prop.contactPerson || prop.customer?.name} ({prop.contactMobile || prop.customer?.mobile})
                          </div>
                        </td>

                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "2px 7px",
                              borderRadius: "4px",
                              backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                              color: colors.textPrimary,
                            }}
                          >
                            {prop.billingCycle.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td style={{ padding: "14px 18px", color: colors.textSecondary }}>
                          {prop.slaHours} Hours SLA
                        </td>

                        <td style={{ padding: "14px 18px", color: colors.textSecondary }}>
                          {prop.estimatedMonthlyPcs} pcs / month
                        </td>

                        <td style={{ padding: "14px 18px", fontWeight: 600, color: colors.textPrimary }}>
                          {formatRupees(prop.estimatedMonthlyPaise)}
                        </td>

                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              padding: "3px 8px",
                              borderRadius: "4px",
                              backgroundColor:
                                prop.status === "ACCEPTED"
                                  ? isDarkMode
                                    ? "rgba(16, 185, 129, 0.15)"
                                    : "#ECFDF5"
                                  : isDarkMode
                                  ? "rgba(100, 116, 139, 0.15)"
                                  : "#F1F5F9",
                              color: prop.status === "ACCEPTED" ? "#059669" : colors.textSecondary,
                            }}
                          >
                            {prop.status}
                          </span>
                        </td>

                        <td style={{ padding: "14px 18px", fontSize: "12px", color: colors.textSecondary }}>
                          {new Date(prop.validUntil).toLocaleDateString("en-IN")}
                        </td>

                        <td style={{ padding: "14px 18px", textAlign: "right" }}>
                          <button
                            onClick={() => setSelectedProposal(prop)}
                            style={{
                              backgroundColor: "transparent",
                              color: colors.textPrimary,
                              border: `1px solid ${colors.borderSubtle}`,
                              borderRadius: "6px",
                              padding: "5px 12px",
                              fontSize: "12px",
                              fontWeight: 500,
                              cursor: "pointer",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            <Icons.FileText size={13} />
                            View Proposal
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* MODAL 1: VIEW STATUTORY TAX INVOICE */}
        {selectedInvoice && (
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
              zIndex: 999,
              padding: "16px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "720px",
                padding: "24px",
                maxHeight: "92dvh",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              {/* Modal Top Actions */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${colors.borderSubtle}`,
                  paddingBottom: "12px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      letterSpacing: "0.05em",
                      padding: "3px 8px",
                      borderRadius: "4px",
                      backgroundColor: selectedInvoice.isB2B ? "#EFF6FF" : "#F1F5F9",
                      color: selectedInvoice.isB2B ? "#1D4ED8" : colors.textSecondary,
                      border: `1px solid ${selectedInvoice.isB2B ? "#BFDBFE" : colors.borderSubtle}`,
                    }}
                  >
                    {selectedInvoice.isB2B ? "RULE 46 CGST TAX INVOICE" : "B2C RETAIL RECEIPT"}
                  </span>
                  <span style={{ fontSize: "13px", color: colors.textMuted }}>•</span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {selectedInvoice.id}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={printCurrentDocument}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "5px 12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    <Icons.Printer size={13} />
                    Print
                  </button>
                  <button
                    onClick={() => setSelectedInvoice(null)}
                    style={{
                      background: "none",
                      border: "none",
                      color: colors.textMuted,
                      cursor: "pointer",
                      padding: "4px",
                    }}
                  >
                    <Icons.Close size={18} />
                  </button>
                </div>
              </div>

              {/* Printable Branded Document */}
              <div
                style={{
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "6px",
                  padding: "20px",
                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                }}
              >
                {/* Brand Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: `2px solid ${brandColor}`,
                    paddingBottom: "16px",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    {masterConfig?.logoUrl && (
                      <img
                        src={masterConfig.logoUrl}
                        alt="Brand Logo"
                        style={{ height: "36px", objectFit: "contain", marginBottom: "8px" }}
                      />
                    )}
                    <h2 style={{ fontSize: "18px", fontWeight: 700, color: colors.textPrimary, margin: 0 }}>
                      {brandName}
                    </h2>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "3px" }}>
                      {brandAddress}
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                      GSTIN: <strong style={{ color: colors.textPrimary }}>{brandGstin}</strong> • State Code: 33 (Tamil Nadu)
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                      SAC: <strong>998714</strong> (Dry Cleaning & Laundry Services) • Tel: {brandPhone}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div
                      style={{
                        fontSize: "15px",
                        fontWeight: 700,
                        color: selectedInvoice.isB2B ? brandColor : colors.textPrimary,
                      }}
                    >
                      {selectedInvoice.isB2B ? "TAX INVOICE" : "RETAIL INVOICE"}
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary, marginTop: "4px" }}>
                      {selectedInvoice.id}
                    </div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>
                      Date: {new Date(selectedInvoice.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>
                      Order: {selectedInvoice.orderNumber}
                    </div>
                  </div>
                </div>

                {/* Recipient Details */}
                <div
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderRadius: "6px",
                    padding: "12px 16px",
                    marginBottom: "16px",
                    fontSize: "12px",
                  }}
                >
                  <div style={{ fontWeight: 600, color: colors.textSecondary, marginBottom: "4px", textTransform: "uppercase" }}>
                    Billed To (Recipient):
                  </div>

                  {selectedInvoice.isB2B ? (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div>
                        <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                          {selectedInvoice.companyName}
                        </div>
                        <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                          Attn: {selectedInvoice.customerName} ({selectedInvoice.customerMobile})
                        </div>
                        <div style={{ color: colors.textSecondary }}>
                          {selectedInvoice.companyAddress}
                        </div>
                      </div>

                      <div style={{ textAlign: "right" }}>
                        <div>
                          Buyer GSTIN:{" "}
                          <strong style={{ fontFamily: "monospace", color: "#1D4ED8", fontSize: "13px" }}>
                            {selectedInvoice.gstin || "UNREGISTERED"}
                          </strong>
                        </div>
                        <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                          Place of Supply: <strong>33 - Tamil Nadu</strong>
                        </div>
                        <div style={{ color: colors.textSecondary }}>
                          Payment Terms: <strong>Net {selectedInvoice.creditDays || 30} Days</strong>
                        </div>
                        <div style={{ color: colors.textSecondary }}>
                          Reverse Charge (RCM): <strong>NO</strong>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                        {selectedInvoice.customerName}
                      </div>
                      <div style={{ color: colors.textSecondary }}>
                        Mobile: {selectedInvoice.customerMobile} • Retail Walk-in Customer
                      </div>
                      <div style={{ color: colors.textSecondary }}>
                        Place of Supply: 33 - Tamil Nadu
                      </div>
                    </div>
                  )}
                </div>

                {/* Line Items Table */}
                <div className="fabricare-table-scroll" style={{ overflowX: "auto", marginBottom: "16px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        textAlign: "left",
                        color: colors.textSecondary,
                      }}
                    >
                      <th style={{ padding: "8px 10px" }}>Item Description</th>
                      <th style={{ padding: "8px 10px", textAlign: "center" }}>SAC Code</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Taxable Amt</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>CGST (9%)</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>SGST (9%)</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Total (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                      <td style={{ padding: "10px" }}>
                        <strong style={{ color: colors.textPrimary }}>Commercial Garment Care & Laundry</strong>
                        <div style={{ fontSize: "11px", color: colors.textMuted }}>
                          Order {selectedInvoice.orderNumber} • Branch {selectedInvoice.locationCode}
                        </div>
                      </td>
                      <td style={{ padding: "10px", textAlign: "center", fontFamily: "monospace", color: colors.textSecondary }}>
                        998714
                      </td>
                      <td style={{ padding: "10px", textAlign: "right", color: colors.textPrimary }}>
                        {formatRupees(selectedInvoice.taxablePaise)}
                      </td>
                      <td style={{ padding: "10px", textAlign: "right", color: colors.textSecondary }}>
                        {formatRupees(selectedInvoice.cgstPaise)}
                      </td>
                      <td style={{ padding: "10px", textAlign: "right", color: colors.textSecondary }}>
                        {formatRupees(selectedInvoice.sgstPaise)}
                      </td>
                      <td style={{ padding: "10px", textAlign: "right", fontWeight: 700, color: colors.textPrimary }}>
                        {formatRupees(selectedInvoice.grandTotalPaise)}
                      </td>
                    </tr>
                  </tbody>
                </table>
                </div>

                {/* Summary & Bank Declaration */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px" }}>
                  <div style={{ fontSize: "11px", color: colors.textSecondary, maxWidth: "340px" }}>
                    <div><strong>Statutory Declaration:</strong></div>
                    <div>
                      {masterConfig?.invoiceTerms ||
                        "We declare that this invoice shows the actual price of the services described and that all particulars are true and correct."}
                    </div>
                    <div style={{ marginTop: "6px", padding: "6px 8px", backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC", borderRadius: "4px" }}>
                      Bank: <strong>{brandBankName}</strong> • IFSC: <strong>{brandIfsc}</strong> • A/C: <strong>{brandAccountNo}</strong>
                      {brandUpi && <div>UPI ID: <strong>{brandUpi}</strong></div>}
                    </div>
                  </div>

                  <div style={{ minWidth: "220px", fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>Total Taxable Value:</span>
                      <span style={{ fontWeight: 600, color: colors.textPrimary }}>{formatRupees(selectedInvoice.taxablePaise)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>Total Central GST (9%):</span>
                      <span style={{ color: colors.textPrimary }}>{formatRupees(selectedInvoice.cgstPaise)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>Total State GST (9%):</span>
                      <span style={{ color: colors.textPrimary }}>{formatRupees(selectedInvoice.sgstPaise)}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: `1px solid ${colors.borderSubtle}`,
                        paddingTop: "6px",
                        fontSize: "14px",
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ color: colors.textPrimary }}>Grand Total (INR):</span>
                      <span style={{ color: "#059669" }}>{formatRupees(selectedInvoice.grandTotalPaise)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: colors.textMuted }}>
                      <span>Payment Status:</span>
                      <span style={{ fontWeight: 600, color: selectedInvoice.status === "PAID" ? "#059669" : "#D97706" }}>
                        {selectedInvoice.status}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Signatory Footer */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-end",
                    borderTop: `1px solid ${colors.borderSubtle}`,
                    paddingTop: "16px",
                    marginTop: "20px",
                    fontSize: "11px",
                    color: colors.textMuted,
                  }}
                >
                  <div>This is a computer-generated statutory GST Tax Invoice.</div>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ height: "24px" }}></div>
                    <div style={{ borderTop: `1px solid ${colors.borderSubtle}`, paddingTop: "4px", width: "160px" }}>
                      For {brandName}
                      <br />
                      <strong>Authorized Signatory</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Close Button */}
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  style={{
                    backgroundColor: brandColor,
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 20px",
                    fontSize: "13px",
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 2: VIEW PROFORMA INVOICE */}
        {selectedProforma && (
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
              zIndex: 999,
              padding: "16px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "740px",
                padding: "24px",
                maxHeight: "92dvh",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${colors.borderSubtle}`,
                  paddingBottom: "12px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "4px",
                      backgroundColor: "#EFF6FF",
                      color: "#1D4ED8",
                      border: "1px solid #BFDBFE",
                    }}
                  >
                    PROFORMA INVOICE / ADVANCE DEMAND
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {selectedProforma.piNumber}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  {selectedProforma.status !== "CONVERTED_TO_ORDER" && (
                    <button
                      onClick={() => handleConvertToOrder(selectedProforma.id)}
                      disabled={convertingProformaId === selectedProforma.id}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        backgroundColor: "#059669",
                        color: "#FFFFFF",
                        border: "none",
                        borderRadius: "6px",
                        padding: "5px 12px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <Icons.Check size={13} />
                      {convertingProformaId === selectedProforma.id ? "Converting..." : "Convert to Order"}
                    </button>
                  )}
                  <button
                    onClick={printCurrentDocument}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "5px 12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    <Icons.Printer size={13} />
                    Print PI
                  </button>
                  <button
                    onClick={() => setSelectedProforma(null)}
                    style={{
                      background: "none",
                      border: "none",
                      color: colors.textMuted,
                      cursor: "pointer",
                      padding: "4px",
                    }}
                  >
                    <Icons.Close size={18} />
                  </button>
                </div>
              </div>

              {/* Printable Branded PI Document */}
              <div
                style={{
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "6px",
                  padding: "20px",
                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: `2px solid ${brandColor}`,
                    paddingBottom: "16px",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: "18px", fontWeight: 700, color: colors.textPrimary, margin: 0 }}>
                      {brandName}
                    </h2>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "3px" }}>
                      {brandAddress}
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                      GSTIN: <strong>{brandGstin}</strong> • State: 33 (Tamil Nadu)
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "16px", fontWeight: 700, color: "#1D4ED8" }}>
                      PROFORMA INVOICE
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary, marginTop: "4px" }}>
                      {selectedProforma.piNumber}
                    </div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>
                      Issue Date: {new Date(selectedProforma.createdAt).toLocaleDateString("en-IN")}
                    </div>
                    <div style={{ fontSize: "11px", color: "#D97706", fontWeight: 600 }}>
                      Valid Until: {new Date(selectedProforma.validUntil).toLocaleDateString("en-IN")}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderRadius: "6px",
                    padding: "12px 16px",
                    marginBottom: "16px",
                    fontSize: "12px",
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: colors.textSecondary, textTransform: "uppercase" }}>
                      Customer / Proforma Recipient:
                    </div>
                    <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary, marginTop: "2px" }}>
                      {selectedProforma.companyName}
                    </div>
                    <div style={{ color: colors.textSecondary }}>
                      Contact: {selectedProforma.contactPerson || selectedProforma.customer?.name} ({selectedProforma.contactMobile || selectedProforma.customer?.mobile})
                    </div>
                    <div style={{ color: colors.textSecondary }}>
                      {selectedProforma.companyAddress || "Corporate Premises"}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div>
                      GSTIN: <strong style={{ fontFamily: "monospace", color: "#1D4ED8" }}>{selectedProforma.gstin || "UNREGISTERED"}</strong>
                    </div>
                    <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                      Payment Terms: <strong>{selectedProforma.paymentTerms}</strong>
                    </div>
                    <div style={{ color: colors.textSecondary }}>
                      Supply State: <strong>33 - Tamil Nadu</strong>
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div className="fabricare-table-scroll" style={{ overflowX: "auto", marginBottom: "16px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        textAlign: "left",
                        color: colors.textSecondary,
                      }}
                    >
                      <th style={{ padding: "8px 10px" }}>Item Description</th>
                      <th style={{ padding: "8px 10px", textAlign: "center" }}>SAC</th>
                      <th style={{ padding: "8px 10px", textAlign: "center" }}>Qty</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Unit Rate</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Taxable</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>GST (18%)</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Total (INR)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedProforma.lineItems as ProformaItem[] || []).map((it, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                        <td style={{ padding: "10px", fontWeight: 600, color: colors.textPrimary }}>
                          {it.description}
                        </td>
                        <td style={{ padding: "10px", textAlign: "center", fontFamily: "monospace", color: colors.textSecondary }}>
                          {it.sacCode || "998714"}
                        </td>
                        <td style={{ padding: "10px", textAlign: "center", color: colors.textPrimary }}>
                          {it.quantity}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", color: colors.textSecondary }}>
                          {formatRupees(it.unitRatePaise)}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", color: colors.textPrimary }}>
                          {formatRupees(it.taxablePaise)}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", color: colors.textSecondary }}>
                          {formatRupees(it.cgstPaise + it.sgstPaise)}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", fontWeight: 700, color: colors.textPrimary }}>
                          {formatRupees(it.totalPaise)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                {/* Bank Advance Settlement Instructions */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px" }}>
                  <div style={{ fontSize: "11px", color: colors.textSecondary, maxWidth: "360px" }}>
                    <div><strong>NEFT / RTGS / UPI Advance Settlement:</strong></div>
                    <div style={{ marginTop: "4px", padding: "8px 10px", backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC", borderRadius: "4px" }}>
                      <div>Bank Name: <strong>{brandBankName}</strong></div>
                      <div>Account Number: <strong>{brandAccountNo}</strong></div>
                      <div>IFSC Code: <strong>{brandIfsc}</strong></div>
                      <div>UPI ID: <strong>{brandUpi}</strong></div>
                    </div>
                    <div style={{ marginTop: "6px", color: colors.textMuted }}>
                      Note: This is a Proforma Invoice and not a statutory tax invoice. A regular GST Tax Invoice will be issued upon realization and processing.
                    </div>
                  </div>

                  <div style={{ minWidth: "220px", fontSize: "12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>Taxable Base:</span>
                      <span style={{ fontWeight: 600, color: colors.textPrimary }}>{formatRupees(selectedProforma.taxablePaise)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>CGST (9%):</span>
                      <span style={{ color: colors.textPrimary }}>{formatRupees(selectedProforma.cgstPaise)}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: colors.textSecondary }}>SGST (9%):</span>
                      <span style={{ color: colors.textPrimary }}>{formatRupees(selectedProforma.sgstPaise)}</span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderTop: `1px solid ${colors.borderSubtle}`,
                        paddingTop: "6px",
                        fontSize: "14px",
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ color: colors.textPrimary }}>Advance Total:</span>
                      <span style={{ color: "#1D4ED8" }}>{formatRupees(selectedProforma.grandTotalPaise)}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
                <button
                  onClick={() => setSelectedProforma(null)}
                  style={{
                    backgroundColor: brandColor,
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 20px",
                    fontSize: "13px",
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: VIEW PROPOSAL DOCUMENT */}
        {selectedProposal && (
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
              zIndex: 999,
              padding: "16px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "740px",
                padding: "24px",
                maxHeight: "92dvh",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${colors.borderSubtle}`,
                  paddingBottom: "12px",
                  marginBottom: "16px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 700,
                      padding: "3px 8px",
                      borderRadius: "4px",
                      backgroundColor: "#F1F5F9",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                    }}
                  >
                    B2B SERVICE CONTRACT PROPOSAL
                  </span>
                  <span style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                    {selectedProposal.proposalNumber}
                  </span>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    onClick={printCurrentDocument}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      borderRadius: "6px",
                      padding: "5px 12px",
                      fontSize: "12px",
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    <Icons.Printer size={13} />
                    Print Proposal
                  </button>
                  <button
                    onClick={() => setSelectedProposal(null)}
                    style={{
                      background: "none",
                      border: "none",
                      color: colors.textMuted,
                      cursor: "pointer",
                      padding: "4px",
                    }}
                  >
                    <Icons.Close size={18} />
                  </button>
                </div>
              </div>

              {/* Printable Branded Proposal */}
              <div
                style={{
                  border: `1px solid ${colors.borderSubtle}`,
                  borderRadius: "6px",
                  padding: "20px",
                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: `2px solid ${brandColor}`,
                    paddingBottom: "16px",
                    marginBottom: "16px",
                  }}
                >
                  <div>
                    <h2 style={{ fontSize: "18px", fontWeight: 700, color: colors.textPrimary, margin: 0 }}>
                      {brandName}
                    </h2>
                    <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "3px" }}>
                      {brandAddress}
                    </div>
                    <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                      GSTIN: <strong>{brandGstin}</strong> • Tel: {brandPhone}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "15px", fontWeight: 700, color: brandColor }}>
                      COMMERCIAL SERVICE QUOTATION
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 600, color: colors.textPrimary, marginTop: "4px" }}>
                      {selectedProposal.proposalNumber}
                    </div>
                    <div style={{ fontSize: "11px", color: colors.textMuted }}>
                      Date: {new Date(selectedProposal.createdAt).toLocaleDateString("en-IN")}
                    </div>
                    <div style={{ fontSize: "11px", color: "#059669", fontWeight: 600 }}>
                      Validity: Net {selectedProposal.validDays || 30} Days
                    </div>
                  </div>
                </div>

                {/* Client & SLA Covenant */}
                <div
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderRadius: "6px",
                    padding: "14px 16px",
                    marginBottom: "16px",
                    fontSize: "12px",
                  }}
                >
                  <div style={{ fontSize: "14px", fontWeight: 700, color: colors.textPrimary }}>
                    Prepared For: {selectedProposal.companyName}
                  </div>
                  <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                    Representative: {selectedProposal.contactPerson || selectedProposal.customer?.name} ({selectedProposal.contactMobile || selectedProposal.customer?.mobile})
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, 1fr)",
                      gap: "10px",
                      marginTop: "12px",
                      paddingTop: "12px",
                      borderTop: `1px solid ${colors.borderSubtle}`,
                    }}
                  >
                    <div>
                      <div style={{ color: colors.textMuted, fontSize: "11px" }}>Turnaround SLA:</div>
                      <strong style={{ color: colors.textPrimary }}>{selectedProposal.slaHours} Hours Delivery</strong>
                    </div>
                    <div>
                      <div style={{ color: colors.textMuted, fontSize: "11px" }}>Pickup Frequency:</div>
                      <strong style={{ color: colors.textPrimary }}>{selectedProposal.pickupFrequency}</strong>
                    </div>
                    <div>
                      <div style={{ color: colors.textMuted, fontSize: "11px" }}>Billing Credit Terms:</div>
                      <strong style={{ color: colors.textPrimary }}>{selectedProposal.billingCycle.replace(/_/g, " ")}</strong>
                    </div>
                  </div>
                </div>

                {/* Rate Schedule Table */}
                <h4 style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary, marginBottom: "8px" }}>
                  Contracted Rate Matrix
                </h4>
                <div className="fabricare-table-scroll" style={{ overflowX: "auto", marginBottom: "16px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr
                      style={{
                        backgroundColor: isDarkMode ? "#1E293B" : "#F1F5F9",
                        borderBottom: `1px solid ${colors.borderSubtle}`,
                        textAlign: "left",
                        color: colors.textSecondary,
                      }}
                    >
                      <th style={{ padding: "8px 10px" }}>Garment / Linen Item</th>
                      <th style={{ padding: "8px 10px" }}>Service Category</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Standard Card</th>
                      <th style={{ padding: "8px 10px", textAlign: "right" }}>Agreed Contract Rate</th>
                      <th style={{ padding: "8px 10px", textAlign: "center" }}>Savings</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(selectedProposal.rateSchedule as any[] || []).map((r, idx) => (
                      <tr key={idx} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                        <td style={{ padding: "10px", fontWeight: 600, color: colors.textPrimary }}>
                          {r.garmentType}
                        </td>
                        <td style={{ padding: "10px", color: colors.textSecondary }}>
                          {r.serviceKey}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", color: colors.textMuted, textDecoration: "line-through" }}>
                          {formatRupees(r.standardRatePaise || r.negotiatedRatePaise * 1.3)}
                        </td>
                        <td style={{ padding: "10px", textAlign: "right", fontWeight: 700, color: brandColor }}>
                          {formatRupees(r.negotiatedRatePaise)}
                        </td>
                        <td style={{ padding: "10px", textAlign: "center" }}>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: 600,
                              color: "#059669",
                              backgroundColor: "#ECFDF5",
                              padding: "2px 6px",
                              borderRadius: "4px",
                            }}
                          >
                            {r.discountPercent || 25}% OFF
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>

                {/* Special Terms */}
                {selectedProposal.specialTerms && (
                  <div
                    style={{
                      backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                      borderRadius: "6px",
                      padding: "10px 14px",
                      fontSize: "12px",
                      marginBottom: "16px",
                    }}
                  >
                    <strong>Special Handling Covenants:</strong>
                    <div style={{ color: colors.textSecondary, marginTop: "2px" }}>
                      {selectedProposal.specialTerms}
                    </div>
                  </div>
                )}

                {/* Acceptance Signatures */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "24px",
                    borderTop: `1px solid ${colors.borderSubtle}`,
                    paddingTop: "24px",
                    marginTop: "24px",
                    fontSize: "11px",
                    color: colors.textSecondary,
                  }}
                >
                  <div>
                    <div style={{ height: "30px" }}></div>
                    <div style={{ borderTop: `1px solid ${colors.borderSubtle}`, paddingTop: "4px" }}>
                      Authorized Signature: <strong>{brandName}</strong>
                      <br />
                      Corporate Business Development
                    </div>
                  </div>

                  <div>
                    <div style={{ height: "30px" }}></div>
                    <div style={{ borderTop: `1px solid ${colors.borderSubtle}`, paddingTop: "4px" }}>
                      Accepted & Confirmed: <strong>{selectedProposal.companyName}</strong>
                      <br />
                      Designated Procurement Officer
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "16px" }}>
                <button
                  onClick={() => setSelectedProposal(null)}
                  style={{
                    backgroundColor: brandColor,
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "6px",
                    padding: "8px 20px",
                    fontSize: "13px",
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 4: GENERATE PROFORMA INVOICE MODAL */}
        {showProformaModal && (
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
              zIndex: 999,
              padding: "16px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "760px",
                padding: "24px",
                maxHeight: "92dvh",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${colors.borderSubtle}`,
                  paddingBottom: "12px",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                    Generate B2B Proforma Demand Invoice
                  </h3>
                  <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                    Creates an advance demand document with statutory 9% + 9% GST itemization.
                  </div>
                </div>
                <button
                  onClick={() => setShowProformaModal(false)}
                  style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateProforma}>
                {/* Client Details */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Select Registered Corporate Client
                    </label>
                    <select
                      value={pfCustomer}
                      onChange={(e) => {
                        const custId = e.target.value;
                        setPfCustomer(custId);
                        const c = b2bCustomers.find((b) => b.id === custId);
                        if (c) {
                          setPfCompanyName(c.companyName || c.name);
                          setPfGstin(c.gstin || "");
                          setPfCompanyAddress(c.companyAddress || "");
                          setPfContactPerson(c.name);
                          setPfContactMobile(c.mobile);
                        }
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    >
                      <option value="">-- Manual / Select B2B Entity --</option>
                      {b2bCustomers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.companyName || c.name} ({c.gstin || "No GSTIN"})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={pfCompanyName}
                      onChange={(e) => setPfCompanyName(e.target.value)}
                      placeholder="e.g. The Grand Palace Hotel"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Buyer GSTIN
                    </label>
                    <input
                      type="text"
                      value={pfGstin}
                      onChange={(e) => setPfGstin(e.target.value.toUpperCase())}
                      placeholder="e.g. 33AABCT8892P1ZF"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                        fontFamily: "monospace",
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Contact Representative & Phone
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <input
                        type="text"
                        value={pfContactPerson}
                        onChange={(e) => setPfContactPerson(e.target.value)}
                        placeholder="Representative"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          fontSize: "13px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                          color: colors.textPrimary,
                        }}
                      />
                      <input
                        type="text"
                        value={pfContactMobile}
                        onChange={(e) => setPfContactMobile(e.target.value)}
                        placeholder="Mobile"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          fontSize: "13px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                          color: colors.textPrimary,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Line Items Builder */}
                <div style={{ marginBottom: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <label style={{ fontSize: "13px", fontWeight: 600, color: colors.textPrimary }}>
                      Proforma Itemized Services
                    </label>
                    <button
                      type="button"
                      onClick={addProformaItem}
                      style={{
                        backgroundColor: "transparent",
                        color: brandColor,
                        border: `1px solid ${colors.borderSubtle}`,
                        borderRadius: "4px",
                        padding: "4px 8px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      + Add Item Row
                    </button>
                  </div>

                  <div style={{ border: `1px solid ${colors.borderSubtle}`, borderRadius: "6px", overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead>
                        <tr style={{ backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC", borderBottom: `1px solid ${colors.borderSubtle}` }}>
                          <th style={{ padding: "8px", textAlign: "left" }}>Description</th>
                          <th style={{ padding: "8px", width: "70px", textAlign: "center" }}>Qty</th>
                          <th style={{ padding: "8px", width: "100px", textAlign: "right" }}>Unit Rate (₹)</th>
                          <th style={{ padding: "8px", width: "100px", textAlign: "right" }}>Taxable</th>
                          <th style={{ padding: "8px", width: "100px", textAlign: "right" }}>Total (18% GST)</th>
                          <th style={{ padding: "8px", width: "40px" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {pfItems.map((item, idx) => (
                          <tr key={idx} style={{ borderBottom: `1px solid ${colors.borderSubtle}` }}>
                            <td style={{ padding: "6px" }}>
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => updateProformaItem(idx, "description", e.target.value)}
                                style={{
                                  width: "100%",
                                  padding: "6px 8px",
                                  fontSize: "12px",
                                  borderRadius: "4px",
                                  border: `1px solid ${colors.borderSubtle}`,
                                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                                  color: colors.textPrimary,
                                }}
                              />
                            </td>
                            <td style={{ padding: "6px" }}>
                              <input
                                type="number"
                                min={1}
                                value={item.quantity}
                                onChange={(e) => updateProformaItem(idx, "quantity", e.target.value)}
                                style={{
                                  width: "100%",
                                  padding: "6px 8px",
                                  fontSize: "12px",
                                  borderRadius: "4px",
                                  border: `1px solid ${colors.borderSubtle}`,
                                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                                  color: colors.textPrimary,
                                  textAlign: "center",
                                }}
                              />
                            </td>
                            <td style={{ padding: "6px" }}>
                              <input
                                type="number"
                                min={1}
                                value={item.unitRatePaise / 100}
                                onChange={(e) => updateProformaItem(idx, "unitRatePaise", Number(e.target.value) * 100)}
                                style={{
                                  width: "100%",
                                  padding: "6px 8px",
                                  fontSize: "12px",
                                  borderRadius: "4px",
                                  border: `1px solid ${colors.borderSubtle}`,
                                  backgroundColor: isDarkMode ? "#0F172A" : "#FFFFFF",
                                  color: colors.textPrimary,
                                  textAlign: "right",
                                }}
                              />
                            </td>
                            <td style={{ padding: "6px 8px", textAlign: "right", color: colors.textPrimary }}>
                              {formatRupees(item.taxablePaise)}
                            </td>
                            <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: 600, color: brandColor }}>
                              {formatRupees(item.totalPaise)}
                            </td>
                            <td style={{ padding: "6px", textAlign: "center" }}>
                              {pfItems.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => removeProformaItem(idx)}
                                  style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer" }}
                                >
                                  <Icons.Trash size={14} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals Summary */}
                <div
                  style={{
                    backgroundColor: isDarkMode ? "#1E293B" : "#F8FAFC",
                    borderRadius: "6px",
                    padding: "12px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ fontSize: "12px", color: colors.textSecondary }}>
                    Taxable: <strong>{formatRupees(pfTotals.taxable)}</strong> • 18% GST: <strong>{formatRupees(pfTotals.cgst + pfTotals.sgst)}</strong>
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: brandColor }}>
                    Proforma Total: {formatRupees(pfTotals.grand)}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowProformaModal(false)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontWeight: 500,
                      backgroundColor: "transparent",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "8px 20px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontWeight: 600,
                      backgroundColor: brandColor,
                      color: "#FFFFFF",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Create Proforma Invoice
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 5: CREATE B2B PROPOSAL MODAL */}
        {showProposalModal && (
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
              zIndex: 999,
              padding: "16px",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                backgroundColor: colors.card,
                border: `1px solid ${colors.borderSubtle}`,
                borderRadius: "8px",
                width: "100%",
                maxWidth: "760px",
                padding: "24px",
                maxHeight: "92dvh",
                overflowY: "auto",
                overscrollBehavior: "contain",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${colors.borderSubtle}`,
                  paddingBottom: "12px",
                  marginBottom: "20px",
                }}
              >
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 600, color: colors.textPrimary, margin: 0 }}>
                    Create B2B Commercial Proposal & SLA Contract
                  </h3>
                  <div style={{ fontSize: "12px", color: colors.textSecondary, marginTop: "2px" }}>
                    Configure SLA turnaround covenants, pickup schedule, and contracted volume rates.
                  </div>
                </div>
                <button
                  onClick={() => setShowProposalModal(false)}
                  style={{ background: "none", border: "none", color: colors.textMuted, cursor: "pointer" }}
                >
                  <Icons.Close size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateProposal}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginBottom: "16px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Target Corporate Entity *
                    </label>
                    <input
                      type="text"
                      required
                      value={propCompanyName}
                      onChange={(e) => setPropCompanyName(e.target.value)}
                      placeholder="e.g. Radisson Blu Hotel"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Contact Representative
                    </label>
                    <input
                      type="text"
                      value={propContactPerson}
                      onChange={(e) => setPropContactPerson(e.target.value)}
                      placeholder="e.g. Executive Housekeeper / GM"
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Billing Cycle Terms
                    </label>
                    <select
                      value={propBillingCycle}
                      onChange={(e) => setPropBillingCycle(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    >
                      <option value="NET_15">Net 15 Days Credit</option>
                      <option value="NET_30">Net 30 Days Credit (Standard)</option>
                      <option value="NET_45">Net 45 Days Credit (Enterprise)</option>
                      <option value="NET_60">Net 60 Days Credit</option>
                      <option value="WEEKLY_CONSOLIDATED">Weekly Consolidated Advance</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Guaranteed SLA Turnaround
                    </label>
                    <select
                      value={propSlaHours}
                      onChange={(e) => setPropSlaHours(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    >
                      <option value={24}>24 Hours Express Plant SLA</option>
                      <option value={48}>48 Hours Standard B2B Turnaround</option>
                      <option value={72}>72 Hours Bulk Linen Cycle</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Scheduled Pickup Frequency
                    </label>
                    <input
                      type="text"
                      value={propPickupFreq}
                      onChange={(e) => setPropPickupFreq(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: "13px",
                        borderRadius: "6px",
                        border: `1px solid ${colors.borderSubtle}`,
                        backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                        color: colors.textPrimary,
                      }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                      Estimated Monthly Volume & Spend
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      <input
                        type="number"
                        min={10}
                        value={propEstMonthlyPcs}
                        onChange={(e) => setPropEstMonthlyPcs(Number(e.target.value))}
                        placeholder="Pcs/mo"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          fontSize: "13px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                          color: colors.textPrimary,
                        }}
                      />
                      <input
                        type="number"
                        min={1000}
                        value={propEstMonthlyAmount}
                        onChange={(e) => setPropEstMonthlyAmount(Number(e.target.value))}
                        placeholder="Est ₹ Spend"
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          fontSize: "13px",
                          borderRadius: "6px",
                          border: `1px solid ${colors.borderSubtle}`,
                          backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                          color: colors.textPrimary,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: "16px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 600, color: colors.textSecondary, display: "block", marginBottom: "4px" }}>
                    Special Handling Terms & Covenants
                  </label>
                  <textarea
                    rows={2}
                    value={propSpecialTerms}
                    onChange={(e) => setPropSpecialTerms(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: "13px",
                      borderRadius: "6px",
                      border: `1px solid ${colors.borderSubtle}`,
                      backgroundColor: isDarkMode ? "#1E293B" : "#FFFFFF",
                      color: colors.textPrimary,
                    }}
                  />
                </div>

                {/* Actions */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setShowProposalModal(false)}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontWeight: 500,
                      backgroundColor: "transparent",
                      color: colors.textPrimary,
                      border: `1px solid ${colors.borderSubtle}`,
                      cursor: "pointer",
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    style={{
                      padding: "8px 20px",
                      borderRadius: "6px",
                      fontSize: "13px",
                      fontWeight: 600,
                      backgroundColor: brandColor,
                      color: "#FFFFFF",
                      border: "none",
                      cursor: "pointer",
                    }}
                  >
                    Generate Proposal Document
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
