import type { Metadata } from "next";
import Link from "next/link";
import { ALL_POLICIES_LIST, LEGAL_ENTERPRISE_INFO } from "@/lib/policies";
import { Icons } from "@/components/ui/Icons";

export const metadata: Metadata = {
  title: "Legal & Customer Policies | ESSDEE FABRICARE",
  description:
    "Official customer terms, data privacy, garment care, and grievance redressal policies for ESSDEE FABRICARE operations in India.",
};

const TOKENS = {
  ivory: "#F8F7F3",
  forest: "#193B32",
  charcoal: "#242622",
  charcoalLight: "#4B4E49",
  charcoalMuted: "#6E726A",
  sage: "#A6B29D",
  sageLight: "#E8ECE5",
  white: "#FFFFFF",
  border: "#E9E8E2",
  surfaceSubtle: "#F2F1EC",
};

export default function PoliciesIndexPage() {
  const essential = ALL_POLICIES_LIST.filter((p) => p.category === "Essential");
  const recommended = ALL_POLICIES_LIST.filter((p) => p.category !== "Essential");

  return (
    <div
      style={{
        backgroundColor: TOKENS.ivory,
        color: TOKENS.charcoal,
        minHeight: "100vh",
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: `1px solid ${TOKENS.border}`,
          backgroundColor: TOKENS.white,
          padding: "18px clamp(20px, 4.5vw, 64px)",
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Link
            href="/landing"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              textDecoration: "none",
              color: TOKENS.forest,
            }}
          >
            <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: "0.14em" }}>
              FABRICARE
            </span>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                padding: "3px 8px",
                borderRadius: 4,
                backgroundColor: TOKENS.surfaceSubtle,
                color: TOKENS.charcoalMuted,
              }}
            >
              Legal &amp; Compliance
            </span>
          </Link>
          <Link
            href="/landing"
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: TOKENS.charcoalLight,
              textDecoration: "none",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            &larr; Back to Main Site
          </Link>
        </div>
      </header>

      {/* Hero Banner */}
      <section
        style={{
          padding: "clamp(48px, 6vw, 72px) clamp(20px, 4.5vw, 64px)",
          maxWidth: 1200,
          margin: "0 auto",
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: TOKENS.forest,
            marginBottom: 12,
          }}
        >
          Official Transparency Center
        </div>
        <h1
          style={{
            fontSize: "clamp(28px, 4vw, 44px)",
            fontWeight: 700,
            color: TOKENS.forest,
            letterSpacing: "-0.02em",
            margin: "0 0 16px",
            lineHeight: 1.15,
          }}
        >
          Legal &amp; Customer Policies
        </h1>
        <p
          style={{
            fontSize: "clamp(15px, 1.8vw, 17px)",
            color: TOKENS.charcoalLight,
            maxWidth: 720,
            lineHeight: 1.6,
            margin: "0 0 32px",
          }}
        >
          Transparent, fair, and statutory policies governing our professional laundry, dry cleaning,
          counter drop-offs, central plant processing, and digital services under Indian regulatory
          standards.
        </p>

        {/* Enterprise Notice */}
        <div
          style={{
            padding: "16px 20px",
            borderRadius: 12,
            backgroundColor: TOKENS.white,
            border: `1px solid ${TOKENS.border}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            fontSize: 13,
            color: TOKENS.charcoalLight,
          }}
        >
          <div>
            <strong>Legal Enterprise:</strong> {LEGAL_ENTERPRISE_INFO.legalName} &middot;{" "}
            <strong>Jurisdiction:</strong> {LEGAL_ENTERPRISE_INFO.jurisdiction}
          </div>
          <div>
            <strong>Grievance Escalation:</strong>{" "}
            <a
              href={`mailto:${LEGAL_ENTERPRISE_INFO.grievanceEmail}`}
              style={{ color: TOKENS.forest, fontWeight: 600, textDecoration: "none" }}
            >
              {LEGAL_ENTERPRISE_INFO.grievanceEmail}
            </a>
          </div>
        </div>
      </section>

      {/* Grid of Policies */}
      <main
        style={{
          padding: "0 clamp(20px, 4.5vw, 64px) 80px",
          maxWidth: 1200,
          margin: "0 auto",
        }}
      >
        {/* Essential Policies */}
        <div style={{ marginBottom: 48 }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: TOKENS.forest,
              marginBottom: 20,
              paddingBottom: 8,
              borderBottom: `2px solid ${TOKENS.forest}`,
              display: "inline-block",
            }}
          >
            Statutory &amp; Essential Policies
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            {essential.map((p) => (
              <Link
                key={p.slug}
                href={`/${p.slug}`}
                style={{
                  display: "block",
                  padding: "24px 22px",
                  borderRadius: 14,
                  backgroundColor: TOKENS.white,
                  border: `1px solid ${TOKENS.border}`,
                  textDecoration: "none",
                  color: TOKENS.charcoal,
                  transition: "all 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: "0.15em",
                      textTransform: "uppercase",
                      color: TOKENS.forest,
                      backgroundColor: TOKENS.sageLight,
                      padding: "3px 8px",
                      borderRadius: 4,
                    }}
                  >
                    {p.category}
                  </span>
                  <span style={{ color: TOKENS.charcoalMuted }}><Icons.ExternalLink size={14} /></span>
                </div>
                <h3
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: TOKENS.forest,
                    margin: "0 0 8px",
                  }}
                >
                  {p.title}
                </h3>
                <p
                  style={{
                    fontSize: 13,
                    color: TOKENS.charcoalLight,
                    lineHeight: 1.5,
                    margin: "0 0 16px",
                  }}
                >
                  {p.description}
                </p>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TOKENS.forest,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  Read Policy &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Operational & Care Policies */}
        <div>
          <div
            style={{
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.15em",
              textTransform: "uppercase",
              color: TOKENS.forest,
              marginBottom: 20,
              paddingBottom: 8,
              borderBottom: `2px solid ${TOKENS.forest}`,
              display: "inline-block",
            }}
          >
            Operational &amp; Care Policies
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 20,
            }}
          >
            {recommended.map((p) => (
              <Link
                key={p.slug}
                href={`/${p.slug}`}
                style={{
                  display: "block",
                  padding: "24px 22px",
                  borderRadius: 14,
                  backgroundColor: TOKENS.white,
                  border: `1px solid ${TOKENS.border}`,
                  textDecoration: "none",
                  color: TOKENS.charcoal,
                  transition: "all 0.15s ease",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: "0.15em",
                      textTransform: "uppercase",
                      color: TOKENS.charcoalLight,
                      backgroundColor: TOKENS.surfaceSubtle,
                      padding: "3px 8px",
                      borderRadius: 4,
                    }}
                  >
                    {p.category}
                  </span>
                  <span style={{ color: TOKENS.charcoalMuted }}><Icons.ExternalLink size={14} /></span>
                </div>
                <h3
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: TOKENS.forest,
                    margin: "0 0 8px",
                  }}
                >
                  {p.title}
                </h3>
                <p
                  style={{
                    fontSize: 13,
                    color: TOKENS.charcoalLight,
                    lineHeight: 1.5,
                    margin: "0 0 16px",
                  }}
                >
                  {p.description}
                </p>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TOKENS.forest,
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  Read Policy &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      {/* Simple Footer */}
      <footer
        style={{
          borderTop: `1px solid ${TOKENS.border}`,
          backgroundColor: TOKENS.ivory,
          padding: "32px clamp(20px, 4.5vw, 64px)",
          textAlign: "center",
          fontSize: 12,
          color: TOKENS.charcoalMuted,
        }}
      >
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          &copy; {new Date().getFullYear()} {LEGAL_ENTERPRISE_INFO.legalName} &middot; All Rights Reserved.
        </div>
      </footer>
    </div>
  );
}
