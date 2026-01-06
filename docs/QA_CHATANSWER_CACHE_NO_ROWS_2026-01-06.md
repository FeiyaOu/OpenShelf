# Q&A: ChatAnswerCache caching + missing rows

## User question
implement this end-to-end next (schema + route + tests) with a conservative scope: only cache the “this book about?” template when bookId is provided. also, Include a cacheHit boolean in response for debugging. please go ahead with the above plan you just provide. 

## Assistant answer (exact)
Implemented end-to-end cached model outputs for the single conservative template (“What is this book about?”) when `bookId` is provided.

**What changed**
- Added Prisma model `ChatAnswerCache` keyed by `bookId + template + model + policyVersion`, with `expiresAt` TTL and an index for cleanup: [prisma/schema.prisma](prisma/schema.prisma)
- Updated `/api/chat` to:
  - Detect the “book about” template only when `bookId` exists and the book is found
  - Check DB cache first and return `{ reply, cacheHit: true }` without calling OpenAI on a hit
  - Store/update the cached answer on a miss and return `{ cacheHit: false }`: [src/app/api/chat/route.ts](src/app/api/chat/route.ts)
- Extended Jest Prisma mock for `chatAnswerCache`: [jest.setup.js](jest.setup.js)
- Added a test proving repeat calls skip OpenAI and return `cacheHit: true`: [__tests__/api/chat.test.ts](__tests__/api/chat.test.ts)

**Validation**
- Ran `npm run db:generate`
- Ran `npm test -- chat.test` (all passing)

If you want this persisted in Postgres too, the next step is running `npm run db:migrate` to create/apply the migration for `ChatAnswerCache`.

## User question
why when I ask tell me about the book twice, but db table of chatAnswerCache has no data?

## Assistant answer (exact)
Because the cache only writes when **all** of these are true:

- `bookId` is provided **and** the book is found (`book` is not null)
- The user message matches the cached “BOOK_ABOUT” template (`isBookAboutTemplate(message)` returns true)
- The request reaches the “store answer” code path (i.e., it actually calls OpenAI and returns a reply)

In your case, you asked **“tell me about the book”**, but the template matcher originally only recognized phrases like **“What is this book about?” / “summary of this book”** — so `shouldUseAnswerCache` was false and nothing was saved to `ChatAnswerCache`.

I updated the matcher to include **“tell me about this/the book”** as the same cached template, so repeating that question will now populate `ChatAnswerCache`.

- Change is in [src/app/api/chat/route.ts](src/app/api/chat/route.ts#L149-L163)
- Tests still pass: `npm run test -- chat.test`

If you still see no rows after this:
- Make sure you’re asking on a book detail page (so `bookId` is being sent), and
- Confirm you’re looking at the same DB as your running app (`DATABASE_URL`).

## User question
can you generate a downloadable md file for the 3 questions above and include your entire exact answer to each of them

## Assistant answer (exact)
Created the export here: [docs/QA_CHATANSWER_CACHE_NO_ROWS_2026-01-06.md](docs/QA_CHATANSWER_CACHE_NO_ROWS_2026-01-06.md)
