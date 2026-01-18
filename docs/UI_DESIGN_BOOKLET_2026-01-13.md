# UI Design Booklet: OpenShelf (2026-01-13)

This booklet captures the **current UI system** as implemented (Tailwind + custom UI components), with guidance for consistency.

## Brand & Theme

- **Font**: Inter (via `next/font/google`)
- **Primary color**: `primary` = `#46a18c` (Tailwind theme extension)
- **Core neutrals**: Tailwind grays (`text-gray-*`, `bg-gray-*`, `border-gray-*`)
- **Page shell**: White surfaces, gray separators, soft shadow on navbar

Tone
- Clean, calm, bookstore-like.
- Emphasis on readability over decoration.

---

## Layout System

Common containers
- Standard page container: `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8`
- Auth forms: `max-w-md mx-auto` inside a Card
- Content pages:
  - FAQ: `max-w-4xl`
  - About: `max-w-3xl` + decorative side image on `sm+`

Grid patterns
- Books: sidebar + grid (`lg:grid-cols-4` with sidebar in col 1)
- Cart + Checkout: 2/1 split on desktop (`lg:grid-cols-3`, main in `lg:col-span-2`)
- Account: two equal cards on desktop (`md:grid-cols-2`)

---

## Navigation

**Navbar**
- Surface: white background, bottom border + shadow
- Desktop nav links in center; mobile hides them (currently no mobile menu)
- Right actions:
  - Cart icon; badge is a small filled circle using `bg-primary` and white text
  - Auth actions are icon-based when logged in

**Footer**
- Dark background (`bg-gray-800`) with 3-column layout on `md+`
- “Quick Links”: Books, About, FAQ

---

## Core Components (as implemented)

### Button
Source: `src/components/ui/Button.tsx`

Variants
- `primary`: filled primary green, white text
- `secondary`: filled gray
- `outline`: gray border with hover bg
- `ghost`: text button with subtle hover bg

Sizes
- `sm`, `md`, `lg` mapped to padding and text size

Interaction
- All buttons have focus rings (`focus:ring-*`) and rounded corners.

### Input
Source: `src/components/ui/Input.tsx`

- Optional label
- Error state: red border + error text
- Focus: primary ring

### Card
Used widely for layout blocks (forms, summaries, policy panels).

---

## Page-Level UI Patterns

### Loading
- Simple text loading (“Loading…”) for many pages.
- Cart has a skeleton-style placeholder while auth state resolves.

Guideline
- Prefer consistent loading treatment per page type:
  - “Auth-gated pages” should show a stable loading view while auth checks.
  - Data lists should show a centered “Loading …” or a lightweight skeleton.

### Empty states
- Books: “No books found. Try adjusting your filters.”
- Cart: “Your cart is empty” + browse CTA
- Orders: “You don’t have any orders yet” + start shopping CTA
- FAQ: “Select a tab above to view the policy.” / “policy not available yet”

Guideline
- Empty state should always include a next-step CTA where reasonable.

### Error states
- Login/Register: error banner inside form card.
- Cart: inline error text.
- Admin policies: top-of-page error banner.
- Orders: centered error and retry.

Guideline
- Prefer local, readable errors near the control or section.
- Always include a recovery action when possible (Retry / Navigate).

---

## Commerce UI Patterns

### Pricing
- Price emphasized using larger type and `text-primary`.
- Use `formatPrice()` / `formatMoney()` for consistent formatting.

### Stock awareness
- Book detail shows stock status colors:
  - Out of stock: red
  - Low stock: orange
  - In stock: green

Quantity controls
- Book detail uses +/- and numeric input with clamping.
- Cart item uses +/- with “Max stock reached” helper and disables (+) at max.

---

## Tables (Admin)

Admin Orders
- Responsive: `overflow-x-auto`
- Table uses `divide-y`, gray header, small uppercase column labels.
- Status uses native `<select>` with inline “Saving…” state.

Guideline
- Keep tables horizontally scrollable on small screens.
- Inline updates should show immediate feedback (“Saving…”).

---

## Modals & Overlays

AuthModal
- Full-screen backdrop + centered dialog.
- Primary CTA: Log In, secondary: Sign Up.

ChatWidget
- Floating fixed-position.
- Transcript uses bubbles:
  - User: primary background
  - Assistant: gray background
- Typing indicator uses animated dots.

Guideline
- Overlays should trap attention visually (backdrop) and offer clear exit (X + click outside).

---

## Responsive Behavior

- Navbar center links are hidden on `md-` (no hamburger menu implemented).
- Most pages rely on stacked layout on mobile, grid on `md/lg`.

Guideline
- Avoid relying on hidden navigation on mobile; if adding later, keep parity with existing links (Home, Books, Orders, Admin).

---

## Accessibility Checklist (practical)

- Ensure focus rings remain visible on all interactive elements (already present on Button/Input).
- Modal backdrop click closes; also keep keyboard support in mind (Esc-to-close is not currently implemented).
- Provide readable error messages and don’t rely on color only.
- Maintain sufficient contrast on primary buttons and badge.

---

## Copy & Tone

- Brand voice: warm, bookish, calm.
- CTA language used:
  - “Browse Books”
  - “Proceed to Checkout”
  - “Place Order”
  - “Start Shopping”

Guideline
- Keep CTAs action-first and consistent (verb + object).

---

## Implementation Anchors (for maintainers)

- Theme: `tailwind.config.ts` defines primary.
- Root shell: `src/app/layout.tsx` (Navbar, Footer, ChatWidget).
- UI primitives: `src/components/ui/*`.
- Main flows:
  - Catalog: `src/app/books/*` + `src/components/books/*`
  - Cart: `src/app/cart/page.tsx` + `src/components/cart/*`
  - Checkout: `src/app/checkout/page.tsx` + `src/components/checkout/*`
  - Account/Orders: `src/app/account/page.tsx`, `src/app/orders/page.tsx`
  - Admin: `src/app/admin/*`
  - FAQ: `src/app/faq/*`
