# Q&A: Cookie Auth + refreshMe()

## User question
I have a question, currently, the auth uses cookies, right? so this implementation :also add refreshMe() that calls GET /api/auth/me and syncs local state (useful if you want to stop relying on localStorage long-term). keeps using cookies instead of local storage , right? 

## Assistant answer (exact)
Yes — it still uses cookies.

- In this app, the “real” session is the JWT stored in the httpOnly `token` cookie. `refreshMe()` calls `GET /api/auth/me` with `credentials: 'include'`, which means the browser sends that cookie automatically, and the server validates it.
- `refreshMe()` then updates React state (`setUser(...)`). In our current implementation it also mirrors that user into `localStorage` as a cache/fast-start optimization, but `localStorage` is not what authenticates you.
- Long-term, if you want to stop relying on `localStorage`, you can remove the “load from localStorage on mount” part and keep `refreshMe()` on mount; auth would remain cookie-based (and the UI would just show loading until `/api/auth/me` returns).
