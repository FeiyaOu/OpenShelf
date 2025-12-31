# Q&A: Industry-standard page structure (useEffect vs hooks vs services, service purity)

## User question
ok, so can you analyse this two pages, tell me how an industry standard page.tsx should look like? should useEffect in it? or move to hook? should these handle functions moved to hook or services? should the functions in services be pure functions? 

## Assistant answer (exact)

You have two client pages:

- Admin list: [src/app/admin/books/page.tsx](src/app/admin/books/page.tsx)
- Admin edit: [src/app/admin/books/[id]/page.tsx](src/app/admin/books/[id]/page.tsx)

They’re both “reasonable MVP”, but an industry-standard structure usually makes a few things more consistent: loading/error states, reuse of API logic, and avoiding duplicating fetch/mutation code across pages.

**How an industry-standard `page.tsx` usually looks (App Router)**
- Keep `page.tsx` focused on **composition + layout + wiring props**, not “API client code”.
- Put “resource logic” in **a hook** (client) or in **server components** (preferred when you can).
- Keep “network calls” in a **service module** (or React Query fetchers) so multiple pages share the same behavior.

### Should `useEffect` be in `page.tsx`?
It depends:

- If the page is a **client page** that must fetch after mount (because of client-only auth state, interactive-only UI, etc.), then `useEffect` is fine.
- But industry-standard Next.js (App Router) often prefers:
  - **Server component fetch** (no `useEffect`) for initial data when possible, OR
  - **React Query** (still runs client-side, but avoids hand-written `useEffect` + manual loading/error boilerplate).

In your case, these admin pages could be done either way:
- If `/admin` is protected by middleware and you’re okay doing fetch on the server, you can make the page a server component and fetch directly.
- If you want to keep them client components (fine), then moving `useEffect` logic into a hook is cleaner.

### Should you move handlers to a hook or services?
A good split:

**Keep in component (UI handlers)**
- “Open form”, “close form”, “navigate to edit page”
- Anything that directly manipulates local UI state (`showForm`, `editingBook`)

**Move to hook (resource orchestration)**
- Loading/error state
- Fetch on mount / refetch
- Mutation functions that update local state (and decide whether to refetch)
Example API: `useAdminBooks()` returns:
- `books`, `isLoading`, `error`
- `refresh()`
- `createBook(data)`, `deleteBook(id)`

**Move to service (pure-ish API client)**
- `listBooks()`, `getBook(id)`, `createBook(data)`, `updateBook(id,data)`, `deleteBook(id)`
- These should do the fetch + consistent error handling and return JSON.

That means in the page you end up with very little code:
- `const { books, isLoading, createBook, deleteBook } = useAdminBooks()`
- Then pass `onDelete={deleteBook}` etc.

### Should service functions be “pure functions”?
In frontend terminology:
- Service functions that call `fetch()` are **not pure** (they have side effects: network I/O).
- What *should* be “pure” are the helpers inside the service:
  - data mapping/serialization
  - validation
  - “build request payload” / “transform response to UI model”
  - error normalization

So aim for:
- **Service layer:** “impure” (I/O) but deterministic and consistent.
- **Pure helpers:** extracted when logic gets non-trivial.

### Specific observations on your current two pages
- Both pages duplicate the same patterns: `useState` + `useEffect` + `fetch...` + `isLoading`.
- Neither page tracks an `error` state (only logs). Industry standard typically shows a user-visible error.
- Create/update/delete logic is embedded in the page; that’s fine for MVP but becomes repetitive as the app grows.
- The list page sets `editingBook` but immediately navigates away; that local state isn’t used (you can remove it or redesign the flow).

**A very typical “clean” structure for your exact setup**
- `src/services/books.ts` — `listBooks/getBook/createBook/updateBook/deleteBook`
- `src/hooks/useAdminBooks.ts` — list page hook (load + create + delete)
- `src/hooks/useAdminBook.ts` — edit page hook (load + update)
- Pages become mostly UI + wiring.

If you want, I can implement this refactor with minimal behavioral changes (same UI, same endpoints), and keep it consistent with your existing patterns (e.g., `credentials: 'include'` where needed).
