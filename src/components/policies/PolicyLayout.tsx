"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Icons } from "@/components/ui/Icons";
import {
  PolicyDocument,
  LEGAL_ENTERPRISE_INFO,
  ALL_POLICIES_LIST,
} from "@/lib/policies";

const TOKENS = {
  ivory: "#F8F7F3",
  forest: "#193B32",
  forestHover: "#122B24",
  charcoal: "#242622",
  charcoalLight: "#4B4E49",
  charcoalMuted: "#6E726A",
  sage: "#A6B29D",
  sageLight: "#E8ECE5",
  white: "#FFFFFF",
  border: "#E9E8E2",
  borderDark: "#D8D6CE",
  surfaceSubtle: "#F2F1EC",
};

interface PolicyLayoutProps {
  policy: PolicyDocument;
}

export function PolicyLayout({ policy }: PolicyLayoutProps) {
  const [activeSectionId, setActiveSectionId] = useState<string>(
    policy.tableOfContents[0]?.id || ""
  );
  const [mobileTocOpen, setMobileTocOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Intersection observer for sticky TOC active state
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 140;
      for (let i = policy.sections.length - 1; i >= 0; i--) {
        const section = policy.sections[i];
        const el = document.getElementById(section.id);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveSectionId(section.id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [policy.sections]);

  const scrollToSection = (id: string) => {
    setMobileTocOpen(false);
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -90;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const copyPageLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div
      style={{
        backgroundColor: TOKENS.ivory,
        color: TOKENS.charcoal,
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* ─── 1. TOP EDITORIAL HEADER ─── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 90,
          backgroundColor: "#F8F7F3",
          backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${TOKENS.border}`,
          padding: "16px 0",
        }}
        className="no-print"
      >
        <div
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "0 clamp(16px, 4vw, 64px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Brand Logo & Tagline */}
          <Link
            href="/landing"
            style={{
              textDecoration: "none",
              color: TOKENS.forest,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span
              style={{
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                lineHeight: 1,
              }}
            >
              FABRICARE
            </span>
            <span
              style={{
                fontSize: 9,
                fontWeight: 600,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginTop: 4,
              }}
            >
              Laundry &amp; Dry Cleaning
            </span>
          </Link>

          {/* Quick Header Navigation */}
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <Link
              href="/landing"
              style={{
                fontSize: 13,
                fontWeight: 500,
                color: TOKENS.charcoal,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
              }}
            >
              <Icons.ArrowLeft size={13} />
              <span>Back to Home</span>
            </Link>

            <Link
              href="/admin"
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: TOKENS.forest,
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.sage}`,
                backgroundColor: TOKENS.sageLight,
              }}
              className="fabricare-hide-mobile"
            >
              <Icons.Shield size={14} />
              <span>Business App</span>
            </Link>
          </div>
        </div>
      </header>

      {/* ─── 2. POLICY HERO BANNER ─── */}
      <section
        style={{
          borderBottom: `1px solid ${TOKENS.border}`,
          backgroundColor: TOKENS.surfaceSubtle,
          padding: "clamp(36px, 5vw, 64px) clamp(16px, 4vw, 64px)",
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          {/* Breadcrumb Navigation */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: TOKENS.charcoalMuted,
              marginBottom: 16,
              flexWrap: "wrap",
            }}
            className="no-print"
          >
            <Link href="/landing" style={{ color: "inherit", textDecoration: "none" }}>
              Home
            </Link>
            <span>/</span>
            <span>Legal &amp; Policies</span>
            <span>/</span>
            <span style={{ color: TOKENS.forest, fontWeight: 600 }}>{policy.title}</span>
          </div>

          {/* Badges Bar */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                padding: "4px 10px",
                borderRadius: 9999,
                backgroundColor: TOKENS.forest,
                color: TOKENS.white,
              }}
            >
              {policy.badgeLabel}
            </span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                color: TOKENS.charcoalMuted,
                padding: "4px 10px",
                borderRadius: 9999,
                backgroundColor: TOKENS.white,
                border: `1px solid ${TOKENS.border}`,
              }}
            >
              Version {policy.version}
            </span>
            <span
              style={{
                fontSize: 12,
                color: TOKENS.charcoalMuted,
              }}
            >
              Last Updated: <strong>{policy.lastUpdated}</strong>
            </span>
          </div>

          {/* Main Title & Summary */}
          <h1
            style={{
              fontSize: "clamp(28px, 4.2vw, 48px)",
              fontWeight: 700,
              letterSpacing: "-0.025em",
              color: TOKENS.forest,
              margin: "0 0 16px",
              lineHeight: 1.15,
            }}
          >
            {policy.title}
          </h1>

          <p
            style={{
              fontSize: "clamp(15px, 1.8vw, 17px)",
              lineHeight: 1.65,
              color: TOKENS.charcoalLight,
              maxWidth: 820,
              margin: "0 0 24px",
            }}
          >
            {policy.summary}
          </p>

          {/* Action Toolbar */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }} className="no-print">
            <button
              onClick={handlePrint}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
                color: TOKENS.charcoal,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <Icons.Printer size={14} />
              <span>Print Policy</span>
            </button>

            <button
              onClick={copyPageLink}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
                color: TOKENS.charcoal,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              <Icons.CheckCircle size={14} />
              <span>{copiedLink ? "Link Copied!" : "Share / Copy Link"}</span>
            </button>

            <Link
              href="/contact-grievance-policy"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 8,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
                color: TOKENS.forest,
                fontSize: 12,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <Icons.Shield size={14} />
              <span>Grievance Officer: {LEGAL_ENTERPRISE_INFO.grievanceEmail}</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── 3. MOBILE COLLAPSIBLE TABLE OF CONTENTS ─── */}
      <div
        className="no-print fabricare-mobile-toc-bar"
        style={{
          borderBottom: `1px solid ${TOKENS.border}`,
          backgroundColor: TOKENS.white,
          padding: "12px 16px",
        }}
      >
        <button
          onClick={() => setMobileTocOpen(!mobileTocOpen)}
          style={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "none",
            border: "none",
            color: TOKENS.forest,
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Icons.Menu size={16} />
            <span>Table of Contents ({policy.tableOfContents.length} Sections)</span>
          </span>
          <span>{mobileTocOpen ? "▲" : "▼"}</span>
        </button>

        {mobileTocOpen && (
          <div
            style={{
              marginTop: 12,
              paddingTop: 12,
              borderTop: `1px solid ${TOKENS.border}`,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            {policy.tableOfContents.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                style={{
                  background: "none",
                  border: "none",
                  textAlign: "left",
                  padding: "6px 8px",
                  borderRadius: 6,
                  fontSize: 13,
                  color: activeSectionId === item.id ? TOKENS.forest : TOKENS.charcoal,
                  fontWeight: activeSectionId === item.id ? 700 : 500,
                  backgroundColor: activeSectionId === item.id ? TOKENS.surfaceSubtle : "transparent",
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                <span style={{ fontFamily: "monospace", marginRight: 8 }}>{item.clauseNumber}</span>
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ─── 4. MAIN EDITORIAL CONTENT TWO-COLUMN LAYOUT ─── */}
      <main
        style={{
          flex: 1,
          maxWidth: 1200,
          margin: "0 auto",
          width: "100%",
          padding: "clamp(32px, 5vw, 64px) clamp(16px, 4vw, 64px)",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: "clamp(32px, 5vw, 64px)",
            alignItems: "start",
          }}
          className="fabricare-policy-grid"
        >
          {/* Left Column: Desktop Sticky Table of Contents */}
          <aside
            className="no-print fabricare-desktop-sidebar"
            style={{
              position: "sticky",
              top: 100,
              backgroundColor: TOKENS.white,
              border: `1px solid ${TOKENS.border}`,
              borderRadius: 14,
              padding: "24px 20px",
              boxShadow: "0 10px 24px -10px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginBottom: 16,
              }}
            >
              Contents Outline
            </div>

            <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {policy.tableOfContents.map((item) => {
                const isActive = activeSectionId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => scrollToSection(item.id)}
                    style={{
                      background: "none",
                      border: "none",
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: 8,
                      fontSize: 12.5,
                      lineHeight: 1.45,
                      color: isActive ? TOKENS.forest : TOKENS.charcoalLight,
                      fontWeight: isActive ? 700 : 500,
                      backgroundColor: isActive ? TOKENS.sageLight : "transparent",
                      borderLeft: isActive ? `3px solid ${TOKENS.forest}` : "3px solid transparent",
                      cursor: "pointer",
                      fontFamily: "inherit",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <span style={{ fontFamily: "monospace", marginRight: 6 }}>{item.clauseNumber}</span>
                    <span>{item.title}</span>
                  </button>
                );
              })}
            </nav>

            {/* Quick Policies Navigation */}
            <div
              style={{
                marginTop: 28,
                paddingTop: 20,
                borderTop: `1px solid ${TOKENS.border}`,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: TOKENS.charcoalMuted,
                  marginBottom: 12,
                }}
              >
                Other Policies
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {ALL_POLICIES_LIST.filter((p) => p.slug !== policy.slug)
                  .slice(0, 4)
                  .map((p) => (
                    <Link
                      key={p.slug}
                      href={`/${p.slug}`}
                      style={{
                        fontSize: 12,
                        color: TOKENS.forest,
                        textDecoration: "none",
                        padding: "4px 0",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Icons.ArrowRight size={11} />
                      <span>{p.title}</span>
                    </Link>
                  ))}
              </div>
            </div>
          </aside>

          {/* Right Column: Narrow Readable Content Reading Area */}
          <article style={{ maxWidth: 840 }}>
            {policy.sections.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                style={{
                  marginBottom: "clamp(36px, 5vw, 56px)",
                  paddingBottom: "clamp(24px, 4vw, 36px)",
                  borderBottom:
                    idx < policy.sections.length - 1 ? `1px solid ${TOKENS.border}` : "none",
                }}
              >
                {/* Section Clause Label & Title */}
                <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 16 }}>
                  <span
                    style={{
                      fontFamily: "monospace",
                      fontSize: 16,
                      fontWeight: 700,
                      color: TOKENS.forest,
                      backgroundColor: TOKENS.sageLight,
                      padding: "2px 8px",
                      borderRadius: 4,
                    }}
                  >
                    {section.clauseNumber}
                  </span>
                  <h2
                    style={{
                      fontSize: "clamp(20px, 2.5vw, 26px)",
                      fontWeight: 700,
                      color: TOKENS.forest,
                      margin: 0,
                      letterSpacing: "-0.015em",
                    }}
                  >
                    {section.title}
                  </h2>
                </div>

                {/* Highlights Card (if present) */}
                {section.highlights && section.highlights.length > 0 && (
                  <div
                    style={{
                      backgroundColor: TOKENS.white,
                      border: `1px solid ${TOKENS.sage}`,
                      borderLeft: `4px solid ${TOKENS.forest}`,
                      borderRadius: 8,
                      padding: "14px 18px",
                      marginBottom: 18,
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: TOKENS.forest, marginBottom: 6 }}>
                      Key Policy Provisions
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13.5, color: TOKENS.charcoal, lineHeight: 1.6 }}>
                      {section.highlights.map((h, hi) => (
                        <li key={hi}>{h}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Section Body Text */}
                <div
                  style={{
                    fontSize: 15,
                    lineHeight: 1.8,
                    color: TOKENS.charcoalLight,
                    whiteSpace: "pre-line",
                  }}
                >
                  {section.content}
                </div>
              </section>
            ))}

            {/* ─── STATUTORY ENTERPRISE DISCLOSURE CARD ─── */}
            <div
              style={{
                marginTop: 40,
                padding: "28px 24px",
                borderRadius: 14,
                backgroundColor: TOKENS.white,
                border: `1px solid ${TOKENS.border}`,
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: TOKENS.forest,
                  marginBottom: 10,
                }}
              >
                Statutory Enterprise Notice
              </div>
              <p style={{ margin: "0 0 14px", fontSize: 13.5, lineHeight: 1.6, color: TOKENS.charcoal }}>
                This policy is published in accordance with the Consumer Protection (E-Commerce) Rules, 2020 and the Digital Personal Data Protection Act, 2023. For formal service inquiries, claims, or statutory communications:
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 12,
                  fontSize: 13,
                  color: TOKENS.charcoalLight,
                }}
              >
                <div>
                  <strong>Legal Enterprise:</strong> {LEGAL_ENTERPRISE_INFO.legalName}
                </div>
                <div>
                  <strong>Support Helpdesk:</strong> {LEGAL_ENTERPRISE_INFO.supportEmail}
                </div>
                <div>
                  <strong>Grievance Officer:</strong> {LEGAL_ENTERPRISE_INFO.grievanceEmail}
                </div>
                <div>
                  <strong>Helpline:</strong> {LEGAL_ENTERPRISE_INFO.supportPhone}
                </div>
              </div>
            </div>
          </article>
        </div>
      </main>

      {/* ─── 5. COMPLETE LEGAL FOOTER ─── */}
      <footer
        style={{
          borderTop: `1px solid ${TOKENS.border}`,
          backgroundColor: TOKENS.white,
          padding: "clamp(48px, 6vw, 80px) clamp(16px, 4vw, 64px) 32px",
          marginTop: "auto",
        }}
        className="no-print"
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
              gap: "clamp(32px, 5vw, 64px)",
              marginBottom: 48,
            }}
          >
            {/* Column 1: Brand Wordmark & Philosophy */}
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TOKENS.forest, lineHeight: 1 }}>
                FABRICARE
              </div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginTop: 4 }}>
                Laundry &amp; Dry Cleaning
              </div>
              <p style={{ fontSize: 13.5, color: TOKENS.charcoalLight, lineHeight: 1.6, marginTop: 14 }}>
                Fresh clothes. More time for you. Professional garment care, hydrocarbon eco dry-cleaning, and neighborhood pickup network.
              </p>
              <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginTop: 14 }}>
                {LEGAL_ENTERPRISE_INFO.address}
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Quick Links
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
                <Link href="/landing" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  Home
                </Link>
                <Link href="/landing#services" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  Our Services
                </Link>
                <Link href="/landing#locations" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  Locations
                </Link>
                <Link href="/landing#about" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  About Us
                </Link>
                <Link href="/track" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  Track Order
                </Link>
                <Link href="/landing#contact" style={{ color: TOKENS.charcoal, textDecoration: "none" }}>
                  Contact Us
                </Link>
              </div>
            </div>

            {/* Column 3: Legal & Customer Policies (All 8 Links) */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Legal &amp; Policies
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 9, fontSize: 13 }}>
                {ALL_POLICIES_LIST.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${item.slug}`}
                    style={{
                      color: item.slug === policy.slug ? TOKENS.forest : TOKENS.charcoal,
                      fontWeight: item.slug === policy.slug ? 700 : 400,
                      textDecoration: "none",
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    {item.slug === policy.slug ? <span>•</span> : null}
                    <span>{item.title}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 4: Helpdesk & Grievance Contacts */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Customer Support
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13, color: TOKENS.charcoalLight }}>
                <div>
                  <strong>Direct Helpdesk:</strong>
                  <br />
                  <a href={`tel:${LEGAL_ENTERPRISE_INFO.supportPhone}`} style={{ color: TOKENS.forest, textDecoration: "none", fontWeight: 600 }}>
                    {LEGAL_ENTERPRISE_INFO.supportPhone}
                  </a>
                </div>
                <div>
                  <strong>Customer Care:</strong>
                  <br />
                  <a href={`mailto:${LEGAL_ENTERPRISE_INFO.supportEmail}`} style={{ color: TOKENS.forest, textDecoration: "none" }}>
                    {LEGAL_ENTERPRISE_INFO.supportEmail}
                  </a>
                </div>
                <div>
                  <strong>Grievance Redressal:</strong>
                  <br />
                  <a href={`mailto:${LEGAL_ENTERPRISE_INFO.grievanceEmail}`} style={{ color: TOKENS.forest, textDecoration: "none" }}>
                    {LEGAL_ENTERPRISE_INFO.grievanceEmail}
                  </a>
                </div>
                <div>
                  <strong>Statutory Escalation:</strong>
                  <br />
                  <span style={{ fontSize: 12, color: TOKENS.charcoalMuted }}>48h acknowledgment · 30 days resolution</span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Copyright & Enterprise Attribution */}
          <div
            style={{
              paddingTop: 24,
              borderTop: `1px solid ${TOKENS.border}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 12,
              fontSize: 12,
              color: TOKENS.charcoalMuted,
            }}
          >
            <div>
              &copy; {new Date().getFullYear()} <strong>{LEGAL_ENTERPRISE_INFO.legalName}</strong>. All rights reserved.
            </div>
            <div>
              Operating centralized garment care across Coimbatore, Tamil Nadu, India.
            </div>
          </div>
        </div>
      </footer>

      {/* ─── STYLES FOR RESPONSIVE DESKTOP SIDEBAR & MOBILE TOC ─── */}
      <style jsx global>{`
        @media (min-width: 960px) {
          .fabricare-policy-grid {
            grid-template-columns: 280px 1fr !important;
          }
          .fabricare-desktop-sidebar {
            display: block !important;
          }
          .fabricare-mobile-toc-bar {
            display: none !important;
          }
        }
        @media (max-width: 959px) {
          .fabricare-desktop-sidebar {
            display: none !important;
          }
          .fabricare-mobile-toc-bar {
            display: block !important;
          }
        }
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
        }
      `}</style>
    </div>
  );
}

