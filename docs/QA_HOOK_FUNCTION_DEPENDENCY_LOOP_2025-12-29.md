# Q&A: Hook function dependency loop

## User question
so if one component uses one hook, this hook calls another hook, and this another hook has a useEffect with a funciton dependancy. if the function is not wrapped in useCallback, then when the component is mounted, the first hook will be called and the function created, then the second hook will be called, and as the created function is a dependancy, useEffect will take effect and lead to changes to some states used in the component and then lead to a re render of the page, then the loop occurs, is this the case in our project? 

## Assistant answer (exact)
Yes — your mental model is basically correct, with one important clarification: you only get an *infinite* loop if the `useEffect` re-runs on every render *and* the effect causes state updates (or navigation) that trigger another render.

Here’s the precise rule:

- React compares dependencies by identity (`Object.is`).
- A function defined inline (not wrapped in `useCallback`) is a *new function object* every render.
- If that function is in a dependency array, React sees “dependency changed” → re-runs the effect after every render.
- If the effect sets state (`setIsLoading`, `setOrders`, `setError`) it triggers a re-render.
- Re-render creates a new function again → effect runs again → state updates again → loop.

**Is this the case in our project?**
Yes, it was *exactly* the risk pattern in the account orders flow, because `useAccountOrders` has this effect:

- The `useEffect` in [src/hooks/useAccountOrders.ts](src/hooks/useAccountOrders.ts) depends on `[enabled, onUnauthorized]`.
- When `enabled` is `true`, that effect:
  - calls `setIsLoading(true)`, `setError(null)`, and later `setOrders(...)` / `setIsLoading(false)`
  - those state updates cause re-renders.

So if `onUnauthorized` were unstable (new identity each render), then **every re-render would re-trigger the effect**, which would re-fetch and re-set state, causing more re-renders, etc.

**Why it’s not looping now**
In [src/hooks/useAccountPage.ts](src/hooks/useAccountPage.ts), you stabilized it:

- `handleUnauthorized` is wrapped in `useCallback`, so its identity stays the same across renders (unless `router` changed).
- That means `onUnauthorized` is not “changing” every render, so `useEffect` only runs when it should (initial mount when `enabled` becomes true, or when auth state flips).

**One extra nuance**
Even if `onUnauthorized` is unstable, you don’t always see a loop if:
- `enabled` stays `false` (effect returns early), or
- the effect doesn’t set state (not true here), or
- navigation happens immediately and unmounts the component.

But given our effect *does* set state and fetch, the loop/flashing symptom is very plausible when `onUnauthorized` isn’t stable—so your reasoning matches the real bug class we were guarding against.

If you want, I can show you the “bad version” pattern (what it looked like when `onUnauthorized` was passed as an inline function/object) and exactly why it changes identity each render.
