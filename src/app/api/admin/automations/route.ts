import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { assertPermission } from "@/lib/scope";
import { dispatchNotification } from "@/lib/notifications/dispatcher";

const DEFAULT_EMAIL_TEMPLATES = [
  {
    id: "tpl_order_intake",
    name: "Customer Order Intake & Digital Bill",
    category: "CUSTOMER",
    eventKey: "order.booked",
    subject: "Order Confirmed: {{order_number}} – {{business_name}}",
    description: "Sent instantly to the customer upon order booking at the pickup counter with item count and estimated ready date.",
    isActive: true,
    variables: ["customer_name", "order_number", "item_count", "total_amount", "promised_date", "pickup_location", "digital_bill_url", "business_name"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F7F8F7; margin: 0; padding: 24px; color: #111827; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #EAECE9; overflow: hidden; }
    .header { background: #173D32; color: #FFFFFF; padding: 24px 32px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; }
    .header p { margin: 4px 0 0; font-size: 13px; opacity: 0.85; }
    .content { padding: 32px; }
    .order-box { background: #F0F2F0; border-radius: 8px; padding: 18px 20px; margin: 20px 0; }
    .row { display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px; }
    .row:last-child { margin-bottom: 0; }
    .btn { display: block; text-align: center; background: #173D32; color: #FFFFFF !important; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; margin: 24px 0 12px; }
    .footer { text-align: center; font-size: 12px; color: #8A909E; padding: 20px 32px; border-top: 1px solid #EAECE9; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>{{business_name}}</h1>
      <p>Premier Ecological Dry Cleaning & Garment Care</p>
    </div>
    <div class="content">
      <h2 style="font-size: 18px; margin: 0 0 12px 0;">Order Confirmed: {{order_number}}</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #525866; margin: 0;">
        Dear {{customer_name}}, thank you for entrusting your garments with {{business_name}}. Your order is now logged in our production queue and headed for expert inspection and hydrocarbon processing.
      </p>
      
      <div class="order-box">
        <div class="row"><span style="color: #525866;">Order Number:</span><strong>{{order_number}}</strong></div>
        <div class="row"><span style="color: #525866;">Garment Count:</span><strong>{{item_count}} Items</strong></div>
        <div class="row"><span style="color: #525866;">Total Amount:</span><strong>{{total_amount}}</strong></div>
        <div class="row"><span style="color: #525866;">Estimated Ready Date:</span><strong>{{promised_date}}</strong></div>
        <div class="row"><span style="color: #525866;">Intake Station:</span><strong>{{pickup_location}}</strong></div>
      </div>

      <a href="{{digital_bill_url}}" class="btn">View Digital Tax Invoice & Status</a>
      
      <p style="font-size: 12px; color: #8A909E; text-align: center; margin: 0;">
        You will receive another notification with your collection OTP when garments arrive back at the pickup counter.
      </p>
    </div>
    <div class="footer">
      Fabricare Cleaners &bull; Hydrocarbon Eco-Clean Tech &bull; Coimbatore
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_order_ready",
    name: "Customer Garments Ready for Pickup OTP",
    category: "CUSTOMER",
    eventKey: "order.ready",
    subject: "Ready for Pickup: Order {{order_number}} with OTP {{pickup_otp}}",
    description: "Triggered automatically when final QC passes at the plant and garments are received at the pickup point counter.",
    isActive: true,
    variables: ["customer_name", "order_number", "pickup_otp", "pickup_location", "store_address", "balance_due", "business_name"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #F7F8F7; margin: 0; padding: 24px; color: #111827; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #EAECE9; overflow: hidden; }
    .header { background: #0D9488; color: #FFFFFF; padding: 24px 32px; text-align: center; }
    .header h1 { margin: 0; font-size: 20px; font-weight: 700; }
    .content { padding: 32px; }
    .otp-card { background: #ECFDF5; border: 2px dashed #10B981; border-radius: 10px; padding: 20px; text-align: center; margin: 24px 0; }
    .otp-code { font-size: 32px; font-weight: 800; letter-spacing: 0.2em; color: #065F46; margin: 6px 0; }
    .footer { text-align: center; font-size: 12px; color: #8A909E; padding: 20px 32px; border-top: 1px solid #EAECE9; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>{{business_name}}</h1>
      <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.9;">Quality Inspection Passed</p>
    </div>
    <div class="content">
      <h2 style="font-size: 18px; margin: 0 0 12px 0;">Garments Ready for Pickup!</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #525866; margin: 0;">
        Dear {{customer_name}}, your garments for order <strong>{{order_number}}</strong> have completed high-precision steaming, pressing, and QC verification. They are ready for collection at our store.
      </p>

      <div class="otp-card">
        <div style="font-size: 12px; font-weight: 600; color: #047857; text-transform: uppercase;">Pickup Verification Code</div>
        <div class="otp-code">{{pickup_otp}}</div>
        <div style="font-size: 12px; color: #047857;">Show this OTP code at the counter for contactless handover</div>
      </div>

      <div style="font-size: 13px; color: #525866; line-height: 1.6;">
        <div><strong>Collection Counter:</strong> {{pickup_location}}</div>
        <div><strong>Store Address:</strong> {{store_address}}</div>
        <div><strong>Balance Due:</strong> {{balance_due}}</div>
      </div>
    </div>
    <div class="footer">
      Thank you for choosing {{business_name}}. Garments stored safely up to 15 days from notification date.
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_out_for_delivery",
    name: "Customer Out for Delivery Alert",
    category: "CUSTOMER",
    eventKey: "delivery.dispatched",
    subject: "Out for Delivery: Order {{order_number}} is on the way!",
    description: "Notifies customer when field logistics driver departs with their freshly pressed garments for doorstep delivery.",
    isActive: true,
    variables: ["customer_name", "order_number", "driver_name", "driver_phone", "delivery_slot", "delivery_address", "business_name"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', sans-serif; background: #F7F8F7; margin: 0; padding: 24px; color: #111827; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #EAECE9; overflow: hidden; }
    .header { background: #2563EB; color: #FFFFFF; padding: 24px 32px; text-align: center; }
    .content { padding: 32px; }
    .driver-box { background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 8px; padding: 16px 20px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1 style="margin: 0; font-size: 20px;">{{business_name}} Doorstep Delivery</h1>
    </div>
    <div class="content">
      <h2 style="font-size: 18px; margin: 0 0 12px 0;">Your Freshly Cleaned Garments Are On the Way!</h2>
      <p style="font-size: 14px; color: #525866; line-height: 1.6;">
        Dear {{customer_name}}, order <strong>{{order_number}}</strong> is out for delivery today. Our driver is safely transporting your hangers and covers in weather-sealed vans.
      </p>

      <div class="driver-box">
        <div style="font-size: 14px; font-weight: 600; margin-bottom: 6px;">Logistics Executive: {{driver_name}}</div>
        <div style="font-size: 13px; color: #1D4ED8;">Contact: {{driver_phone}}</div>
        <div style="font-size: 13px; color: #525866; margin-top: 6px;">Delivery Slot: {{delivery_slot}}</div>
        <div style="font-size: 13px; color: #525866;">Destination: {{delivery_address}}</div>
      </div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_customer_support",
    name: "Customer Support Resolution & Helpdesk",
    category: "CUSTOMER_SUPPORT",
    eventKey: "support.resolved",
    subject: "Resolved: Support Ticket #{{ticket_id}} – {{business_name}}",
    description: "Sends customer confirmation when a complaint, special request, or query is resolved by customer care.",
    isActive: true,
    variables: ["customer_name", "ticket_id", "subject", "resolution_summary", "agent_name", "support_phone", "business_name"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', sans-serif; background: #F7F8F7; margin: 0; padding: 24px; }
    .card { max-width: 580px; margin: 0 auto; background: #FFFFFF; border-radius: 12px; border: 1px solid #EAECE9; padding: 32px; }
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin: 0 0 8px 0; color: #173D32;">Support Request Resolved (#{{ticket_id}})</h2>
    <p style="font-size: 14px; color: #525866; line-height: 1.6;">Dear {{customer_name}},</p>
    <p style="font-size: 14px; color: #525866; line-height: 1.6;">
      Regarding your inquiry: <em>{{subject}}</em>, our customer service team has marked this issue as resolved.
    </p>
    <div style="background: #F0F2F0; border-radius: 8px; padding: 16px; margin: 18px 0; font-size: 13px; color: #111827;">
      <strong>Resolution Notes:</strong><br />
      {{resolution_summary}}
    </div>
    <p style="font-size: 12px; color: #8A909E;">
      Resolved by {{agent_name}} &bull; Support Helpline: {{support_phone}} &bull; {{business_name}}
    </p>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_internal_dispatch_manifest",
    name: "Internal: Transit Van Dispatch Manifest",
    category: "INTERNAL_OPERATIONS",
    eventKey: "manifest.dispatched",
    subject: "[FLEET DISPATCH] Van Departed: {{manifest_number}} ({{source_location}} -> Central Plant)",
    description: "Alerts plant floor supervisor when transit van departs pickup point with sealed hampers.",
    isActive: true,
    variables: ["manifest_number", "source_location", "destination_location", "driver_name", "vehicle_number", "hamper_count", "garment_count", "dispatch_time"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: monospace; background: #FFFFFF; padding: 20px; color: #000000; font-size: 13px; }
    .border { border: 2px solid #000; padding: 16px; }
    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
    td, th { border: 1px solid #000; padding: 8px; text-align: left; }
  </style>
</head>
<body>
  <div class="border">
    <h2 style="margin: 0 0 10px 0;">INTER-BRANCH LOGISTICS DISPATCH MANIFEST</h2>
    <div><strong>Manifest ID:</strong> {{manifest_number}}</div>
    <div><strong>Timestamp:</strong> {{dispatch_time}}</div>
    <div><strong>Origin:</strong> {{source_location}} &rarr; <strong>Destination:</strong> {{destination_location}}</div>
    <div><strong>Vehicle:</strong> {{vehicle_number}} (Driver: {{driver_name}})</div>

    <table>
      <thead>
        <tr><th>Metric</th><th>Count</th></tr>
      </thead>
      <tbody>
        <tr><td>Sealed Hampers</td><td><strong>{{hamper_count}}</strong></td></tr>
        <tr><td>Total Garments Included</td><td><strong>{{garment_count}} Units</strong></td></tr>
      </tbody>
    </table>
    <p style="margin-top: 16px; font-size: 11px;">
      Mandatory: Plant inbound operator must scan all tamper seals upon vehicle dock.
    </p>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_internal_qc_flag",
    name: "Internal: Plant QC Stain & Rework Alert",
    category: "INTERNAL_OPERATIONS",
    eventKey: "qc.defect_flagged",
    subject: "[QC ALERT] Garment Defect Flagged: {{garment_type}} ({{barcode}}) – {{order_number}}",
    description: "Alerts wash master and customer service when an item fails inspection and is routed for spot removal.",
    isActive: true,
    variables: ["order_number", "garment_type", "barcode", "defect_description", "inspector_name", "rework_station"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', sans-serif; background: #FEF2F2; padding: 24px; }
    .card { background: #FFFFFF; border: 1px solid #FECACA; border-radius: 8px; padding: 24px; max-width: 540px; margin: 0 auto; }
  </style>
</head>
<body>
  <div class="card">
    <h3 style="color: #DC2626; margin: 0 0 8px 0;">QC Defect Inspection Alert</h3>
    <p style="font-size: 13px; color: #4B5563; margin: 0 0 16px 0;">
      A garment failed initial quality threshold and has been quarantined for specialized spot treatment.
    </p>
    <div style="font-size: 13px; line-height: 1.8;">
      <div><strong>Order Ref:</strong> {{order_number}}</div>
      <div><strong>Garment Type:</strong> {{garment_type}}</div>
      <div><strong>Tag Barcode:</strong> {{barcode}}</div>
      <div><strong>Flagged Defect:</strong> <span style="color: #DC2626; font-weight: 600;">{{defect_description}}</span></div>
      <div><strong>QC Inspector:</strong> {{inspector_name}}</div>
      <div><strong>Rework Bay:</strong> {{rework_station}}</div>
    </div>
  </div>
</body>
</html>`,
  },
  {
    id: "tpl_internal_eod_audit",
    name: "Internal: End of Day Cash Drawer Reconciliation Digest",
    category: "INTERNAL_OPERATIONS",
    eventKey: "drawer.closed",
    subject: "[EOD TILL AUDIT] Cash Reconciliation Summary – {{location_name}} ({{audit_date}})",
    description: "Dispatched to owner and accounting upon cashier closing the physical cash drawer session at store.",
    isActive: true,
    variables: ["location_name", "audit_date", "cashier_name", "opening_cash", "cash_collected", "upi_collected", "card_collected", "total_collections", "drawer_discrepancy"],
    htmlBody: `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'Poppins', sans-serif; background: #F7F8F7; padding: 24px; }
    .card { background: #FFFFFF; border: 1px solid #EAECE9; border-radius: 10px; padding: 28px; max-width: 600px; margin: 0 auto; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px; }
    td, th { padding: 10px 12px; border-bottom: 1px solid #EAECE9; text-align: left; }
    th { background: #F0F2F0; font-weight: 600; }
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin: 0 0 6px 0; font-size: 18px;">Daily Shift Cash Drawer Reconciliation</h2>
    <div style="font-size: 13px; color: #525866;">Location: <strong>{{location_name}}</strong> &bull; Date: {{audit_date}} &bull; Cashier: {{cashier_name}}</div>

    <table>
      <thead>
        <tr><th>Payment Channel</th><th style="text-align: right;">Amount</th></tr>
      </thead>
      <tbody>
        <tr><td>Opening Float Cash</td><td style="text-align: right;">{{opening_cash}}</td></tr>
        <tr><td>Cash Collections Received</td><td style="text-align: right;"><strong>{{cash_collected}}</strong></td></tr>
        <tr><td>UPI QR Collections</td><td style="text-align: right;"><strong>{{upi_collected}}</strong></td></tr>
        <tr><td>Card POS Terminal</td><td style="text-align: right;"><strong>{{card_collected}}</strong></td></tr>
        <tr style="background: #F0F2F0; font-weight: 700;"><td>Total Daily Intake</td><td style="text-align: right; color: #15803D;">{{total_collections}}</td></tr>
        <tr><td>Till Cash Discrepancy</td><td style="text-align: right; color: #DC2626; font-weight: 600;">{{drawer_discrepancy}}</td></tr>
      </tbody>
    </table>
  </div>
</body>
</html>`,
  },
];

const DEFAULT_WHATSAPP_TEMPLATES = [
  {
    id: "wa_order_booked",
    name: "Order Intake Digital Bill",
    category: "CUSTOMER",
    eventKey: "order.booked",
    header: "FABRICARE ORDER CONFIRMED",
    body: "Hello {{1}}, your order {{2}} for {{3}} garments (Total: {{4}}) has been booked at {{5}}! Estimated ready date: {{6}}. Track garments & digital tax invoice: {{7}}",
    footer: "Fabricare Eco Cleaners",
    variables: ["Customer Name", "Order Number", "Garment Count", "Total Amount", "Pickup Location", "Ready Date", "Digital Bill URL"],
    buttons: ["Track Order Live", "Call Support"],
    isActive: true,
  },
  {
    id: "wa_order_ready",
    name: "Garments Ready for Pickup with OTP",
    category: "CUSTOMER",
    eventKey: "order.ready",
    header: "GARMENTS READY FOR PICKUP",
    body: "Hello {{1}}, wonderful news! Your garments for order {{2}} have passed final QC and are ready at {{3}}. Your Pickup Handover OTP is: *{{4}}*. Balance Due: {{5}}. Please collect within 15 days.",
    footer: "Fabricare Cleaners",
    variables: ["Customer Name", "Order Number", "Store Location", "Collection OTP", "Balance Due"],
    buttons: ["View Invoice", "Directions to Store"],
    isActive: true,
  },
  {
    id: "wa_out_for_delivery",
    name: "Doorstep Delivery Dispatch Alert",
    category: "CUSTOMER",
    eventKey: "delivery.dispatched",
    header: "GARMENTS OUT FOR DELIVERY",
    body: "Hello {{1}}, our delivery driver {{2}} (Ph: {{3}}) has departed with your order {{4}}. Arriving today at {{5}}. Please keep verification code ready.",
    footer: "Fabricare Express Fleet",
    variables: ["Customer Name", "Driver Name", "Driver Mobile", "Order Number", "Destination Address"],
    buttons: ["Call Driver"],
    isActive: true,
  },
  {
    id: "wa_internal_manifest",
    name: "Internal: Van Manifest Departure",
    category: "INTERNAL_OPERATIONS",
    eventKey: "manifest.dispatched",
    header: "INTER-BRANCH FLEET ALERT",
    body: "[INTERNAL FLEET] Van {{1}} driven by {{2}} departed {{3}} with {{4}} garments in {{5}} hampers. ETA Central Plant: {{6}}.",
    footer: "Fabricare Fleet Logistics",
    variables: ["Vehicle No", "Driver Name", "Source Branch", "Garment Count", "Hamper Count", "ETA"],
    buttons: ["Open Plant Manifest"],
    isActive: true,
  },
];

/**
 * GET /api/admin/automations
 * Returns active automation rules, delivery analytics, notification logs,
 * plus customizable email and WhatsApp templates with fallback defaults.
 */
export const GET = route(async (req, actor) => {
  assertPermission(actor, "order.read");

  const orgId = actor.organizationId;

  // 1. Fetch recent notification logs
  const logs = await db.notificationLog.findMany({
    where: { organizationId: orgId },
    orderBy: { createdAt: "desc" },
    take: 30,
  });

  // 2. Aggregate status counts
  const totalSent = await db.notificationLog.count({
    where: { organizationId: orgId, status: { in: ["SENT", "DELIVERED", "READ"] } },
  });
  const totalFailed = await db.notificationLog.count({
    where: { organizationId: orgId, status: "FAILED" },
  });
  const totalQueued = await db.notificationLog.count({
    where: { organizationId: orgId, status: "QUEUED" },
  });

  // 3. Automation Triggers definition
  const automations = [
    {
      id: "auto-order-booked",
      name: "Order Intake Digital Bill",
      channel: "WHATSAPP",
      event: "order.booked",
      description: "Sends instant WhatsApp invoice link with garment count and promised ready date upon order booking at counter.",
      isActive: true,
      provider: "Grafty / Meta Cloud API",
      successRate: "99.4%",
    },
    {
      id: "auto-order-ready",
      name: "Garments Ready for Pickup OTP",
      channel: "WHATSAPP",
      event: "order.ready",
      description: "Notifies customer immediately when QC passes and items arrive at their designated pickup point with collection OTP.",
      isActive: true,
      provider: "Grafty / Meta Cloud API",
      successRate: "98.9%",
    },
    {
      id: "auto-payment-receipt",
      name: "Payment Confirmation & Receipt",
      channel: "WHATSAPP",
      event: "payment.received",
      description: "Dispatches payment acknowledgment with balance due and statutory GST receipt link.",
      isActive: true,
      provider: "Grafty / Meta Cloud API",
      successRate: "99.8%",
    },
    {
      id: "auto-transit-dispatch",
      name: "Inter-Branch Manifest Dispatch Alert",
      channel: "SYSTEM",
      event: "manifest.dispatched",
      description: "Alerts plant floor supervisor when transit van departs pickup point with sealed hampers.",
      isActive: true,
      provider: "Fabricare Fleet Dispatcher",
      successRate: "100%",
    },
    {
      id: "auto-eod-reconciliation",
      name: "End of Day Cash Drawer Digest",
      channel: "EMAIL",
      event: "drawer.closed",
      description: "Sends daily financial summary to store owner upon register close and cash drawer reconciliation.",
      isActive: true,
      provider: "Resend SMTP",
      successRate: "99.1%",
    },
  ];

  // 4. Fetch Organization Config for custom templates
  const orgConfig = await db.organizationConfig.findUnique({
    where: { organizationId: orgId },
  });

  const emailTemplates = (orgConfig?.emailTemplates as any) || DEFAULT_EMAIL_TEMPLATES;
  const whatsappTemplates = (orgConfig?.whatsappTemplates as any) || DEFAULT_WHATSAPP_TEMPLATES;

  return NextResponse.json({
    automations,
    emailTemplates,
    whatsappTemplates,
    stats: {
      totalDispatches: totalSent + totalFailed + totalQueued,
      delivered: totalSent,
      failed: totalFailed,
      queued: totalQueued,
      deliveryRate: totalSent + totalFailed > 0 ? `${((totalSent / (totalSent + totalFailed)) * 100).toFixed(1)}%` : "100%",
    },
    webhookEndpoints: {
      whatsapp: "/api/webhooks/whatsapp",
      resend: "/api/webhooks/resend",
    },
    logs: logs.map((l) => ({
      id: l.id,
      channel: l.channel,
      recipient: l.recipient,
      templateKey: l.templateKey,
      status: l.status,
      providerMsgId: l.providerMsgId,
      errorMessage: l.errorMessage,
      sentAt: l.sentAt,
      createdAt: l.createdAt,
    })),
  });
});

/**
 * POST /api/admin/automations
 * Test-dispatches a notification event, saves editable email templates or whatsapp templates.
 */
export const POST = route(async (req, actor) => {
  assertPermission(actor, "pricing.manage");

  const orgId = actor.organizationId;
  const body = await req.json();
  const { action, recipientMobile, templateKey, emailTemplates, whatsappTemplates, template } = body;

  if (action === "test_dispatch") {
    if (!recipientMobile) {
      return NextResponse.json({ error: "recipientMobile is required for test send" }, { status: 400 });
    }

    const testEvent = {
      name: (templateKey || "order.booked") as any,
      data: {
        orderId: "test-order-sample",
        orderNumber: "FC-TEST-001",
        organizationId: actor.organizationId,
        customerName: "Test Automation Recipient",
        customerMobile: recipientMobile,
        locationName: "R.S. Puram Pickup Point",
        itemCount: 4,
        services: ["Premium Wet Cleaning", "Steam Press"],
        totalPaise: 45000,
        paidPaise: 45000,
        duePaise: 0,
        digitalBillUrl: "https://fabricare.grekam.in/track/FC-TEST-001",
      },
    };

    const dispatchRes = await dispatchNotification(testEvent);
    return NextResponse.json({
      success: true,
      message: `Test notification queued for ${recipientMobile}`,
      result: dispatchRes,
    });
  }

  if (action === "save_email_templates") {
    const updated = await db.organizationConfig.update({
      where: { organizationId: orgId },
      data: { emailTemplates: emailTemplates },
    });
    return NextResponse.json({ success: true, emailTemplates: updated.emailTemplates });
  }

  if (action === "save_single_email_template" && template) {
    const current = await db.organizationConfig.findUnique({ where: { organizationId: orgId } });
    const existingList: any[] = (current?.emailTemplates as any) || DEFAULT_EMAIL_TEMPLATES;
    const index = existingList.findIndex((t) => t.id === template.id);
    let updatedList;
    if (index >= 0) {
      updatedList = existingList.map((t) => (t.id === template.id ? template : t));
    } else {
      updatedList = [...existingList, template];
    }
    await db.organizationConfig.update({
      where: { organizationId: orgId },
      data: { emailTemplates: updatedList },
    });
    return NextResponse.json({ success: true, template });
  }

  if (action === "save_whatsapp_templates") {
    const updated = await db.organizationConfig.update({
      where: { organizationId: orgId },
      data: { whatsappTemplates: whatsappTemplates },
    });
    return NextResponse.json({ success: true, whatsappTemplates: updated.whatsappTemplates });
  }

  if (action === "reset_templates_default") {
    await db.organizationConfig.update({
      where: { organizationId: orgId },
      data: {
        emailTemplates: DEFAULT_EMAIL_TEMPLATES,
        whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
      },
    });
    return NextResponse.json({
      success: true,
      emailTemplates: DEFAULT_EMAIL_TEMPLATES,
      whatsappTemplates: DEFAULT_WHATSAPP_TEMPLATES,
    });
  }

  return NextResponse.json({ success: true, message: "Rule updated" });
});
