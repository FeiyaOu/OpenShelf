# OpenShelf Bookstore — Project Introduction & Interview Guide

## What This Project Does (High-Level)
OpenShelf is a full‑stack e‑commerce bookstore built with **Next.js (App Router)**. Users can browse books, register/login, manage a cart, and place orders. The app includes a **production‑style AI “Book Assistant”** chatbot that can answer questions about a specific book page, store inventory, and store policies (return/payment/delivery), using a mix of **LLM responses + grounded context** (Wikipedia + DB policies) plus **rate limiting and caching**.

Core user outcomes:
- Discover books and view details.
- Authenticate (JWT) and access protected pages.
- Add/update/remove items in a server-backed cart with stock validation.
- Checkout/order workflows.
- Ask an AI assistant about books and store policies.

---

## Structure (Content + Tech Stack)

### App Structure (What Lives Where)
- `src/app/` — Next.js App Router pages and route handlers
  - `src/app/api/**/route.ts` — API endpoints (auth/cart/orders/chat/admin)
  - `src/app/books/*` — book listing + detail pages
  - `src/app/cart/*`, `src/app/checkout/*`, `src/app/orders/*` — commerce flows
  - `src/app/admin/*` — admin screens
- `src/components/` — UI components (layout, auth, books, cart, chat)
- `src/hooks/` — client hooks (auth modal, React Query cart)
- `src/lib/` — shared server utilities (auth, prisma singleton, helpers)
- `prisma/` — Prisma schema + seed
- `__tests__/` — Jest tests for routes/hooks/components + integration

### Tech Stack (How It’s Built)
**Frontend**
- Next.js (App Router), React, TypeScript
- Tailwind CSS (theme token `primary`)
- React Query for authenticated cart data flow

**Backend**
- Next.js Route Handlers (`src/app/api/**/route.ts`)
- JWT auth in **httpOnly cookie**, protected routes via `middleware.ts`
- Validation patterns and consistent HTTP status semantics

**Database**
- PostgreSQL
- Prisma ORM (schema in `prisma/schema.prisma`, singleton client in `src/lib/prisma.ts`)
- Seed scripts for initial data (`prisma/seed.ts`)

**AI**
- OpenAI API (model controlled by `OPENAI_MODEL` env var)
- Wikipedia grounding via REST HTML fetch + excerpt extraction
- DB-backed policy injection + memory summaries + answer caching
- Safety/abuse controls: rate limiting + token budget reservation

---

## Frontend — 5 Key Features (Questions + Deep Explanations)

### 1) App Router UI Composition (Layouts + Pages)
**Why interviewers ask:** It shows you understand modern Next.js routing, server/client boundaries, and composition.

**Questions you might get**
1. How did you decide what’s a Server Component vs Client Component?
2. How do layouts reduce duplication and improve performance?
3. How do you keep navigation and auth state consistent across pages?

**Detailed explanation**
- The app uses Next.js App Router with pages under `src/app/**` and shared layout composition from `src/app/layout.tsx`.
- Server components are used by default for pages that primarily fetch/render data; client components are used where local UI state or browser APIs are needed (modals, chat widget, React Query hooks).
- A shared layout allows global providers and consistent navigation (navbar/footer) without re-rendering page-level UI boilerplate.

### 2) Tailwind Theme Token Migration (Primary Color System)
**Why interviewers ask:** It demonstrates maintainable styling and design consistency.

**Questions you might get**
1. How do you avoid hard-coded colors scattered across components?
2. How do you roll out a design token change safely?
3. How do you ensure components stay consistent (buttons, inputs, badges)?

**Detailed explanation**
- Tailwind is configured with a `primary` color token so components use `bg-primary`, `text-primary`, `ring-primary`, etc.
- The benefit is centralized theme control: a color change updates the whole UI without component-by-component redesign.
- Shared components (e.g., button/input primitives) become the “source of truth,” reducing visual drift.

### 3) Auth-Driven UX (Login/Register + Modal Patterns)
**Why interviewers ask:** Handling auth elegantly is a common product requirement.

**Questions you might get**
1. How do you keep UX responsive when auth state changes?
2. How do you present gated actions (e.g., cart/checkout) to guests?
3. How do you avoid prop-drilling auth state?

**Detailed explanation**
- Auth state is provided via a context (`src/context/AuthContext.tsx`) so components can react to login/logout globally.
- The UI can gate flows based on `isAuthenticated` (e.g., cart fetching via React Query only when authenticated).
- The modal hook pattern (`useAuthModal`) provides a reusable way to prompt login/register when required.

### 4) React Query Cart UX (Optimistic-ish Updates + Cache Invalidation)
**Why interviewers ask:** Data fetching and caching patterns are crucial for real apps.

**Questions you might get**
1. Why React Query instead of local state for cart?
2. How do you keep UI consistent after add/remove/update?
3. What cache invalidation strategy did you choose and why?

**Detailed explanation**
- The cart is server-backed; React Query provides caching, refetch, and mutations.
- For some actions, the UI can update the cache directly (fast feedback). For others, it invalidates and refetches to ensure server truth.
- This avoids complex client-only cart logic and keeps stock validation authoritative on the backend.

### 5) Embedded AI Chat Widget UX
**Why interviewers ask:** It combines UI state management, async flows, and error handling.

**Questions you might get**
1. How do you keep the chat responsive during slow LLM responses?
2. How do you handle errors and retries in a good UX way?
3. How do you provide “quick start” prompts without cluttering UI?

**Detailed explanation**
- The widget is a client component with local state for messages, draft input, and loading.
- It shows a typing indicator, keeps the scroll pinned, and surfaces structured errors (useful for debugging model access/rate-limit issues).
- The launcher label and icon are part of a polished entry point for users.

---

## Backend — 5 Key Features (Questions + Deep Explanations)

### 1) Route Handlers API Design (Consistent JSON + Status Codes)
**Questions you might get**
1. What conventions did you use for API error responses?
2. How do you validate inputs and return meaningful 4xx errors?
3. How do you keep handlers testable?

**Detailed explanation**
- API routes live in `src/app/api/**/route.ts` and return `NextResponse.json(...)`.
- Common status semantics: `401` unauthenticated, `400` validation/stock issues, `404` missing records, `500` unexpected errors.
- Handlers are directly imported in Jest tests, encouraging pure logic and predictable outputs.

### 2) JWT Auth in httpOnly Cookie + Middleware Protection
**Questions you might get**
1. Why store JWT in an httpOnly cookie?
2. How does middleware route protection work in Next.js?
3. How do you handle logout securely?

**Detailed explanation**
- `src/lib/auth.ts` verifies JWT from cookie (or Authorization header) and fetches the user.
- `middleware.ts` protects routes by checking the cookie token and redirecting to `/login?redirect=...` when missing.
- Logout clears the cookie consistently to avoid “half-authenticated” states across server/client.

### 3) Cart + Stock Validation on the Server
**Questions you might get**
1. Where is stock checked, and why not on the client?
2. How do you prevent overselling?
3. How do you test stock validation behaviors?

**Detailed explanation**
- Cart endpoints enforce auth and validate stock on add/update.
- Server authority ensures multiple clients can’t bypass stock rules.
- Jest tests cover “stock validation” and cart behaviors as a regression suite.

### 4) Admin-Only APIs (Role Checks + Safe Mutations)
**Questions you might get**
1. How do you implement role-based access control?
2. How do you prevent non-admins from hitting admin endpoints?
3. How do you validate admin edits?

**Detailed explanation**
- Admin routes call a `verifyAdmin` helper that gates on `user.role === 'ADMIN'`.
- Policy management endpoints support GET + PATCH with validation to update canonical store policies.
- Tests mock Prisma and validate `401/403` and successful updates.

### 5) Test Strategy for Route Handlers
**Questions you might get**
1. What do you mock vs test as integration?
2. How do you keep API tests fast and deterministic?
3. How do you prevent flaky tests with time or network dependencies?

**Detailed explanation**
- Jest tests import route handlers directly, bypassing network.
- Prisma is mocked globally in Jest setup for determinism.
- External calls (e.g., Wikipedia) are mocked; caching behavior is asserted in tests.

---

## Database — 5 Key Features (Questions + Deep Explanations)

### 1) Prisma Schema Modeling for Commerce + AI Features
**Questions you might get**
1. How did you model user/cart/order relationships?
2. How did you add AI-related tables without breaking existing flows?
3. How do you evolve schema safely?

**Detailed explanation**
- Commerce entities (books, orders, users) form the baseline.
- AI persistence adds models like `ChatMemory`, `ChatAnswerCache`, and `StorePolicy` to store summaries, cached replies, and policy content.
- Prisma migrations capture incremental changes; seed scripts populate essential defaults.

### 2) Prisma Client Singleton Pattern
**Questions you might get**
1. Why do you need a Prisma singleton in Next.js?
2. What happens in dev with hot reload without it?
3. How do you keep it type-safe?

**Detailed explanation**
- `src/lib/prisma.ts` ensures a single Prisma client instance across reloads.
- Prevents exhausting DB connections in development.
- Centralized access also simplifies mocking in tests.

### 3) Seed Strategy (Deterministic Baseline Data)
**Questions you might get**
1. What data do you seed and why?
2. How do you keep seeding idempotent?
3. How do you handle environments (local vs hosted DB)?

**Detailed explanation**
- Seed uses upserts so repeated runs don’t duplicate rows.
- Policies are seeded so the FAQ and chat policy injection always have content.
- Environment variables decide which DB connection string is used.

### 4) Policy Content as Data (Not Hardcoded)
**Questions you might get**
1. Why store policies in DB instead of constants?
2. How do admins update policy content safely?
3. How do you keep policy content consistent across pages and AI?

**Detailed explanation**
- The same `StorePolicy` records are used by:
  - FAQ page rendering
  - Admin editor
  - Chat policy context injection
- This avoids content drift and reduces deployments for copy changes.

### 5) DB-Backed Caching Tables
**Questions you might get**
1. Why cache in DB instead of memory?
2. What keys/fields do you use for safe caching?
3. How do you avoid serving stale or wrong answers?

**Detailed explanation**
- `ChatAnswerCache` stores common “book about?” answers keyed by book/template/model/policy version.
- DB caching survives server restarts and scales beyond a single instance.
- It’s scoped so cached responses remain correct for the specific prompt template.

---

## AI — 5 Key Features (Questions + Deep Explanations)

### 1) Grounded Responses (Wikipedia Excerpts)
**Questions you might get**
1. How do you prevent the model from hallucinating?
2. How do you fetch and extract useful Wikipedia context?
3. How do you test grounding logic?

**Detailed explanation**
- The chat route fetches Wikipedia REST HTML for relevant topics and extracts a short excerpt.
- A TTL cache reduces repeat fetches and latency.
- Tests mock the fetch and assert caching and prompt injection.

### 2) Store Policy Injection (Return/Payment/Delivery)
**Questions you might get**
1. How do you detect policy-related questions?
2. How do you ensure the assistant uses official policy text?
3. How do you keep policies editable without redeploying?

**Detailed explanation**
- Keyword detection triggers loading policy content from `StorePolicy`.
- Policies are injected into the LLM as a system context block so answers align with store rules.
- Admin UI + API updates allow non-engineering edits.

### 3) Persistent Memory Summary (DB)
**Questions you might get**
1. Why store “memory summaries” instead of full chat logs?
2. How do you decide when to refresh the summary?
3. How does memory behave for anonymous users?

**Detailed explanation**
- Summaries store compact conversational context and avoid token bloat.
- The system refreshes the summary periodically (e.g., every few turns).
- It supports authenticated users (by `userId`) and anonymous sessions (cookie session id).

### 4) Answer Caching for Repeated Questions
**Questions you might get**
1. Which user questions are good candidates for caching?
2. How do you avoid caching overly personalized responses?
3. How do you expose cache hits for observability?

**Detailed explanation**
- Template matching targets repetitive, structured prompts (e.g., “Tell me about this book”).
- Cached answers are scoped to book + template + model to avoid cross-contamination.
- The API can return a `cacheHit` flag for debugging and performance monitoring.

### 5) Abuse Controls (Rate Limit + Token Budget Reservation)
**Questions you might get**
1. Why do you need both request rate limits and token budgets?
2. How do you prevent a single user from draining paid usage?
3. What happens under load or abuse scenarios?

**Detailed explanation**
- Rate limiting blocks bursts; token budget caps daily usage.
- “Reservation” prevents race conditions where many requests exceed the budget.
- This design is production-minded: it’s not just functional, it’s cost-aware.

---

## 300-Word Interview Summary (Talk Track)
OpenShelf is a full-stack Next.js bookstore application that demonstrates modern App Router architecture plus production-style backend patterns. Users can browse a catalog of books, view detailed pages, register/login, manage a server-backed cart, and place orders. Authentication is implemented with JWT stored in an httpOnly cookie, and route access is protected with Next.js middleware that redirects unauthenticated users to login while preserving the intended destination.

On the frontend, the UI is built with React, TypeScript, and Tailwind, using shared component primitives to keep styling consistent. For data-heavy features like the cart, I used React Query to handle caching and mutations, so the UI stays responsive while remaining consistent with server truth. I also introduced a theme token (`primary`) to make design changes predictable and maintainable.

The backend uses Next.js route handlers with consistent JSON responses and clear HTTP status semantics. Business rules such as stock validation are enforced on the server to prevent overselling and client-side bypasses, and I wrote Jest tests that import handlers directly for fast, deterministic coverage.

A standout part of the project is the AI “Book Assistant.” It integrates the OpenAI API while remaining grounded and safe: it injects authoritative store policy content from the database for policy-related questions, fetches and caches Wikipedia excerpts for additional context, and includes abuse controls like rate limiting and token budgeting. To keep prompts efficient, it stores compact chat memory summaries in the database, and it caches answers for common “tell me about this book” queries. Overall, OpenShelf shows how to build a realistic e-commerce app with reliable backend logic, a clean UI, and thoughtful AI features that prioritize correctness, performance, and cost control.
