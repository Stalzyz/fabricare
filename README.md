# Dry-Cleaning Platform: Phase 1 (Foundation)

Next.js 14 + Prisma + PostgreSQL.

## Run

```bash
cp .env.example .env        # set DATABASE_URL and SESSION_SECRET
npm install
npx prisma generate
npm run db:migrate          # creates the schema
SEED_ADMIN_MOBILE=+91XXXXXXXXXX npm run db:seed
npm run dev
npm test
```

Log in with OTP: POST /api/auth/request-otp, then POST /api/auth/verify-otp.
With OTP_DEV_MODE=true the code is printed in the server console.

## What is in Phase 1

- Single `Location` table (`PICKUP_POINT` / `FACTORY`) plus `UserLocation` (user, location, role, extra/revoked permissions, start/end date).
- Data-driven roles and permissions; seed creates 4 pickup points, 1 factory, 1 SuperAdmin. No location count is hardcoded.
- `src/lib/scope.ts`: central location scoping (`assertLocationAccess`, `scopeWhere`). All API routes go through `route()` in `src/lib/api.ts`, which returns 403 and logs `ACCESS_DENIED`.
- `src/lib/audit.ts`: audit rows written in the same transaction as each change.
- Location APIs: list, create (auto `location_code`, e.g. PP-CBE-01), update, activate/deactivate with a blockers checklist (409 until resolved).
- Onboarding wizard at `/admin/locations/new` (details, hours, settings, review). The staff and pricing steps arrive with later phases.
- OTP login with hashed codes, expiry, attempt limit and rate limit.

## Hooks for later phases

- `registerDeactivationChecker()` in `src/lib/deactivation.ts`: Orders and Logistics register their open-item checks here.
- `scopeWhere(actor, permission, field)`: use on every location-dependent query.

## Phase 1 sign-off checklist

- [ ] Fifth pickup point created from the wizard and visible in the list with no deployment
- [ ] User assigned to Location A gets 403 on Location B via the API (unit-tested in `tests/scope.test.ts`; add an HTTP-level test against a test DB)
- [ ] Every create, update and deactivate writes an AuditLog row (delete is soft-delete only)

## Not done yet

- Staff management and transfer endpoints (`StaffTransfer` table exists)
- Integration tests against a real PostgreSQL database
- PostgreSQL row-level security as a second line of defense
- `organization_id` on future tables (Phase 2 onward)

# Phase 2 (Core Order Flow)

Run `npx prisma generate && npm run db:migrate && npm run db:seed` again; the seed adds sample services and a default price list (prices in paise, edit freely). Open `/pos` for the counter screen.

## What is in Phase 2

- **Customers** (`/api/customers`): one table across all locations; mobile normalized to E.164 with a per-organization unique index. The same mobile at another pickup point resolves to the existing customer. Fuzzy name / alternate-number matches return a 409 warning until staff confirm. Internal notes are never returned to counter staff.
- **Pricing**: default price list plus per-location override lists; unpriced items are rejected (422) rather than guessed. Express surcharge, GST and discount are computed in integer paise. Discounts need the separate `order.discount` permission and are audited.
- **Orders** (`POST /api/orders`): one transaction creates the order, lines, garments with tag codes and QR payloads, status history, invoice (location prefix) and audit row. Numbers are `{LOCATION_CODE}-{YYMM}-{SEQ}` from a row-locked counter (`src/lib/orders/number.ts`), so simultaneous orders cannot collide.
- **Payments** (`POST /api/orders/:id/payments`): requires an `Idempotency-Key` header; replays return the original payment. The order row is locked to prevent overpaying. Revenue stays with the origin location; paying elsewhere creates a `SettlementEntry`.
- **POS** (`/pos`): search or add customer, pick service and garments, create order, take payment.

## Not done yet in Phase 2

- Tag and receipt printing (QR payload is generated; rendering and thermal printing are not)
- Photo upload (the API accepts photo URLs; there is no object-storage upload yet)
- Price list admin UI, refunds, wallet/credit balances, daily cash close (Phase 6)
- Customer merge tool, wallet and loyalty
- Integration tests against PostgreSQL (the simultaneous-order and idempotency guarantees rely on SQL behavior and are untested until you run them against a database)

# Phase 3 (Logistics)

Run `npx prisma generate && npm run db:migrate && npm run db:seed` again (new tables and permissions).

## Flow

Collection: pickup point -> factory. Dispatch: factory -> the garment's original pickup point.

1. `POST /api/drivers`, `POST /api/vehicles` (staff.manage). Link a driver to a login via `userId`.
2. `POST /api/manifests` {type, fromLocationId, toLocationId, garmentIds}: validates every garment (right place, right state, right origin) and claims them atomically, so a garment can be on only one open manifest.
3. `POST /api/manifests/:id/pack` {scans, driverId}: sender scans every garment (must match exactly). Returns a **sender OTP** shown once.
4. `POST /api/manifests/:id/transit` (assigned driver only) with proof `{method: OTP|SIGNATURE|SCAN}`: driver takes custody; garments go "in vehicle". Returns a **receiver OTP** shown once.
5. `POST /api/manifests/:id/receive` {scans, proof}: receiver scans arrivals. Sent vs received is compared; each missing or extra tag opens a Discrepancy and the manifest becomes DISCREPANCY.
6. `POST /api/manifests/:id/discrepancies` reports damage. `POST .../discrepancies/:did/resolve` resolves (FOUND moves the garment on; WRITTEN_OFF / ACCEPTED need a note). When none remain open the manifest returns to RECEIVED.
7. `POST /api/manifests/:id/close`: refused (409) while any discrepancy is open.
8. `POST /api/orders/:id/handover`: customer collection at the origin pickup point; refused while a balance is due.

Statuses: Created -> Packed -> In Transit -> Received -> Closed, or Discrepancy.

## Custody guarantees

- Every garment has one `custodyState`, a location (null while in a vehicle) and an append-only `GarmentMovement` history.
- Moves are guarded updates inside one transaction: if anything changed concurrently, the whole step fails with 409.
- Order status follows its garments (all agree -> status moves) and every change writes `OrderStatusHistory`.
- Deactivating a location is now blocked by open orders, unclosed manifests and garments still held there (checklist returned with the 409).

## Notes and decisions to review

- One `Manifest` table with `type` (COLLECTION / DISPATCH) instead of two table pairs from the spec's model list. Same behavior, less duplication.
- Customer handover requires the balance to be fully paid. Change in `orders/[id]/handover` if you allow pay-later.
- Discrepancy notifications to the factory manager and SuperAdmin are a logged event hook (`emitEvent`); Phase 5 turns them into messages.
- Not built: manifest and driver screens (API only), printable manifest sheets, route planning, live GPS.
- Not verified: the SQL-level guarantees (counters, guarded updates, row locks) have no integration tests yet; run them against PostgreSQL before relying on them.

# Phase 4 (Factory Floor & Production Tracking)

Run `npx prisma generate && npm run db:migrate` to update schema with `ProductionStage` and `ProductionLog`. Open `/factory` for the factory floor operator UI.

## What is in Phase 4

- **Production Stages**: Garments arriving at the factory begin in `RECEIVED`, then progress through:
  - `IN_PROCESSING`: Washing, dry cleaning, spotting, steam pressing.
  - `QUALITY_CHECK`: Visual inspection station.
  - `PACKED`: Finished, tagged, bagged, and hung for dispatch.
- **QC Station & Rework Loop**:
  - `POST /api/factory/qc`: Inspectors PASS garments to `PACKED`, or flag for `REWORK` with structured reason codes (`STAIN_NOT_REMOVED`, `WRINKLE_FINISH`, `ODOR_PERSISTS`, `LINT_HAIR`, `BUTTON_DAMAGE`, `OTHER`).
  - Flagging for rework increments `reworkCount`, preserves notes, and routes the garment back to `IN_PROCESSING`.
- **Order Status Automation**:
  - An order's status automatically follows its garments through the factory:
    - Any garments entering processing -> `IN_PROCESSING`
    - All garments reaching inspection -> `QUALITY_CHECK`
    - All garments packed -> `PACKED`
- **Dispatch Manifest Guardrails**:
  - `POST /api/manifests` (DISPATCH): Enforces that garments must be `PACKED` before they can be added to outbound dispatch manifests heading back to pickup points.
- **Factory Station UI (`/factory`)**:
  - **Batch Scan Station**: Rapid barcode/QR entry with keyboard shortcuts, audio tones (synthesized HTML5 WebAudio), and batch submission.
  - **QC Station**: Visual garment inspection cards showing customer notes, fabric details, declared damages, with 1-click Pass / Rework modal.
  - **Pipeline Overview**: Real-time stage distribution counters, rework rate metrics, and dispatch readiness grouped by destination pickup point.
- **Audit & History**: Every stage transition is logged to `ProductionLog` with the operator ID and timestamp.

# Phase 5 (Printing, Media & Tag Generation)

Thermal printing, ESC/POS formatting, high-density QR tags, and intake media uploads.

## What is in Phase 5

- **Thermal Receipt & Tax Invoice (`/pos/print/receipt/:id`)**:
  - Pure CSS `@media print` layout engineered for standard 80mm / 58mm POS thermal rolls.
  - Header with GSTIN, location name, store contact, and receipt header/footer notes.
  - Itemized table with services, prices, subtotal, express surcharge, discounts, tax, total, paid, and balance due.
  - Scannable order QR code for speedy customer collection.
  - Supports automatic triggering with `?auto=true` for popups.
- **Thermal Garment Tags (`/pos/print/tags/:id`)**:
  - Compact individual tags (50mm x 40mm) with `@media print { page-break-after: always; }` for standard dry-cleaning tag and heat-seal printers.
  - Encodes the complete payload (`DC1|orderId|garmentId|locationId|tagCode`) in high-density QR codes readable by 2D barcode imagers and phone cameras.
  - Tag index, service key, garment type, colour, customer name, express badge, and customer-acknowledged defect notes.
- **Intake Media Uploads (`POST /api/upload`)**:
  - Secure intake photo uploader for counter staff to capture pre-existing stains, rips, and fabric damages.
  - Validates MIME type (`image/jpeg`, `image/png`, `image/webp`) and enforces an 8MB size cap.
  - Saves to `public/uploads/` with unique hash names and links to `GarmentPhoto` rows.
- **ESC/POS & Pure Engine (`src/lib/printing/pure.ts`)**:
  - `buildThermalReceiptText()`: Generates aligned, centered 32/42/48-column thermal text.
  - `buildEscPosReceipt()`: Generates raw binary ESC/POS buffers with cut commands (`GS V 66 0`) for direct network and USB hardware thermal printers.
  - `generateQrDataUrl()` & `generateQrSvg()`: Generates QR codes for screen rendering and print templates.
- Enhanced Counter POS (`/pos`):
  - Direct camera and photo upload buttons on every garment line during intake.
  - One-click print actions (`Print Receipt`, `Print Garment Tags`) post-checkout.

# Phase 6 (Driver Mobile Logistics Interface)

Mobile PWA screen for delivery drivers managing pickup point & factory runs at `/driver`.

## What is in Phase 6

- **Mobile Route & Manifests (`/driver`)**:
  - Filterable manifest tabs: **Ready to Pickup** (`PACKED`), **In Transit** (`IN_TRANSIT`), and **History** (`RECEIVED`/`CLOSED`).
  - Route stop cards showing Origin and Destination location names, store codes, addresses, and garment counts.
  - Item inspector displaying tag codes, garment types, and services.
- **Custody Handover Verification (`POST /api/manifests/:id/transit`)**:
  - **Sender OTP Mode**: Driver enters the one-time 6-digit code shown on the sender's packing screen.
  - **Digital Touch Signature**: Built-in HTML5 signature canvas allowing senders to sign off directly on the driver's phone with mouse or touchscreen.
  - Validates driver assignment (`driver.userId === actor.userId`) and atomic custody state transition.
- **Receiver Arrival OTP Display**:
  - When in transit, the driver's phone displays the **Receiver Arrival OTP** in prominent digits.
  - Presented to the receiving branch manager to verify transfer before unloading.
- **Enriched Logistics API**:
  - `GET /api/manifests` now automatically resolves and enriches `fromLocation`, `toLocation`, driver profile, and vehicle details.

# Phase 7 (Sales-to-Delivery Automation: WhatsApp & Email)

End-to-end automated customer messaging across the complete order lifecycle.

## What is in Phase 7

- **Trigger Matrix & Lifecycle Events**:
  - **1. Order Booked** (`order.booked` via `POST /api/orders`): Instant WhatsApp and branded HTML email confirmation with order number, garment count, services, promised date, and link to digital invoice.
  - **2. Payment Received** (`payment.received` via `POST /api/orders/:id/payments`): Payment receipt message with amount credited, balance due, and payment method.
  - **3. Ready for Collection** (`order.ready` via `POST /api/manifests/:id/receive`): Dispatched when factory delivery arrives at pickup point. Includes store address, store phone, and collection QR pass.
  - **4. Order Collected / Delivered** (`order.handed_over` via `POST /api/orders/:id/handover`): Handover confirmation message and customer review/feedback link.
- **Provider Adapters**:
  - **WhatsApp** (`src/lib/notifications/adapters/whatsapp.ts`): Meta Cloud API integration with automatic fallback to dev console simulation when credentials are not configured.
  - **Email** (`src/lib/notifications/adapters/email.ts`): Modern transactional HTML emails compatible with Resend and AWS SES.
- **Non-Blocking Dispatcher (`src/lib/notifications/dispatcher.ts`)**:
  - Decoupled execution ensuring POS intake and logistics actions never wait on external network latencies.
  - Audited via `NotificationLog` (`QUEUED` -> `SENT` -> `DELIVERED` -> `READ` or `FAILED`).
- **Webhooks (`/api/webhooks/whatsapp`)**:
  - Supports Meta webhook verification handshake (`hub.challenge`).
  - Real-time delivery and read receipt processing (`DELIVERED`, `READ`).
- **Public Customer Order Tracking (`/orders/:id`)**:
  - Public order landing page for customers clicking links in WhatsApp/Email.
  - Live progress stepper, itemized clothes breakdown, pickup branch details, digital collection barcode, and 1-click UPI payment button (`upi://pay?pa=...`) for outstanding balances.

# Phase 8 (Grafty WhatsApp CRM & Two-Way Automation)

Official WhatsApp integration connecting Fabricare with **Grafty** (`grafty.pro` / `grekam.in`) for automated customer messaging, delivery receipt tracking, and inbound conversational order status checking.

## What is in Phase 8

- **Grafty WhatsApp Adapter (`src/lib/notifications/adapters/grafty.ts`)**:
  - Compiles structured template payloads with named parameters for the complete garment lifecycle:
    - `fabricare_order_booked_v1`: Garment count, services, promised delivery date, breakdown of total/paid/due, and digital bill URL button.
    - `fabricare_order_ready_v1`: Pickup store location, store telephone, balance due, and collection pass button.
    - `fabricare_payment_received_v1`: Amount credited, payment method (UPI/Cash/Card), updated due balance.
    - `fabricare_order_delivered_v1`: Garment handover confirmation and review feedback link.
  - Supports interactive button messages and plain text dispatches.
  - Production live dispatch via `fetch("${GRAFTY_API_URL}/messages/template")` with Bearer auth; automatic development simulation generating `grafty_msg_...` IDs.
- **Central Dispatcher Routing (`src/lib/notifications/dispatcher.ts`)**:
  - Automatically routes WhatsApp messages to Grafty (`WHATSAPP_PROVIDER="grafty"` or presence of `GRAFTY_API_KEY`).
  - Seamlessly records delivery logs to `NotificationLog` table.
- **Two-Way Conversational Webhook (`/api/webhooks/grafty`)**:
  - **Handshake Verification (`GET`)**: Validates webhook secret token (`GRAFTY_WEBHOOK_SECRET`) for incoming setup requests from Grafty.pro.
  - **Delivery Status Updates (`POST`)**: Synchronizes `DELIVERED`, `READ`, and `FAILED` receipts directly to `NotificationLog` with timestamps.
  - **Inbound Customer Keyword Automation (`POST`)**:
    - When a customer messages `STATUS`, `TRACK`, `BILL`, `HELP`, or `HI` on WhatsApp:
    - Normalizes sender phone number and looks up customer records and active orders across branches.
    - Translates internal workflow stages into customer-friendly terms (e.g., `QUALITY_CHECK` -> "Undergoing 6-Point Quality Check", `READY_AT_PICKUP` -> "✨ Ready for Collection at Store").
    - Auto-replies with live garment counts, store address, collection pass barcode URL, and interactive action buttons:
      - `[View Pickup Pass]`
      - `[Pay Online]` (if balance is due)
      - `[Store Details]`
- **Environment Variables**:
  ```bash
  WHATSAPP_PROVIDER=grafty                     # "grafty" (default) or "meta"
  GRAFTY_API_URL=https://api.grafty.pro/api/v1  # Grafty REST API endpoint
  GRAFTY_API_KEY=your_grafty_api_key_here      # Secret API key
  GRAFTY_SENDER_ID=your_sender_instance_id     # WhatsApp channel sender ID
  GRAFTY_WEBHOOK_SECRET=fabricare_grafty_secret# Webhook verification secret
  ```

# Phase 9 (Offers, Promo Codes & Discount Engine)

- **Offer System & Data Models (`Offer`, `OfferUsage`)**:
  - Supports `PERCENTAGE`, `FLAT_DISCOUNT`, and `FREE_SERVICE` promotions.
  - Rules: `minOrderPaise`, `maxDiscountPaise`, `startDate`, `endDate`, `usageLimit` (global), `perCustomerLimit`, and `locationIds` (branch scoping).
- **Real-Time Validation & Calculation Engine (`src/lib/offers/engine.ts`)**:
  - `calculateOfferDiscount()`: Pure discount arithmetic enforcing caps and subtotal floors.
  - `validateOfferRules()`: Validates customer eligibility, usage quotas, and store applicability.
- **API Endpoints**:
  - `GET /api/offers`: List active promotions.
  - `POST /api/offers`: Create new offer codes (audited).
  - `POST /api/offers/validate`: Real-time validation endpoint for POS, Kiosk, and online booking.
- **POS & Order Integration (`POST /api/orders`)**:
  - Accepts `offerCode` during intake; automatically computes discount, links `offerId` on `Order`, and records `OfferUsage`.

# Phase 10 (Store EOD Cash Close & Register Reconciliation)

- **Drawer Shift Management (`CashDrawerSession`)**:
  - Opening float recording, live cash tracking, and shift closing with denomination count.
- **Denomination Counter & Variance Engine (`src/lib/finance/cash-drawer.ts`)**:
  - `computeDenominationTotal()`: Counts physical ₹500, ₹200, ₹100, ₹50, ₹20, ₹10 notes and coins into integer paise.
  - `computeCashVariance()`: Compares drawer cash vs `(openingFloat + collectedCash)`, categorizing `BALANCED`, `SHORTAGE`, or `EXCESS`.
- **Cash Close Endpoints**:
  - `GET /api/finance/cash-drawer`: Live shift status, cash collected, and digital (UPI/Card) breakdown.
  - `POST /api/finance/cash-drawer`: Open shift with starting cash float.
  - `POST /api/finance/cash-drawer/close`: Close shift, record physical denominations, compute variance, and write audit row.

# Phase 11 (In-Store Self-Service Kiosk: `/kiosk/store`)

- **Touchscreen Customer Lobby Terminal**:
  - **Quick Drop-Off (60s)**: Customer enters mobile, selects garment categories (+/- counters), toggles 24h Express clean, applies promo codes, and receives an instant drop chit with QR tracking barcode.
  - **Express Garment Collection**: Customers scan WhatsApp QR pass or search mobile, verify ready clothes, pay outstanding balances via dynamic UPI QR, and trigger locker/staff retrieval.

# Phase 12 (Doorstep Home Pickup Kiosk & WhatsApp Booking)

- **Web Home Pickup Booking Portal (`/kiosk/pickup`)**:
  - Doorstep booking with street address, door #, landmark, and pin code.
  - Date and time slot picker (Morning 9-12, Afternoon 12-4, Evening 4-8).
  - Garment estimates and service selection.
  - Promo code support.
- **Grafty WhatsApp Integration (`POST /api/pickup-requests`)**:
  - Webhook intercepts `"PICKUP"` / `"BOOK"` messages and replies with instant booking links.
  - Automatically resolves nearest store branch by service area pin code.
  - Dispatches interactive WhatsApp booking confirmation with live driver tracking button.

# Phase 13 (Inter-Branch Settlements & Finance Operations: `/admin/finance`)

- **Multi-Location Treasury Dashboard (`/admin/finance`)**:
  - **Pairwise Clearing Matrix**: Computes gross owed balances between any store pair where garments were dropped at Store A but paid at Store B.
  - **One-Click Settlement**: Marks inter-branch entries as settled and writes an audit log.
- **GST GSTR-1 Sales Compliance Register**:
  - Compliant with Indian GST rules (State Code 33-Tamil Nadu).
  - Automatically splits 18% dry cleaning GST into 9% CGST and 9% SGST with exact paisa rounding.
  - Direct live export button generating downloadable GSTR-1 CSV files (`/api/finance/reports?type=gst&format=csv`).
- **Payment Velocity Analytics**:
  - Real-time aggregation of collections by mode: UPI, Cash, Card, and Wallet.

# Phase 14 (Automated Google Review & Customer Escalation Loop)

- **Post-Delivery Survey Trigger**:
  - Handover confirmation prompts interactive star ratings (1 to 5) on WhatsApp.
- **5-Star Promoter Journey**:
  - Happy customers (4 or 5 stars) receive an automatic response with a direct Google Maps review link for their specific store location.
- **Customer Escalation Loop (`SupportTicket`)**:
  - Unhappy ratings (1 to 3 stars) or defect reports (stains, wrinkles, damage) automatically create a priority `SupportTicket` in the database.
  - Customer receives instant WhatsApp reassurance with a `TKT-XXXXXX` reference number and a promise of a manager callback within 2 hours for a free re-clean or refund.






