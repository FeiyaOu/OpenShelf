# Q&A: Account page flashing loop + `onUnauthorized` change

## Q1: User question
after the refactor, the account page when I opened it, it flashes all the time, saying compilling. is it keeping re rendering all the time? why?

## A1: Assistant answer (exact)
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

## Q2: User question
onUnauthorized?: () => void what did you use before? 

## A2: Assistant answer (exact)
Before the fix, I used an **options object** parameter.

Specifically, `useAccountOrders` used to look like this:

- Signature: `useAccountOrders(enabled, options?: { onUnauthorized?: () => void })`
- Called like: `useAccountOrders(ordersEnabled, { onUnauthorized: () => router.push('/login') })`

The problem is that `{ onUnauthorized: () => router.push('/login') }` is a **new object every render**, so when `useAccountOrders` had `useEffect(..., [enabled, options])`, React saw `options` change every time → effect ran again → state updates → re-render loop.

Now it’s:

- Signature: `useAccountOrders(enabled, onUnauthorized?: () => void)`
- Called like: `useAccountOrders(ordersEnabled, handleUnauthorized)` where `handleUnauthorized` is stabilized via `useCallback`.

So the “thing I used before” was `options?: { onUnauthorized?: () => void }` (an object), instead of a direct callback function.
