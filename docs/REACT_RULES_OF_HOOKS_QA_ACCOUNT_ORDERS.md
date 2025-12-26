# Q&A: Identifying a React rules-of-hooks issue

Date: December 25, 2025

## Question

"how do you identified this : a React rules-of-hooks issue
I saw all tests already passed before you fix this"

## Answer

I spotted it by reading the code structure, not from failing tests.

**What the rules-of-hooks issue was**

- In React, hooks like `useEffect`, `useState`, `useMemo`, etc. must be called **unconditionally**, in the **same order on every render**.
- In the version I initially edited, I accidentally placed a `useEffect(...)` *after* this early return:

```ts
if (!isAuthenticated) {
  return null
}
```

That means:

- When `isAuthenticated === false`, the component returns before calling that `useEffect`.
- When `isAuthenticated === true`, the component continues and *does* call the `useEffect`.

So the set of hooks being called differs between renders depending on state → that violates the rules-of-hooks.

**Why tests still passed**

- Your Jest tests didn’t hit the specific render sequence/state transition that would surface the error.
- Many of your tests mock auth as authenticated (or don’t render `/account` at all), so the “unauthenticated early return” path might never run.
- Even if you render it unauthenticated, the hook-order error often shows up when React detects a change in hook call order across renders (e.g., first render unauthenticated, later render authenticated), which tests may not simulate.

**How I identified it**

- While integrating the order history fetch, I noticed the hook was below an early return. That’s a common “red flag” pattern and would also be flagged by `eslint-plugin-react-hooks` if enabled.

**Why the fix matters**

- Without the fix, you can get runtime errors in dev/production in real usage (login state changing, hydration, redirects), even if unit tests pass.

If you want, I can also run `npm run lint` to show whether your current ESLint setup would catch similar hook ordering issues in the future.

---

## React “Rules of Hooks” (what they are + examples)

React Hooks (like `useState`, `useEffect`, `useMemo`, `useCallback`, `useRef`, and your custom hooks like `useAuth`) are implemented by React based on **call order**. Because of that, hooks must be called in a predictable way.

### The two core rules

1) **Only call hooks at the top level**

- Don’t call hooks inside conditions, loops, or nested functions.
- Call them at the top of your component (or inside a custom hook).

2) **Only call hooks from React functions**

- Call hooks from function components or custom hooks (functions whose names start with `use`).
- Don’t call hooks from regular functions, event handlers, or class components.

### Common “wrong” examples (and fixes)

#### 1) Calling a hook conditionally (wrong)

```tsx
function Example({ enabled }: { enabled: boolean }) {
  if (enabled) {
    // ❌ Wrong: hook is called only sometimes
    const [count, setCount] = useState(0)
    return <button onClick={() => setCount(count + 1)}>{count}</button>
  }

  return <div>Disabled</div>
}
```

Fix: always call the hook, then conditionally render.

```tsx
function Example({ enabled }: { enabled: boolean }) {
  // ✅ Right: hook is called every render
  const [count, setCount] = useState(0)

  if (!enabled) return <div>Disabled</div>
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}
```

#### 2) Calling a hook after an early return (wrong)

```tsx
function Account() {
  if (!loggedIn) return null
  // ❌ Wrong: this hook won’t run when logged out
  useEffect(() => {
    // ...
  }, [])
  return <div />
}
```

Fix: move the hook above the early return, and guard *inside* the effect.

```tsx
function Account() {
  useEffect(() => {
    if (!loggedIn) return
    // ...
  }, [loggedIn])

  if (!loggedIn) return null
  return <div />
}
```

#### 3) Calling a hook in a loop (wrong)

```tsx
function List({ ids }: { ids: string[] }) {
  return (
    <div>
      {ids.map((id) => {
        // ❌ Wrong: number of hook calls changes if ids changes
        const value = useMemo(() => id.toUpperCase(), [id])
        return <div key={id}>{value}</div>
      })}
    </div>
  )
}
```

Fix: compute outside the loop, or move logic into a child component.

```tsx
function Row({ id }: { id: string }) {
  // ✅ Right: hook is inside a component top level
  const value = useMemo(() => id.toUpperCase(), [id])
  return <div>{value}</div>
}

function List({ ids }: { ids: string[] }) {
  return <div>{ids.map((id) => <Row key={id} id={id} />)}</div>
}
```

#### 4) Calling a hook from a non-React function (wrong)

```ts
function formatUser() {
  // ❌ Wrong: not a component/custom hook
  const auth = useAuth()
  return auth.user?.email
}
```

Fix: call the hook inside a component (or inside a `use...` custom hook).

```tsx
function Header() {
  // ✅ Right
  const { user } = useAuth()
  return <div>{user?.email}</div>
}
```

### Practical tip

In most projects, enabling the React hooks ESLint rules helps catch this early:

- `react-hooks/rules-of-hooks`
- `react-hooks/exhaustive-deps`

Even if tests pass, these rules prevent “works in tests, breaks in real UI state transitions” bugs.
