# Admin Orders Page: Implementation + Status Update + Troubleshooting

Date: 2025-12-25

This document summarizes what we implemented for the Admin Orders page under `/admin/orders`, including:
- The UI for listing orders in the admin panel
- A status dropdown per order
- The server-side API to persist status changes to PostgreSQL via Prisma
- The main issues encountered and how we fixed them

---

## Goal

Implement the admin-facing Orders management page:
- Show a list of orders in `/admin/orders`
- Allow an admin to change an order’s status via a dropdown
- Persist that status change to the database

---

## Main Files Changed

### Admin UI
- [src/app/admin/orders/page.tsx](../src/app/admin/orders/page.tsx)

### Orders API
- [src/app/api/orders/[id]/route.ts](../src/app/api/orders/%5Bid%5D/route.ts)

### Tests
- [__tests__/api/orders.test.ts](../__tests__/api/orders.test.ts)

---

## Step-by-Step Implementation

### 1) Build the basic Admin Orders list UI

We replaced the placeholder admin orders page with a real page that:
- Calls `GET /api/orders` using `fetch(..., { credentials: 'include' })`
- Handles basic states:
  - loading
  - empty
  - error
- Renders a table (same style/pattern as `BookTable`) showing:
  - order id
  - userId (customer id)
  - status
  - total
  - createdAt
  - item preview

Notes:
- The admin layout already gates access (redirects non-admin users away) via:
  - [src/app/admin/layout.tsx](../src/app/admin/layout.tsx)

### 2) Add a status dropdown on each row

In the admin page table, we replaced the “Status: …” display with:
- A `<select>` element listing all `OrderStatus` enum values:
  - `PENDING | PROCESSING | SHIPPED | DELIVERED | CANCELLED`

UX behavior:
- When the admin selects a new status:
  - UI updates immediately (optimistic update)
  - The row shows a `Saving…` indicator
  - The change is sent to the API
  - If the request fails, UI rolls back to the previous status and displays an error

### 3) Create an API to persist status changes (PATCH)

We implemented `PATCH /api/orders/[id]` in the same file that already had `GET /api/orders/[id]`.

Behavior:
- Requires authentication (uses `verifyAuth`)
- Requires admin role (`user.role === 'ADMIN'`)
- Validates request body:
  - expects `{ status: string }`
  - normalizes to uppercase
  - rejects invalid statuses with `400`
- Updates the order using Prisma:
  - `prisma.order.update({ where: { id }, data: { status }, ... })`
- Returns the updated order JSON

Status codes:
- `401` unauthenticated
- `403` authenticated but not admin
- `400` missing/invalid input
- `404` order doesn’t exist

### 4) Add tests for PATCH

We extended the existing Orders API test file to include:
- `401` when unauthenticated
- `403` when not admin
- `400` for invalid status
- `404` for missing record
- `200` on success and correct `prisma.order.update(...)` call

---

## Problems Encountered + Fixes

### Problem A: “Error loading orders: Order id is required” after changing status

What we saw:
- After changing a status from the dropdown, the UI showed an error:
  - `Order id is required`

Root cause:
- Next.js 16 Route Handlers can provide `params` as a Promise.
- Accessing `params.id` synchronously can fail (and Next shows an error like):
  - `params is a Promise and must be unwrapped with await`

Fix:
- In [src/app/api/orders/[id]/route.ts](../src/app/api/orders/%5Bid%5D/route.ts), we updated the handler signatures to accept `Promise<{ id: string }>` and **`await params`** before reading `id`.

Additional hardening:
- We also added a fallback that extracts the order id from the URL path when needed.

### Problem B: Error message label was misleading

What we saw:
- Status-update errors were being shown as “Error loading orders: …”

Fix:
- In [src/app/admin/orders/page.tsx](../src/app/admin/orders/page.tsx), we changed the message label to a generic “Error: …” so it reflects both fetch and update errors.

---

## Troubleshooting Checklist

### 1) Status dropdown changes but doesn’t persist

Check:
- The request in DevTools Network:
  - `PATCH /api/orders/<orderId>`
  - request body should be like `{ "status": "SHIPPED" }`

Common causes:
- Missing cookie: request must use `credentials: 'include'`
- Not logged in as admin (API returns `403`)

### 2) You get redirected to login

Meaning:
- `PATCH` (or `GET`) received `401`

Check:
- `token` cookie exists
- Auth helper reads cookie correctly:
  - [src/lib/auth.ts](../src/lib/auth.ts)
- Middleware rules:
  - [middleware.ts](../middleware.ts)

### 3) You get `403 Forbidden`

Meaning:
- You are authenticated but not admin.

Fix:
- Use an account with role `ADMIN`.
- Confirm in DB (Prisma Studio) that the user’s role is `ADMIN`.

### 4) You see `Order id is required` or Next.js “params is a Promise”

Meaning:
- The dynamic route param handling is broken.

Fix:
- Ensure you `await params` in Route Handlers on Next 16 (we applied this already).

### 5) Database doesn’t reflect updates

Check:
- Prisma connection + DB:
  - `DATABASE_URL` is set
  - `npm run db:studio`
- Confirm the `Order` model and enum:
  - [prisma/schema.prisma](../prisma/schema.prisma)

---

## Quick Manual Verification Steps

1. Log in as an admin user.
2. Go to `/admin/orders`.
3. Confirm orders load.
4. Change an order’s status in the dropdown.
5. Refresh the page.
6. Confirm the status persists.
7. (Optional) Open Prisma Studio and confirm the `Order.status` column changed.

---

## What’s Next (Optional Enhancements)

Not implemented here (keeping scope minimal):
- Add an order detail view in admin
- Add filtering by status
- Add customer email/name by including `user` in `GET /api/orders` include
- Add per-row inline error text instead of a shared page-level error
