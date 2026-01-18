# UX Scenarios: OpenShelf (2026-01-13)

Scenarios are written to match the current implementation: route structure, auth gating, cart behavior, checkout behavior, and admin tools.

## Personas

1) **Guest Visitor**
- Wants to browse used books without creating an account.

2) **Authenticated Shopper**
- Has an account, wants to buy books, track orders, and manage profile.

3) **Admin Operator**
- Maintains inventory and order statuses, updates store policies.

---

## Scenario 1 — Guest browses books and reads details

**Goal**: Find an interesting book and evaluate it.

Preconditions
- User is not logged in.

Steps
1. User lands on Home (`/`).
2. Clicks “Browse Books” → `/books`.
3. Uses SearchBar to filter by title/author/ISBN.
4. Uses filters (category/condition/price).
5. Clicks a book card → `/books/[id]`.

Expected UX
- Clear hierarchy: filters on left (desktop) and results on right.
- Book detail shows: title, author, price, condition, category, stock status.

Edge cases
- `/api/books` returns empty → show “No books found…”
- `/api/books/[id]` returns 404 → “Book not found”.

---

## Scenario 2 — Guest tries to add to cart (blocked)

**Goal**: Understand that login is required for cart actions.

Preconditions
- User is not logged in.

Steps
1. From `/books/[id]`, user clicks “Add to Cart”.

Expected UX
- Instead of a silent failure, open AuthModal:
  - Message: login required to add items
  - CTA: Log In / Sign Up

Edge cases
- User clicks cart icon in navbar while logged out → AuthModal (cart action).

---

## Scenario 3 — Shopper registers and lands on account

**Goal**: Create an account and see account page.

Preconditions
- User is not logged in.

Steps
1. User visits `/register`.
2. Enters name/email/password/confirm.
3. Submits.

Expected UX
- Client-side validation:
  - Passwords must match.
  - Password length must be >= 6.
- On success, user is navigated to `/account`.

Edge cases
- API/register failure → show error banner.

---

## Scenario 4 — Shopper logs in with redirect and returns to intended page

**Goal**: Continue task after login.

Preconditions
- User is not logged in.

Steps
1. User tries to open `/cart`.
2. App redirects to `/login?redirect=/cart`.
3. User logs in.

Expected UX
- Login page shows banner “Please log in to access /cart”.
- After success, user is redirected back to `/cart`.

---

## Scenario 5 — Shopper adds a book to cart (stock-aware)

**Goal**: Add desired quantity, respecting stock.

Preconditions
- User is logged in.

Steps
1. Open `/books/[id]`.
2. Adjust quantity using +/- or numeric input.
3. Attempt quantity > stock.
4. Submit add to cart.

Expected UX
- Quantity clamps to stock and shows inline error when exceeding stock.
- Successful add increments cart badge.

Edge cases
- Stock becomes insufficient between view and add → mutation error shows inline error.

---

## Scenario 6 — Shopper reviews cart and adjusts quantities

**Goal**: Confirm items and totals before checkout.

Preconditions
- User is logged in and has items in cart.

Steps
1. Open `/cart`.
2. Increase/decrease quantities.
3. Remove an item.
4. Clear entire cart.

Expected UX
- Quantity controls enforce max stock.
- Subtotals update and Order Summary totals update.
- Clear Cart empties items.

Edge cases
- Cart API fails → show error message.
- Removing last item → empty-cart state.

---

## Scenario 7 — Shopper checks out (shipping form validation)

**Goal**: Place an order.

Preconditions
- User is logged in.
- Cart contains at least one item.

Steps
1. Open `/checkout`.
2. Fill shipping fields.
3. Miss a required field and attempt submit.
4. Fix validation errors.
5. Click Place Order.

Expected UX
- Inline field errors appear for missing values.
- While processing, button shows “Processing...”.
- On success, navigate to `/account?order=success`.

Edge cases
- `/api/checkout` fails → user sees alert with error message.

---

## Scenario 8 — Shopper views orders and cancels an order

**Goal**: Track orders and cancel eligible ones.

Preconditions
- User is logged in.
- At least one order exists.

Steps
1. Open `/orders`.
2. View list of orders.
3. If order status is PENDING/PROCESSING, click Cancel Order.

Expected UX
- Optimistic UI: status flips to CANCELLED immediately.
- If server fails, status reverts and error message appears.

Edge cases
- Session expires mid-action → redirect to `/login?redirect=/orders`.

---

## Scenario 9 — Admin maintains inventory (books)

**Goal**: Add and edit books.

Preconditions
- Admin user is logged in.

Steps
1. Click Admin in navbar → `/admin`.
2. Go to `/admin/books`.
3. Click Add New Book → form state.
4. Submit create.
5. Edit existing book (inline or `/admin/books/[id]`).

Expected UX
- Clear separation between list state and form state.
- On edit screen, Back to Books returns to list.

Edge cases
- Save fails → console logs exist; prototype should include an error state placeholder.

---

## Scenario 10 — Admin updates order status

**Goal**: Manage fulfillment.

Preconditions
- Admin user logged in.

Steps
1. Open `/admin/orders`.
2. Change an order status using dropdown.

Expected UX
- While saving, show “Saving…” beside dropdown.
- Table remains readable on horizontal scroll.

---

## Scenario 11 — Admin updates store policies, customers read FAQ

**Goal**: Keep store rules consistent across admin and customer views.

Preconditions
- Admin logged in for editing.
- Customer can read FAQ without login.

Steps
1. Admin edits `/admin/policies` (textarea + Save).
2. Customer visits `/faq`.
3. Customer selects policy tab.

Expected UX
- Admin sees any load/save errors at top.
- Customer sees policy content rendered into headings/lists/paragraphs.
- If policy has no content: show “This policy is not available yet.”

---

## Scenario 12 — Customer asks the Book Assistant

**Goal**: Get quick answers about a book.

Preconditions
- User may be logged in or logged out.

Steps
1. User clicks “Let’s Chat” button.
2. Uses a quick-start prompt.
3. Sends custom question.

Expected UX
- Message shows immediately in transcript.
- Typing indicator displays while awaiting response.
- Errors display under transcript area.

Edge cases
- Chat endpoint fails → error message shows.
