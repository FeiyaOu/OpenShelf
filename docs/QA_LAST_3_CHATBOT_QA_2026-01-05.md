# Q&A: Last 3 Chatbot Questions

## Q1) User question
can you tell me how your code prevent token abuse? for not login users and login users, are the strateties the same?

## A1) Assistant answer (exact)
Yes — the goal is the same (stop people from spamming you and running up tokens), but the **identity key** and **budget size** differ between logged-in vs anonymous users.

**What prevents token abuse in the current code**
- API route: [src/app/api/chat/route.ts](src/app/api/chat/route.ts)
- Limit logic: [src/lib/chat/limits.ts](src/lib/chat/limits.ts), client key: [src/lib/chat/client.ts](src/lib/chat/client.ts)

It defends in 3 ways:

1) **Per-request hard caps**
- Input is bounded:
  - `message` max 4000 chars
  - `history` max 20 messages (and the widget only sends last 8)
  - `maxOutputTokens` capped to 600
- So a single request can’t become “infinite tokens.”

2) **Rate limiting (spam control)**
- It enforces `maxRequestsPerMinute = 20` **per clientKey**.
- If someone floods requests, they get `429 Too many requests`.

3) **Daily token budget (cost control)**
- For each request, it estimates tokens as:
  - `estimatedInputTokens` (from message + history)
  - plus a reserved output budget (`safeMaxOutputTokens`)
- Then it checks a daily limit:
  - **Logged-in** users: `8000` estimated tokens/day
  - **Anonymous** users: `3000` estimated tokens/day
- If exceeded, it returns `429 Chat limit reached for today`.

**Are strategies the same for logged-in and not logged-in users?**
Same mechanics, different identity + budget:

- **Logged-in users**
  - Key: `user:<userId>` (stable and fair)
  - Budget: higher (`8000/day`)
- **Anonymous users**
  - Key: `anon:<hash(ip|user-agent)>` derived from `x-forwarded-for`/`x-real-ip` + user-agent
  - Budget: lower (`3000/day`)
  - This is less “perfect” (shared IPs can collide), but it’s the standard MVP approach without requiring login.

**Important MVP limitation**
These limits are stored **in-memory** (Maps). On serverless deployments, a cold start or multiple instances can reset/fragment tracking. It still blocks basic abuse, but for production-grade enforcement you’d typically persist usage in Redis or Postgres.

If you want, I can adjust the numbers (budgets/rate) or switch anonymous tracking to use a session cookie (more stable than IP+UA).

---

## Q2) User question
can you generate a downloadable md file for the questions related to this chatbot, start from our brainstorm questions until the last one. include all your entire exact answer to each of the questions. 

## A2) Assistant answer (exact)
[docs/QA_CHATBOT_THREAD_2026-01-04.md](docs/QA_CHATBOT_THREAD_2026-01-04.md)

---

## Q3) User question
can you generate a downloadable md file to include the last 3 questions and your entire exact answer to them? 

## A3) Assistant answer (exact)
[docs/QA_LAST_3_CHATBOT_QA_2026-01-05.md](docs/QA_LAST_3_CHATBOT_QA_2026-01-05.md)
