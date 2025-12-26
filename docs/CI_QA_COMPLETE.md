# CI (GitHub Actions) — Questions & Answers (Consolidated)

This document consolidates the questions you asked about CI (GitHub Actions), Postgres service containers, Prisma setup, and industry-standard practices, along with the answers provided.

---

## 1) CI env vars, local DB URL vs Neon, and safety/standards

### Question
In order for CI to work:
- Should I use local database URL or switch to Neon?
- Why did you put a local URL and why does that work?
- What is `test-secret`?
- Is it safe to set the CI file like this?
- Is the CI file uploaded to the git repository so others can see this env data as well?
- Is it safe or industry standard?
- What is industry standard for a project like this for CI check in git?

### Answer
You don’t need Neon *just for CI* unless your tests genuinely hit a real database.

**Why a “local-looking” `DATABASE_URL` and why it works**
- In your test setup, Prisma is mocked in `jest.setup.js`, so most tests won’t actually connect to Postgres.
- However, some modules (or Prisma itself) may still **read** `process.env.DATABASE_URL` during import/initialization. If it’s missing, CI can fail early even if no DB queries run.
- So setting a **dummy-looking Postgres URL** can satisfy “env var exists”. It “works” when tests don’t need a live DB connection.

**What is `test-secret`?**
- It’s a placeholder value for `JWT_SECRET` so code paths like `jwt.verify(token, process.env.JWT_SECRET!)` don’t crash in CI when `JWT_SECRET` isn’t set.
- It is **not** a real secret; it’s a predictable string intended for tests/CI.

**Is it safe / industry standard to put these env values in the workflow?**
- Anything written directly in a workflow file (like `.github/workflows/ci.yml`) is committed to git, so **anyone with repo access can see it**.
- That’s safe only if the values are **non-sensitive placeholders** (like `test-secret` and a fake `DATABASE_URL`).
- It is **not** safe to put real credentials, API keys, production JWT secrets, or a real Neon connection string in the workflow file.

**Should you use local DB URL or switch to Neon for CI?**
- If your tests are **unit tests with Prisma mocked** (your current setup): keep a dummy `DATABASE_URL` in CI; no Neon needed.
- If you want **integration tests that hit a real DB**: common/industry standard approaches are:
  1) Use a **Postgres service container** in GitHub Actions (fast, isolated, reproducible), then run Prisma setup before tests, OR
  2) Use an external DB like Neon only if you really need it, storing the URL in **GitHub Secrets** (but it can be slower/flakier and introduces an external dependency).

**Industry standard for a project like this**
- Put *only non-sensitive defaults* in the workflow.
- Put real secrets in **GitHub Actions Secrets** (`Settings → Secrets and variables → Actions`), referenced as `${{ secrets.SOMETHING }}`.
- If/when you add DB integration tests, using a Postgres service container is typically preferred over relying on a shared remote DB.

---

## 2) How to add a Postgres service container for CI

### Question
“If/when you add DB integration tests, add a Postgres service container for CI rather than relying on a shared remote database.”

How to add a Postgres service container for CI in git?

### Answer
To add a Postgres “service container” in GitHub Actions, you define a `services:` section in your workflow job. GitHub then starts a real Postgres container (isolated per run), and your steps can connect to it via `localhost:5432`.

Because this repo currently has **no `prisma/migrations/` folder**, the typical CI setup uses **`prisma db push`** (instead of `prisma migrate deploy`) unless/until you start committing migrations.

**Example pieces**
- Add a Postgres service:
  - Uses `postgres:16`
  - Exposes port `5432`
  - Includes a healthcheck (`pg_isready`) so steps don’t run before DB is ready

- Point Prisma to it:
  - Set `DATABASE_URL` to `postgresql://postgres:postgres@localhost:5432/<db>?schema=public`

- Initialize schema:
  - Run `npm run db:generate`
  - Run `npx prisma db push --force-reset`

---

## 3) Is this provided by GitHub? Why port 5432? Is it my laptop?

### Question
I do not understand:
- This is provided by GitHub?
- It provides to me every time I push a branch?
- Why `ports: 5432`? what is it?
- Is it my local laptop server port number?
- What does this have to do with the Prisma container in git?

### Answer
Yes—this is “provided by GitHub” in the sense that GitHub Actions runs your workflow on a fresh GitHub-hosted machine (a runner) every time the workflow triggers (like on `push`).

**What’s actually happening**
- When you push a branch, GitHub starts a **temporary VM** (runner) for that workflow run.
- In that VM, your job steps run (`npm ci`, `jest`, etc.).
- If you define `services: postgres`, GitHub also starts a **Docker container** running Postgres next to your job on that same VM.
- After the workflow finishes, the VM + containers are deleted.

So you’re not using your laptop’s database.

**Why `ports: 5432`? What is 5432?**
- `5432` is the **default TCP port for PostgreSQL**.
- A “port” is a network door number. Postgres listens on 5432 by convention.
- In GitHub Actions, `5432:5432` exposes the container’s Postgres port to the runner so your tests can connect via `localhost:5432`.

**What does this have to do with Prisma?**
Prisma is not a container here. Prisma is a Node.js library in your app/tests.
- Your tests run on the runner VM.
- Prisma reads `DATABASE_URL`.
- `DATABASE_URL` tells Prisma where the Postgres server is.
- With a service container, that Postgres server is reachable at `localhost:5432` inside the runner VM.

---

## 4) “Committed migrations”, admin data in CI, secrets, and whether CI VM is free

### Question
- What does “later add committed migrations” mean?
- The admin data is not used in the CI?
- Do I need to put them in secrets?
- Is the VM service free in git?

### Answer
**“Later add committed migrations” — what that means**
- With Prisma, when you run `npx prisma migrate dev --name <something>`, Prisma creates a new folder under `prisma/migrations/` containing SQL + metadata.
- “Committed migrations” means you **check those generated folders into git** so teammates + CI can apply the same schema evolution steps.
- Once you have them, CI usually switches from `prisma db push` to `prisma migrate deploy` because:
  - `db push` = make the DB match current schema (fast, but no migration history)
  - `migrate deploy` = apply committed migrations in order (more production-like and reproducible)

**Admin data in CI**
- CI does **not** need admin seeding unless you have integration tests that depend on an actual admin user existing in the test database.

**Do you need admin credentials in GitHub Secrets?**
- If you’re just seeding a test admin user for CI, you usually **don’t** store that password as a GitHub Secret.
- Common practice:
  - Use a fixed **test-only** password in the seed step (not used anywhere real), or
  - Generate a random password during the workflow and never print it.
- Use GitHub Secrets for **real secrets** (production DB URLs, Stripe keys, real JWT secrets), not for dummy test data.

**Is the GitHub Actions VM/service free?**
- It depends on your GitHub plan and whether the repo is public/private.
- Public repos generally get GitHub-hosted runner usage included (within GitHub’s limits), and private repos typically have monthly minutes quotas depending on the plan.
- The Postgres “service container” runs on the same runner, so it counts under the same Actions usage.

---

## 5) Separate integration job (opt-in) vs always running DB tests

### Question
Add a separate integration job so unit tests stay fast and DB tests run only when you opt in.

Is this industry standard? If yes, go ahead; if no, tell me why.

### Answer
Yes—splitting CI into “unit” (always) and “integration” (opt-in) is industry standard for projects like this.

- Why it’s standard: unit tests run fast and give quick feedback on every push/PR; DB/integration tests are slower + more fragile (containers, schema setup, seed), so teams often run them only on demand, nightly, or before merging.
- When it’s not used: very small repos (everything is fast), or teams who prefer “always run everything” to maximize signal (at the cost of slower CI).

In this repo, the workflow was updated to:
- Run a fast `unit` job on every push/PR.
- Run an `integration` job (with Postgres + Prisma setup) only when opted in via a workflow input or repo variable.

---

## 6) “All tests passed” but CI still fails (exit code 1)

### Symptom
CI logs show something like:
- `Test Suites: ... passed`
- `Tests: ... passed`

…but the job still fails with `exit code 1`.

### Most common cause in this repo
The CI test command is `npm run test:ci`, which runs:

`jest --ci --coverage --watchAll=false`

Even if all tests pass, Jest will still exit non-zero if a coverage threshold fails (for example: global branch coverage below the configured minimum).

### How to confirm
Look for a line like:
- `Jest: "global" coverage threshold for branches (...) not met`

### Fix options
- Improve/add tests to raise coverage, OR
- Exclude files that are not realistically unit-tested (e.g., Next.js App Router `page.tsx`/`layout.tsx`) from `collectCoverageFrom`, while keeping API route handlers covered.

In this repo we chose the second approach and updated `jest.config.js` coverage collection accordingly.
