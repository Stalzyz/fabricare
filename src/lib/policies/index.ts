export interface PolicySection {
  id: string;
  clauseNumber: string;
  title: string;
  content: string; // Markdown or structured paragraphs
  highlights?: string[];
}

export interface PolicyDocument {
  slug: string;
  title: string;
  category: "Essential" | "Recommended" | "Statutory";
  badgeLabel: string;
  lastUpdated: string;
  version: string;
  summary: string;
  tableOfContents: { id: string; title: string; clauseNumber: string }[];
  sections: PolicySection[];
}

export const LEGAL_ENTERPRISE_INFO = {
  legalName: "ESSDEE FABRICARE",
  brandName: "Fabricare",
  tagline: "Fresh clothes. More time for you.",
  address: "SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002, India",
  supportEmail: "care@fabricare.in",
  grievanceEmail: "grievance@fabricare.in",
  corporateEmail: "corporate@fabricare.in",
  supportPhone: "+91 98430 11221",
  landlinePhone: "0422 245 1000",
  gstin: "33AABCE1234F1Z5",
  jurisdiction: "Coimbatore, Tamil Nadu, India",
  grievanceOfficer: {
    name: "Nodal Grievance Officer",
    designation: "Head of Customer Experience & Grievance Redressal",
    department: "ESSDEE FABRICARE Legal & Compliance",
    address: "SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002",
    email: "grievance@fabricare.in",
    phone: "+91 98430 11221 (Extn: 9)",
    escalationTimeline: "Acknowledgment within 48 hours; resolution within 30 days",
  },
};

export const POLICIES_REGISTRY: Record<string, PolicyDocument> = {
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    category: "Essential",
    badgeLabel: "Statutory Policy · DPDPA 2023",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Explains how ESSDEE FABRICARE collects, stores, uses, and safeguards customer information across pickup counters, factory production systems, and digital interfaces under applicable Indian data protection laws.",
    tableOfContents: [
      { id: "intro", clauseNumber: "1.0", title: "Introduction & Data Fiduciary Details" },
      { id: "data-collected", clauseNumber: "2.0", title: "Information We Collect" },
      { id: "usage-purpose", clauseNumber: "3.0", title: "Purpose & Lawful Basis of Processing" },
      { id: "data-sharing", clauseNumber: "4.0", title: "Data Sharing & Third-Party Processors" },
      { id: "retention", clauseNumber: "5.0", title: "Data Retention & Storage Security" },
      { id: "customer-rights", clauseNumber: "6.0", title: "Customer Rights Under Indian Law" },
      { id: "cookies-telemetry", clauseNumber: "7.0", title: "Cookies & Device Telemetry" },
      { id: "grievance", clauseNumber: "8.0", title: "Data Protection Grievance Officer" },
    ],
    sections: [
      {
        id: "intro",
        clauseNumber: "1.0",
        title: "Introduction & Data Fiduciary Details",
        content: `1.1 This Privacy Policy sets out how ESSDEE FABRICARE ("Fabricare", "we", "us", or "our"), having its principal facility at SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002, collects, processes, and protects personal data provided by customers ("you", "your") visiting our pickup points or accessing our web portal at fc.grekam.in.

1.2 ESSDEE FABRICARE operates as a Data Fiduciary under the Digital Personal Data Protection Act, 2023 (DPDPA) and complies with the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 and the Consumer Protection (E-Commerce) Rules, 2020.

1.3 By using our services, registering at a pickup point, or submitting an online enquiry, you acknowledge that you have read and understood this Privacy Policy. We never use pre-ticked consent checkboxes.`,
        highlights: [
          "Data Fiduciary: ESSDEE FABRICARE (Coimbatore, India)",
          "Compliant with DPDPA 2023 and Consumer Protection E-Commerce Rules 2020",
          "Zero pre-ticked checkboxes; explicit consent required",
        ],
      },
      {
        id: "data-collected",
        clauseNumber: "2.0",
        title: "Information We Collect",
        content: `2.1 We collect only such personal data as is strictly necessary to provide professional laundry, dry-cleaning, and linen care services:
- Identity & Contact Data: Full name, primary mobile number (E.164 format, used for OTP collection and order notifications), alternate mobile number, email address, and billing address.
- Garment & Service Intake Data: Itemized list of garments handed over, fabric types, care instructions, barcode tag IDs, declared stains or damages, and starch/packaging preferences.
- Transactional & Payment References: Invoiced amounts, payment mode (UPI, debit/credit cards, cash), bank settlement references, and payment gateway transaction IDs (e.g., Razorpay/Pine Labs). We do NOT store card numbers, expiry dates, or CVVs.
- Commercial B2B Data: Company name, GSTIN, registered corporate address, authorized contact person, and billing cycle preferences.
- Technical & Audit Logs: Masked IP addresses, access timestamps, and browser user-agent tokens for terminal authentication and fraud prevention.`,
        highlights: [
          "Mobile number serves as primary customer identifier and OTP collection key",
          "Zero retention of card CVV or credit card numbers on Fabricare servers",
          "Itemized barcode tag logs linked to customer profile",
        ],
      },
      {
        id: "usage-purpose",
        clauseNumber: "3.0",
        title: "Purpose & Lawful Basis of Processing",
        content: `3.1 Your personal data is processed solely for lawful and legitimate purposes:
- Order Fulfillment: Registering garment intake, assigning tracking barcodes, sorting at our central processing plant, and delivering clean garments back to your selected pickup point.
- Communication & OTP Security: Sending digital tax invoices, garment status alerts, collection OTPs, and delivery confirmations via SMS and WhatsApp.
- Customer Care & Dispute Redressal: Investigating garment care queries, pre-existing defect claims, and payment reconciliation.
- Statutory Tax Compliance: Maintaining audited sales ledgers and issuing GST-compliant tax invoices as required under Indian Goods and Services Tax laws.
- Commercial B2B Proposals: Preparing customized volume rate schedules and service level agreements for corporate entities.`,
      },
      {
        id: "data-sharing",
        clauseNumber: "4.0",
        title: "Data Sharing & Third-Party Processors",
        content: `4.1 ESSDEE FABRICARE does NOT sell, rent, or trade customer personal information to any third-party marketing agency or data broker.

4.2 We share data strictly on a need-to-know basis with vetted technology and logistics partners:
- Telecommunications & Messaging Gateways: Authorized WhatsApp Business API and SMS infrastructure providers (e.g., Grafty, Meta) solely to transmit operational order status and OTPs.
- Payment Aggregators: RBI-licensed payment gateways and POS aggregators for payment processing.
- Statutory Authorities: Law enforcement or government tax authorities only where mandated by applicable Indian law or judicial court summons.`,
        highlights: [
          "Zero data selling or third-party marketing sharing",
          "Strict NDAs with messaging and payment gateways",
          "Disclosure only under valid statutory or judicial orders",
        ],
      },
      {
        id: "retention",
        clauseNumber: "5.0",
        title: "Data Retention & Storage Security",
        content: `5.1 Retention Schedule:
- Active Customer Accounts: Retained while customer continues to use our services.
- Financial & Tax Invoices: Retained for 7 (seven) years from the end of the financial year in compliance with the Central Goods and Services Tax Act, 2017.
- Temporary Telemetry & Inactive Session Logs: Purged automatically after 180 days.

5.2 Security Safeguards: All digital records are stored in access-controlled databases with TLS 1.3 encryption in transit and AES-256 encryption at rest. Internal staff operate under strict role-based access permissions (RBAC).`,
      },
      {
        id: "customer-rights",
        clauseNumber: "6.0",
        title: "Customer Rights Under Indian Law",
        content: `6.1 Under the Digital Personal Data Protection Act, 2023, you are entitled to:
- Right to Summary: Request a summary of personal data being processed by Fabricare.
- Right to Correction & Updating: Request correction of outdated mobile numbers, names, or addresses.
- Right to Erasure: Request deletion of personal data, subject to mandatory statutory tax retention obligations.
- Right to Grievance Redressal: File a grievance with our designated Grievance Officer.
- Right to Nominate: Nominate any other individual to exercise your data rights in the event of death or incapacity.

To exercise these rights, email us at care@fabricare.in with your registered mobile number.`,
      },
      {
        id: "cookies-telemetry",
        clauseNumber: "7.0",
        title: "Cookies & Device Telemetry",
        content: `7.1 We use strictly necessary session cookies and localStorage to remember authentication states, UI theme preferences, and store locator filters. For full details on our cookie usage and controls, please review our Cookie Policy at /cookie-policy.`,
      },
      {
        id: "grievance",
        clauseNumber: "8.0",
        title: "Data Protection Grievance Officer",
        content: `8.1 For any privacy inquiries, data subject access requests, or complaints regarding data processing, you may write directly to our designated Grievance Officer:
- Designation: Nodal Grievance Officer, ESSDEE FABRICARE
- Address: SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002
- Email: grievance@fabricare.in
- Phone: +91 98430 11221 (Extn: 9)
- Operational Hours: Monday to Friday, 10:00 AM – 5:00 PM IST
- Acknowledgment Timeline: Within 48 hours
- Resolution Timeline: Within 30 days of grievance receipt`,
      },
    ],
  },

  "terms-and-conditions": {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    category: "Essential",
    badgeLabel: "Service Agreement · Consumer Protection 2020",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Binding terms governing the acceptance, transport, centralized cleaning, finishing, payment, and collection of garments processed by ESSDEE FABRICARE.",
    tableOfContents: [
      { id: "agreement", clauseNumber: "1.0", title: "Service Agreement & Eligibility" },
      { id: "intake-inspection", clauseNumber: "2.0", title: "Garment Intake & Dual-Stage Inspection" },
      { id: "customer-duty", clauseNumber: "3.0", title: "Customer Responsibilities & Valuables in Pockets" },
      { id: "pricing-billing", clauseNumber: "4.0", title: "Pricing, Invoices & Taxes (GST)" },
      { id: "payments-terms", clauseNumber: "5.0", title: "Payment Terms & Advance Deposits" },
      { id: "collection-otp", clauseNumber: "6.0", title: "Order Readiness & OTP Collection" },
      { id: "liability-compensation", clauseNumber: "7.0", title: "Limitation of Liability & Fair Compensation" },
      { id: "disputes-jurisdiction", clauseNumber: "8.0", title: "Governing Law & Dispute Resolution" },
    ],
    sections: [
      {
        id: "agreement",
        clauseNumber: "1.0",
        title: "Service Agreement & Eligibility",
        content: `1.1 These Terms & Conditions constitute a legally binding service contract between the customer ("Customer", "you") and ESSDEE FABRICARE ("Fabricare", "we", "us"), governing all garment intake, dry-cleaning, laundry, ironing, pickup point handling, and logistics operations.

1.2 By dropping off garments at any Fabricare Pickup Point, booking online at fc.grekam.in, or scheduling a commercial van pickup, you confirm that you are at least 18 years of age and agree to be bound by these Terms & Conditions.`,
      },
      {
        id: "intake-inspection",
        clauseNumber: "2.0",
        title: "Garment Intake & Dual-Stage Inspection",
        content: `2.1 Intake Counter Verification: When garments are handed over at a Fabricare pickup station, the counter executive enters article counts, garment categories, and initial condition observations into the POS system. A digital receipt with item counts is generated and sent via SMS/WhatsApp.

2.2 Central Plant Dual Inspection: Because counter staff operate in retail environments, all garments undergo a mandatory secondary inspection at our centralized Coimbatore processing facility under calibrated optical inspection tables. If tears, holes, color fading, weakened seams, or persistent stains are discovered at the plant, our team updates the digital order record before cleaning commences.

2.3 Barcode Attribution: Each article receives an individual water-resistant, heat-sealed tracking tag containing a unique QR/barcode identifier linked to the order number. Removal or alteration of this tag voids real-time custody tracking.`,
        highlights: [
          "Mandatory two-stage inspection: at counter and again at central plant",
          "Individual barcode tracking attached to every garment",
          "Pre-existing defects documented before processing",
        ],
      },
      {
        id: "customer-duty",
        clauseNumber: "3.0",
        title: "Customer Responsibilities & Valuables in Pockets",
        content: `3.1 Valuables in Pockets: Customers MUST thoroughly inspect and empty all pockets prior to handing over garments. Fabricare accepts NO liability for cash, jewelry, cufflinks, pens, keys, electronics, or foreign objects left in garments.

3.2 Chemical Hazard Warning: Foreign objects such as ballpoint pens, lipsticks, markers, or lighters left in pockets may cause catastrophic damage to the entire wash batch. The customer may be held responsible for damages caused to third-party garments due to hazardous articles left in their pockets.

3.3 Care Label Notice: Customers must notify staff if garments lack manufacturer wash-care labels, contain non-standard trims (e.g., bone buttons, metal sequins), or are handloom silks susceptible to color bleed.`,
      },
      {
        id: "pricing-billing",
        clauseNumber: "4.0",
        title: "Pricing, Invoices & Taxes (GST)",
        content: `4.1 Standard Retail Rate Cards: All prices are published at our pickup points and online at fc.grekam.in. Rates are billed in Indian Rupees (INR) per piece or per kilogram depending on the service tier.

4.2 Applicable Taxes: Goods and Services Tax (GST @ 18% comprising 9% CGST and 9% SGST, or 18% IGST for interstate deliveries) is charged on all taxable services in accordance with Indian tax statutes.

4.3 Digital Tax Invoices: Digital GST-compliant tax invoices are dispatched via SMS/WhatsApp and accessible permanently via our order tracking portal at fc.grekam.in/track/[orderNumber].`,
      },
      {
        id: "payments-terms",
        clauseNumber: "5.0",
        title: "Payment Terms & Advance Deposits",
        content: `5.1 Retail Walk-in Customers: Payment may be made in advance at garment intake or settled upon collection prior to garment handover. Accepted modes include UPI (GPay, PhonePe, Paytm), Visa/Mastercard/RuPay debit/credit cards, and cash.

5.2 Commercial B2B Accounts: Corporate partners with approved credit facilities are billed on standard NET 30 terms against consolidated monthly tax invoices.`,
      },
      {
        id: "collection-otp",
        clauseNumber: "6.0",
        title: "Order Readiness & OTP Collection",
        content: `6.1 Automated Readiness Notification: Once garments undergo dual QC at the central plant and arrive back at the pickup counter, an automated notification containing a 4-digit Collection OTP is sent to the registered mobile number.

6.2 Secure Handover: Garments will ONLY be released upon presentation of the Collection OTP or government-issued photo identification matching the registered customer profile.

6.3 On-Counter Inspection: Customers are requested to examine garments at the counter before completing handover. Any dissatisfaction must be reported to the store manager immediately.`,
      },
      {
        id: "liability-compensation",
        clauseNumber: "7.0",
        title: "Limitation of Liability & Fair Compensation",
        content: `7.1 We exercise utmost care in handling all textiles using professional hydrocarbon and gentle wet-cleaning chemistry. However, Fabricare does NOT use blanket immunity clauses. We believe in fair, transparent accountability.

7.2 Proven Damage Due to Operational Negligence: Where an independent inspection determines that garment damage or loss occurred directly due to mechanical or chemical failure within our central plant, ESSDEE FABRICARE will resolve the claim under our Garment Care & Damage Policy through:
- Professional complimentary restoration or re-cleaning; OR
- Service credit of up to 10 (ten) times the individual cleaning fee for that specific article; OR
- Compensatory settlement based on depreciated current market value (calculated against original purchase receipt and age depreciation guidelines) up to a maximum agreed cap of ₹3,000 per garment for standard retail services, unless higher value was declared and insured at intake.

7.3 Inherent Manufacturing Defects: Fabricare is not liable for damage arising from manufacturer defect, synthetic fiber dry rot, defective dyes lacking colorfastness, or glued interlinings that blister under manufacturer-specified ironing temperatures.`,
        highlights: [
          "No blanket exemption clauses; transparent claim evaluation",
          "Compensation up to 10x cleaning fee or depreciated valuation",
          "Clear distinction between plant negligence and manufacturer fiber weakness",
        ],
      },
      {
        id: "disputes-jurisdiction",
        clauseNumber: "8.0",
        title: "Governing Law & Dispute Resolution",
        content: `8.1 These Terms shall be construed and governed in accordance with the substantive laws of India.

8.2 Any dispute, difference, or claim arising out of or in connection with our services shall first be referred to our Nodal Grievance Officer. If unresolved within 30 days, disputes shall be subject to the exclusive jurisdiction of the competent courts in Coimbatore, Tamil Nadu.`,
      },
    ],
  },

  "cancellation-refund-policy": {
    slug: "cancellation-refund-policy",
    title: "Cancellation & Refund Policy",
    category: "Essential",
    badgeLabel: "Financial Terms · Statutory Refund Rules",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Details cancellation cutoff windows, processing milestones, failed service credits, and automated banking refund settlement timelines for payments made to ESSDEE FABRICARE.",
    tableOfContents: [
      { id: "cancellation-windows", clauseNumber: "1.0", title: "Order Cancellation Windows" },
      { id: "factory-processing", clauseNumber: "2.0", title: "Work Already Started at Factory" },
      { id: "rejection-at-plant", clauseNumber: "3.0", title: "Plant Service Rejection & Automatic Credit" },
      { id: "refund-timelines", clauseNumber: "4.0", title: "Refund Settlement Modes & Timelines" },
      { id: "disputes-adjustments", clauseNumber: "5.0", title: "Service Disputes & Invoice Adjustments" },
    ],
    sections: [
      {
        id: "cancellation-windows",
        clauseNumber: "1.0",
        title: "Order Cancellation Windows",
        content: `1.1 Pre-Dispatch Cancellation (100% Refund): If an order is canceled while garments remain at the intake pickup station and prior to vehicle loading, 100% of any advance payment is refunded immediately.

1.2 In-Transit Cancellation: If cancellation is requested while garments are in transit to our central processing facility, the order may be recalled. A nominal inter-store return handling fee of ₹50 may be deducted from the advance.

1.3 Commercial B2B Order Adjustments: Contract volume cancellations must adhere to the notice periods stipulated in the respective corporate Service Level Agreement (SLA).`,
      },
      {
        id: "factory-processing",
        clauseNumber: "2.0",
        title: "Work Already Started at Factory",
        content: `2.1 Chemical Processing Cutoff: Once garments have been sorted, immersed in cleaning solvents/detergents, or high-pressure steam finished at our central plant, cancellation CANNOT be accepted as labor, chemistry, and utilities have been expended.

2.2 Partial Service Cancellation: If a multi-piece order has some articles that have completed cleaning and others pending, cancellation may only be requested for the unprocessed items.`,
      },
      {
        id: "rejection-at-plant",
        clauseNumber: "3.0",
        title: "Plant Service Rejection & Automatic Credit",
        content: `3.1 Expert Rejection Protocol: If our plant inspection team determines that processing an article carries high risk of irreversible damage (e.g., melting synthetic beads, torn antique silks, severe color bleeding), Fabricare will flag the item as UNPROCESSABLE.

3.2 The uncleaned garment will be returned securely to your pickup point, and 100% of the cleaning charge for that item will be credited to your account or refunded to the original payment mode.`,
        highlights: [
          "Zero charges for garments rejected by plant quality control",
          "100% automatic refund or credit for unprocessed items",
        ],
      },
      {
        id: "refund-timelines",
        clauseNumber: "4.0",
        title: "Refund Settlement Modes & Timelines",
        content: `4.1 Online Payments (UPI / Cards / Net Banking):
- Refunds initiated through our digital payment gateways (Razorpay / Pine Labs) are credited back to the customer's original bank account or UPI VPA within 5 to 7 banking business days, in adherence with Reserve Bank of India (RBI) turnaround standards.

4.2 Cash Payments: Cash advance refunds must be collected in person from the originating pickup station counter against a physical signature and payment receipt.

4.3 Store Credit / Customer Wallet: Customers may opt for instant Fabricare Wallet credit, which carries zero expiry and can be applied toward future laundry orders.`,
      },
      {
        id: "disputes-adjustments",
        clauseNumber: "5.0",
        title: "Service Disputes & Invoice Adjustments",
        content: `5.1 Rework Protocol: If an article is returned with unsatisfactory finishing or an unaddressed removable stain, we offer complimentary re-cleaning (rework) within 48 hours of customer notification.

5.2 Inability to Resolve: If re-cleaning cannot achieve an acceptable commercial finish through no fault of pre-existing textile condition, the individual cleaning fee will be waived and credited back to the customer.`,
      },
    ],
  },

  "service-policy": {
    slug: "service-policy",
    title: "Service Policy",
    category: "Recommended",
    badgeLabel: "Operational Standards · Plant Protocols",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Defines service categories, turnaround times, garment intake criteria, temperature protocols, and chemical cleaning standards applied at ESSDEE FABRICARE.",
    tableOfContents: [
      { id: "services-offered", clauseNumber: "1.0", title: "Service Categories & Descriptions" },
      { id: "turnaround-sla", clauseNumber: "2.0", title: "Turnaround Estimates & Delivery SLAs" },
      { id: "tagging-traceability", clauseNumber: "3.0", title: "Tagging & Barcode Traceability" },
      { id: "acceptance-exclusions", clauseNumber: "4.0", title: "Garment Acceptance & Exclusions" },
      { id: "packaging-standards", clauseNumber: "5.0", title: "Hygiene & Packaging Standards" },
    ],
    sections: [
      {
        id: "services-offered",
        clauseNumber: "1.0",
        title: "Service Categories & Descriptions",
        content: `1.1 Wash & Fold: Everyday garments washed in temperature-monitored softened water using non-bio pH-neutral detergents, tumbled dry, and neatly wardrobe-folded.

1.2 Wash & Iron: Professional water wash followed by high-pressure steam table pressing with crisp collar and crease setting.

1.3 Eco Dry Cleaning: Hydrocarbon closed-loop solvent treatment designed for silks, suits, woolens, and embellished occasion wear. Restores fabric sheen without harsh perchloroethylene residue.

1.4 Steam Pressing: Industrial vacuum steam finishing to remove deep creases without heat-scorching delicate fibers.

1.5 Special Garment & Linen Care: Artisanal treatment protocols for Kanchipuram silk sarees, bridal lehengas, heavy jacquard drapes, blankets, and luxury bed linen.`,
      },
      {
        id: "turnaround-sla",
        clauseNumber: "2.0",
        title: "Turnaround Estimates & Delivery SLAs",
        content: `2.1 Standard Turnaround Guidelines:
- Everyday Wash & Fold: 24 to 48 hours
- Wash & Iron: 24 to 48 hours
- Dry Cleaning & Occasion Wear: 48 to 72 hours
- Heavy Furnishings (Curtains / Quilts): 72 to 96 hours

2.2 Force Majeure & Weather Delays: Unprecedented weather disturbances, transport corridor disruptions, or public holidays may extend turnaround times. Customers will be alerted via SMS/WhatsApp of any revised delivery schedule.`,
      },
      {
        id: "tagging-traceability",
        clauseNumber: "3.0",
        title: "Tagging & Barcode Traceability",
        content: `3.1 Real-Time Scan Milestones:
Every garment must be electronically scanned across 5 operational checkpoints:
- Checkpoint 1: Intake registration at pickup point
- Checkpoint 2: Hamper manifest receipt at central plant
- Checkpoint 3: Sorting and wash bay allocation
- Checkpoint 4: Final quality check and consolidation rack assembly
- Checkpoint 5: Arrival and return receipt at the pickup counter`,
        highlights: [
          "5 electronic scan checkpoints ensure counter-to-closet accountability",
          "Automated audit trails for zero garment misplacement",
        ],
      },
      {
        id: "acceptance-exclusions",
        clauseNumber: "4.0",
        title: "Garment Acceptance & Exclusions",
        content: `4.1 Excluded Articles: We do NOT accept medical biohazard linen, articles contaminated with animal feces, industrial solvent-soaked rags, or items emitting toxic fumes.

4.2 Missing Wash Care Labels: Garments lacking manufacturer care labels will be cleaned using standard gentle protocols. Fabricare is not liable for unexpected shrinkage or texture changes in label-less garments.`,
      },
      {
        id: "packaging-standards",
        clauseNumber: "5.0",
        title: "Hygiene & Packaging Standards",
        content: `5.1 Dust-Proof Packaging: Cleaned garments are packed in breathable, dust-resistant garment bags or bio-degradable film. Suits and sarees are returned on custom contoured hangers upon request.`,
      },
    ],
  },

  "garment-care-policy": {
    slug: "garment-care-policy",
    title: "Garment Care & Damage Policy",
    category: "Recommended",
    badgeLabel: "Fabric Protection · Claim Procedures",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Comprehensive guidelines covering pre-existing textile defects, stain treatment limits, color bleeding, delicate embellishments, and fair compensation resolution procedures.",
    tableOfContents: [
      { id: "pre-existing-damage", clauseNumber: "1.0", title: "Pre-Existing Damage & Fiber Weakness" },
      { id: "stain-treatment", clauseNumber: "2.0", title: "Stain Treatment & Chemical Limitations" },
      { id: "colorfastness", clauseNumber: "3.0", title: "Color Bleeding & Uncertified Dyes" },
      { id: "trims-buttons", clauseNumber: "4.0", title: "Buttons, Zippers, Sequins & Trims" },
      { id: "claims-investigation", clauseNumber: "5.0", title: "Claims Investigation & Resolution Procedure" },
    ],
    sections: [
      {
        id: "pre-existing-damage",
        clauseNumber: "1.0",
        title: "Pre-Existing Damage & Fiber Weakness",
        content: `1.1 Aging & Sunlight Degradation: Textiles exposed to prolonged sunlight, atmospheric pollution, or acidic perspiration weaken over time. During standard washing or dry-cleaning cycles, fibers with latent weaknesses may tear or fray. Fabricare is not liable for damage arising directly from pre-existing fiber fatigue.

1.2 Moth Holes & Insect Damage: Fine woolens and silks with hidden moth infestations may reveal holes only after surface grime and loose debris are washed away. Our plant inspectors document such conditions prior to washing where visible.`,
      },
      {
        id: "stain-treatment",
        clauseNumber: "2.0",
        title: "Stain Treatment & Chemical Limitations",
        content: `2.1 Professional Pre-Spotting: We employ specialized spotting chemistry tailored to protein, tannin, grease, and dye stains.

2.2 Inherent Stain Limitations: Stains containing turmeric, corrosive chemicals, printer toner, permanent marker, or oxidized oil that have aged beyond 7 days may bond permanently with cellulose fibers. Aggressive chemical treatment to remove stubborn stains risks stripping color or dissolving delicate threads. Where stain removal threatens textile structural integrity, our policy is to preserve the fabric first.`,
        highlights: [
          "Preserving textile structural integrity takes precedence over harsh bleaching",
          "Permanent chemical stains declared at intake",
        ],
      },
      {
        id: "colorfastness",
        clauseNumber: "3.0",
        title: "Color Bleeding & Uncertified Dyes",
        content: `3.1 Uncertified Handloom Dyes: Handloom cottons, kalamkari prints, and artisan vegetable dyes may not be colorfast. While we test hems for stability, Fabricare cannot guarantee against color bleeding where the manufacturer failed to fix the dye with appropriate mordants.`,
      },
      {
        id: "trims-buttons",
        clauseNumber: "4.0",
        title: "Buttons, Zippers, Sequins & Trims",
        content: `4.1 Delicate Trims: Mother-of-pearl buttons, horn toggles, metal zips, and hand-stitched beads are shielded or wrapped with protective silicone covers before machine handling. However, glued ornaments or brittle plastic buttons that deteriorate under standard heat cannot be guaranteed.`,
      },
      {
        id: "claims-investigation",
        clauseNumber: "5.0",
        title: "Claims Investigation & Resolution Procedure",
        content: `5.1 Reporting Window: Any claim regarding lost garments, tears, or staining must be reported within 24 hours of collection at the pickup counter or via email to care@fabricare.in with photos and tag codes.

5.2 Five-Point Investigation Process:
1. Plant video surveillance and tag audit log inspection.
2. Review of chemical batch formulation and temperature logs.
3. Optical comparison against intake condition notes.
4. Independent evaluation by our Chief Operations Quality Specialist.
5. Formal resolution offer communicated in writing within 5 business days.

5.3 Fair Settlement Framework:
If damage is confirmed to be the fault of Fabricare operations:
- Level A: Expert in-house restoration and finishing.
- Level B: Full service fee waiver plus store credit.
- Level C: Cash or bank transfer settlement based on fair market value depreciation (depreciation scale: < 6 months old: 80% of bill value; 6–12 months: 60%; 1–2 years: 40%; > 2 years: 20%), up to maximum agreed standard retail cap of ₹3,000 per garment.`,
        highlights: [
          "Mandatory 24-hour reporting window upon counter collection",
          "Five-point scientific claims investigation",
          "Objective depreciation scale based on purchase invoice",
        ],
      },
    ],
  },

  "contact-grievance-policy": {
    slug: "contact-grievance-policy",
    title: "Contact & Grievance Redressal",
    category: "Essential",
    badgeLabel: "Statutory Disclosures · Consumer Protection Rules 2020",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Statutory business identity, registered corporate address, operational support channels, designated Grievance Officer details, and formal escalation matrices under Indian consumer regulations.",
    tableOfContents: [
      { id: "business-identity", clauseNumber: "1.0", title: "Legal Business Identity & Registered Office" },
      { id: "customer-support", clauseNumber: "2.0", title: "Customer Support & Store Desks" },
      { id: "grievance-officer", clauseNumber: "3.0", title: "Designated Grievance Redressal Officer" },
      { id: "escalation-matrix", clauseNumber: "4.0", title: "Complaint Escalation Matrix & Timelines" },
      { id: "consumer-helpline", clauseNumber: "5.0", title: "National Consumer Helpline Disclosures" },
    ],
    sections: [
      {
        id: "business-identity",
        clauseNumber: "1.0",
        title: "Legal Business Identity & Registered Office",
        content: `1.1 In compliance with Rule 4(1) of the Consumer Protection (E-Commerce) Rules, 2020, the legal and geographic business identity is disclosed as follows:
- Legal Entity Name: ESSDEE FABRICARE
- Commercial Brand Name: Fabricare
- Principal Business & Processing Facility: SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002, India
- Nature of Operations: Centralized laundry, dry-cleaning, steam pressing, and hub-and-spoke garment care network.
- Official Website: fc.grekam.in`,
        highlights: [
          "Full legal business name: ESSDEE FABRICARE",
          "Physical factory & corporate office in Coimbatore, Tamil Nadu",
          "Compliant with Rule 4(1) Consumer Protection E-Commerce Rules 2020",
        ],
      },
      {
        id: "customer-support",
        clauseNumber: "2.0",
        title: "Customer Support & Store Desks",
        content: `2.1 For routine order status, delivery queries, or billing questions:
- Customer Support Phone: +91 98430 11221 (Lines open Mon–Sat, 8:30 AM – 8:30 PM IST)
- Landline Desk: 0422 245 1000
- Support Email: care@fabricare.in
- In-Person Counter Help: Available at all operating Fabricare Pickup Points during standard store hours.`,
      },
      {
        id: "grievance-officer",
        clauseNumber: "3.0",
        title: "Designated Grievance Redressal Officer",
        content: `3.1 Pursuant to Rule 5(6) of the Consumer Protection (E-Commerce) Rules, 2020 and Section 12 of the Digital Personal Data Protection Act, 2023, ESSDEE FABRICARE has designated the following officer for consumer grievance redressal:
- Officer Name: Nodal Grievance Officer
- Designation: Head of Customer Experience & Grievance Redressal
- Department: ESSDEE FABRICARE Compliance Division
- Postal Address: SF-18 Industrial Estate, Avinashi Road Corridor, Coimbatore, Tamil Nadu 641002
- Dedicated Email: grievance@fabricare.in
- Direct Phone: +91 98430 11221 (Extn: 9)
- Office Hours: Monday to Friday, 10:00 AM – 5:00 PM IST (Excluding Public Holidays)`,
        highlights: [
          "Dedicated Grievance Officer appointed under Indian statutory rules",
          "Direct email: grievance@fabricare.in",
          "Statutory response timeline strictly enforced",
        ],
      },
      {
        id: "escalation-matrix",
        clauseNumber: "4.0",
        title: "Complaint Escalation Matrix & Timelines",
        content: `4.1 Level 1 (Pickup Station Manager):
Report complaint at your pickup point counter or via care@fabricare.in.
Target Acknowledgment: 4 hours | Resolution Target: Within 24–48 hours.

4.2 Level 2 (Operations Lead):
If unresolved within 48 hours, the ticket is auto-escalated to our Coimbatore Plant Operations Lead.
Resolution Target: Within 4 business days.

4.3 Level 3 (Grievance Redressal Officer):
If you remain dissatisfied with the Level 2 resolution, you may email grievance@fabricare.in citing your ticket or order number.
- Statutory Acknowledgment: Within 48 hours of receipt.
- Statutory Final Resolution: Within 30 calendar days from the date of receipt, accompanied by a detailed written explanation.`,
      },
      {
        id: "consumer-helpline",
        clauseNumber: "5.0",
        title: "National Consumer Helpline Disclosures",
        content: `5.1 Customers also retain the right under the Consumer Protection Act, 2019 to lodge grievances through the Government of India's National Consumer Helpline (NCH):
- Toll-Free Helpline: 1915 or 1800-11-4000
- National Portal: consumerhelpline.gov.in`,
      },
    ],
  },

  "delivery-collection-policy": {
    slug: "delivery-collection-policy",
    title: "Delivery & Collection Policy",
    category: "Recommended",
    badgeLabel: "Logistics Standards · Pickup Points",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Operational schedules for garment dispatch, secure OTP counter collection, inter-facility van transits, delays, and uncollected garment retention rules.",
    tableOfContents: [
      { id: "pickup-network", clauseNumber: "1.0", title: "Pickup Point Network Operations" },
      { id: "inter-hub-routing", clauseNumber: "2.0", title: "Inter-Hub Logistics & Vehicle Security" },
      { id: "readiness-handover", clauseNumber: "3.0", title: "Order Readiness & Collection Procedures" },
      { id: "unclaimed-garments", clauseNumber: "4.0", title: "Uncollected Garments & Holding Periods" },
      { id: "transit-delays", clauseNumber: "5.0", title: "Operational Delays & Notifications" },
    ],
    sections: [
      {
        id: "pickup-network",
        clauseNumber: "1.0",
        title: "Pickup Point Network Operations",
        content: `1.1 Convenient Neighborhood Access: Customers deposit garments and collect finished orders at any authorized Fabricare Pickup Point in Coimbatore.

1.2 Operating Hours: Standard pickup stations operate from 8:30 AM to 9:00 PM IST on all seven days of the week, ensuring flexible drop-off before office hours and collection after work.`,
      },
      {
        id: "inter-hub-routing",
        clauseNumber: "2.0",
        title: "Inter-Hub Logistics & Vehicle Security",
        content: `2.1 Climate-Controlled Van Fleet: Garments are shuttled between pickup stations and the central factory in closed, weather-sealed transport vehicles.

2.2 Tamper-Evident Hamper Seals: Articles are bagged in locked, barcoded logistics hampers. Each manifest is validated digitally by drivers and plant supervisors using unique security PINs.`,
      },
      {
        id: "readiness-handover",
        clauseNumber: "3.0",
        title: "Order Readiness & Collection Procedures",
        content: `3.1 Instant Collection OTP: Once garments arrive back at the pickup counter following dual inspection, an automated message with your 4-digit Collection OTP is sent to your registered mobile number.

3.2 Verification Mandate: To safeguard garments against unauthorized pickup, counter staff cannot release items without verification of this OTP or photographic ID.

3.3 Counter Examination: We strongly recommend examining all items before leaving the counter. Garments removed from the counter without objection are deemed delivered in satisfactory condition.`,
        highlights: [
          "Mandatory 4-digit Collection OTP ensures 100% secure handover",
          "Garments protected in breathable dust-proof packaging",
        ],
      },
      {
        id: "unclaimed-garments",
        clauseNumber: "4.0",
        title: "Uncollected Garments & Holding Periods",
        content: `4.1 Due to limited storage space at neighborhood pickup points, finished garments must be collected in a timely manner:
- Days 1 to 15: Complimentary secure counter holding.
- Days 16 to 30: Garments remain available at the counter; automated reminder alerts are sent.
- Days 31 to 60: Garments transferred to our central factory warehouse for long-term climate-controlled storage. A nominal holding charge of ₹20 per day may apply.
- Beyond 90 Days: If garments remain unclaimed after 90 days despite multiple written notices sent to registered contact details, ESSDEE FABRICARE reserves the right to donate or responsibly dispose of the garments to recover custody and storage expenses, without further liability.`,
        highlights: [
          "15 days complimentary storage at retail pickup points",
          "Long-term central storage up to 90 days with prior notice",
          "Unclaimed items beyond 90 days responsibly donated after formal notice",
        ],
      },
      {
        id: "transit-delays",
        clauseNumber: "5.0",
        title: "Operational Delays & Notifications",
        content: `5.1 While 98%+ of orders are delivered within SLA timelines, delays caused by heavy monsoon downpours, traffic blockages, or plant machinery maintenance will be communicated via WhatsApp updates with revised delivery hours.`,
      },
    ],
  },

  "cookie-policy": {
    slug: "cookie-policy",
    title: "Cookie Policy",
    category: "Recommended",
    badgeLabel: "Digital Privacy · Zero Ad Trackers",
    lastUpdated: "November 2, 2026",
    version: "v2.4",
    summary:
      "Details our use of essential cookies, session storage, and preference tokens, with a strict commitment against third-party advertising trackers.",
    tableOfContents: [
      { id: "what-are-cookies", clauseNumber: "1.0", title: "What Are Cookies & Local Storage?" },
      { id: "cookies-we-use", clauseNumber: "2.0", title: "Categories of Cookies We Use" },
      { id: "zero-ad-trackers", clauseNumber: "3.0", title: "Zero Third-Party Advertising Trackers" },
      { id: "cookie-management", clauseNumber: "4.0", title: "How to Manage & Disable Cookies" },
    ],
    sections: [
      {
        id: "what-are-cookies",
        clauseNumber: "1.0",
        title: "What Are Cookies & Local Storage?",
        content: `1.1 Cookies and browser local storage are small text files placed on your computer or mobile device when you navigate web applications. They allow web systems to remember your login session, UI preferences, and order tracking queries across browsing sessions.`,
      },
      {
        id: "cookies-we-use",
        clauseNumber: "2.0",
        title: "Categories of Cookies We Use",
        content: `2.1 Strictly Necessary / Security Cookies: Essential for terminal authentication, CSRF security tokens, and maintaining staff session integrity. The platform cannot function properly without these cookies.

2.2 Functional & Preference Cookies: Store your preferred color theme (dark mode / light mode), language, and recently viewed pickup locations on our store finder map.

2.3 Operational Performance Telemetry: Anonymized system performance metrics (Next.js server response times, static page cache hits) used exclusively to maintain site speed and uptime.`,
      },
      {
        id: "zero-ad-trackers",
        clauseNumber: "3.0",
        title: "Zero Third-Party Advertising Trackers",
        content: `3.1 ESSDEE FABRICARE does NOT implement third-party behavioral advertising cookies, Google AdSense tracking tags, or cross-site social surveillance pixels. Your browsing activity on fc.grekam.in is never monetized or shared with advertising networks.`,
        highlights: [
          "Zero third-party advertising cookies or retargeting pixels",
          "Zero selling of browsing telemetry",
        ],
      },
      {
        id: "cookie-management",
        clauseNumber: "4.0",
        title: "How to Manage & Disable Cookies",
        content: `4.1 You can control or delete cookies through your browser settings (Chrome, Safari, Firefox, Edge). Disabling essential cookies may prevent login authentication on business management terminals, but public landing and order tracking pages will remain viewable.`,
      },
    ],
  },
};

export const ALL_POLICIES_LIST = [
  { slug: "privacy-policy", title: "Privacy Policy", category: "Essential", description: "Customer data collection, storage, and rights under DPDPA 2023." },
  { slug: "terms-and-conditions", title: "Terms & Conditions", category: "Essential", description: "Service agreement, pickup point operations, and liability." },
  { slug: "cancellation-refund-policy", title: "Cancellation & Refund", category: "Essential", description: "Cancellation windows, processing status, and refund banking timelines." },
  { slug: "service-policy", title: "Service Policy", category: "Recommended", description: "Garment acceptance, turnaround SLAs, and cleaning protocols." },
  { slug: "garment-care-policy", title: "Garment Care Policy", category: "Recommended", description: "Inspection, pre-existing damages, stains, and compensation." },
  { slug: "contact-grievance-policy", title: "Grievance Redressal", category: "Essential", description: "Business identity, support channels, and statutory Grievance Officer." },
  { slug: "delivery-collection-policy", title: "Delivery & Collection", category: "Recommended", description: "Pickup points, OTP collection, delays, and uncollected garments." },
  { slug: "cookie-policy", title: "Cookie Policy", category: "Recommended", description: "Essential cookies, security tokens, and privacy controls." },
];

