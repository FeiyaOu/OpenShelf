# Protecting the `master` branch (GitHub settings)

## Question
how to protect my master branch in git? what to set in settings?

## Answer
To protect `master` (or whatever your default branch is) on GitHub, use **Branch protection rules**.

**GitHub Settings to set**
- Repo → **Settings** → **Branches** → **Branch protection rules** → **Add rule**
- **Branch name pattern**: `master` (or `main` if you rename later)

Then enable these (common, practical defaults):

**Must-have**
- **Require a pull request before merging**
  - (Optional but recommended) **Require approvals**: 1 or 2
  - (Optional) **Dismiss stale approvals when new commits are pushed**
- **Require status checks to pass before merging**
  - Select your CI checks (for you it might be `jest` / “Tests” once CI is connected)
  - Enable **Require branches to be up to date before merging** (good for avoiding merge surprises)
- **Restrict who can push to matching branches** (if you’re collaborating)
  - Add only maintainers; otherwise nobody can push directly

**Strongly recommended**
- **Require conversation resolution before merging**
- **Require signed commits** (if you use GPG/SSH signing)
- **Require linear history** (forces squash/rebase merges, avoids merge commits)

**Optional extras**
- **Include administrators** (prevents admins from bypassing the rules)
- **Require deployments to succeed before merging** (only if you have a deployment check)
- **Lock branch** (rare; makes it read-only)

**Minimum “solo dev” setup**
- Require PR before merge + require status checks (even if it’s just one test workflow) + include admins.

If you tell me where you host (GitHub.com vs GitHub Enterprise) and whether you already have CI running on PRs, I can suggest the exact set of checks to select so merges are blocked only when it matters.
