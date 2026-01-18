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








