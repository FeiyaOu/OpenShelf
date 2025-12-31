# Q&A: Why keep Contexts/hooks if using React Query?

## User question
can you take a look at these files in hooks folder and the context folder, and tell me why we need these while we use React QUery for remote state management? in this project, the statemanagement uses just React Query or a combination of context API and React Query?

## Assistant answer (exact)
Yes — your project is using a **combination** of Context API and React Query (and it also contains a legacy Context cart that’s currently not active).

**Why you still need Context even with React Query**
React Query is great for **remote/server state** (data fetched from `/api/...`) and cache management. It does *not* replace the need for **app-level state** like:
- “Who is the current user?”
- “Is the user authenticated / admin?”
- “How do I log in / log out?”
- “Is the auth system still bootstrapping?”

That’s why you still have an auth context: `src/context/AuthContext.tsx`.
- It stores `user` and derived flags like `isAuthenticated`, `isAdmin`.
- It exposes actions `login/register/logout` that update app state and also clear React Query cache on logout (`queryClient.clear()`), which is a good example of Context + React Query working together.

**What React Query is doing here**
React Query is set up globally via `src/providers/queryProvider.tsx` and used for server-backed resources like the cart:
- `src/hooks/useCart.tsx` (`useCartQuery`) uses `useQuery(['cart'])` and mutations to call `/api/cart`.
- It gates fetching with `enabled: isAuthenticated`, which comes from the Auth Context (`useAuth()`).

So the pattern is:
- Context = “auth/session status and actions”
- React Query = “server data cache + fetch/mutations”
- Hook = “thin wrapper that exposes cart operations + derived totals”

**What about CartContext?**
The file `src/context/CartContext.tsx` is a **localStorage-based cart** (pure client state).
But in your app layout, the provider is commented out:
- `src/app/layout.tsx` shows `CartProvider` import but the `<CartProvider>` block is commented.

That means:
- The active cart system (for authenticated users) is **React Query + `/api/cart`** via `useCartQuery`.
- `CartContext` is currently **legacy / unused** (or at least not globally provided).

**And useAuthModal?**
`src/hooks/useAuthModal.ts` is neither remote state nor “server cache” state. It’s purely **UI state** (“is modal open?”, “what action triggered it?”).
React Query is not intended for UI state like that, so a simple local hook is the right tool.

**Bottom line**
- Remote state (cart, books, orders): React Query.
- Global app/session state (user/auth): Context.
- UI-only state (modal open/close): local hook.
- Cart Context exists, but it’s currently not in use because it’s commented out in the layout.
