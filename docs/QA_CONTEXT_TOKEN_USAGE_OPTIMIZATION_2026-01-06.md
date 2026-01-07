# Q&A: Context Token Usage Optimization

## User question
now, let us brainstorm a little bit. how to optimize and reduce context token usage in this case? do you have any idea?

## Assistant answer (exact)
Yes — in your current setup, most “wasted” tokens come from **re-sending the same long context every turn** (system prompt + store listing block + Wikipedia excerpt + history). Here are practical ways to cut context tokens without breaking behavior.

**Big wins (lowest effort, biggest savings)**

- **Send less history**
  - You already send only the last 8 messages from the widget. You can cut to last 4–6, *especially* once you add a “memory” summary (below).
  - If the user asks a fresh question, you don’t need the whole back-and-forth.

- **Make the system prompt shorter**
  - Your system policy is fairly long. Tighten it to a few lines:
    - “Be helpful and conversational.”
    - “Don’t invent store-specific facts; use STORE_LISTING_CONTEXT.”
    - “Only use WIKIPEDIA_CONTEXT for wiki facts; cite Source if used.”
  - This alone saves tokens on every request.

- **Shorten the Wikipedia excerpt**
  - You currently take up to ~1200 chars. Drop to 400–700 chars, or only include the first paragraph + 1–2 key sentences.
  - A 1‑day cache helps with network calls, but not with token usage; shorter excerpts help every turn.

**Better grounding strategy (reduces repeated context)**

- **Only include store/Wikipedia context when it’s actually needed**
  - Right now you may include the context block even for generic questions (“hi”, “what can you do?”).
  - Add a quick classifier/heuristic:
    - If question is general chat → skip context block entirely.
    - If it’s about “this book” or mentions a title/author → include the relevant block.

- **Use “context keys” instead of full context every time**
  - Idea: store a cached context summary server-side by `clientKey` and bookId/title.
  - On each request, include only a short pointer like:
    - “Context summary id: ctx_123 (Dune)”
  - Then only re-send the full context if:
    - it’s the first time in this session, or
    - the user asks for details requiring it.
  - In stateless/serverless environments, this requires Redis/DB; in local dev, in-memory can work.

**Summarization (classic token saver)**

- **Conversation “memory summary”**
  - After every N turns (say every 4), create a short running summary:
    - “User is interested in sci-fi, comparing Dune vs Foundation, wants spoiler-free overview.”
  - Then send:
    - system prompt (short)
    - memory summary (very short)
    - last 2–4 messages
    - current message
  - This stabilizes token cost as chats grow.

- **Book context summary**
  - Instead of raw store listing lines + long Wikipedia excerpt, store a compressed summary:
    - Store: title/author/category + 1 line description + availability
    - Wiki: 2–4 bullet facts
  - Use the raw text only on “tell me more / citations / deep dive”.

**Reduce “reserved” budget waste**
- Your limiter reserves `estimatedInputTokens + maxOutputTokens` up front (good for abuse control), but it means higher `maxOutputTokens` reduces daily questions.
- For cost control:
  - Default `maxOutputTokens` to **200** (users can ask “more detail” to get another 200).
  - Keep the hard cap at 600.

**Advanced options (if you want to go further later)**
- **Store embeddings + retrieve only 2–5 relevant sentences** from Wikipedia/store description instead of dumping a block.
- **Use structured context** (short JSON fields) instead of verbose prose: fewer tokens, less ambiguity.
- **Cache model outputs** for repeated questions (“What is this book about?”) keyed by bookId + question template.

If you want, I can implement 2–3 quick optimizations right now (shorter system prompt + conditional context injection + reduced wiki excerpt length) and keep tests passing.
