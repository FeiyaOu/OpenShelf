# Copilot instructions (Backend_practice1)

## Project snapshot
- Next.js **App Router** app in `src/app/` with Route Handlers in `src/app/api/**/route.ts`.
- Data layer: **Prisma + PostgreSQL** (`prisma/schema.prisma`, `src/lib/prisma.ts`).
- Auth: **JWT in httpOnly cookie** + Next.js `middleware.ts` route protection.
- Cart: authenticated flow uses **React Query** (`src/hooks/useCart.tsx` a.k.a. `useCartQuery`). A legacy localStorage cart context exists (`src/context/CartContext.tsx`) but is currently commented out in `src/app/layout.tsx`.

## Key workflows (use repo scripts)
- Dev server: `npm run dev`
- Tests: `npm test` (watch: `npm run test:watch`, CI: `npm run test:ci`)
- DB/Prisma: `npm run db:generate`, `npm run db:migrate`, `npm run db:seed`, `npm run db:studio`
- Admin seed/verify: `npm run seed:admin`, `npm run verify:admin`, reset: `npm run db:reset`

## Conventions you should follow here
- Imports use the `@/` alias to `src/` (see `jest.config.js` and usage across `src/`).
- Route Handlers return `NextResponse.json(...)` and typically:
  - `401` for unauthenticated (`verifyAuth` returns null)
  - `400` for validation/stock issues
  - `404` for missing records
  - `500` for unexpected errors
- Prefer Prisma access through `prisma` from `src/lib/prisma.ts` (singleton pattern with `globalThis`).

## Auth + middleware (important)
- Auth helpers live in `src/lib/auth.ts`:
  - `verifyAuth(request)` reads `Authorization: Bearer ...` **or** cookie `token`, verifies JWT, and fetches the user.
  - `verifyAdmin(request)` gates on `user.role === 'ADMIN'`.
  - Zod schemas `loginSchema` / `registerSchema` are also defined in this file and are used by the auth routes.
- Login/Register routes set cookie **`token`** (see `src/app/api/auth/login/route.ts`, `src/app/api/auth/register/route.ts`).
- Route protection is enforced in `middleware.ts` by checking cookie `token` and redirecting unauthenticated users to `/login?redirect=...`.
- Logout alignment rule: middleware and login/register use cookie **`token`**, so any changes to `src/app/api/auth/logout/route.ts` should clear **`token`** (and only keep clearing other names if they’re still relied on). If you adjust cookie names/clearing behavior, update the related tests (notably `__tests__/api/logout.test.ts`) and confirm middleware expectations still match.

## Cart data flow (why tests matter)
- Client cart uses `useCartQuery()` in `src/hooks/useCart.tsx`:
  - Fetches `/api/cart` **only when authenticated** (`useAuth().isAuthenticated`).
  - Uses direct cache updates for remove/update; invalidates on add/clear.
- Server cart handlers (`src/app/api/cart/route.ts`, `src/app/api/cart/[itemId]/route.ts`) enforce:
  - `verifyAuth` required
  - Stock validation on add/update (see tests in `__tests__/api/stock-validation.test.ts`).

## Testing patterns
- Jest is configured via `next/jest` (`jest.config.js`).
- `jest.setup.js` globally mocks `next/navigation`, `@/lib/prisma`, and `@/context/AuthContext`.
- API route tests often run under `@jest-environment node` and **import handler functions directly** (e.g. `__tests__/api/cart.test.ts` imports `GET/POST/DELETE`). When changing handlers, keep these tests’ call style working.


## Chat keyword: genmd (export Q&A to docs)

When the user sends a message that is exactly `genmd`, treat it as a command:

- Create a new Markdown file under `docs/`.
- The file must include:
  - A title like `# Q&A: <short topic>`
  - `## User question` containing the most recent user question (verbatim).
  - `## Assistant answer (exact)` containing your entire exact most recent answer (verbatim).
- Use a filename like: `docs/QA_<TOPIC>_<YYYY-MM-DD>.md` (topic in ALL_CAPS with underscores).
- After creating the file, respond with a single markdown link to it.

If the user sends `genmd <title>`, use `<title>` (sanitized) for both the document title and filename.

If there is no recent Q&A available to export (e.g., conversation just started), ask the user which message(s) to export.