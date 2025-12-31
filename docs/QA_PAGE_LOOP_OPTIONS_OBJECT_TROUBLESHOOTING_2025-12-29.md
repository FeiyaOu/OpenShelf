# Q&A: Render loop caused by unstable `options` deps (Account/Admin hooks)

## Q1: User question
why in this file, for sortedOrders and stausOptions, you use useMemo instead of useCallback?  or not using useMemo at all?

## A1: Assistant answer (exact)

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

## Q2: User question
after the refactor, the account page when I opened it, it flashes all the time, saying compilling. is it keeping re rendering all the time? why?

## A2: Assistant answer (exact)
Yes — it *was* effectively re-rendering / re-fetching in a loop.

**Why it happened**
- In the first refactor, `useAccountPage()` called `useAccountOrders(ordersEnabled, { onUnauthorized: () => router.push('/login') })`.
- That `{ ... }` options object is a **new object every render**.
- In `useAccountOrders`, the `useEffect` depended on `options`, so React treated it as “deps changed” on every render → effect ran again → `setIsLoading/setOrders` → render again → repeat.
- In dev mode this looks like constant flashing / “compiling” / repeated network activity.

**Fix applied**
- Updated [src/hooks/useAccountOrders.ts](src/hooks/useAccountOrders.ts) to accept a plain `onUnauthorized?: () => void` callback (no options object).
- Updated [src/hooks/useAccountPage.ts](src/hooks/useAccountPage.ts) to pass a stable `handleUnauthorized` created with `useCallback`.
- Re-ran tests: all passing.

If you reload `/account` now, it should fetch once (or twice in React Strict Mode dev), then stay stable—no constant flashing.

## Q3: User question
onUnauthorized?: () => void what did you use before? 

## A3: Assistant answer (exact)
Before the fix, I used an **options object** parameter.

Specifically, `useAccountOrders` used to look like this:

- Signature: `useAccountOrders(enabled, options?: { onUnauthorized?: () => void })`
- Called like: `useAccountOrders(ordersEnabled, { onUnauthorized: () => router.push('/login') })`

The problem is that `{ onUnauthorized: () => router.push('/login') }` is a **new object every render**, so when `useAccountOrders` had `useEffect(..., [enabled, options])`, React saw `options` change every time → effect ran again → state updates → re-render loop.

Now it’s:

- Signature: `useAccountOrders(enabled, onUnauthorized?: () => void)`
- Called like: `useAccountOrders(ordersEnabled, handleUnauthorized)` where `handleUnauthorized` is stabilized via `useCallback`.

So the “thing I used before” was `options?: { onUnauthorized?: () => void }` (an object), instead of a direct callback function.

## Q4: User question
export function useAdminOrders(options?: {
  onUnauthorized?: () => void
  onForbidden?: () => void
})
what does options mean? why when you do not use callback, there would be a loop?

## A4: Assistant answer (exact)
`options` here just means: “an optional configuration object” you can pass to the hook to customize behavior without adding lots of positional parameters.

In your `useAdminOrders`:

- `options?.onUnauthorized?.()` = “if caller provided an `onUnauthorized` function, call it”
- `options?.onForbidden?.()` = same idea

So it’s a way to let the hook *report* “you got 401/403” while letting the page decide what to do (redirect, show message, etc.).

---

## Why can an `options` object cause a loop?

Because of **reference identity** in React dependency arrays.

If you do this inside a component/controller hook:

```ts
useAdminOrders({
  onUnauthorized: () => router.replace('/login'),
  onForbidden: () => router.replace('/'),
})
```

That object literal `{ ... }` is **re-created on every render**.
So even if the contents “look the same”, React sees a *different reference* each time:

- render #1: optionsRef = A
- render #2: optionsRef = B
- render #3: optionsRef = C

If inside `useAdminOrders` you have:

```ts
useEffect(() => {
  // fetch + setState
}, [options])
```

then React thinks “dependency changed” every render → effect runs every render → `setState` → triggers render → dependency changed again → loop.

That’s exactly what happened on your account page earlier.

---

## Why didn’t `useAdminOrders` loop in our refactor?
In the refactor I wrote, `useAdminOrders`’s initial fetch effect is intentionally:

```ts
useEffect(() => { ... }, [])
```

So it *doesn’t depend on* `options`, which avoids that particular loop.

But there’s still a subtle best practice:
- If you ever put `options` into an effect dependency array, make sure the caller passes a **stable object** (via `useMemo`) or you accept **stable callbacks** as separate params (or memoize the callbacks with `useCallback`).

---

## The “no useCallback” part
It’s not that “not using `useCallback` always causes a loop”.

The loop happens when **both** are true:
1) you create a new object/function each render, and  
2) you put that object/function into a dependency array of an effect that triggers state updates.

`useCallback` (and `useMemo`) prevent that by keeping the same reference unless dependencies truly change.

## Short summary: issue + troubleshooting takeaways

**Issue**
- A client page appeared to “flash/compile” repeatedly because an effect re-ran on every render, repeatedly fetching and setting state.

**Root cause**
- Passing inline object literals/functions (like `{ onUnauthorized: () => ... }`) and then using them directly in `useEffect` dependency arrays (`[options]`) creates unstable deps.

**Troubleshooting keys**
- Look for repeated network calls (`/api/orders`) in the browser/network logs.
- Check hooks for `useEffect(..., [someObjectOrFn])` where `someObjectOrFn` is created inline by the caller.
- Confirm by adding temporary logging for when the effect runs (or by watching state toggles like `isLoading`).

**Takeaways**
- Prefer passing stable callbacks (via `useCallback`) or memoized option objects (via `useMemo`) when they are dependencies.
- For “config objects”, either memoize the object in the caller or accept individual params in the hook signature.
- Don’t include `options` in an effect deps array unless you *really* want the effect to re-run when that config changes.
