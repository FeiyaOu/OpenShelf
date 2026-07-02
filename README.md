
# OpenShelf — Online Second‑Hand Bookstore

A full‑stack e‑commerce app for buying second‑hand books.

Built with Next.js (App Router), TypeScript, Tailwind CSS, Prisma, PostgreSQL, JWT cookie auth, React Query, and an optional Qwen‑powered “Book Assistant” chat.

## What’s Included

**Customer features**
- Browse books with search + filters
- Book detail page with stock‑aware quantity controls
- Authenticated cart (server‑backed) with stock validation
- Checkout creates an order, decrements stock, clears cart
- Account page to update profile/password and see recent orders
- Orders page with cancel (with restocking) when eligible

**Admin features**
- Admin dashboard stats
- CRUD books (admin only)
- Manage order statuses (admin only)
- Edit store policies (admin only) which show up in the public FAQ

**Extras**
- Floating chat widget (optional Qwen integration via OpenAI‑compatible API) with basic rate limiting + caching

## Tech Stack

- Next.js App Router (Node runtime for route handlers that need it)
- React + TypeScript
- Tailwind CSS
- Prisma ORM + PostgreSQL
- Auth: JWT stored in an httpOnly cookie named `token`
- Client state: TanStack React Query
- Optional: Qwen (Alibaba Cloud DashScope, OpenAI‑compatible API) for chat (`OPENAI_API_KEY`)

## Routes (UI)

Public
- `/` Home
- `/books` Browse books
- `/books/[id]` Book detail
- `/about` About
- `/faq` FAQ (uses store policies)

Auth
- `/login`
- `/register`

Authenticated
- `/cart`
- `/checkout`
- `/account`
- `/orders`

Admin
- `/admin`
- `/admin/books`
- `/admin/books/[id]`
- `/admin/orders`
- `/admin/policies`

## API Endpoints (Current)

Auth
- `POST /api/auth/login` (sets `token` cookie)
- `POST /api/auth/register` (sets `token` cookie)
- `POST /api/auth/logout` (clears `token` cookie)
- `GET /api/auth/me`

User
- `PATCH /api/users/me` (update profile / change password; refreshes `token`)

Books
- `GET /api/books`
- `POST /api/books` (admin only)
- `GET /api/books/[id]`
- `PUT /api/books/[id]` (admin only)
- `DELETE /api/books/[id]` (admin only)

Cart (auth required)
- `GET /api/cart`
- `POST /api/cart`
- `DELETE /api/cart` (clear)
- `PATCH /api/cart/[itemId]` (updates quantity; `itemId` is the **bookId**)
- `DELETE /api/cart/[itemId]` (removes item; `itemId` is the **bookId**)

Checkout / Orders
- `POST /api/checkout` (creates order from cart)
- `GET /api/orders` (user gets own orders; admin gets all)
- `GET /api/orders/[id]`
- `PATCH /api/orders/[id]`
   - User: can only cancel their own order (PENDING/PROCESSING)
   - Admin: can set any valid status

Admin
- `GET /api/admin/stats`
- `GET /api/admin/store-policies` (admin only)
- `PATCH /api/admin/store-policies` (admin only)

Chat
- `POST /api/chat` (optional Qwen integration)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL (local or hosted)

### 1) Install dependencies

```bash
npm install
```

### 2) Environment variables

This repo currently contains a local `.env` file. For your own setup, create/edit `.env` with at least:

```bash
# Database
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/bookstore?schema=public"

# Auth
JWT_SECRET="replace-with-a-long-random-secret"

# Admin (used by scripts/seed-admin.ts)
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="replace-with-a-strong-password"

# Optional: Chat (Qwen via Alibaba Cloud DashScope, OpenAI-compatible API)
OPENAI_API_KEY=""                # DashScope API key (sk-...)
OPENAI_MODEL="qwen-plus"         # e.g. qwen-turbo / qwen-plus / qwen-max
# OPENAI_BASE_URL defaults to https://dashscope.aliyuncs.com/compatible-mode/v1

# Optional: policy seed overrides
SEED_RETURN_POLICY=""
SEED_PAYMENT_METHOD=""
SEED_DELIVERY_INFORMATION=""
```

### 3) Set up PostgreSQL

On macOS with Homebrew, you can use the helper script:

```bash
./setup-postgres.sh
```

Then ensure `DATABASE_URL` is correct.

### 4) Generate Prisma client, migrate, and seed

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

Create/verify an admin user:

```bash
npm run seed:admin
npm run verify:admin
```

### 5) Run the app

```bash
npm run dev
```

Open http://localhost:3000

## Scripts

- `npm run dev` Start dev server
- `npm run build` Deploy migrations + generate Prisma client + build
- `npm start` Start production server
- `npm run lint` Lint

Database
- `npm run db:generate` Generate Prisma client
- `npm run db:migrate` Run Prisma migrations (dev)
- `npm run db:seed` Seed books + store policies
- `npm run db:studio` Open Prisma Studio
- `npm run db:reset` Force reset DB (dangerous) + seed admin

Testing
- `npm test`
- `npm run test:watch`
- `npm run test:ci`
- `npm run test:coverage`

## Auth Notes

- Auth is enforced in `middleware.ts` by checking the `token` cookie.
- Server route handlers use `verifyAuth(request)` which accepts either:
   - `Authorization: Bearer <token>` header, or
   - `token` cookie

## Documentation

UX/UI docs are in `docs/`:
- `docs/UX_WIREFRAMES_2026-01-13.md`
- `docs/UX_PROTOTYPE_SPEC_2026-01-13.md`
- `docs/UX_SCENARIOS_2026-01-13.md`
- `docs/UX_STORYBOARD_2026-01-13.md`
- `docs/UI_DESIGN_BOOKLET_2026-01-13.md`

## License

Educational / portfolio project.

