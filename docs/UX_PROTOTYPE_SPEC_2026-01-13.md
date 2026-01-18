# UX Prototype Spec: OpenShelf (2026-01-13)

This document describes a **clickable prototype behavior** for the existing UI.
It is written so you can implement it in Figma/Framer (or use it as QA acceptance criteria).

## Prototype Rules

- Keep screens aligned to the current route structure; no extra screens.
- Use these interaction types:
  - Navigate (route change)
  - In-place update (filters, form states)
  - Overlay/modal (AuthModal, ChatWidget)
  - Loading/empty/error states

---

## Screen-to-Screen Map (primary)

**Public**
- Home (`/`) → Browse Books (`/books`)
- Books (`/books`) → Book Detail (`/books/[id]`)
- Footer links → About (`/about`), FAQ (`/faq`)

**Auth**
- Login (`/login`) → redirects to `redirect` (query) or `/`
- Register (`/register`) → Account (`/account`)

**Shopping**
- Book Detail add-to-cart → Cart badge increments (Navbar)
- Cart (`/cart`) → Checkout (`/checkout`) → Account (`/account?order=success`)
- Orders (`/orders`) cancel order is in-place

**Admin**
- Navbar Admin button (admin-only) → Admin dashboard (`/admin`)
- Admin dashboard → books/orders/policies via admin nav (see “Admin nav expectations”)

---

## Interactive Click Map by Screen

### A) Navbar (global)

**Home**
- Click “OpenShelf” → `/`
- Click Home → `/`
- Click Books → `/books`

**Orders (only authenticated)**
- Click Orders → `/orders`

**Cart**
- If authenticated: click cart icon → `/cart`
- If logged out: click cart icon → open AuthModal (action = `cart`)

**Account**
- If authenticated: click user icon → `/account`

**Admin (only admin)**
- Click Admin button → `/admin`

**Logout**
- Click logout icon → calls logout, user becomes unauthenticated

Acceptance
- Cart badge shows only when authenticated and totalItems > 0.
- On logout, Orders link disappears and cart badge becomes 0.

---

### B) Home (`/`)

- Click “Browse Books” button → `/books`

---

### C) Books listing (`/books`)

**Search**
- Typing in SearchBar filters results client-side.

**Filters sidebar**
- Changing category should update the visible filtered list.
- Condition filters apply as multi-select.
- Min/max price filter numeric comparisons.

**Book cards**
- Click book card → `/books/[id]`.

States
- Loading state shows “Loading books...” until fetch completes.
- If API returns empty or filters remove all results: show empty message.

---

### D) Book detail (`/books/[id]`)

**Quantity**
- (-) decreases to min 1.
- (+) increases up to stock.
- Manual input clamps to [1, stock].
- If user tries to exceed stock: show inline error “Only N copies available”.

**Add to Cart**
- If logged out:
  - Clicking Add to Cart opens AuthModal (action=`add-to-cart`, bookTitle set).
  - CTA buttons:
    - Log In → `/login`
    - Sign Up → `/register`
- If logged in:
  - Clicking Add to Cart triggers add mutation.
  - On success, quantity resets to 1 and navbar badge increases.
  - On failure, show inline error message.

States
- Loading: “Loading book details...”
- Not found: “Book not found”

---

### E) AuthModal (overlay)

Open triggers
- Cart icon while logged out
- Add-to-cart button while logged out

Interactions
- Click backdrop → closes
- Click X → closes
- Click “Log In” → navigates to `/login` and closes
- Click “Sign Up” → navigates to `/register` and closes

Acceptance
- Modal is centered and blocks background interactions.

---

### F) Cart (`/cart`) (authenticated)

**Auth gating**
- If unauthenticated, route redirects to `/login?redirect=/cart`.

**Empty state**
- If no items: show “Your cart is empty” and button to `/books`.

**Cart item**
- Click item image/title → `/books/[id]`
- (-) decrements quantity; if quantity becomes 0, remove item.
- (+) increments quantity up to stock; if max reached, disable.
- “Remove” removes item.
- Inline error shown for mutation failures.

**Clear Cart**
- Clicking Clear Cart empties list.

**Proceed to Checkout**
- Click proceeds to `/checkout`.

Acceptance
- Subtotal, shipping (fixed 5.99), and total update as quantities change.

---

### G) Checkout (`/checkout`) (authenticated)

**Auth gating**
- If unauthenticated, navigate to `/login?redirect=/checkout`.

**Empty cart**
- If cart empty, show “Your cart is empty” and browse CTA.

**Shipping form**
- Required fields; on submit validate non-empty.
- Field errors appear beneath inputs.

**Place Order**
- Clicking Place Order triggers form submit.
- While request pending: disable button and show “Processing...”.
- On success: clear client cart cache and navigate to `/account?order=success`.
- On failure: show `alert()` with message.

Acceptance
- Order Summary reflects current cart line items and totals.

---

### H) Login (`/login`)

**Redirect support**
- If query param `redirect` exists:
  - Show banner: “Please log in to access <redirect>”.
  - After successful login: `router.replace(redirect)`.

**Validation**
- Browser required attributes handle missing input.
- On failure: show error banner in card.

---

### I) Register (`/register`)

- Password must match confirm.
- Password length must be >= 6.
- On success: navigate to `/account`.

---

### J) Account (`/account`) (authenticated)

**Profile panel**
- Default view: show name/email + two buttons.
- Click Edit → show profile edit form.
- Click Change Password → show password change form.
- Save Changes:
  - If no changes: show “No changes to save.”
  - On success: show success message and collapse form.

**Order history panel**
- Loading → “Loading your orders...”
- Error → message + Retry button
- Non-empty → list recent orders + “View All Orders” → `/orders`

---

### K) Orders (`/orders`) (authenticated)

- Loading → “Loading orders...”
- Error → show message + Retry
- Empty → show CTA to `/books`

**Cancel order**
- Enabled only when status is `PENDING` or `PROCESSING`.
- Optimistic UI:
  - Immediately set status to `CANCELLED`.
  - If API fails, revert status.
  - If unauthorized mid-flight, redirect to `/login?redirect=/orders`.

---

## Admin Prototype Notes

### Admin dashboard (`/admin`)
- Stats load via `/api/admin/stats` and populate cards.

### Manage books (`/admin/books`)
- Default: list with BookTable.
- Click Add New Book → switches to BookForm state (same route).
- Click Back to List → returns to table.
- Edit flow may occur either:
  - Via table action that opens inline edit OR
  - Navigate to `/admin/books/[id]` (implemented screen exists).

### Edit book (`/admin/books/[id]`)
- Submit saves and returns to `/admin/books`.

### Manage orders (`/admin/orders`)
- Table row status select changes status.
- While updating: show “Saving…” indicator.

### Store policies (`/admin/policies`)
- Each policy uses a large textarea.
- Save triggers PATCH and updates “updatedAt” internally.

---

## Admin nav expectations

The current navbar only exposes a single **Admin** entry point. In the clickable prototype, inside the admin area, represent navigation as:
- A simple top/breadcrumb area (or sidebar) with links to:
  - Dashboard `/admin`
  - Books `/admin/books`
  - Orders `/admin/orders`
  - Policies `/admin/policies`

(Prototype-only navigation representation; it should not add new routes.)

---

## ChatWidget Prototype

- Closed state: bottom-right button “Let’s Chat”.
- Open state: panel with:
  - If on a book detail route: quick-start prompts mention “this book”.
  - Else: generic quick-start prompts.
- Send:
  - Adds user message immediately.
  - Shows typing indicator while pending.
  - On response: appends assistant message.
  - On error: show error text under message area.
