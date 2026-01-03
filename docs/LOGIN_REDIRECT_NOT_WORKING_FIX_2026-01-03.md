# Login not redirecting after admin sign-in (Vercel)

## Issue
After entering valid admin login credentials, the app appears to **stay on the `/login` page** instead of redirecting to the intended destination (often `/admin`). The email/password fields remain filled, making it look like navigation never happened.

## Why it happens
This was caused by a **redirect loop**:

1. The login request succeeds and the app attempts to navigate (e.g. `router.replace(redirectTo)`).
2. The destination route (`/admin`, `/account`, `/cart`, etc.) is protected by `middleware.ts`.
3. The middleware checks the `token` cookie and tries to verify it.
4. On Vercel, middleware runs in the **Edge runtime**, and using the `jsonwebtoken` package there is not reliable/compatible.
5. Token verification effectively fails, so the middleware treats the user as unauthenticated and redirects back to `/login`.

Result: you briefly navigate (or attempt to), but middleware immediately sends you back to the login page, which feels like “no redirect”.

A secondary reliability improvement: the login/register `fetch()` calls were not explicitly setting `credentials: 'include'`. While same-origin requests usually include cookies by default, being explicit avoids subtle cookie-setting issues across environments.

## Fix applied
### 1) Make middleware JWT verification Edge-compatible
Replaced `jsonwebtoken.verify(...)` with `jose.jwtVerify(...)` in middleware.

- File changed: middleware.ts
- Key change:
  - **Before:** `import jwt from 'jsonwebtoken'` + `jwt.verify(token, secret)`
  - **After:** `import { jwtVerify } from 'jose'` + `await jwtVerify(token, new TextEncoder().encode(secret))`

This makes token verification work correctly in Vercel’s Edge runtime.

### 2) Ensure auth requests include cookies
Updated the auth client to include credentials:

- File changed: src/context/AuthContext.tsx
- Key change:
  - Added `credentials: 'include'` to both `/api/auth/login` and `/api/auth/register` fetch calls.

### 3) Keep tests passing after the middleware change
The existing middleware Jest test was mocking `jsonwebtoken` and failed after switching middleware to `jose` (and `jose` is ESM, which can break Jest if imported directly).

- File changed: __tests__/middleware/auth-middleware.test.ts
- Key changes:
  - Mock `jose` (`jwtVerify`) instead of `jsonwebtoken`.
  - Polyfilled `TextEncoder/TextDecoder` for the Jest/jsdom environment.

## Verification
- Production build succeeds: `npm run build`
- Middleware unit tests pass: `npm test -- __tests__/middleware/auth-middleware.test.ts`

## Notes / deployment checklist
To avoid auth mismatches between local and Vercel:
- Ensure `JWT_SECRET` is set in Vercel env vars and matches what your server uses.
- Ensure `DATABASE_URL` is correctly set in Vercel so the deployed app reads the same Neon database/branch you seeded.
