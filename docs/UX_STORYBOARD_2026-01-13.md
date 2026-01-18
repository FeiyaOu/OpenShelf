# UX Storyboards: OpenShelf (2026-01-13)

These storyboards describe **user context → action → UI response** with frames you can turn into slides.
They map to the existing screens/routes and interactions.

## Storyboard 1 — “From Browsing to Order Placed” (Authenticated Shopper)

**Cast**
- Shopper: returning customer

**Frame 1 — Intent**
- Context: Shopper wants a used classic for the weekend.
- Thought: “I want something good, cheap, and available.”
- UI: Home (`/`) with hero CTA.

**Frame 2 — Discovery**
- Action: Click “Browse Books”.
- UI: Books listing (`/books`) shows filters + book grid.
- System response: List loads and displays “Showing X of Y books.”

**Frame 3 — Narrowing**
- Action: Use search and filters (category/condition/price).
- UI: Grid updates client-side.
- System response: Results count updates; empty message shows if none.

**Frame 4 — Evaluation**
- Action: Click a book card.
- UI: Book detail (`/books/[id]`).
- System response: Shows title/author/price/condition/stock.

**Frame 5 — Quantity selection**
- Action: Increase quantity.
- UI: Quantity stepper updates.
- System response: If user exceeds stock, app clamps and shows inline error.

**Frame 6 — Add to cart**
- Action: Click “Add to Cart”.
- UI: Button shows loading state while adding.
- System response: On success, navbar cart badge increments.

**Frame 7 — Review cart**
- Action: Click cart icon.
- UI: Cart (`/cart`) shows item list + Order Summary.
- System response: Totals reflect current quantities.

**Frame 8 — Checkout**
- Action: Click “Proceed to Checkout”.
- UI: Checkout (`/checkout`) shows shipping form + order summary.
- System response: Validates shipping fields on submit.

**Frame 9 — Place order**
- Action: Click “Place Order”.
- UI: Place Order button becomes “Processing...”.
- System response: If successful, navigates to `/account?order=success`.

---

## Storyboard 2 — “Login Required” (Guest tries protected action)

**Cast**
- Guest visitor

**Frame 1 — Discovery**
- Context: Guest is browsing a book and wants it.
- UI: Book detail (`/books/[id]`).

**Frame 2 — Attempt**
- Action: Click “Add to Cart”.
- UI: AuthModal overlay appears.

**Frame 3 — Explanation**
- UI: AuthModal explains login required and offers Log In / Sign Up.
- System response: Backdrop click closes modal.

**Frame 4 — Continue flow**
- Action: Guest clicks “Log In”.
- UI: Navigate to `/login`.
- System response: After login, user continues intended task.

---

## Storyboard 3 — “Cancel an Order” (Authenticated Shopper)

**Cast**
- Shopper with existing orders

**Frame 1 — Account check**
- Context: Shopper sees an order that should be cancelled.
- UI: Orders page (`/orders`) shows order cards.

**Frame 2 — Cancel action**
- Action: Click “Cancel Order” (only PENDING/PROCESSING).
- UI: Status flips immediately to CANCELLED.
- System response: Request is sent.

**Frame 3 — Success path**
- System response: Server confirms cancellation.
- UI: Status remains CANCELLED.

**Frame 4 — Failure path (alternate)**
- System response: Request fails.
- UI: Status reverts to previous; page shows error message.

---

## Storyboard 4 — “Admin updates order status” (Admin Operator)

**Cast**
- Admin operator

**Frame 1 — Overview**
- Context: Admin is processing orders.
- UI: Admin orders table (`/admin/orders`).

**Frame 2 — Update**
- Action: Change status dropdown.
- UI: Inline “Saving…” appears.

**Frame 3 — Confirmation**
- System response: Status persists after save.
- UI: Table remains stable (no disruptive refresh required).

---

## Storyboard 5 — “Customer reads store policies” (Guest)

**Cast**
- Guest visitor

**Frame 1 — Question**
- Context: Customer wants to know return rules before buying.
- UI: Footer link → FAQ (`/faq`).

**Frame 2 — Interaction**
- Action: Click “Return Policy” tab button.
- UI: Policy card shows structured content.

**Frame 3 — Missing content (edge)**
- If no content: UI shows “This policy is not available yet.”

---

## Storyboard 6 — “Book Assistant helps decide” (Any user)

**Cast**
- Shopper or guest

**Frame 1 — Entry**
- Context: User is unsure whether a book is a good fit.
- UI: Floating “Let’s Chat” button.

**Frame 2 — Quick start**
- Action: Opens widget and taps a quick-start chip.
- UI: User message appears immediately.
- System response: Typing indicator shows.

**Frame 3 — Answer**
- System response: Assistant reply appears.
- UI: Transcript auto-scrolls to bottom.

**Frame 4 — Failure (edge)**
- System response: Chat endpoint fails.
- UI: Error text appears under transcript.
