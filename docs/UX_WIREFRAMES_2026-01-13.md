# UX Wireframes: OpenShelf (2026-01-13)

This document is a **low-fidelity wireframe spec** derived from the current Next.js App Router UI.
It focuses on layout, information hierarchy, components, and states (loading/empty/error).

## Global Layout

**Shell (all pages)**
- Top: `Navbar` (logo + primary nav + auth/cart actions)
- Middle: Page content container (varies)
- Bottom: `Footer` (brand + quick links + contact)
- Overlay: `ChatWidget` (floating bottom-right)
- Overlay: `AuthModal` (when user tries protected action while logged out)

**Navbar elements (desktop)**
- Left: Brand/logo: “OpenShelf” → Home
- Middle (desktop only):
  - Home
  - Books
  - Orders (only if authenticated)
- Right:
  - Cart icon (badge count if authenticated)
    - If unauthenticated: opens AuthModal instead of navigating
  - Authenticated: Admin (if admin), Account icon, Logout icon
  - Unauthenticated: Log In, Sign Up

---

## Screen Inventory

Public
- Home (`/`)
- Books listing (`/books`)
- Book detail (`/books/[id]`)
- About (`/about`)
- FAQ (`/faq`)

Auth
- Login (`/login`)
- Register (`/register`)

Authenticated
- Cart (`/cart`)
- Checkout (`/checkout`)
- Account (`/account`)
- Orders (`/orders`)

Admin
- Admin dashboard (`/admin`)
- Manage books (`/admin/books`)
- Edit book (`/admin/books/[id]`)
- Manage orders (`/admin/orders`)
- Store policies (`/admin/policies`)

---

## Wireframes

Notation
- `[ ]` = container / module
- `( )` = control
- `<>` = data/content

### 1) Home (`/`)

[Page Container (max-w-7xl)]
- [Hero Image Strip]
- [Hero Copy]
  - <H1: Great Books Wait. Find Your Shelf.>
  - <Subtext>
  - (Button: Browse Books) → `/books`

States
- No dynamic states.

---

### 2) Books Listing (`/books`)

[Page Container (max-w-7xl)]
- <H1: Browse Books>
- [Search]
  - (Search input) → filters the grid client-side
- [Two-column layout]
  - Left sidebar (lg): [Filters]
    - (Category select)
    - (Condition multi-select)
    - (Min price)
    - (Max price)
  - Right content (lg):
    - <Showing X of Y books>
    - [Grid of Book Cards]
      - Each card links to `/books/[id]`

States
- Loading: “Loading books...”
- Empty result: “No books found. Try adjusting your filters.”
- Fetch fail: list becomes empty (no dedicated error UI).

---

### 3) Book Detail (`/books/[id]`)

[Page Container (max-w-7xl)]
- [Two-column layout]
  - Left: [Book image (contain)]
  - Right:
    - <Title>
    - <Author>
    - <Price>
    - <Condition badge>
    - <ISBN (optional)>
    - <Category>
    - <Stock status>
      - Out of stock / Low stock (<=5) / In stock
    - [Quantity stepper]
      - (-) (numeric input) (+)
      - Inline helper: “(Max: <stock>)”
    - [Inline error box] (e.g., exceeds stock)
    - (Button: Add to Cart …)
      - If unauthenticated → opens AuthModal (“Login to Add Items”)
      - If authenticated → adds via cart API and resets quantity to 1
    - [Description Card] (optional)

States
- Loading: “Loading book details...”
- Not found: “Book not found”
- Add-to-cart error: inline error message

---

### 4) Cart (`/cart`) (authenticated only)

[Page Container (max-w-7xl)]
- Top row:
  - <H1: Shopping Cart>
  - (Button ghost: Clear Cart)
- [Grid]
  - Left (lg: 2 cols): [Cart Item List]
    - Each CartItem:
      - Thumbnail → link to `/books/[id]`
      - <Title>, <Author>, <Unit price>, <Stock>
      - Quantity controls: (-) <qty> (+)
      - (Remove)
      - <Subtotal>
      - Inline error (e.g., “Only N copies available”)
  - Right: [Cart Summary]
    - Items count
    - Subtotal
    - Shipping (fixed 5.99 if subtotal > 0)
    - Total
    - (Button: Proceed to Checkout) → `/checkout`

States
- While checking auth: skeleton blocks
- Unauthenticated: redirects to `/login?redirect=/cart` and renders nothing
- Loading: “Loading cart...”
- Error: “Error loading cart: …”
- Empty: “Your cart is empty” + (Browse Books)

---

### 5) Checkout (`/checkout`) (authenticated only)

[Page Container (max-w-7xl)]
- <H1: Checkout>
- [Grid]
  - Left (lg: 2 cols):
    - [Shipping Information Card]
      - (Full Name)
      - (Email)
      - (Address)
      - (City) (State)
      - (Zip Code) (Phone)
      - Inline per-field errors
    - [Payment Note Panel]
      - “Pay on delivery” note
  - Right:
    - [Order Summary]
      - Line items
      - Subtotal
      - Shipping
      - Total
    - (Button: Place Order)
      - Triggers form submit
      - While processing: “Processing...”

States
- Auth loading: “Loading...”
- Unauthenticated: login prompt + button → `/login?redirect=/checkout`
- Empty cart: “Your cart is empty” + Browse Books
- Submit failure: alert message
- Success: navigates to `/account?order=success`

---

### 6) Login (`/login`)

[Page Container (max-w-7xl)]
- [Card (max-w-md)]
  - <H1: Login>
  - Optional notice if `redirect` present
  - Error banner (if login fails)
  - (Email)
  - (Password)
  - (Button: Login)
  - Text link: Register

States
- Loading: “Logging in...”
- If already authenticated: redirects to `redirect` or `/`

---

### 7) Register (`/register`)

[Page Container (max-w-7xl)]
- [Card (max-w-md)]
  - <H1: Register>
  - Error banner (validation / API failure)
  - (Full Name)
  - (Email)
  - (Password)
  - (Confirm Password)
  - (Button: Register)
  - Text link: Login

States
- Loading: “Registering...”
- On success: navigates to `/account`

---

### 8) Account (`/account`) (authenticated only)

[Page Container (max-w-7xl)]
- <H1: My Account>
- [2-column grid]
  - Left card: Profile Information
    - <Name>
    - <Email>
    - (Edit)
    - (Change Password)
    - Conditional forms:
      - Profile form: (Name) (Email) (Save)
      - Password form: (Current) (New) (Confirm) (Save)
    - Inline success/error messages
  - Right card: Order History
    - Loading state
    - Error + (Retry)
    - Empty hint
    - Recent orders list
    - (Button: View All Orders) → `/orders`

States
- Auth loading: “Loading...”
- Unauthenticated: renders nothing (middleware likely redirects)

---

### 9) Orders (`/orders`) (authenticated only)

[Page Container (max-w-7xl)]
- Top row:
  - <H1: My Orders>
  - (Browse Books)
- Main:
  - Loading indicator
  - Error state + (Retry)
  - Empty state + (Start Shopping)
  - List of order cards:
    - Header: <Order #> <Total>
    - Meta: <Created> <Status>
    - Shipping address
    - Items preview list (up to 5)
    - If status is PENDING/PROCESSING:
      - (Button: Cancel Order) with optimistic UI

States
- Unauthenticated: redirects `/login?redirect=/orders` and renders nothing

---

### 10) Admin Dashboard (`/admin`) (admin only)

[Admin page shell]
- <H1: Admin Dashboard>
- [Stats cards: Total Books / Total Orders / Total Users]
- [Quick Actions card]

States
- Stats default to zeros until fetch completes

---

### 11) Admin: Manage Books (`/admin/books`)

[List state]
- Top row:
  - <H1: Manage Books>
  - (Add New Book)
- [Card]
  - [BookTable]
    - Rows with edit + delete actions

[Create/edit-in-page form state]
- (Back to List)
- [BookForm]

States
- Loading: “Loading books...”

---

### 12) Admin: Edit Book (`/admin/books/[id]`)

- (Back to Books)
- [BookForm] prefilled
- On submit: navigates to `/admin/books`

---

### 13) Admin: Manage Orders (`/admin/orders`)

- <H1: Manage Orders>
- [Card]
  - Error state + (Retry)
  - Empty state
  - Table:
    - Order
    - Customer (userId)
    - Status (select dropdown) + “Saving…”
    - Total
    - Created
    - Items preview

---

### 14) Admin: Store Policies (`/admin/policies`)

- <H1: Store Policies>
- Error banner (top)
- Loading card OR
- List of policy cards:
  - Title + key
  - (Save)
  - (Textarea: content)

---

### 15) FAQ (`/faq`)

[Page Container (max-w-4xl)]
- <H1: FAQ>
- <Intro>
- [Tab buttons]
  - Return Policy
  - Payment Method
  - Delivery Information
- [Card content]
  - If no tab selected: prompt to select
  - If selected:
    - <Policy title>
    - Rendered blocks (headings, lists, paragraphs)
    - If empty: “This policy is not available yet.”

---

### 16) About (`/about`)

[Page Container (max-w-3xl, with decorative side image on sm+)]
- <H1: About Us>
- <Subheading>
- [Card]
  - Story content paragraphs

---

## Overlays / Micro-interactions

### AuthModal
- Triggered by:
  - Clicking cart icon while logged out
  - Clicking Add to Cart while logged out
- Contains:
  - Title, icon, message
  - (Log In) and (Sign Up) buttons
  - Click outside closes

### ChatWidget
- Floating button: “Let’s Chat”
- Opens a panel card:
  - Header: title + close
  - Body: empty state quick-start chips OR message list
  - Input + Send button
  - Shows typing indicator while awaiting response
  - Shows error message on request failure
