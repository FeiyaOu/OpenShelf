# Q&A: Chat memory keying + plan

## User question
How do you separate log in user and not log in user in chatbot summary in DB? 
using anonsessionId and userId?

## Assistant answer (exact)
You separate them exactly the way you suggested: **authenticated chats key by `userId`**, anonymous chats key by **`anonSessionId` (from `chat_sid` cookie)**.

- **Logged-in user**
  - `verifyAuth(request)` returns a user → you use `where: { userId: authedUser.id }`
  - This gives “one memory per account” (because `userId` is `@unique` in the `ChatMemory` model).

- **Not logged-in user**
  - `verifyAuth(request)` returns null → you create/read `chat_sid` cookie → `where: { anonSessionId: sid }`
  - This gives “one memory per browser/session cookie” (because `anonSessionId` is also `@unique`).

- **Schema enforcement**
  - In [prisma/schema.prisma](prisma/schema.prisma) your `ChatMemory` has both fields nullable + unique:
    - `userId String? @unique`
    - `anonSessionId String? @unique`
  - In practice you keep them mutually exclusive by logic: a record is *either* user-keyed *or* anon-keyed (not both).

- **How your current code does it**
  - The decision is already implemented in [src/app/api/chat/route.ts](src/app/api/chat/route.ts): if `authedUser` exists it uses `userId`; otherwise it uses `anonSessionId`.

Optional improvement (if you want): when an anonymous user logs in, you can “merge” the anon memory into the user memory (transfer summary + turnCount, then delete anon record). That’s not required to separate them, but it’s a common next step for continuity.

## User question
how to do it? can you give me a plan?

## Assistant answer (exact)
**Plan**
- Follow the todo list steps in order: schema → cookie → key selection → upsert/summary cadence → (optional) merge on login → retention → tests.
- In your codebase, steps 2–4 are already mostly in place; the biggest “next” work is step 5 (merge anon → user on login) and step 6 (retention/cleanup).

If you want, I can implement step 5 (merge) next with a simple rule: “if user summary is empty, adopt anon summary; otherwise keep user summary and delete anon row.”
