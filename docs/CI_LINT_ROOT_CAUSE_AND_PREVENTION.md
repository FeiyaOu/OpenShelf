# CI lint failure — root cause and prevention

## What happened (symptom)
GitHub Actions failed with an error like:

```
Invalid project directory provided, no such directory: /home/runner/work/bookStore/bookStore/lint
```

That message means the Next.js CLI believed the **project directory** was `lint` (i.e., it was trying to run Next against a folder named `lint`).

---

## How the root cause was found

### 1) We verified what CI was running
- The workflow lint step was executing `npm run lint`.
- In `package.json`, the script was:

```json
"lint": "next lint"
```

So the runner was effectively executing: `next lint`.

### 2) We reproduced locally
Running `npm run lint` locally produced the same style of error:

```
Invalid project directory provided, no such directory: .../lint
```

This was important: it proved the issue wasn’t “GitHub-only” or “path-only” — it was the command/tooling.

### 3) We checked the Next.js CLI help output
We ran:

- `npx next --help`

The help output listed commands like `dev`, `build`, and `start`, but **did not list `lint`**.

That’s the key insight:
- In this project (Next.js v16.0.1), **`next lint` is not a supported CLI command**.
- When you run `next lint`, the CLI interprets `lint` as a positional argument (a directory), not a subcommand.
- That’s why the error path ends with `/lint`.

### 4) We confirmed the ESLint situation
Running ESLint directly (`npx eslint .`) failed because you’re using ESLint v9, which expects a flat config file:

- ESLint v9 looks for `eslint.config.js` (or `.mjs/.cjs`).
- A legacy `.eslintrc.json` alone is not enough by default.

So the correct fix wasn’t “tweak CI”; it was “use the right lint command + the right ESLint config format for this dependency set”.

---

## The fix applied in this repo

### A) Add ESLint v9 flat config
Created:
- `eslint.config.js`

With content (Next’s recommended config in flat-config form):

```js
const nextCoreWebVitals = require('eslint-config-next/core-web-vitals')

module.exports = [...nextCoreWebVitals]
```

### B) Use ESLint as the lint command
Updated `package.json`:

```json
"lint": "eslint ."
```

### C) CI runs `npm run lint`
Updated `.github/workflows/ci.yml` to keep using the script:

```yaml
- name: Lint
  run: npm run lint
```

Result: CI no longer tries to lint a non-existent `lint/` directory.

---

## How to avoid this in future projects (checklist)

### 1) Align Next.js + lint strategy early
- If your Next version supports `next lint`, you can use it.
- If your Next CLI does **not** include `lint` (like this project’s Next.js v16), use `eslint` directly.

Practical rule:
- **Always run `npx next --help` once** in a new project and confirm whether `lint` is a real command.

### 2) Use the right ESLint config format for your ESLint major version
- ESLint v9 defaults to **flat config**.
- Create `eslint.config.js` at the repo root.

Minimum industry-standard setup for Next + ESLint v9:
- `eslint.config.js` using `eslint-config-next/core-web-vitals`
- `package.json` script: `"lint": "eslint ."`

### 3) Prefer lint scripts that don’t depend on “magic” defaults
Good:
- `"lint": "eslint ."`

Avoid for this toolchain:
- `"lint": "next lint"` (if Next CLI doesn’t support it)

### 4) Keep CI calling scripts, not raw commands
Industry standard is:
- Put the real commands in `package.json` scripts.
- In CI, run `npm run lint` and `npm run test:ci`.

This avoids CI drift and keeps behavior consistent locally vs CI.

### 5) Optional: control strictness (warnings vs errors)
Common patterns:
- Fail on errors only (default ESLint behavior).
- Fail on warnings too:
  - `eslint . --max-warnings=0`

You can keep the script flexible:
- `"lint": "eslint ."`
- `"lint:strict": "eslint . --max-warnings=0"`

---

## Quick verification commands (new project)
Run these once after setup:
- `npx next --help` (confirm command list)
- `npm run lint` (confirm config works)
- `npm run test:ci` (confirm CI-style tests run)
