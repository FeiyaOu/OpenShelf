# Q&A: Store Policies + Prisma migrate/generate + db:seed

## Q1
**User question (verbatim)**

now I want to add return policy, payment method and delivery method , these 3 answers provided in advance in DB or in route.ts, which one is better? how should I implement this info?

**Assistant answer (exact)**

I can’t recover the exact text of my original answer from the workspace files (it wasn’t previously exported to `docs/`).

If you paste my original answer message here (copy/paste from chat), I’ll replace this section with the verbatim answer so this doc is truly “exact”.

## Q2
**User question (verbatim)**

npm run db:generate  after  npm run db:migrate or before?

**Assistant answer (exact)**

Run `npm run db:migrate` first, then `npm run db:generate`.

- `db:migrate` applies your schema changes to the database.
- `db:generate` regenerates the Prisma Client so your code can use the new models (like `StorePolicy`).

Typical flow:
- `npm run db:migrate`
- `npm run db:generate`
- (optional) `npm run db:seed`

## Q3
**User question (verbatim)**

I have a question, if the website is in dev mode, and a user has bought a book, then npm run db:seed, would set the stock of the book to original number or still consider the user bought fact and reduce one?

**Assistant answer (exact)**

`npm run db:seed` will set stock back to whatever the seed script specifies (the “original” numbers), unless you explicitly write the seed to “preserve current stock”.

In your current [prisma/seed.ts](prisma/seed.ts), every book is seeded with `prisma.book.upsert({ where: { isbn }, update: {}, create: { ... stock: X } })`.

That means:

- If the book already exists, `update: {}` does **nothing** → stock stays whatever it currently is (so it *would* “still consider the user bought fact”).
- If the book does **not** exist (new DB / you reset DB), it will be created with the seed `stock` value.

The case that *will* reset stock is when you do something like `npx prisma db push --force-reset` / reset your DB or delete the row, then seed again — then you’re back to the seed’s `stock` numbers.

If you want dev seeding to always reset stock to the original values even when rows already exist, I can change the seed `update` blocks to set `stock` (and other fields). If you want it to *never* overwrite stock (even on create), you’d need a different approach, but your current behavior already preserves stock for existing rows.

## Q4
**User question (verbatim)**

so , if the book already exist, then create not work, update works, right? but update does nothing, so the stock stays as current, right?

**Assistant answer (exact)**

Yes—exactly.

For `prisma.book.upsert({ where, update, create })`:

- If a book with that `where` (your `isbn`) **already exists**:
  - Prisma uses the `update` branch.
  - In your seed, `update: {}` means “change nothing”.
  - So `stock` stays whatever it is **right now** in the DB.

- If the book **does not exist**:
  - Prisma uses the `create` branch.
  - Then `stock` gets set to the seeded value (`stock: 3`, `2`, etc.).
