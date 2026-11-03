"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { Icons } from "@/components/ui/Icons";

/* ─── DESIGN SYSTEM TOKENS (UNSTUDIO.AI INSPIRED) ─── */
const TOKENS = {
  ivory: "#F8F7F3",
  forest: "#193B32",
  forestHover: "#132E27",
  charcoal: "#242622",
  charcoalLight: "#4B4E47",
  charcoalMuted: "#74786E",
  sage: "#A6B29D",
  sageLight: "rgba(166, 178, 157, 0.18)",
  white: "#FFFFFF",
  border: "#E9E8E2",
  borderDark: "#D8D6CC",
  surfaceSubtle: "#F2F1EB",
};

/* ─── EDITORIAL HIGH-RESOLUTION PHOTOGRAPHY ─── */
const IMAGES = {
  hero1: "https://images.unsplash.com/photo-1582735689369-4fe89db7114c?auto=format&fit=crop&q=85&w=1920", // Folded crisp linen
  hero2: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&q=85&w=1920", // Tailored suit blazer
  hero3: "https://images.unsplash.com/photo-1521656693074-0ef32e80a5d5?auto=format&fit=crop&q=85&w=1920", // Minimal store atelier
  intro: "https://images.unsplash.com/photo-1604014237800-1c9102c219da?auto=format&fit=crop&q=85&w=1200", // Artisan fabric inspection
  serviceWashFold: "https://images.unsplash.com/photo-1610557892470-55d9e80c0bce?auto=format&fit=crop&q=85&w=800", // Neat folded stack
  serviceWashIron: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&q=85&w=800", // Crisp dress shirts on wood hangers
  serviceDryClean: "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?auto=format&fit=crop&q=85&w=800", // Fine suit jacket in boutique
  serviceSteamIron: "https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&q=85&w=800", // Steam iron vapor finish
  serviceStain: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&q=85&w=800", // Textile texture inspection
  serviceSpecial: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=85&w=800", // Embellished silk fabric drape
  storyCare: "https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&q=85&w=1000", // Gentle seam inspection
  storyFacility: "https://images.unsplash.com/photo-1545173168-9f1947eebb7f?auto=format&fit=crop&q=85&w=1000", // Modern clean facility
};

type LocationItem = {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  phones?: string[];
  openingHours?: Record<string, string> | null;
  latitude?: number | null;
  longitude?: number | null;
};

const DEFAULT_LOCATIONS: LocationItem[] = [
  {
    id: "pp-01",
    name: "Pickup Point 1 - RS Puram",
    code: "PP-CBE-01",
    address: "No. 42, DB Road, RS Puram, Coimbatore, Tamil Nadu 641002",
    phones: ["+91 98430 11221", "0422 245 1001"],
    openingHours: { all: "8:00 AM – 9:00 PM (Mon-Sun)" },
    latitude: 11.0116,
    longitude: 76.9532,
  },
  {
    id: "pp-02",
    name: "Pickup Point 2 - Peelamedu",
    code: "PP-CBE-02",
    address: "Avinashi Road, Near PSG Tech, Peelamedu, Coimbatore 641004",
    phones: ["+91 98430 11222", "0422 245 1002"],
    openingHours: { all: "8:00 AM – 9:00 PM (Mon-Sun)" },
    latitude: 11.0267,
    longitude: 77.0028,
  },
  {
    id: "pp-03",
    name: "Pickup Point 3 - Saibaba Colony",
    code: "PP-CBE-03",
    address: "NSR Road, Saibaba Colony, Coimbatore, Tamil Nadu 641011",
    phones: ["+91 98430 11223", "0422 245 1003"],
    openingHours: { all: "8:30 AM – 8:30 PM (Mon-Sun)" },
    latitude: 11.0298,
    longitude: 76.9452,
  },
  {
    id: "pp-04",
    name: "Pickup Point 4 - Saravanampatti",
    code: "PP-CBE-04",
    address: "Sathy Main Road, Near IT Tech Park, Saravanampatti, Coimbatore 641035",
    phones: ["+91 98430 11224", "0422 245 1004"],
    openingHours: { all: "8:30 AM – 9:00 PM (Mon-Sun)" },
    latitude: 11.0792,
    longitude: 76.9997,
  },
];

const HERO_SLIDES = [
  {
    index: "01",
    label: "PREMIUM LAUNDRY & DRY CLEANING",
    headline: "Laundry, made a little easier.",
    description: "Professional laundry and dry cleaning, made simple. From everyday wear to your special garments, we take care of every wash.",
    primaryCta: "Find Your Nearest Store",
    primaryTarget: "locations",
    secondaryCta: "Contact Us",
    secondaryTarget: "contact",
    image: IMAGES.hero1,
    alt: "Crisp white and natural linen garments neatly folded in warm daylight",
  },
  {
    index: "02",
    label: "ARTISANAL FABRIC CARE",
    headline: "Every fabric deserves attention.",
    description: "Gentle cleaning. Neat finishing. Careful handling. We make sure your clothes are ready when you need them.",
    primaryCta: "Explore Our Services",
    primaryTarget: "services",
    secondaryCta: "Book Consultation",
    secondaryTarget: "contact",
    image: IMAGES.hero2,
    alt: "Tailored wool suit blazer hanging gracefully on crafted wood",
  },
  {
    index: "03",
    label: "NEIGHBOURHOOD CONVENIENCE",
    headline: "Good care, closer to home.",
    description: "With multiple pickup points, dropping off your clothes is easier than ever. Find a nearby location and leave the rest to us.",
    primaryCta: "Find a Pickup Point",
    primaryTarget: "locations",
    secondaryCta: "How It Works",
    secondaryTarget: "how-it-works",
    image: IMAGES.hero3,
    alt: "Modern aesthetic laundry atelier storefront with natural textures",
  },
];

const SERVICES_DATA = [
  {
    number: "01",
    title: "Wash & Fold",
    description: "Everyday laundry, cleaned and neatly folded.",
    longDesc: "Ideal for daily t-shirts, cotton shirts, trousers, gym wear, towels and everyday linens. Cleaned in softened water with pH-balanced detergents, tumbled dry, and folded ready for your wardrobe.",
    image: IMAGES.serviceWashFold,
    turnaround: "24–48 Hours",
  },
  {
    number: "02",
    title: "Wash & Iron",
    description: "Freshly washed clothes, pressed and ready to wear.",
    longDesc: "Complete gentle wash cycle followed by high-precision steam pressing. Ideal for executive shirts, trousers, kurtas, and uniform garments requiring sharp pleats.",
    image: IMAGES.serviceWashIron,
    turnaround: "24–48 Hours",
  },
  {
    number: "03",
    title: "Dry Cleaning",
    description: "Special care for delicate fabrics, suits and occasion wear.",
    longDesc: "Hydrocarbon eco-friendly solvent care for silks, wools, blazers, designer suits, lehengas, and garments labeled Dry Clean Only. Gentle on delicate fibers.",
    image: IMAGES.serviceDryClean,
    turnaround: "48–72 Hours",
  },
  {
    number: "04",
    title: "Steam Ironing",
    description: "A neat finish for your everyday outfits.",
    longDesc: "Industrial high-pressure steam pressing on vacuum tables to eliminate stubborn wrinkles while preserving fabric texture, sheen, and fiber elasticity.",
    image: IMAGES.serviceSteamIron,
    turnaround: "Same Day / 24h",
  },
  {
    number: "05",
    title: "Stain Removal",
    description: "Extra attention for stubborn marks and stains.",
    longDesc: "Targeted pre-spotting and specialized biological treatment for collar grime, oil marks, coffee stains, ink, and cosmetic residues without fabric discoloration.",
    image: IMAGES.serviceStain,
    turnaround: "48 Hours",
  },
  {
    number: "06",
    title: "Special Garment Care",
    description: "Care for sarees, dresses, curtains, blankets and more.",
    longDesc: "Dedicated artisanal cleaning protocols for Kanchipuram silk sarees, embellished ethnic wear, heavy curtains, quilts, comforters, and pure wool blankets.",
    image: IMAGES.serviceSpecial,
    turnaround: "48–72 Hours",
  },
];

const FAQS_DATA = [
  {
    q: "1. Where can I drop off my clothes?",
    a: "You can visit any of our available Fabricare pickup points across Coimbatore. Choose the location most convenient for you.",
  },
  {
    q: "2. Do you offer dry cleaning?",
    a: "Yes. We offer dry cleaning along with regular laundry, wash and fold, steam ironing and special garment care.",
  },
  {
    q: "3. Where are the clothes cleaned?",
    a: "All garments collected from our pickup points are routed via dedicated logistics to our central processing facility for cleaning, finishing, and dual-operator quality checks.",
  },
  {
    q: "4. How long does the cleaning process take?",
    a: "Processing time depends on the garment and service selected. Standard services take 24 to 48 hours. Our team shares the expected collection date when your order is registered.",
  },
  {
    q: "5. Can I check my order status?",
    a: "Yes. Use our online tracking portal by entering your mobile number or order number, or contact your pickup point directly for real-time updates.",
  },
  {
    q: "6. Do you accept delicate garments?",
    a: "Yes. We accept delicate garments and assess their care requirements before processing. Our specialists review fabric composition and embellishments before treatment.",
  },
  {
    q: "7. Can I pay when I collect my clothes?",
    a: "Yes. We support both advance payment at drop-off and Pay Later upon collection. Payment options include Cash, UPI (Google Pay, PhonePe, Paytm), and Credit/Debit cards.",
  },
  {
    q: "8. How do I find the nearest pickup point?",
    a: "Visit our locations section below to view store addresses, contact phone numbers, operating hours, and instant Google Maps directions.",
  },
  {
    q: "9. Do you offer bulk laundry services?",
    a: "Yes. We cater to clinics, boutique hotels, spas, sports clubs, and corporate laundry requirements. Contact our team to discuss recurring schedules.",
  },
  {
    q: "10. What if a garment has a stain or damage?",
    a: "Please inform our counter staff when handing over your garment. We will record its condition, photograph any pre-existing marks, and print specific care instructions on your tag.",
  },
];

export default function EditorialLandingPage() {
  // Navigation & Scroll State
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Hero Carousel State
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  // Service Detail Modal State
  const [activeServiceModal, setActiveServiceModal] = useState<(typeof SERVICES_DATA)[0] | null>(null);

  // Locations State
  const [locations, setLocations] = useState<LocationItem[]>(DEFAULT_LOCATIONS);
  const [locationSearch, setLocationSearch] = useState("");
  const [selectedLocation, setSelectedLocation] = useState<LocationItem | null>(DEFAULT_LOCATIONS[0]);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");

  // FAQ Accordion State
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Legal Modal State
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);

  // Contact Form State (B2B First)
  const [formType, setFormType] = useState<"B2B" | "RETAIL">("B2B");
  const [contactState, setContactState] = useState({
    name: "",
    mobile: "",
    email: "",
    companyName: "",
    industry: "Hotels & Hospitality",
    estimatedVolume: "1,500 – 5,000 pcs / month",
    services: [
      "Commercial Linen & Bedding Care",
      "Staff & Executive Uniform Pressing",
    ] as string[],
    cityZone: "Coimbatore Central / R.S. Puram",
    pickupPointId: "",
    service: "Wash & Fold",
    message: "",
    honeypot: "",
  });
  const [proposalRef, setProposalRef] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.body.style.overflow = mobileDrawerOpen ? "hidden" : "";
    }
  }, [mobileDrawerOpen]);

  // Header scroll detection
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Fetch real locations from public backend
  useEffect(() => {
    fetch("/api/public/locations")
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.locations) && d.locations.length > 0) {
          const merged = d.locations.map((loc: any, idx: number) => {
            const fallback = DEFAULT_LOCATIONS[idx % DEFAULT_LOCATIONS.length];
            return {
              id: loc.id,
              name: loc.name || fallback.name,
              code: loc.code || fallback.code,
              address: loc.address || fallback.address,
              phones: loc.phones && loc.phones.length > 0 ? loc.phones : fallback.phones,
              openingHours: loc.openingHours || fallback.openingHours,
              latitude: loc.latitude || fallback.latitude,
              longitude: loc.longitude || fallback.longitude,
            };
          });
          setLocations(merged);
          setSelectedLocation(merged[0]);
        }
      })
      .catch(() => {});
  }, []);

  // Hero carousel auto-timer
  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % HERO_SLIDES.length);
  }, []);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 6500);
    return () => clearInterval(interval);
  }, [isPaused, nextSlide]);

  // Pause carousel when tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsPaused(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Keyboard navigation for hero carousel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nextSlide();
      if (e.key === "ArrowLeft") prevSlide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nextSlide, prevSlide]);

  // Touch swipe handling
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 50) nextSlide();
    if (diff < -50) prevSlide();
    touchStartX.current = null;
  };

  const scrollTo = (id: string) => {
    setMobileDrawerOpen(false);
    const target = document.getElementById(id);
    if (target) {
      const topOffset = 80;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - topOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  // Filter locations
  const filteredLocations = locations.filter((loc) => {
    const q = locationSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      loc.name.toLowerCase().includes(q) ||
      loc.code.toLowerCase().includes(q) ||
      (loc.address && loc.address.toLowerCase().includes(q))
    );
  });

  // Contact form submission (B2B First)
  async function handleSubmitContact(e: React.FormEvent) {
    e.preventDefault();
    if (contactState.honeypot) return; // Anti-spam bot trap
    if (!contactState.name.trim() || !contactState.mobile.trim() || !contactState.message.trim()) {
      setSubmitError("Please provide your name, mobile number, and requirements.");
      return;
    }
    if (formType === "B2B" && !contactState.companyName.trim()) {
      setSubmitError("Please provide your company or establishment name.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: contactState.name,
          mobile: contactState.mobile,
          email: contactState.email,
          companyName: formType === "B2B" ? contactState.companyName : "",
          industry: formType === "B2B" ? contactState.industry : "",
          estimatedVolume: formType === "B2B" ? contactState.estimatedVolume : "",
          services: formType === "B2B" ? contactState.services : [contactState.service],
          cityZone: formType === "B2B" ? contactState.cityZone : "",
          pickupPointId: contactState.pickupPointId,
          service: contactState.service,
          message: contactState.message,
          isB2B: formType === "B2B",
        }),
      });

      const d = await res.json();
      if (!res.ok) {
        setSubmitError(d.error || "Failed to submit inquiry. Please try again.");
      } else {
        setSubmitSuccess(true);
        setProposalRef(d.proposalNumber || null);
        setContactState((prev) => ({
          ...prev,
          name: "",
          mobile: "",
          email: "",
          companyName: "",
          message: "",
          honeypot: "",
        }));
      }
    } catch {
      setSubmitError("Network connection error. Please try again or call our corporate desk.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      style={{
        backgroundColor: TOKENS.ivory,
        color: TOKENS.charcoal,
        fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif",
        minHeight: "100vh",
        overflowX: "hidden",
      }}
    >
      {/* ─── 1. MINIMAL EDITORIAL HEADER ─── */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          backgroundColor: "#F8F7F3",
          backdropFilter: "blur(12px)",
          borderBottom: `1px solid ${TOKENS.border}`,
          transition: "padding 0.25s ease",
          padding: isScrolled ? "12px 0" : "18px 0",
        }}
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
          {/* Brand Logo */}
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
                fontSize: 21,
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

          {/* Desktop Navigation Links */}
          <nav
            style={{
              display: "none",
              gap: 32,
              alignItems: "center",
            }}
            className="fabricare-desktop-menu"
          >
            {[
              { label: "Services", id: "services" },
              { label: "How It Works", id: "how-it-works" },
              { label: "Locations", id: "locations" },
              { label: "About", id: "about" },
              { label: "Commercial B2B", id: "contact" },
              { label: "Contact", id: "contact" },
            ].map((link) => (
              <button
                key={link.id + link.label}
                onClick={() => scrollTo(link.id)}
                className="fabricare-nav-link"
                style={{
                  background: "none",
                  border: "none",
                  padding: "6px 0",
                  fontSize: 14,
                  fontWeight: 500,
                  color: TOKENS.charcoal,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  position: "relative",
                  transition: "color 0.2s ease",
                }}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Right Header Actions */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Link
              href="/admin"
              style={{
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: TOKENS.forest,
                padding: "8px 14px",
                borderRadius: 8,
                backgroundColor: TOKENS.sageLight,
                border: `1px solid ${TOKENS.sage}`,
                transition: "all 0.2s ease",
              }}
              className="fabricare-hide-mobile"
            >
              <Icons.Shield size={14} />
              <span>Business App</span>
            </Link>

            <Link
              href="/track"
              style={{
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                fontSize: 13,
                fontWeight: 500,
                color: TOKENS.charcoal,
                padding: "8px 14px",
                borderRadius: 8,
                backgroundColor: "transparent",
                border: `1px solid ${TOKENS.border}`,
                transition: "all 0.2s ease",
              }}
              className="fabricare-hide-mobile"
            >
              <Icons.Search size={14} />
              <span>Track Order</span>
            </Link>

            <button
              onClick={() => scrollTo("contact")}
              style={{
                padding: "10px 18px",
                borderRadius: 9999,
                backgroundColor: TOKENS.forest,
                color: TOKENS.white,
                border: "none",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                fontFamily: "inherit",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                transition: "background-color 0.2s ease",
              }}
              className="fabricare-hide-mobile"
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forestHover)}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forest)}
            >
              <span>Get Proposal</span>
              <Icons.ArrowRight size={13} />
            </button>

            {/* Mobile Hamburger Drawer Button */}
            <button
              onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)}
              className="fabricare-mobile-drawer-toggle"
              aria-label="Toggle navigation menu"
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
                color: TOKENS.charcoal,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              {mobileDrawerOpen ? <Icons.Close size={20} /> : <Icons.Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* ─── FULL VIEWPORT MOBILE NAVIGATION DRAWER (OUTSIDE HEADER TO PREVENT CLIPPING) ─── */}
      {mobileDrawerOpen && (
        <div
          className="fabricare-mobile-drawer"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            backgroundColor: "#F8F7F3",
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {/* Top Bar inside Drawer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "18px 20px",
              borderBottom: `1px solid ${TOKENS.border}`,
              backgroundColor: "#F8F7F3",
              position: "sticky",
              top: 0,
              zIndex: 10,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: TOKENS.forest,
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
            </div>

            <button
              onClick={() => setMobileDrawerOpen(false)}
              aria-label="Close navigation menu"
              style={{
                width: 42,
                height: 42,
                borderRadius: 10,
                border: `1px solid ${TOKENS.border}`,
                backgroundColor: TOKENS.white,
                color: TOKENS.charcoal,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Icons.Close size={20} />
            </button>
          </div>

          {/* Drawer Menu Links */}
          <div style={{ padding: "24px 20px", display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              { label: "Our Services", id: "services" },
              { label: "Commercial B2B Laundry", id: "contact" },
              { label: "How It Works", id: "how-it-works" },
              { label: "Pickup Locations", id: "locations" },
              { label: "About Fabricare", id: "about" },
              { label: "Why Choose Us", id: "why-fabricare" },
              { label: "FAQs", id: "faqs" },
              { label: "Contact & Inquiries", id: "contact" },
            ].map((link) => (
              <button
                key={link.id + link.label}
                onClick={() => scrollTo(link.id)}
                style={{
                  background: "none",
                  border: "none",
                  textAlign: "left",
                  fontSize: 18,
                  fontWeight: 600,
                  color: TOKENS.charcoal,
                  cursor: "pointer",
                  padding: "10px 0",
                  fontFamily: "inherit",
                  borderBottom: `1px solid ${TOKENS.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>{link.label}</span>
                <Icons.ArrowRight size={14} />
              </button>
            ))}
          </div>

          {/* Drawer Action Buttons */}
          <div style={{ padding: "16px 20px 40px", display: "flex", flexDirection: "column", gap: 12, marginTop: "auto" }}>
            <Link
              href="/admin"
              onClick={() => setMobileDrawerOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "14px",
                borderRadius: 10,
                backgroundColor: TOKENS.forest,
                color: TOKENS.white,
                textDecoration: "none",
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <Icons.Shield size={16} />
              <span>Business Manager App</span>
            </Link>

            <Link
              href="/track"
              onClick={() => setMobileDrawerOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "14px",
                borderRadius: 10,
                backgroundColor: TOKENS.white,
                color: TOKENS.charcoal,
                border: `1px solid ${TOKENS.border}`,
                textDecoration: "none",
                fontWeight: 600,
                fontSize: 14,
              }}
            >
              <Icons.Search size={16} />
              <span>Track Your Order</span>
            </Link>

            <Link
              href="/pos"
              onClick={() => setMobileDrawerOpen(false)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "12px",
                borderRadius: 10,
                backgroundColor: "transparent",
                color: TOKENS.charcoalLight,
                textDecoration: "none",
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              <span>Counter POS Terminal &rarr;</span>
            </Link>
          </div>
        </div>
      )}

      <main>
        {/* ─── 2. HERO IMAGE SLIDER (UNSTUDIO-INSPIRED CAROUSEL) ─── */}
        <section
          id="hero"
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "clamp(16px, 2.5vw, 32px) clamp(20px, 4.5vw, 64px) clamp(48px, 6vw, 84px)",
          }}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            style={{
              position: "relative",
              borderRadius: "clamp(16px, 2vw, 24px)",
              overflow: "hidden",
              minHeight: "clamp(580px, 78vh, 740px)",
              backgroundColor: TOKENS.forest,
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            {/* Background Slides with Crossfade & Subtle Ken Burns */}
            {HERO_SLIDES.map((slide, idx) => {
              const isActive = currentSlide === idx;
              return (
                <div
                  key={slide.index}
                  style={{
                    position: "absolute",
                    inset: 0,
                    opacity: isActive ? 1 : 0,
                    transition: "opacity 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
                    zIndex: isActive ? 1 : 0,
                    pointerEvents: isActive ? "auto" : "none",
                  }}
                >
                  <img
                    src={slide.image}
                    alt={slide.alt}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: isActive ? "scale(1.0)" : "scale(1.04)",
                      transition: "transform 7s ease-out",
                    }}
                  />
                  {/* Subtle editorial scrim for high contrast and legibility */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "linear-gradient(to top, rgba(25, 59, 50, 0.92) 0%, rgba(25, 59, 50, 0.45) 45%, rgba(0, 0, 0, 0.15) 100%)",
                    }}
                  />
                </div>
              );
            })}

            {/* Slide Content Overlay */}
            <div
              style={{
                position: "relative",
                zIndex: 2,
                padding: "clamp(28px, 5vw, 64px)",
                maxWidth: 820,
                color: TOKENS.white,
              }}
            >
              {/* Category Eyebrow */}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "4px 12px",
                  borderRadius: 9999,
                  backgroundColor: "rgba(248, 247, 243, 0.16)",
                  backdropFilter: "blur(8px)",
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: TOKENS.sage,
                  marginBottom: 20,
                }}
              >
                <span>{HERO_SLIDES[currentSlide].label}</span>
              </div>

              {/* Large Headline */}
              <h1
                key={`headline-${currentSlide}`}
                className="fabricare-fade-up"
                style={{
                  fontSize: "clamp(34px, 5.2vw, 64px)",
                  fontWeight: 700,
                  letterSpacing: "-0.03em",
                  lineHeight: 1.1,
                  margin: "0 0 16px",
                  color: TOKENS.white,
                }}
              >
                {HERO_SLIDES[currentSlide].headline}
              </h1>

              {/* Short Description */}
              <p
                key={`desc-${currentSlide}`}
                className="fabricare-fade-up-delay-1"
                style={{
                  fontSize: "clamp(15px, 1.8vw, 19px)",
                  fontWeight: 400,
                  lineHeight: 1.55,
                  color: "rgba(248, 247, 243, 0.88)",
                  maxWidth: 620,
                  margin: "0 0 28px",
                }}
              >
                {HERO_SLIDES[currentSlide].description}
              </p>

              {/* Action Buttons */}
              <div
                key={`cta-${currentSlide}`}
                className="fabricare-fade-up-delay-2"
                style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}
              >
                <button
                  onClick={() => scrollTo(HERO_SLIDES[currentSlide].primaryTarget)}
                  style={{
                    padding: "13px 26px",
                    borderRadius: 9999,
                    backgroundColor: TOKENS.white,
                    color: TOKENS.forest,
                    border: "none",
                    fontWeight: 600,
                    fontSize: 14,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontFamily: "inherit",
                    transition: "transform 0.2s ease, background-color 0.2s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = TOKENS.ivory)}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = TOKENS.white)}
                >
                  <span>{HERO_SLIDES[currentSlide].primaryCta}</span>
                  <Icons.ArrowRight size={14} />
                </button>

                {HERO_SLIDES[currentSlide].secondaryCta && (
                  <button
                    onClick={() => scrollTo(HERO_SLIDES[currentSlide].secondaryTarget)}
                    style={{
                      padding: "13px 24px",
                      borderRadius: 9999,
                      backgroundColor: "rgba(248, 247, 243, 0.12)",
                      color: TOKENS.white,
                      border: "1px solid rgba(248, 247, 243, 0.3)",
                      fontWeight: 500,
                      fontSize: 14,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      fontFamily: "inherit",
                      backdropFilter: "blur(6px)",
                      transition: "background-color 0.2s ease",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.22)")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.12)")}
                  >
                    <span>{HERO_SLIDES[currentSlide].secondaryCta}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Slider Floating Controls (Responsive: Top-Right on Mobile, Bottom-Right on Desktop) */}
            <div
              className="fabricare-hero-controls"
              style={{
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                gap: 10,
                backgroundColor: "rgba(25, 59, 50, 0.75)",
                backdropFilter: "blur(12px)",
                padding: "8px 14px",
                borderRadius: 9999,
                border: "1px solid rgba(248, 247, 243, 0.2)",
              }}
            >
              {/* Slide Counter */}
              <span
                style={{
                  fontFamily: "monospace",
                  fontSize: 12,
                  fontWeight: 600,
                  color: TOKENS.white,
                  letterSpacing: "0.1em",
                }}
              >
                0{currentSlide + 1} / 0{HERO_SLIDES.length}
              </span>

              {/* Progress Line */}
              <div
                style={{
                  width: 44,
                  height: 3,
                  backgroundColor: "rgba(248, 247, 243, 0.25)",
                  borderRadius: 2,
                  overflow: "hidden",
                }}
              >
                <div
                  key={`progress-${currentSlide}`}
                  style={{
                    height: "100%",
                    backgroundColor: TOKENS.white,
                    width: isPaused ? "100%" : "0%",
                    animation: isPaused ? "none" : "progressFill 6.5s linear forwards",
                  }}
                />
              </div>

              {/* Arrow Buttons */}
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  onClick={prevSlide}
                  aria-label="Previous slide"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    backgroundColor: "rgba(248, 247, 243, 0.18)",
                    color: TOKENS.white,
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "background-color 0.2s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.32)")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.18)")}
                >
                  <Icons.ArrowLeft size={14} />
                </button>
                <button
                  onClick={nextSlide}
                  aria-label="Next slide"
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: "50%",
                    backgroundColor: "rgba(248, 247, 243, 0.18)",
                    color: TOKENS.white,
                    border: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    transition: "background-color 0.2s ease",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.32)")}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "rgba(248, 247, 243, 0.18)")}
                >
                  <Icons.ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 2. MULTIPLE PICKUP POINTS (LOCATION FINDER & INTERACTIVE MAP) ─── */}
        <section
          id="locations"
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
            borderTop: `1px solid ${TOKENS.border}`,
          }}
        >
          {/* Header */}
          <div style={{ marginBottom: "clamp(32px, 4vw, 56px)" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginBottom: 12,
              }}
            >
              02 · MULTIPLE PICKUP POINTS
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                flexWrap: "wrap",
                gap: 20,
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "clamp(28px, 4vw, 46px)",
                    fontWeight: 700,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.2,
                    color: TOKENS.forest,
                    margin: "0 0 10px",
                  }}
                >
                  We&apos;re closer than you think.
                </h2>
                <p style={{ fontSize: 15, color: TOKENS.charcoalLight, margin: 0, maxWidth: 600 }}>
                  Finding a convenient laundry service should be easy. Visit any of our pickup points to drop off your garments and collect them once they&apos;re ready.
                </p>
              </div>

              {/* Mobile View Toggle */}
              <div
                style={{
                  display: "flex",
                  gap: 6,
                  backgroundColor: TOKENS.surfaceSubtle,
                  padding: 4,
                  borderRadius: 8,
                  border: `1px solid ${TOKENS.border}`,
                }}
                className="fabricare-show-mobile"
              >
                <button
                  onClick={() => setViewMode("list")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 6,
                    border: "none",
                    backgroundColor: viewMode === "list" ? TOKENS.white : "transparent",
                    color: TOKENS.charcoal,
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  List
                </button>
                <button
                  onClick={() => setViewMode("map")}
                  style={{
                    padding: "6px 14px",
                    borderRadius: 6,
                    border: "none",
                    backgroundColor: viewMode === "map" ? TOKENS.white : "transparent",
                    color: TOKENS.charcoal,
                    fontWeight: 600,
                    fontSize: 12,
                    cursor: "pointer",
                  }}
                >
                  Map View
                </button>
              </div>
            </div>
          </div>

          {/* Split Layout: Search & Cards (Left) + Interactive Visual Map (Right) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 480px), 1fr))",
              gap: 32,
              alignItems: "start",
            }}
          >
            {/* Left Column: Search & Dynamic Location Cards */}
            <div style={{ display: viewMode === "map" ? "none" : "flex", flexDirection: "column", gap: 16 }} className="fabricare-locations-column">
              {/* Search Bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: TOKENS.white,
                  border: `1px solid ${TOKENS.border}`,
                  borderRadius: 12,
                  padding: "6px 16px",
                  gap: 12,
                }}
              >
                <div style={{ color: TOKENS.charcoalMuted }}>
                  <Icons.Search size={16} />
                </div>
                <input
                  type="text"
                  value={locationSearch}
                  onChange={(e) => setLocationSearch(e.target.value)}
                  placeholder="Search by area, road, or store code..."
                  style={{
                    width: "100%",
                    padding: "10px 0",
                    border: "none",
                    outline: "none",
                    backgroundColor: "transparent",
                    fontSize: 14,
                    color: TOKENS.charcoal,
                    fontFamily: "inherit",
                  }}
                />
                {locationSearch && (
                  <button
                    onClick={() => setLocationSearch("")}
                    style={{ background: "none", border: "none", color: TOKENS.charcoalMuted, cursor: "pointer", padding: 0 }}
                  >
                    <Icons.Close size={14} />
                  </button>
                )}
              </div>

              {/* Dynamic Location Cards */}
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {filteredLocations.length === 0 ? (
                  <div
                    style={{
                      padding: 40,
                      textAlign: "center",
                      backgroundColor: TOKENS.white,
                      borderRadius: 12,
                      border: `1px solid ${TOKENS.border}`,
                      color: TOKENS.charcoalMuted,
                      fontSize: 14,
                    }}
                  >
                    No pickup points found matching &quot;{locationSearch}&quot;.
                  </div>
                ) : (
                  filteredLocations.map((loc) => {
                    const isSelected = selectedLocation?.id === loc.id;
                    const phone = loc.phones && loc.phones.length > 0 ? loc.phones[0] : "+91 98430 11221";
                    const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${loc.name} ${loc.address || "Coimbatore"}`)}`;

                    return (
                      <div
                        key={loc.id}
                        onClick={() => setSelectedLocation(loc)}
                        style={{
                          backgroundColor: TOKENS.white,
                          borderRadius: 14,
                          border: `1px solid ${isSelected ? TOKENS.forest : TOKENS.border}`,
                          padding: "20px 22px",
                          cursor: "pointer",
                          transition: "all 0.2s ease",
                          position: "relative",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                          <h3 style={{ fontSize: 17, fontWeight: 600, color: TOKENS.forest, margin: 0 }}>
                            {loc.name}
                          </h3>
                          <span
                            style={{
                              fontFamily: "monospace",
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "2px 8px",
                              borderRadius: 4,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoalLight,
                              border: `1px solid ${TOKENS.border}`,
                            }}
                          >
                            {loc.code}
                          </span>
                        </div>

                        <div style={{ fontSize: 13, color: TOKENS.charcoalLight, lineHeight: 1.5, marginBottom: 12 }}>
                          {loc.address || "Coimbatore, Tamil Nadu"}
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, fontSize: 12, color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                          <div>
                            <strong>Hours:</strong> {loc.openingHours?.all || "8:00 AM – 9:00 PM (Daily)"}
                          </div>
                          <div>
                            <strong>Phone:</strong> {phone}
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: 10, borderTop: `1px solid ${TOKENS.border}`, paddingTop: 14 }}>
                          <a
                            href={directionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              flex: 1,
                              padding: "8px 12px",
                              borderRadius: 8,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoal,
                              border: `1px solid ${TOKENS.border}`,
                              fontSize: 12,
                              fontWeight: 600,
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 6,
                            }}
                          >
                            <Icons.Navigation size={13} />
                            <span>Get Directions</span>
                          </a>

                          <a
                            href={`tel:${phone.replace(/\s+/g, "")}`}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              flex: 1,
                              padding: "8px 12px",
                              borderRadius: 8,
                              backgroundColor: TOKENS.forest,
                              color: TOKENS.white,
                              border: "none",
                              fontSize: 12,
                              fontWeight: 600,
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              gap: 6,
                            }}
                          >
                            <Icons.Phone size={13} />
                            <span>Call Now</span>
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Stylized Minimal Visual Map */}
            <div
              style={{
                backgroundColor: TOKENS.white,
                borderRadius: 20,
                border: `1px solid ${TOKENS.border}`,
                overflow: "hidden",
                height: "clamp(460px, 60vh, 620px)",
                position: "sticky",
                top: 100,
                display: "flex",
                flexDirection: "column",
              }}
            >
              {/* Map Canvas Visual Representation */}
              <div
                style={{
                  flexGrow: 1,
                  backgroundColor: "#EFEFE8",
                  position: "relative",
                  backgroundImage: "radial-gradient(#D6D5CB 1.5px, transparent 1.5px)",
                  backgroundSize: "28px 28px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Visual Store Pins Overlay */}
                <div style={{ position: "absolute", inset: 0, padding: 32 }}>
                  {filteredLocations.map((loc, idx) => {
                    const isSelected = selectedLocation?.id === loc.id;
                    // Positions distributed nicely for visual presentation
                    const positions = [
                      { top: "32%", left: "36%" },
                      { top: "45%", left: "62%" },
                      { top: "60%", left: "28%" },
                      { top: "25%", left: "68%" },
                    ];
                    const pos = positions[idx % positions.length];

                    return (
                      <div
                        key={loc.id}
                        onClick={() => setSelectedLocation(loc)}
                        style={{
                          position: "absolute",
                          ...pos,
                          transform: "translate(-50%, -50%)",
                          cursor: "pointer",
                          zIndex: isSelected ? 10 : 2,
                          transition: "transform 0.2s ease",
                        }}
                      >
                        <div
                          style={{
                            padding: "6px 12px",
                            borderRadius: 9999,
                            backgroundColor: isSelected ? TOKENS.forest : TOKENS.white,
                            color: isSelected ? TOKENS.white : TOKENS.charcoal,
                            border: `1.5px solid ${isSelected ? TOKENS.forest : TOKENS.borderDark}`,
                            boxShadow: "0 6px 16px rgba(36, 38, 34, 0.12)",
                            fontSize: 12,
                            fontWeight: 600,
                            display: "flex",
                            alignItems: "center",
                            gap: 6,
                            whiteSpace: "nowrap",
                          }}
                        >
                          <div
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              backgroundColor: isSelected ? TOKENS.sage : TOKENS.forest,
                            }}
                          />
                          <span>{loc.code}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Central Map Watermark */}
                <div
                  style={{
                    textAlign: "center",
                    color: "rgba(36, 38, 34, 0.2)",
                    fontWeight: 700,
                    letterSpacing: "0.2em",
                    fontSize: 24,
                    textTransform: "uppercase",
                    userSelect: "none",
                  }}
                >
                  COIMBATORE
                </div>
              </div>

              {/* Selected Location Details Strip */}
              {selectedLocation && (
                <div
                  style={{
                    padding: "18px 24px",
                    backgroundColor: TOKENS.white,
                    borderTop: `1px solid ${TOKENS.border}`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: TOKENS.forest }}>
                      {selectedLocation.name}
                    </div>
                    <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginTop: 2 }}>
                      {selectedLocation.address || "Coimbatore, Tamil Nadu"}
                    </div>
                  </div>

                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${selectedLocation.name} ${selectedLocation.address || "Coimbatore"}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: "8px 16px",
                      borderRadius: 9999,
                      backgroundColor: TOKENS.forest,
                      color: TOKENS.white,
                      fontSize: 12,
                      fontWeight: 600,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <span>Open in Maps</span>
                    <Icons.ExternalLink size={12} />
                  </a>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ─── 3. INTRODUCTION SECTION (ASYMMETRICAL TWO-COLUMN) ─── */}
        <section
          id="about"
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
            borderTop: `1px solid ${TOKENS.border}`,
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
              gap: "clamp(36px, 6vw, 80px)",
              alignItems: "center",
            }}
          >
            {/* Left Column: Typography & Story */}
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: TOKENS.charcoalMuted,
                  marginBottom: 16,
                }}
              >
                01 · THE PHILOSOPHY
              </div>

              <h2
                style={{
                  fontSize: "clamp(30px, 4vw, 50px)",
                  fontWeight: 700,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.18,
                  color: TOKENS.forest,
                  margin: "0 0 24px",
                }}
              >
                Good clothes deserve <br />
                good care.
              </h2>

              <p
                style={{
                  fontSize: "clamp(16px, 1.8vw, 18px)",
                  fontWeight: 400,
                  lineHeight: 1.7,
                  color: TOKENS.charcoalLight,
                  margin: "0 0 20px",
                }}
              >
                Laundry is part of everyday life. We make it easier.
              </p>

              <p
                style={{
                  fontSize: "clamp(14px, 1.5vw, 16px)",
                  lineHeight: 1.75,
                  color: TOKENS.charcoalMuted,
                  margin: "0 0 36px",
                }}
              >
                Fabricare offers reliable laundry, ironing and dry-cleaning services with careful handling and convenient collection points. From daily clothes to delicate fabrics, we keep things clean, simple and hassle-free.
              </p>

              {/* Editorial Metric Points */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 16,
                  paddingTop: 24,
                  borderTop: `1px solid ${TOKENS.border}`,
                }}
              >
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: TOKENS.forest, fontFamily: "monospace" }}>04+</div>
                  <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginTop: 4 }}>Neighbourhood Stores</div>
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: TOKENS.forest, fontFamily: "monospace" }}>100%</div>
                  <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginTop: 4 }}>Centralized Plant QC</div>
                </div>
                <div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: TOKENS.forest, fontFamily: "monospace" }}>24–48h</div>
                  <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginTop: 4 }}>Reliable Turnaround</div>
                </div>
              </div>
            </div>

            {/* Right Column: Large Supporting Photograph */}
            <div>
              <div
                style={{
                  borderRadius: "clamp(16px, 2vw, 20px)",
                  overflow: "hidden",
                  backgroundColor: TOKENS.white,
                  border: `1px solid ${TOKENS.border}`,
                  position: "relative",
                  boxShadow: "0 20px 40px -15px rgba(36, 38, 34, 0.05)",
                }}
              >
                <img
                  src={IMAGES.intro}
                  alt="Garment specialist inspecting fabric seam"
                  loading="lazy"
                  style={{
                    width: "100%",
                    height: "clamp(380px, 50vh, 560px)",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
                <div
                  style={{
                    padding: "16px 20px",
                    backgroundColor: TOKENS.white,
                    borderTop: `1px solid ${TOKENS.border}`,
                    fontSize: 12,
                    color: TOKENS.charcoalMuted,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span>Meticulous garment inspection prior to processing</span>
                  <span style={{ fontFamily: "monospace", fontWeight: 600 }}>CBE FACILITY</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── 4. SERVICE CARDS (PREMIUM IMAGE CARDS) ─── */}
        <section
          id="services"
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
            borderTop: `1px solid ${TOKENS.border}`,
          }}
        >
          {/* Section Header */}
          <div style={{ maxWidth: 720, marginBottom: "clamp(36px, 5vw, 56px)" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginBottom: 12,
              }}
            >
              02 · OUR SERVICES
            </div>
            <h2
              style={{
                fontSize: "clamp(28px, 4vw, 46px)",
                fontWeight: 700,
                letterSpacing: "-0.025em",
                lineHeight: 1.2,
                color: TOKENS.forest,
                margin: 0,
              }}
            >
              Care for every kind of clothing.
            </h2>
          </div>

          {/* 6 Image Service Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
              gap: "clamp(20px, 3vw, 32px)",
            }}
          >
            {SERVICES_DATA.map((srv) => (
              <div
                key={srv.number}
                className="fabricare-service-card"
                onClick={() => setActiveServiceModal(srv)}
                style={{
                  backgroundColor: TOKENS.white,
                  borderRadius: 16,
                  border: `1px solid ${TOKENS.border}`,
                  overflow: "hidden",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  transition: "border-color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease",
                }}
              >
                {/* Image Container with Restrained Scale on Hover */}
                <div style={{ overflow: "hidden", height: 260, position: "relative" }}>
                  <img
                    src={srv.image}
                    alt={srv.title}
                    loading="lazy"
                    className="fabricare-card-img"
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      top: 14,
                      left: 14,
                      fontFamily: "monospace",
                      fontSize: 11,
                      fontWeight: 700,
                      backgroundColor: "rgba(248, 247, 243, 0.92)",
                      color: TOKENS.charcoal,
                      padding: "3px 8px",
                      borderRadius: 4,
                      letterSpacing: "0.05em",
                      backdropFilter: "blur(6px)",
                    }}
                  >
                    {srv.number}
                  </span>
                </div>

                {/* Card Content */}
                <div style={{ padding: "22px 24px 24px", display: "flex", flexDirection: "column", flexGrow: 1, justifyContent: "space-between" }}>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 600, color: TOKENS.forest, margin: "0 0 8px" }}>
                      {srv.title}
                    </h3>
                    <p style={{ fontSize: 14, color: TOKENS.charcoalLight, lineHeight: 1.55, margin: 0 }}>
                      {srv.description}
                    </p>
                  </div>

                  {/* Simple Arrow Link */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      marginTop: 22,
                      paddingTop: 16,
                      borderTop: `1px solid ${TOKENS.border}`,
                      fontSize: 12,
                      fontWeight: 600,
                      color: TOKENS.forest,
                    }}
                  >
                    <span>View Care Details</span>
                    <span className="fabricare-arrow-icon" style={{ transition: "transform 0.25s ease" }}>
                      <Icons.ArrowRight size={14} />
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ─── 5. HOW IT WORKS (THREE SIMPLE STEPS) ─── */}
        <section
          id="how-it-works"
          style={{
            backgroundColor: TOKENS.surfaceSubtle,
            borderTop: `1px solid ${TOKENS.border}`,
            borderBottom: `1px solid ${TOKENS.border}`,
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
          }}
        >
          <div style={{ maxWidth: 1440, margin: "0 auto" }}>
            <div style={{ maxWidth: 640, marginBottom: "clamp(36px, 5vw, 64px)" }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: TOKENS.charcoalMuted,
                  marginBottom: 12,
                }}
              >
                03 · THE PROCESS
              </div>
              <h2
                style={{
                  fontSize: "clamp(28px, 4vw, 46px)",
                  fontWeight: 700,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.2,
                  color: TOKENS.forest,
                  margin: "0 0 14px",
                }}
              >
                Three simple steps.
              </h2>
              <p style={{ fontSize: 15, color: TOKENS.charcoalLight, lineHeight: 1.6, margin: 0 }}>
                Garments from every neighbourhood store are routed directly to our centralized eco-facility for professional cleaning and return fresh.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
                gap: 28,
              }}
            >
              {[
                {
                  step: "01",
                  title: "Drop Off",
                  description: "Visit your nearest Fabricare pickup point and hand over your clothes. Our staff registers your preferences, attaches individual garment barcodes, and confirms care details.",
                },
                {
                  step: "02",
                  title: "We Take Care",
                  description: "Your garments are sent to our central facility for cleaning, finishing and quality checks. Industrial steam presses and fabric-matched detergents restore pristine condition.",
                },
                {
                  step: "03",
                  title: "Pick Up Fresh",
                  description: "Collect your clean, neatly finished clothes from your selected pickup point. Simple as that. You receive automated alerts as soon as your batch is packed and ready.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  style={{
                    backgroundColor: TOKENS.white,
                    borderRadius: 16,
                    border: `1px solid ${TOKENS.border}`,
                    padding: "36px 32px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: 40,
                      fontWeight: 700,
                      color: TOKENS.sage,
                      marginBottom: 20,
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {item.step}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 22, fontWeight: 600, color: TOKENS.forest, margin: "0 0 12px" }}>
                      {item.title}
                    </h3>
                    <p style={{ fontSize: 14, color: TOKENS.charcoalLight, lineHeight: 1.7, margin: 0 }}>
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 7. BRAND STORY / GARMENT CARE SECTION ─── */}
        <section
          style={{
            maxWidth: 1440,
            margin: "0 auto",
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
            borderTop: `1px solid ${TOKENS.border}`,
          }}
        >
          {/* Section Heading */}
          <div style={{ maxWidth: 720, marginBottom: "clamp(48px, 6vw, 84px)" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginBottom: 12,
              }}
            >
              05 · THE CRAFT
            </div>
            <h2
              style={{
                fontSize: "clamp(30px, 4.5vw, 52px)",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                color: TOKENS.forest,
                margin: 0,
              }}
            >
              We care for every garment.
            </h2>
          </div>

          {/* Alternating Composition 1: Text Left, Photo Right */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
              gap: "clamp(32px, 6vw, 80px)",
              alignItems: "center",
              marginBottom: "clamp(48px, 6vw, 96px)",
            }}
          >
            <div>
              <h3 style={{ fontSize: "clamp(22px, 2.5vw, 30px)", fontWeight: 600, color: TOKENS.forest, margin: "0 0 16px" }}>
                Fiber Preservation &amp; Gentle Solvents
              </h3>
              <p style={{ fontSize: 15, color: TOKENS.charcoalLight, lineHeight: 1.75, margin: "0 0 16px" }}>
                Your clothes are part of your everyday life and special moments. We treat each fabric according to its specific fiber origin—from natural linens and fine Australian merino wool to delicate silks and modern technical fabrics.
              </p>
              <p style={{ fontSize: 15, color: TOKENS.charcoalMuted, lineHeight: 1.75, margin: 0 }}>
                Our closed-loop hydrocarbon dry cleaning leaves zero chemical odor while maintaining fabric suppleness and drape over years of wear.
              </p>
            </div>
            <div>
              <div style={{ borderRadius: 20, overflow: "hidden", border: `1px solid ${TOKENS.border}` }}>
                <img
                  src={IMAGES.storyCare}
                  alt="Precision seam handling"
                  loading="lazy"
                  style={{ width: "100%", height: 380, objectFit: "cover", display: "block" }}
                />
              </div>
            </div>
          </div>

          {/* Alternating Composition 2: Photo Left, Text Right */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 460px), 1fr))",
              gap: "clamp(32px, 6vw, 80px)",
              alignItems: "center",
            }}
          >
            <div style={{ order: 2 }}>
              <h3 style={{ fontSize: "clamp(22px, 2.5vw, 30px)", fontWeight: 600, color: TOKENS.forest, margin: "0 0 16px" }}>
                Full Traceability from Counter to Closet
              </h3>
              <p style={{ fontSize: 15, color: TOKENS.charcoalLight, lineHeight: 1.75, margin: "0 0 16px" }}>
                We handle them with attention, from the moment you drop them off to the moment you collect them. Thermal barcode tags track each item through automated sorting, wash selection, steam pressing, and final QC inspection.
              </p>
              <p style={{ fontSize: 15, color: TOKENS.charcoalMuted, lineHeight: 1.75, margin: 0 }}>
                Every garment is sealed in breathable protective packaging to ensure pristine freshness until you open your wardrobe.
              </p>
            </div>
            <div style={{ order: 1 }}>
              <div style={{ borderRadius: 20, overflow: "hidden", border: `1px solid ${TOKENS.border}` }}>
                <img
                  src={IMAGES.storyFacility}
                  alt="Clean automated facility"
                  loading="lazy"
                  style={{ width: "100%", height: 380, objectFit: "cover", display: "block" }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ─── 8. WHY FABRICARE (CLEAN FEATURE GRID) ─── */}
        <section
          id="why-fabricare"
          style={{
            backgroundColor: TOKENS.surfaceSubtle,
            borderTop: `1px solid ${TOKENS.border}`,
            borderBottom: `1px solid ${TOKENS.border}`,
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
          }}
        >
          <div style={{ maxWidth: 1440, margin: "0 auto" }}>
            <div style={{ maxWidth: 720, marginBottom: "clamp(36px, 5vw, 64px)" }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: TOKENS.charcoalMuted,
                  marginBottom: 12,
                }}
              >
                06 · WHY FABRICARE
              </div>
              <h2
                style={{
                  fontSize: "clamp(28px, 4vw, 46px)",
                  fontWeight: 700,
                  letterSpacing: "-0.025em",
                  lineHeight: 1.2,
                  color: TOKENS.forest,
                  margin: 0,
                }}
              >
                Clean clothes. Clear service. Care you can trust.
              </h2>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))",
                gap: 24,
              }}
            >
              {[
                {
                  title: "Convenient Locations",
                  desc: "Multiple neighbourhood pickup points make dropping off and collecting clothes effortless.",
                },
                {
                  title: "Careful Handling",
                  desc: "Every garment receives individual barcode tracking and attention throughout every stage of the cleaning process.",
                },
                {
                  title: "Centralised Quality Control",
                  desc: "All cleaning and finishing are handled under standardized inspection gates at our central facility.",
                },
                {
                  title: "Reliable Service",
                  desc: "We keep you informed about your order and collection status with transparent alerts.",
                },
                {
                  title: "Fair Pricing",
                  desc: "Clear service rates without hidden weight markups or unexpected surprises.",
                },
                {
                  title: "Everyday Convenience",
                  desc: "From regular daily laundry to special garments and heirlooms, we are here to help.",
                },
              ].map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: TOKENS.white,
                    borderRadius: 14,
                    border: `1px solid ${TOKENS.border}`,
                    padding: "32px 28px",
                  }}
                >
                  <div
                    style={{
                      fontFamily: "monospace",
                      fontSize: 12,
                      fontWeight: 700,
                      color: TOKENS.sage,
                      marginBottom: 14,
                      letterSpacing: "0.1em",
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 600, color: TOKENS.forest, margin: "0 0 10px" }}>
                    {item.title}
                  </h3>
                  <p style={{ fontSize: 14, color: TOKENS.charcoalLight, lineHeight: 1.65, margin: 0 }}>
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ─── 9. FAQ SECTION (MINIMAL EXPANDABLE ACCORDION) ─── */}
        <section
          id="faqs"
          style={{
            maxWidth: 1000,
            margin: "0 auto",
            padding: "clamp(60px, 8vw, 120px) clamp(20px, 4.5vw, 64px)",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: "clamp(36px, 5vw, 56px)" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: TOKENS.charcoalMuted,
                marginBottom: 12,
              }}
            >
              07 · QUESTIONS &amp; ANSWERS
            </div>
            <h2
              style={{
                fontSize: "clamp(28px, 4vw, 44px)",
                fontWeight: 700,
                letterSpacing: "-0.025em",
                lineHeight: 1.2,
                color: TOKENS.forest,
                margin: 0,
              }}
            >
              Frequently asked questions.
            </h2>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            {FAQS_DATA.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  style={{
                    borderBottom: `1px solid ${TOKENS.border}`,
                    padding: "20px 0",
                  }}
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    style={{
                      width: "100%",
                      background: "none",
                      border: "none",
                      padding: 0,
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      textAlign: "left",
                      color: TOKENS.forest,
                      fontSize: "clamp(16px, 1.8vw, 18px)",
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      gap: 16,
                    }}
                  >
                    <span>{faq.q}</span>
                    <span
                      style={{
                        fontFamily: "monospace",
                        fontSize: 20,
                        fontWeight: 400,
                        color: TOKENS.charcoalMuted,
                        flexShrink: 0,
                      }}
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      style={{
                        paddingTop: 14,
                        fontSize: 14,
                        color: TOKENS.charcoalLight,
                        lineHeight: 1.7,
                        maxWidth: 780,
                      }}
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ─── 10. CONTACT SECTION (B2B FIRST COMMERCIAL LEAD ENGINE) ─── */}
        <section
          id="contact"
          style={{
            backgroundColor: TOKENS.surfaceSubtle,
            borderTop: `1px solid ${TOKENS.border}`,
            padding: "clamp(50px, 7vw, 110px) clamp(16px, 4vw, 64px)",
          }}
        >
          <div style={{ maxWidth: 1440, margin: "0 auto" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 380px), 1fr))",
                gap: "clamp(32px, 5vw, 72px)",
                alignItems: "start",
              }}
            >
              {/* Left Column: B2B Commercial Context & Institutional Care */}
              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    color: TOKENS.forest,
                    marginBottom: 12,
                  }}
                >
                  08 · COMMERCIAL &amp; B2B PARTNERSHIPS
                </div>

                <h2
                  style={{
                    fontSize: "clamp(26px, 3.8vw, 44px)",
                    fontWeight: 700,
                    letterSpacing: "-0.025em",
                    lineHeight: 1.2,
                    color: TOKENS.forest,
                    margin: "0 0 18px",
                  }}
                >
                  Institutional garment care &amp; commercial linen logistics.
                </h2>

                <p
                  style={{
                    fontSize: 15,
                    color: TOKENS.charcoalLight,
                    lineHeight: 1.7,
                    margin: "0 0 28px",
                  }}
                >
                  Engineered for hotels, corporate offices, healthcare facilities, uniform programs, spas, and retail brands across Coimbatore. We provide scheduled van collection, hydrocarbon plant finishing, barcode tracking, and guaranteed SLAs.
                </p>

                {/* Commercial Value Pillars */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 32 }}>
                  {[
                    { title: "Timed Van Routing", desc: "Dedicated vehicle collection & delivery directly to your facility dock." },
                    { title: "Standard NET 30", desc: "Audited corporate billing, GST invoicing, and transparent rate cards." },
                    { title: "Plant-Level QC", desc: "Dual inspection with barcode tracking from intake to wardrobe." },
                    { title: "Eco-Hydrocarbon", desc: "Closed-loop solvent technology preserving fabric fiber longevity." },
                  ].map((pillar, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "14px 16px",
                        borderRadius: 12,
                        backgroundColor: TOKENS.white,
                        border: `1px solid ${TOKENS.border}`,
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 700, color: TOKENS.forest, marginBottom: 4 }}>
                        {pillar.title}
                      </div>
                      <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, lineHeight: 1.5 }}>
                        {pillar.desc}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Direct Corporate Contact Points */}
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: TOKENS.charcoalMuted }}>
                      Corporate &amp; B2B Desk
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 600, color: TOKENS.forest, marginTop: 4 }}>
                      <a href="tel:+919843011221" style={{ color: "inherit", textDecoration: "none" }}>
                        +91 98430 11221
                      </a>
                      <span style={{ margin: "0 8px", color: TOKENS.borderDark }}>·</span>
                      <a href="tel:04222451000" style={{ color: "inherit", textDecoration: "none" }}>
                        0422 245 1000
                      </a>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: TOKENS.charcoalMuted }}>
                      Official Inquiries
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: TOKENS.forest, marginTop: 4 }}>
                      <a href="mailto:corporate@fabricare.in" style={{ color: "inherit", textDecoration: "none" }}>
                        corporate@fabricare.in
                      </a>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: TOKENS.charcoalMuted }}>
                      Central Facility &amp; Head Office
                    </div>
                    <div style={{ fontSize: 13, color: TOKENS.charcoalLight, marginTop: 4, lineHeight: 1.6 }}>
                      SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore 641002
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Clean White Form Card */}
              <div
                style={{
                  backgroundColor: TOKENS.white,
                  borderRadius: 20,
                  border: `1px solid ${TOKENS.border}`,
                  padding: "clamp(24px, 4vw, 40px)",
                  boxShadow: "0 20px 40px -20px rgba(25, 59, 50, 0.06)",
                }}
              >
                {/* Mode Selector Tabs (B2B First) */}
                <div
                  style={{
                    display: "flex",
                    backgroundColor: TOKENS.surfaceSubtle,
                    padding: 4,
                    borderRadius: 10,
                    marginBottom: 20,
                    border: `1px solid ${TOKENS.border}`,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => { setFormType("B2B"); setSubmitError(null); }}
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: "none",
                      backgroundColor: formType === "B2B" ? TOKENS.forest : "transparent",
                      color: formType === "B2B" ? TOKENS.white : TOKENS.charcoalLight,
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      transition: "all 0.2s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <Icons.Shield size={14} />
                    <span>Corporate &amp; Commercial</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormType("RETAIL"); setSubmitError(null); }}
                    style={{
                      flex: 1,
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: "none",
                      backgroundColor: formType === "RETAIL" ? TOKENS.forest : "transparent",
                      color: formType === "RETAIL" ? TOKENS.white : TOKENS.charcoalLight,
                      fontWeight: 600,
                      fontSize: 13,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      transition: "all 0.2s ease",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 6,
                    }}
                  >
                    <span>Retail &amp; Personal</span>
                  </button>
                </div>

                <h3 style={{ fontSize: 20, fontWeight: 600, color: TOKENS.forest, margin: "0 0 6px" }}>
                  {formType === "B2B" ? "Request Commercial B2B Proposal" : "Send Retail Inquiry"}
                </h3>
                <p style={{ fontSize: 13, color: TOKENS.charcoalMuted, margin: "0 0 20px" }}>
                  {formType === "B2B"
                    ? "Fill your organization details to receive a customized volume rate schedule and SLA brief."
                    : "Leave your contact info and our nearest pickup station manager will assist you."}
                </p>

                {submitSuccess ? (
                  <div
                    style={{
                      padding: "24px 20px",
                      borderRadius: 12,
                      backgroundColor: TOKENS.surfaceSubtle,
                      border: `1px solid ${TOKENS.sage}`,
                      textAlign: "center",
                    }}
                  >
                    <div style={{ color: TOKENS.forest, marginBottom: 10 }}>
                      <Icons.CheckCircle size={36} />
                    </div>
                    <h4 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: TOKENS.forest }}>
                      {formType === "B2B" ? "Commercial Lead Registered" : "Inquiry Received"}
                    </h4>
                    {proposalRef && (
                      <div
                        style={{
                          display: "inline-block",
                          padding: "4px 12px",
                          borderRadius: 9999,
                          backgroundColor: TOKENS.white,
                          border: `1px solid ${TOKENS.sage}`,
                          fontFamily: "monospace",
                          fontSize: 12,
                          fontWeight: 700,
                          color: TOKENS.forest,
                          marginBottom: 12,
                        }}
                      >
                        Draft Proposal: {proposalRef}
                      </div>
                    )}
                    <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: TOKENS.charcoalLight }}>
                      {formType === "B2B"
                        ? "Our Corporate Accounts Team has received your details and queued automated rate scheduling. We will contact your authorized person within 4 business hours."
                        : "Thank you for contacting Fabricare. We've received your message and will get back to you shortly."}
                    </p>
                    <button
                      onClick={() => { setSubmitSuccess(false); setProposalRef(null); }}
                      style={{
                        marginTop: 20,
                        padding: "8px 20px",
                        borderRadius: 9999,
                        backgroundColor: TOKENS.white,
                        color: TOKENS.forest,
                        border: `1px solid ${TOKENS.border}`,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      Submit Another Inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitContact}>
                    {submitError && (
                      <div
                        style={{
                          padding: "10px 14px",
                          borderRadius: 8,
                          backgroundColor: "#FEF2F2",
                          border: "1px solid #FCA5A5",
                          color: "#DC2626",
                          fontSize: 13,
                          marginBottom: 18,
                        }}
                      >
                        {submitError}
                      </div>
                    )}

                    {/* Honeypot Spam Trap */}
                    <input
                      type="text"
                      name="company_website"
                      value={contactState.honeypot}
                      onChange={(e) => setContactState({ ...contactState, honeypot: e.target.value })}
                      style={{ display: "none" }}
                      tabIndex={-1}
                      autoComplete="off"
                    />

                    {formType === "B2B" ? (
                      /* ─── B2B FIRST FORM FIELDS ─── */
                      <>
                        <div style={{ marginBottom: 14 }}>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                            Company / Establishment Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={contactState.companyName}
                            onChange={(e) => setContactState({ ...contactState, companyName: e.target.value })}
                            placeholder="e.g. Grand Vivanta Hotel / LMW Technologies"
                            style={{
                              width: "100%",
                              padding: "11px 14px",
                              borderRadius: 8,
                              border: `1px solid ${TOKENS.border}`,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoal,
                              fontSize: 14,
                              fontFamily: "inherit",
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Authorized Contact Person *
                            </label>
                            <input
                              type="text"
                              required
                              value={contactState.name}
                              onChange={(e) => setContactState({ ...contactState, name: e.target.value })}
                              placeholder="e.g. Rajesh Kumar (Admin Head)"
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 14,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Mobile / WhatsApp Number *
                            </label>
                            <input
                              type="tel"
                              required
                              value={contactState.mobile}
                              onChange={(e) => setContactState({ ...contactState, mobile: e.target.value })}
                              placeholder="e.g. 98430 11221"
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 14,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Corporate Work Email *
                            </label>
                            <input
                              type="email"
                              required
                              value={contactState.email}
                              onChange={(e) => setContactState({ ...contactState, email: e.target.value })}
                              placeholder="e.g. admin@grandvivanta.com"
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 14,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Commercial Sector
                            </label>
                            <select
                              value={contactState.industry}
                              onChange={(e) => setContactState({ ...contactState, industry: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 13,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            >
                              <option value="Hotels & Hospitality">Hotels, Resorts &amp; Hospitality</option>
                              <option value="Corporate Offices & IT Parks">Corporate Offices &amp; IT Parks</option>
                              <option value="Hospitals & Healthcare">Hospitals, Clinics &amp; Healthcare</option>
                              <option value="Spas & Salons">Luxury Spas, Salons &amp; Fitness</option>
                              <option value="Industrial Workwear">Factory &amp; Workwear Uniforms</option>
                              <option value="Retail & Boutiques">Retail Boutiques &amp; Apparel Brands</option>
                              <option value="Educational Institutions">Colleges &amp; Student Hostels</option>
                              <option value="Other Commercial">Other Commercial Enterprise</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Estimated Monthly Volume
                            </label>
                            <select
                              value={contactState.estimatedVolume}
                              onChange={(e) => setContactState({ ...contactState, estimatedVolume: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 13,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            >
                              <option value="Under 500 pcs / month">Under 500 pcs / month</option>
                              <option value="500 – 1,500 pcs / month">500 – 1,500 pcs / month</option>
                              <option value="1,500 – 5,000 pcs / month">1,500 – 5,000 pcs / month</option>
                              <option value="5,000+ pcs / month (Enterprise)">5,000+ pcs / month (Enterprise Contract)</option>
                            </select>
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Operating Zone in Coimbatore
                            </label>
                            <select
                              value={contactState.cityZone}
                              onChange={(e) => setContactState({ ...contactState, cityZone: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 13,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            >
                              <option value="Coimbatore Central / R.S. Puram">Coimbatore Central / R.S. Puram</option>
                              <option value="Peelamedu / Avinashi Road">Peelamedu / Avinashi Road</option>
                              <option value="Gandhipuram / Ram Nagar">Gandhipuram / Ram Nagar</option>
                              <option value="Saravanampatti / IT Corridor">Saravanampatti / IT Corridor</option>
                              <option value="Singanallur / Trichy Road">Singanallur / Trichy Road</option>
                              <option value="Outer Coimbatore / Tirupur Axis">Outer Coimbatore / Tirupur Axis</option>
                            </select>
                          </div>
                        </div>

                        {/* Services Multi-Select Badges */}
                        <div style={{ marginBottom: 16 }}>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 8 }}>
                            Required Services (Select all that apply)
                          </label>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                            {[
                              "Commercial Linen & Bedding Care",
                              "Staff & Executive Uniform Pressing",
                              "Guest Express Dry Cleaning",
                              "Curtains, Drapes & Upholstery",
                              "Scheduled Van Route Pickup",
                            ].map((serviceName) => {
                              const isSelected = contactState.services.includes(serviceName);
                              return (
                                <button
                                  type="button"
                                  key={serviceName}
                                  onClick={() => {
                                    setContactState((prev) => ({
                                      ...prev,
                                      services: isSelected
                                        ? prev.services.filter((s) => s !== serviceName)
                                        : [...prev.services, serviceName],
                                    }));
                                  }}
                                  style={{
                                    padding: "6px 12px",
                                    borderRadius: 6,
                                    border: `1px solid ${isSelected ? TOKENS.forest : TOKENS.border}`,
                                    backgroundColor: isSelected ? TOKENS.forest : TOKENS.surfaceSubtle,
                                    color: isSelected ? TOKENS.white : TOKENS.charcoal,
                                    fontSize: 12,
                                    fontWeight: 500,
                                    cursor: "pointer",
                                    fontFamily: "inherit",
                                    transition: "all 0.15s ease",
                                  }}
                                >
                                  {serviceName}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div style={{ marginBottom: 20 }}>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                            Scope &amp; Special Handling Requirements *
                          </label>
                          <textarea
                            required
                            rows={3}
                            value={contactState.message}
                            onChange={(e) => setContactState({ ...contactState, message: e.target.value })}
                            placeholder="Detail your laundry turnover cycle, pickup frequency, linen types, or trial requirements..."
                            style={{
                              width: "100%",
                              padding: "11px 14px",
                              borderRadius: 8,
                              border: `1px solid ${TOKENS.border}`,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoal,
                              fontSize: 14,
                              fontFamily: "inherit",
                              outline: "none",
                              boxSizing: "border-box",
                              resize: "vertical",
                            }}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          style={{
                            width: "100%",
                            padding: "14px",
                            borderRadius: 9999,
                            backgroundColor: TOKENS.forest,
                            color: TOKENS.white,
                            border: "none",
                            fontWeight: 600,
                            fontSize: 14,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                            fontFamily: "inherit",
                            transition: "background-color 0.2s ease",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forestHover)}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forest)}
                        >
                          <Icons.Shield size={16} />
                          <span>{isSubmitting ? "Generating Proposal..." : "Request Commercial Proposal (NET 30)"}</span>
                        </button>
                        <div style={{ fontSize: 11, color: TOKENS.charcoalMuted, marginTop: 10, textAlign: "center", lineHeight: 1.5 }}>
                          By submitting, you agree to our{" "}
                          <Link href="/terms-and-conditions" style={{ color: TOKENS.forest, textDecoration: "underline" }}>
                            Terms &amp; Conditions
                          </Link>{" "}
                          and acknowledge our{" "}
                          <Link href="/privacy-policy" style={{ color: TOKENS.forest, textDecoration: "underline" }}>
                            Privacy Policy
                          </Link>
                          .
                        </div>
                      </>
                    ) : (
                      /* ─── RETAIL FORM FIELDS ─── */
                      <>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Your Full Name *
                            </label>
                            <input
                              type="text"
                              required
                              value={contactState.name}
                              onChange={(e) => setContactState({ ...contactState, name: e.target.value })}
                              placeholder="e.g. Ramesh Kumar"
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 14,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Mobile Number *
                            </label>
                            <input
                              type="tel"
                              required
                              value={contactState.mobile}
                              onChange={(e) => setContactState({ ...contactState, mobile: e.target.value })}
                              placeholder="e.g. 98430 11221"
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 14,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            />
                          </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                            Email Address (Optional)
                          </label>
                          <input
                            type="email"
                            value={contactState.email}
                            onChange={(e) => setContactState({ ...contactState, email: e.target.value })}
                            placeholder="e.g. ramesh@example.com"
                            style={{
                              width: "100%",
                              padding: "11px 14px",
                              borderRadius: 8,
                              border: `1px solid ${TOKENS.border}`,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoal,
                              fontSize: 14,
                              fontFamily: "inherit",
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 14 }}>
                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Nearest Pickup Point
                            </label>
                            <select
                              value={contactState.pickupPointId}
                              onChange={(e) => setContactState({ ...contactState, pickupPointId: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 13,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            >
                              <option value="">Any / General Inquiry</option>
                              {locations.map((loc) => (
                                <option key={loc.id} value={loc.id}>
                                  {loc.name} ({loc.code})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                              Service Interested In
                            </label>
                            <select
                              value={contactState.service}
                              onChange={(e) => setContactState({ ...contactState, service: e.target.value })}
                              style={{
                                width: "100%",
                                padding: "11px 14px",
                                borderRadius: 8,
                                border: `1px solid ${TOKENS.border}`,
                                backgroundColor: TOKENS.surfaceSubtle,
                                color: TOKENS.charcoal,
                                fontSize: 13,
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                              }}
                            >
                              <option value="Wash & Fold">Wash &amp; Fold</option>
                              <option value="Wash & Iron">Wash &amp; Iron</option>
                              <option value="Dry Cleaning">Dry Cleaning</option>
                              <option value="Steam Ironing">Steam Ironing</option>
                              <option value="Stain Removal">Stain Removal</option>
                              <option value="Special Garment Care">Special Garment Care</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ marginBottom: 20 }}>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: TOKENS.charcoalLight, marginBottom: 6 }}>
                            Your Message *
                          </label>
                          <textarea
                            required
                            rows={3}
                            value={contactState.message}
                            onChange={(e) => setContactState({ ...contactState, message: e.target.value })}
                            placeholder="Tell us about the garments, special instructions, or service required..."
                            style={{
                              width: "100%",
                              padding: "11px 14px",
                              borderRadius: 8,
                              border: `1px solid ${TOKENS.border}`,
                              backgroundColor: TOKENS.surfaceSubtle,
                              color: TOKENS.charcoal,
                              fontSize: 14,
                              fontFamily: "inherit",
                              outline: "none",
                              boxSizing: "border-box",
                              resize: "vertical",
                            }}
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={isSubmitting}
                          style={{
                            width: "100%",
                            padding: "13px",
                            borderRadius: 9999,
                            backgroundColor: TOKENS.forest,
                            color: TOKENS.white,
                            border: "none",
                            fontWeight: 600,
                            fontSize: 14,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                            fontFamily: "inherit",
                            transition: "background-color 0.2s ease",
                          }}
                          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forestHover)}
                          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = TOKENS.forest)}
                        >
                          <Icons.Send size={15} />
                          <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
                        </button>
                        <div style={{ fontSize: 11, color: TOKENS.charcoalMuted, marginTop: 10, textAlign: "center", lineHeight: 1.5 }}>
                          By submitting, you agree to our{" "}
                          <Link href="/terms-and-conditions" style={{ color: TOKENS.forest, textDecoration: "underline" }}>
                            Terms &amp; Conditions
                          </Link>{" "}
                          and acknowledge our{" "}
                          <Link href="/privacy-policy" style={{ color: TOKENS.forest, textDecoration: "underline" }}>
                            Privacy Policy
                          </Link>
                          .
                        </div>
                      </>
                    )}
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ─── 11. FINAL CTA (LARGE FOREST-GREEN HERO SECTION) ─── */}
        <section
          style={{
            backgroundColor: TOKENS.forest,
            color: TOKENS.white,
            padding: "clamp(80px, 10vw, 140px) clamp(20px, 4.5vw, 64px)",
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: 840, margin: "0 auto" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: TOKENS.sage,
                marginBottom: 16,
              }}
            >
              FABRICARE LAUNDRY &amp; DRY CLEANING
            </div>

            <h2
              style={{
                fontSize: "clamp(34px, 5.5vw, 64px)",
                fontWeight: 700,
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                margin: "0 0 20px",
                color: TOKENS.white,
              }}
            >
              Your laundry, taken care of.
            </h2>

            <p
              style={{
                fontSize: "clamp(16px, 2vw, 20px)",
                color: "rgba(248, 247, 243, 0.85)",
                lineHeight: 1.6,
                maxWidth: 600,
                margin: "0 auto 36px",
              }}
            >
              Good cleaning starts with the right care. Visit your nearest Fabricare pickup point today.
            </p>

            <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                onClick={() => scrollTo("locations")}
                style={{
                  padding: "14px 28px",
                  borderRadius: 9999,
                  backgroundColor: TOKENS.ivory,
                  color: TOKENS.forest,
                  border: "none",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: "inherit",
                }}
              >
                <Icons.MapPin size={15} />
                <span>Find a Location</span>
              </button>

              <button
                onClick={() => scrollTo("contact")}
                style={{
                  padding: "14px 28px",
                  borderRadius: 9999,
                  backgroundColor: "transparent",
                  color: TOKENS.white,
                  border: "1px solid rgba(248, 247, 243, 0.4)",
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  fontFamily: "inherit",
                }}
              >
                <Icons.Mail size={15} />
                <span>Contact Us</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* ─── 12. FOOTER ─── */}
      <footer
        style={{
          backgroundColor: TOKENS.ivory,
          borderTop: `1px solid ${TOKENS.border}`,
          padding: "clamp(60px, 8vw, 96px) clamp(20px, 4.5vw, 64px) 36px",
        }}
      >
        <div style={{ maxWidth: 1440, margin: "0 auto" }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "clamp(32px, 4vw, 48px)",
              marginBottom: 48,
            }}
          >
            {/* Brand Column */}
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TOKENS.forest, marginBottom: 4 }}>
                FABRICARE
              </div>
              <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.2em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 12 }}>
                Laundry &amp; Dry Cleaning
              </div>
              <p style={{ fontSize: 14, color: TOKENS.charcoalLight, lineHeight: 1.6, margin: "0 0 16px" }}>
                Fresh clothes. More time for you.
              </p>
              <div style={{ fontSize: 12, color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Legal Enterprise: <strong>ESSDEE FABRICARE</strong>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TOKENS.charcoalLight,
                    textDecoration: "none",
                    padding: "6px 12px",
                    borderRadius: 9999,
                    border: `1px solid ${TOKENS.border}`,
                  }}
                >
                  Instagram
                </a>
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: TOKENS.charcoalLight,
                    textDecoration: "none",
                    padding: "6px 12px",
                    borderRadius: 9999,
                    border: `1px solid ${TOKENS.border}`,
                  }}
                >
                  Facebook
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Quick Links
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 14 }}>
                <button onClick={() => scrollTo("hero")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  Home
                </button>
                <button onClick={() => scrollTo("services")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  Our Services
                </button>
                <button onClick={() => scrollTo("locations")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  Locations
                </button>
                <button onClick={() => scrollTo("about")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  About Us
                </button>
                <button onClick={() => scrollTo("contact")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  Contact Us
                </button>
                <button onClick={() => scrollTo("faqs")} style={{ background: "none", border: "none", padding: 0, textAlign: "left", color: TOKENS.charcoalLight, cursor: "pointer", fontFamily: "inherit" }}>
                  FAQs
                </button>
              </div>
            </div>

            {/* Legal & Policies */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Legal &amp; Policies
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: 13 }}>
                <Link href="/privacy-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Privacy Policy
                </Link>
                <Link href="/terms-and-conditions" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Terms &amp; Conditions
                </Link>
                <Link href="/cancellation-refund-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Cancellation &amp; Refund
                </Link>
                <Link href="/garment-care-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Garment Care Policy
                </Link>
                <Link href="/service-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Service Policy
                </Link>
                <Link href="/delivery-collection-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Delivery &amp; Collection
                </Link>
                <Link href="/cookie-policy" style={{ color: TOKENS.charcoalLight, textDecoration: "none" }}>
                  Cookie Policy
                </Link>
                <Link href="/contact-grievance-policy" style={{ color: TOKENS.forest, textDecoration: "none", fontWeight: 600 }}>
                  Grievance Redressal
                </Link>
              </div>
            </div>

            {/* Contact & Support */}
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase", color: TOKENS.charcoalMuted, marginBottom: 16 }}>
                Support &amp; Facility
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13, color: TOKENS.charcoalLight }}>
                <div><strong>Helpline:</strong> +91 98430 11221</div>
                <div><strong>Support:</strong> care@fabricare.in</div>
                <div><strong>Grievance:</strong> grievance@fabricare.in</div>
                <div style={{ lineHeight: 1.4 }}>
                  <strong>Central Facility:</strong> SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore 641002
                </div>
                <div style={{ marginTop: 6 }}>
                  <Link href="/pos" style={{ color: TOKENS.forest, textDecoration: "none", fontWeight: 600, fontSize: 13 }}>
                    Staff Login &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Copyright & Legal Row */}
          <div
            style={{
              paddingTop: 24,
              borderTop: `1px solid ${TOKENS.border}`,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
              fontSize: 12,
              color: TOKENS.charcoalMuted,
            }}
          >
            <div>ESSDEE FABRICARE &middot; All rights reserved.</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              <Link href="/privacy-policy" style={{ color: TOKENS.charcoalMuted, textDecoration: "none" }}>
                Privacy
              </Link>
              <span>&middot;</span>
              <Link href="/terms-and-conditions" style={{ color: TOKENS.charcoalMuted, textDecoration: "none" }}>
                Terms
              </Link>
              <span>&middot;</span>
              <Link href="/cancellation-refund-policy" style={{ color: TOKENS.charcoalMuted, textDecoration: "none" }}>
                Refunds
              </Link>
              <span>&middot;</span>
              <Link href="/contact-grievance-policy" style={{ color: TOKENS.charcoalMuted, textDecoration: "none" }}>
                Grievance Officer
              </Link>
              <span>&middot;</span>
              <Link href="/policies" style={{ color: TOKENS.forest, textDecoration: "none", fontWeight: 600 }}>
                All Policies &rarr;
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* ─── SERVICE DETAILS MODAL ─── */}
      {activeServiceModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(36, 38, 34, 0.72)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            zIndex: 110,
          }}
          onClick={() => setActiveServiceModal(null)}
        >
          <div
            style={{
              backgroundColor: TOKENS.white,
              borderRadius: 20,
              maxWidth: 580,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "clamp(24px, 4vw, 36px)",
              border: `1px solid ${TOKENS.border}`,
              boxSizing: "border-box",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <span style={{ fontFamily: "monospace", fontSize: 12, fontWeight: 700, color: TOKENS.sage }}>
                  SERVICE {activeServiceModal.number}
                </span>
                <h3 style={{ fontSize: 24, fontWeight: 700, color: TOKENS.forest, margin: "4px 0 0" }}>
                  {activeServiceModal.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveServiceModal(null)}
                style={{ background: "none", border: "none", color: TOKENS.charcoalMuted, cursor: "pointer", padding: 4 }}
              >
                <Icons.Close size={20} />
              </button>
            </div>

            <div style={{ borderRadius: 12, overflow: "hidden", marginBottom: 20, maxHeight: 220 }}>
              <img
                src={activeServiceModal.image}
                alt={activeServiceModal.title}
                style={{ width: "100%", height: 220, objectFit: "cover" }}
              />
            </div>

            <p style={{ fontSize: 15, color: TOKENS.charcoalLight, lineHeight: 1.7, margin: "0 0 20px" }}>
              {activeServiceModal.longDesc}
            </p>

            <div
              style={{
                backgroundColor: TOKENS.surfaceSubtle,
                borderRadius: 10,
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 24,
                fontSize: 13,
              }}
            >
              <span style={{ color: TOKENS.charcoalMuted }}>Standard Turnaround</span>
              <span style={{ fontWeight: 600, color: TOKENS.forest }}>{activeServiceModal.turnaround}</span>
            </div>

            <button
              onClick={() => {
                setActiveServiceModal(null);
                scrollTo("locations");
              }}
              style={{
                width: "100%",
                padding: "13px",
                borderRadius: 9999,
                backgroundColor: TOKENS.forest,
                color: TOKENS.white,
                border: "none",
                fontWeight: 600,
                fontSize: 14,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Find a Pickup Point to Book
            </button>
          </div>
        </div>
      )}

      {/* ─── LEGAL MODAL (PRIVACY / TERMS) ─── */}
      {legalModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(36, 38, 34, 0.7)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
            zIndex: 120,
          }}
          onClick={() => setLegalModal(null)}
        >
          <div
            style={{
              backgroundColor: TOKENS.white,
              borderRadius: 16,
              maxWidth: 520,
              width: "100%",
              padding: 32,
              border: `1px solid ${TOKENS.border}`,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: TOKENS.forest }}>
                {legalModal === "privacy" ? "Privacy Policy" : "Terms & Conditions"}
              </h3>
              <button onClick={() => setLegalModal(null)} style={{ background: "none", border: "none", cursor: "pointer", color: TOKENS.charcoalMuted }}>
                <Icons.Close size={18} />
              </button>
            </div>
            <p style={{ fontSize: 14, color: TOKENS.charcoalLight, lineHeight: 1.7, margin: 0 }}>
              {legalModal === "privacy"
                ? "Fabricare respects your personal data. Customer mobile numbers and order details are strictly utilized for delivery alerts, ticket reconciliation, and WhatsApp status updates. We do not sell or disclose customer records to third parties."
                : "All articles handed over to Fabricare are tagged with thermal identification. Garments are processed according to manufacturer care instructions. Any existing tears, missing buttons, or stubborn discolorations are photographed upon intake."}
            </p>
            <button
              onClick={() => setLegalModal(null)}
              style={{
                marginTop: 24,
                width: "100%",
                padding: "10px",
                borderRadius: 8,
                backgroundColor: TOKENS.surfaceSubtle,
                color: TOKENS.charcoal,
                border: `1px solid ${TOKENS.border}`,
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ─── GLOBAL EDITORIAL CSS & MICRO-ANIMATIONS ─── */}
      <style jsx global>{`
        /* Carousel Controls: Top-Right on Mobile to avoid overlapping CTAs, Bottom-Right on Desktop */
        .fabricare-hero-controls {
          position: absolute;
          top: 18px;
          right: 18px;
          bottom: auto;
        }
        @media (min-width: 768px) {
          .fabricare-hero-controls {
            top: auto;
            bottom: 32px;
            right: 32px;
          }
        }

        /* Prevent iOS Safari from auto-zooming when tapping inputs */
        @media (max-width: 768px) {
          input, select, textarea {
            font-size: 16px !important;
          }
        }

        @media (min-width: 900px) {
          .fabricare-desktop-menu {
            display: flex !important;
          }
          .fabricare-mobile-drawer-toggle {
            display: none !important;
          }
          .fabricare-show-mobile {
            display: none !important;
          }
        }
        @media (max-width: 580px) {
          .fabricare-hide-mobile {
            display: none !important;
          }
        }

        .fabricare-nav-link:hover {
          color: ${TOKENS.forest} !important;
        }

        .fabricare-service-card:hover {
          border-color: ${TOKENS.sage} !important;
          box-shadow: 0 16px 32px -12px rgba(25, 59, 50, 0.08) !important;
          transform: translateY(-3px);
        }

        .fabricare-service-card:hover .fabricare-card-img {
          transform: scale(1.04);
        }

        .fabricare-service-card:hover .fabricare-arrow-icon {
          transform: translateX(4px);
        }

        @keyframes progressFill {
          from {
            width: 0%;
          }
          to {
            width: 100%;
          }
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .fabricare-fade-up {
          animation: fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        .fabricare-fade-up-delay-1 {
          animation: fadeUp 0.6s 0.1s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .fabricare-fade-up-delay-2 {
          animation: fadeUp 0.6s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        @media (prefers-reduced-motion: reduce) {
          .fabricare-card-img,
          .fabricare-fade-up,
          .fabricare-fade-up-delay-1,
          .fabricare-fade-up-delay-2 {
            animation: none !important;
            transition: none !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}
