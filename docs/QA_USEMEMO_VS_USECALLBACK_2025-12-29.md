# Q&A: useMemo vs useCallback

## User question
why in this file, for sortedOrders and stausOptions, you use useMemo instead of useCallback?  or not using useMemo at all?

## Assistant answer (exact)

`useMemo` and `useCallback` solve different problems:

- `useMemo(fn, deps)` memoizes a **computed value** (the result of running `fn`)
- `useCallback(fn, deps)` memoizes a **function reference** (so you can pass a stable function to children / deps)

So in [src/hooks/useAdminOrdersPage.ts](src/hooks/useAdminOrdersPage.ts), both `sortedOrders` and `statusOptions` are **values**, not callbacks, so `useMemo` is the right tool if you want memoization at all.

**Why `useMemo` for `sortedOrders`**
- Sorting creates a new array and does work: `return [...orders].sort(...)`.
- Without `useMemo`, the sort runs on every render (even if only `updating` changed).
- With `useMemo([orders])`, it only re-sorts when `orders` changes.

You could also skip `useMemo` and just do the sort inline if:
- the list is small, and
- you don’t care about doing extra work during re-renders.
It would still be correct; `useMemo` here is mostly a “don’t redo sorting unless orders changed” optimization + clarity.

**Why `useMemo` for `statusOptions`**
- This is a constant array. If you write `const statusOptions = ['PENDING', ...]` inside render, it creates a new array each render.
- That usually doesn’t matter unless you pass it to memoized children that compare props by reference.
- Using `useMemo(() => [...], [])` keeps a stable reference.

But: for constants, the cleanest option is often **no hook at all**:
- Move it outside the hook/module as a `const STATUS_OPTIONS = [...] as const`.
- Then you don’t need `useMemo`, and you still get a stable reference.

**When would `useCallback` be used here?**
- For something like `retry` or `updateStatus` *if* you were defining those functions in this file and passing them down, and wanted stable references. In our case those come from `useAdminOrders()` already.

If you want, I can simplify [src/hooks/useAdminOrdersPage.ts](src/hooks/useAdminOrdersPage.ts) by moving `statusOptions` to a module-level constant (removing that `useMemo`) while keeping `sortedOrders` memoized.
