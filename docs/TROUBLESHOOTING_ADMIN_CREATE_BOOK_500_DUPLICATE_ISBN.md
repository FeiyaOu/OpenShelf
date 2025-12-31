# Troubleshooting: Admin "Create Book" returns 500 (Internal Server Error)

## Context
While creating a new book from the Admin UI, the browser showed:
- `Failed to load resource: the server responded with a status of 500 (Internal Server Error)`

The client console showed an error stack trace ending at:
- `assertOk(...)` in the books API client (it throws when `response.ok === false`).

This document records the debugging path and the fixes applied.

---

## Symptoms
- Creating a new book from the Admin Books page fails.
- Network request: `POST /api/books` returns `500`.
- Client logs show: `Error saving book: Error: Failed to create book`.

---

## What the client error means
The client-side API wrapper intentionally throws when the server response is not OK:

- The API call returns a non-2xx status.
- The API client reads `{ error: ... }` from the JSON response (if present) and throws `new Error(...)`.

So the client stack trace is **not the root cause**. It’s just the symptom of the server failing.

---

## Investigation (where to look)
1) Check the DevTools Network tab
- Find the failed `POST /api/books` request.
- Confirm it’s a `500`.

2) Check server logs / terminal output
- A `500` generally means the route handler threw an exception.

In this case, the terminal showed a Prisma error:
- `PrismaClientKnownRequestError`
- `code: 'P2002'`
- `Unique constraint failed on the fields: (isbn)`

---

## Root cause
The database schema enforces ISBN uniqueness.

So when creating a book with an ISBN value that already exists in the database, Prisma throws `P2002` and the route handler returned a generic `500`.

This is a common pattern:
- Business rule violation (duplicate unique field)
- Reported as server error (500)
- Client only sees a generic error

---

## Fixes applied
### 1) Form submit behavior
The submit button in the form was calling the submit handler directly (`onClick={handleSubmit}`), which can bypass native form validation flow.

Fix:
- Let the form’s `onSubmit` be the single submit entrypoint.
- Keep the submit button as `type="submit"` **without** calling the handler again.

Updated file:
- [src/components/admin/BookForm.tsx](../src/components/admin/BookForm.tsx)

### 2) Backend request validation (400 instead of 500)
The backend now validates key fields before calling Prisma, so invalid inputs return a clean `400` with a helpful message.

Examples:
- missing title/author/category
- invalid `price`
- invalid `stock`
- invalid `condition`

Updated files:
- [src/app/api/books/route.ts](../src/app/api/books/route.ts)
- [src/app/api/books/[id]/route.ts](../src/app/api/books/[id]/route.ts)

### 3) Prisma unique constraint handling (duplicate ISBN)
We explicitly catch Prisma `P2002` and map it to a `400` response:
- `{ error: 'ISBN already exists' }`

This turns a “server crash style” 500 into a predictable, user-actionable error.

Updated files:
- [src/app/api/books/route.ts](../src/app/api/books/route.ts)
- [src/app/api/books/[id]/route.ts](../src/app/api/books/[id]/route.ts)

---

## How to verify
1) Try creating a new book with a brand-new ISBN
- Expected: request succeeds (201), book is created.

2) Try creating a new book reusing an existing ISBN
- Expected: request fails with `400` and JSON:
  - `{ "error": "ISBN already exists" }`

3) Try submitting with invalid price/stock (e.g., blank price)
- Expected:
  - form validation blocks submission (client-side)
  - and server validation also protects if bad data slips through

---

## Takeaways
- A client-side error like “Failed to create book” often just means the server returned non-2xx.
- For `500`s, always check server logs to find the real exception.
- Unique-constraint violations are *not* server bugs; they’re user/data errors and should usually be treated as `400`.
- Keep both layers protected:
  - client-side validation for UX
  - server-side validation for correctness and safety
