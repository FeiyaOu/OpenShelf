# Q&A: How `book.id` reaches `/api/books/[id]` (and the Next.js 16 `params` fix)

Date: 2025-12-26

## Context

In the Admin Books UI, the delete action is triggered from the table:

- The admin page calls:
  - `fetch(`/api/books/${bookId}`, { method: 'DELETE' })`
- The `bookId` value comes from the clicked book row (`book.id`).
- The backend route handler file is:
  - `src/app/api/books/[id]/route.ts`

You asked:
1. How does `book.id` get passed into the API endpoint?
2. Is there a problem with using `params` in the route handler?

---

## What the code is doing

### Client side: the id is placed into the URL path

When you call:

```ts
fetch(`/api/books/${bookId}`, { method: 'DELETE' })
```

you are not “passing an argument into the API function”. You are making an HTTP request to a URL that contains the id as part of the **path**:

- Example: if `bookId = "abc123"`
- Request URL becomes: `/api/books/abc123`

### Server side: Next.js extracts the dynamic segment into `params.id`

In Next.js App Router, a route handler at:

- `src/app/api/books/[id]/route.ts`

declares a dynamic path segment `[id]`. So when a request comes in for:

- `/api/books/abc123`

Next.js matches `[id]` and provides:

- `params.id === "abc123"`

That’s how `book.id` becomes `params.id`.

---

## The real issue: Next.js 16 can make `params` async

### Symptom you can see in logs

In Next.js 16, Route Handlers may provide `params` as a **Promise**.

If you access it synchronously (like `params.id`), Next can throw a runtime error similar to:

- `params is a Promise and must be unwrapped with await ...`

This can look confusing because:
- The URL is correct
- The request is correct
- But the handler breaks at runtime when reading `params`

### Why this matters here

Your `GET` handler already used the Next.js 16-safe pattern:

- `params: Promise<{ id: string }>`
- `const { id } = await params`

But `PUT` and `DELETE` were still using synchronous params typing/access.

That’s a correctness issue (even if it “works sometimes”), because Next.js can treat `params` differently across environments/build modes.

---

## How we identified the fix

### 1) Confirm the request URL

From the client:
- Make sure the request actually targets `/api/books/<some-id>`.

In browser DevTools → Network, you should see:
- Method: `DELETE`
- URL: `/api/books/<bookId>`

### 2) Confirm the file structure matches the URL

For Next.js App Router route handlers:

- `/api/books/<id>` maps to `src/app/api/books/[id]/route.ts`

### 3) Check how `params` is accessed

If Next.js logs complain about params being a Promise, update handlers to await params.

---

## The fix we applied

We updated `PUT` and `DELETE` in:

- `src/app/api/books/[id]/route.ts`

to match the Next.js 16-safe pattern:

```ts
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  // use `id` safely
}
```

Same change for `PUT`.

This keeps all handlers (`GET`, `PUT`, `DELETE`) consistent and avoids runtime failures in Next.js 16.

---

## Summary

- `book.id` reaches the backend by being embedded into the URL: `/api/books/${bookId}`.
- Next.js maps the dynamic folder name `[id]` to `params.id`.
- In Next.js 16, `params` may be a Promise, so handlers should `await params` before reading `id`.
- We fixed `PUT` and `DELETE` in `src/app/api/books/[id]/route.ts` to prevent the async-params runtime error.
