# Stripe Hosted Checkout (CAD) + PENDING_PAYMENT Order — Implementation Plan

## Goal
Implement Stripe **hosted checkout** (Stripe Checkout redirect) for a Canada/CAD store, using a **“real store”** order flow:
- Create an `Order` record **before** redirecting to Stripe.
- Mark that order as **paid** only via a **Stripe webhook**.
- Handle abandoned/expired checkouts with a **cleanup/expiration** strategy.

This plan is tailored to this repo’s conventions:
- Next.js **App Router** route handlers in `src/app/api/**/route.ts`
- Prisma singleton in `src/lib/prisma.ts`
- Auth via `verifyAuth()` (JWT cookie `token`)
- Orders + Cart already exist

---

## What “hosted checkout” means (in this project)
- Your server creates a **Checkout Session** via Stripe’s API.
- Stripe returns `session.url`.
- Your client redirects the browser to Stripe.
- Stripe hosts the card form, wallets (Apple Pay/Google Pay where available), 3DS/SCA flows.
- Stripe later calls your **webhook** endpoint to confirm payment.

---

## Key Decisions (confirm or accept defaults)
If you don’t answer these, the plan assumes the defaults listed.

1) **Stock reservation:**
- Default: **Reserve stock when creating the pending order** (safer “real store”).
- Alternative: Do not reserve until payment succeeds (simpler but can oversell).

2) **Expiration window:**
- Default: **30 minutes** pending checkout lifetime.

3) **Shipping + taxes:**
- Default: **No shipping, no sales tax** (digital / pickup / simplified). If you need shipping/tax later, we’ll add Stripe Tax and/or shipping rates.

4) **Payment methods:**
- Default: Stripe Checkout defaults for CA + CAD (cards + wallets where eligible). No extra configuration in code.

5) **Order finalization source of truth:**
- Default (recommended): **Webhook only** marks paid; client success page is informational.

---

## Data Model Updates (Prisma)
Add minimal fields to link local orders ↔ Stripe and support cleanup.

### 1) Order status
If not already present, add statuses that match this flow:
- `PENDING_PAYMENT`
- `PAID`
- `CANCELED` (or `EXPIRED`)
- (Keep existing statuses like `PROCESSING`, `SHIPPED`, etc. if already used)

### 2) Stripe linkage fields on `Order`
Recommended fields:
- `stripeCheckoutSessionId` (string, unique, nullable until created)
- `stripePaymentIntentId` (string, nullable; optional if you want deeper audit)
- `checkoutExpiresAt` (DateTime, nullable)

Optional but useful:
- `paidAt` (DateTime)
- `currency` (string, default `CAD`) and `total` remains numeric

### 3) Idempotency / webhook protection
One of these approaches:
- A small `WebhookEvent` table storing `stripeEventId` (unique)
- OR make webhook handler idempotent by checking `order.status === 'PAID'` before doing work

**Default:** keep it simple: idempotent status check + (optional) `stripeEventId` table later.

---

## Stripe Setup (Dashboard)
1) Create a Stripe account and enable **test mode**.
2) Get API keys:
- `STRIPE_SECRET_KEY` (server-only)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (not strictly needed for hosted checkout redirect, but often kept for future)
3) Configure currency:
- Use `cad` in Checkout Session line items.

---

## Environment Variables
Add to `.env.local`:
- `STRIPE_SECRET_KEY=sk_test_...`
- `STRIPE_WEBHOOK_SECRET=whsec_...` (from Stripe CLI or dashboard)
- `NEXT_PUBLIC_APP_URL=http://localhost:3000` (or your deployed URL)

---

## API + Page Flow (end-to-end)

### Step A — Client: Checkout button
On your existing checkout page:
- When user clicks “Pay”, call `POST /api/checkout`.
- Server returns `{ url }`.
- Client does `window.location.href = url`.

### Step B — Server: `POST /api/checkout`
Responsibilities:
1) Require auth (`verifyAuth`).
2) Load cart from DB.
3) Validate stock.
4) Compute totals on the server.
5) Create `Order` as `PENDING_PAYMENT`.
6) Create Stripe Checkout Session:
   - `mode: 'payment'`
   - `line_items`: use `price_data` with `currency: 'cad'` and `unit_amount` in cents
   - `success_url: ${APP_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`
   - `cancel_url: ${APP_URL}/checkout/cancel?order_id=...`
   - `metadata: { orderId: <your order id>, userId: <your user id> }`
7) Save `stripeCheckoutSessionId` + `checkoutExpiresAt` to the order.
8) Return `NextResponse.json({ url: session.url })`.

**Important:** totals/line items must come from DB, not from client input.

### Step C — Webhook: `POST /api/webhooks/stripe`
Responsibilities:
1) Read raw body and `Stripe-Signature` header.
2) Verify signature using `stripe.webhooks.constructEvent(...)`.
3) Handle events:
   - Primary: `checkout.session.completed`
   - Also consider: `checkout.session.expired` (useful for cleanup)
4) For `checkout.session.completed`:
   - Extract `orderId` from `event.data.object.metadata.orderId`
   - Fetch order; if already `PAID`, return 200 (idempotent)
   - Mark as `PAID`, set `paidAt`
   - Decrement stock (if not already reserved) OR finalize reserved stock
   - Clear cart

### Step D — Success/Cancel pages
- `GET /checkout/success`: show “Payment received (pending confirmation)” and poll your own `/api/orders/:id` if you want. Minimum: show a friendly message.
- `GET /checkout/cancel`: show “Payment canceled” and keep order as pending until expiration cleanup.

---

## Cleanup / Expiration Strategy (required for pending-first)
You need a plan to avoid infinite `PENDING_PAYMENT` orders.

### Option 1 (recommended): Handle Stripe “expired” + background cleanup
- Handle `checkout.session.expired` webhook:
  - Mark order as `CANCELED/EXPIRED`
  - Release reserved stock (if you reserved)

- Add a periodic cleanup job:
  - Finds orders where `status = PENDING_PAYMENT` AND `checkoutExpiresAt < now()`
  - Mark them `EXPIRED` and release reservations

**Where to run cleanup:**
- In production: a server cron job, GitHub Actions scheduled job, or hosting provider scheduler.
- In dev: manual admin endpoint or script.

### Option 2: Only internal cleanup
Skip the `checkout.session.expired` event and rely entirely on your DB timestamps.

---

## Stock Handling Detail (recommended “reserve then finalize”)
If you want “real store” behavior:

1) When creating `PENDING_PAYMENT`, reserve stock by decrementing `Book.stock` immediately.
2) If payment succeeds: keep stock reduced.
3) If checkout expires/cancels: release stock (increment back).

**Prisma safety:** do reservation and order creation in a single transaction.

---

## Stripe Node SDK Usage Notes (from Context7)
- Install: `npm install stripe`
- Create Checkout Session with `stripe.checkout.sessions.create({ line_items, mode, success_url, cancel_url, metadata })`
- Verify webhooks with `stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret)`

---

## Local Webhook Testing (Stripe CLI)
1) Install CLI (macOS): `brew install stripe/stripe-cli/stripe`
2) Login: `stripe login`
3) Forward webhooks:
   - `stripe listen --forward-to localhost:3000/api/webhooks/stripe`
   - Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`
4) Trigger test events:
   - `stripe trigger payment_intent.succeeded`
   - (For Checkout flows, you’ll typically complete a test checkout in browser; triggers vary.)

---

## Testing Plan (Jest)
Match existing patterns (import route handler functions directly).

1) `POST /api/checkout`
- 401 unauth
- 400 empty cart
- 400 insufficient stock
- 200 returns `{ url }` and creates order with `PENDING_PAYMENT`
- Persists `stripeCheckoutSessionId`

2) Webhook handler
- 400 if signature invalid
- 200 for `checkout.session.completed` updates order to `PAID`
- idempotent: calling twice does not double-decrement stock

Mocking:
- Mock Stripe SDK wrapper module (do not hit real Stripe in unit tests)

---

## Rollout Checklist
- Add env vars in dev and prod
- Add webhook endpoint in Stripe dashboard (prod) or use Stripe CLI (dev)
- Confirm currency uses `cad` and amounts are in cents
- Confirm webhook signature verification uses raw body
- Confirm pending cleanup job runs somewhere in production

---

## Optional Enhancements (later)
- Customer email: pass `customer_email` to Checkout Session
- Stripe Tax / shipping rates
- Save `stripePaymentIntentId` for refunds
- Refunds endpoint (admin)
