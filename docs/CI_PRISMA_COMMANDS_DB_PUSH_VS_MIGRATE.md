# CI + Prisma commands: `db:generate`, `db push --force-reset`, `seed:admin` (and `db push` vs `migrate`)

## Question
I do not understand these Prisma/CI commands:

- `npm run db:generate`
- `npx prisma db push --force-reset`
- `npm run seed:admin`

What do they mean?

Also:
- What does “migrate” of a Prisma/DB mean?
- What does “integration of DB” mean?

## Answer

### What `npm run db:generate` means
- This runs `prisma generate`.
- Prisma looks at your schema file `prisma/schema.prisma` and generates the **Prisma Client** code (the TypeScript/JS library your app imports as `prisma`).
- Why CI runs it: your code/tests may import Prisma Client; generating ensures it exists and matches the schema.

### What `npx prisma db push --force-reset` means
- `prisma db push` = “make the database schema match what’s in `schema.prisma`”.
  - It **pushes** the current schema definition to the DB (creates/updates tables, columns, relations).
  - It does **not** create a migration history.
- `--force-reset` = “drop all tables/data and recreate from scratch.”
  - In CI, this is useful because each run should start from a clean database state.

So in CI, this step basically says: “start with an empty Postgres, then create all tables exactly as the current schema says”.

### What `npm run seed:admin` means
- In your `package.json`, `seed:admin` runs `scripts/seed-admin.ts` via `tsx`.
- That script:
  - connects to the DB using `DATABASE_URL`
  - checks if a user exists with `ADMIN_EMAIL`
  - if not, hashes `ADMIN_PASSWORD` and creates an `ADMIN` user
- In CI we only run it when you opt-in, because not all tests need an admin user.

---

## What does “migration” mean in Prisma/DB?
A **database migration** is a saved, versioned set of steps that changes your database schema over time.

Example: you add a `role` column to `User`.
- Migration would include SQL like “ALTER TABLE user ADD COLUMN role …”.
- Migrations let you:
  - reproduce the schema reliably across environments
  - apply changes in a controlled, ordered way
  - review schema changes as code

In Prisma terms:
- `prisma migrate dev` (local dev): creates a new folder under `prisma/migrations/` and applies it to your dev DB.
- `prisma migrate deploy` (CI/prod): applies **already committed** migrations to the target DB.

Right now you don’t have `prisma/migrations/` committed, so CI uses `db push` instead.

---

## What does “DB integration tests” mean?
**Integration tests** are tests that verify multiple parts working together “for real”, not mocked.

For DB integration tests, that usually means:
- your API route handler (or service code) runs
- Prisma runs real queries
- Postgres actually stores rows
- you assert results based on real DB behavior (constraints, relations, transactions, etc.)

This is different from unit tests where Prisma is mocked (like your current Jest setup), which is faster but doesn’t catch schema/query/DB-level issues.

---

## Quick rule of thumb (Prisma)
- Use `db push` when you want a fast way to sync schema (common for early-stage CI/dev, prototypes, or test DB resets).
- Use migrations (`migrate dev` + commit `prisma/migrations/` + `migrate deploy` in CI) when you want repeatable, reviewable schema evolution (common for teams and production).
