# Git Commit Recovery Guide

## Problem: Committed Changes to Wrong Branch

**Scenario:** You accidentally committed changes to the `master` branch when they should have been committed to a feature branch.

**Goal:** Move commits from `master` to a new feature branch while keeping `master` clean.

---

## Table of Contents

1. [Understanding Git Reset Types](#understanding-git-reset-types)
2. [Solution 1: Standard Approach (Recommended)](#solution-1-standard-approach-recommended)
3. [Solution 2: No Force Push (Conservative)](#solution-2-no-force-push-conservative)
4. [Solution 3: Recovery Methods](#solution-3-recovery-methods)
5. [Branch Renaming Reference](#branch-renaming-reference)
6. [Safety Best Practices](#safety-best-practices)
7. [Troubleshooting](#troubleshooting)

---

## Understanding Git Reset Types

### `git reset --hard`
- **Effect:** Moves branch pointer back, removes changes from working directory
- **Changes location:** Still exist in Git's object database
- **Recovery:** Use `git reflog` to find commit hash

### `git reset --soft`
- **Effect:** Moves branch pointer back, keeps changes staged
- **Changes location:** Appear as staged files ready to commit
- **Recovery:** Changes immediately visible in staging area

### `git reset --mixed` (default)
- **Effect:** Moves branch pointer back, keeps changes unstaged
- **Changes location:** Appear as modified files in working directory
- **Recovery:** Changes immediately visible as unstaged modifications

---

## Solution 1: Standard Approach (Recommended)

### Prerequisites
```bash
# Check current state
git status
git log --oneline -5

# Ensure you're on master branch
git checkout master
```

### Step-by-Step Process

#### 1. Create Feature Branch (Preserves Commits)
```bash
# Create feature branch from current master state
git checkout -b feature/your-feature-name

# Verify commits are in feature branch
git log --oneline -5
```

#### 2. Switch Back to Master
```bash
git checkout master
```

#### 3. Reset Master to Previous State
```bash
# Option A: Reset by number of commits
git reset --hard HEAD~3  # if you made 3 commits

# Option B: Reset to specific commit hash
git log --oneline -10     # find the commit before your changes
git reset --hard <commit-hash-before-changes>
```

#### 4. Push Feature Branch
```bash
# Push new feature branch to remote
git push origin feature/your-feature-name
```

#### 5. Update Remote Master
```bash
# Force push updated master (use with caution)
git push origin master --force-with-lease
```

#### 6. Verify Results
```bash
# Check master is clean
git checkout master
git log --oneline -5

# Check feature branch has your commits
git checkout feature/your-feature-name
git log --oneline -5
```

### Expected Outcome
```
Before:
master: A---B---C---D (your commits)

After:
master: A---B (clean)
feature/your-feature-name: A---B---C---D (your commits)
```

---

## Solution 2: No Force Push (Conservative)

Use this approach if others are working on the master branch.

### Step-by-Step Process

#### 1. Create Feature Branch
```bash
git checkout -b feature/your-feature-name
git push origin feature/your-feature-name
```

#### 2. Revert Commits on Master
```bash
git checkout master

# Create revert commits for each of your commits (newest first)
git revert <commit-hash-3>
git revert <commit-hash-2>  
git revert <commit-hash-1>

# Push master with revert commits
git push origin master
```

#### 3. Verify Results
```bash
# Master will have revert commits (history preserved)
git log --oneline -10

# Feature branch has original commits
git checkout feature/your-feature-name
git log --oneline -5
```

---

## Solution 3: Recovery Methods

### If You Already Did Hard Reset

#### Method 1: Using Reflog (Most Reliable)
```bash
# Find your "lost" commits
git reflog

# Look for entries like:
# abc1234 HEAD@{1}: commit: Add authentication modal
# def5678 HEAD@{2}: commit: Update user interface

# Create branch from the commit
git checkout abc1234
git checkout -b recovered-feature

# Or directly create branch from reflog reference
git checkout -b recovered-feature HEAD@{1}
```

#### Method 2: Search All Commits
```bash
# Find orphaned commits
git log --all --oneline | grep "your commit message"

# Create branch from found commit
git checkout -b recovered-feature <commit-hash>
```

#### Method 3: Interactive Recovery
```bash
# Show reflog with more details
git reflog --pretty=fuller

# Show specific commit content
git show <commit-hash>

# If you find the right commit, recover it
git cherry-pick <commit-hash>
```

---

## Branch Renaming Reference

### Rename Current Branch
```bash
git branch -m new-branch-name
```

### Rename Different Branch
```bash
git branch -m old-branch-name new-branch-name
```

### Rename with Remote Update
```bash
# 1. Rename local branch
git branch -m old-name new-name

# 2. Delete old remote branch  
git push origin --delete old-name

# 3. Push new branch and set upstream
git push origin -u new-name
```

---

## Safety Best Practices

### Before Making Changes

#### 1. Always Create Backup Branch
```bash
# Create backup before any destructive operation
git checkout -b backup-$(date +%Y%m%d-%H%M%S)
git checkout master
```

#### 2. Check Repository State
```bash
# Ensure working directory is clean
git status

# Review recent commits
git log --oneline -10

# Check all branches
git branch -a
```

#### 3. Verify Remote State
```bash
# Check if you've pushed to remote
git log origin/master..master  # shows unpushed commits

# Check remote branches
git ls-remote origin
```

### During Recovery

#### 1. Document Commit Hashes
```bash
# Before reset, note important commits
git log --oneline -5 > commit-backup.txt
```

#### 2. Use Safe Reset Options
```bash
# Use --soft for safer reset
git reset --soft HEAD~3

# Convert to hard reset if needed
git reset --hard
```

#### 3. Verify Each Step
```bash
# After each operation, verify state
git status
git log --oneline -5
git branch -v
```

---

## Troubleshooting

### Issue: "Can't find my commits after hard reset"

**Solution:**
```bash
# Use reflog to find commits
git reflog | head -20

# Look for commit messages or HEAD references
git show HEAD@{2}

# Create recovery branch
git checkout -b recovery HEAD@{2}
```

### Issue: "Force push rejected"

**Solutions:**
```bash
# Option 1: Use force-with-lease (safer)
git push origin master --force-with-lease

# Option 2: Check for conflicts first
git fetch origin
git log origin/master..master

# Option 3: Use revert approach instead of reset
git revert <commit-range>
```

### Issue: "Lost work after reset"

**Recovery Steps:**
```bash
# 1. Don't panic! Commits exist for ~30 days
git reflog --all

# 2. Find your work
git log --all --grep="your commit message"

# 3. Recover to new branch
git checkout -b emergency-recovery <commit-hash>

# 4. Verify recovery
git log --oneline -10
```

### Issue: "Accidentally reset too far back"

**Solution:**
```bash
# Find the correct state in reflog
git reflog

# Reset forward to correct commit
git reset --hard HEAD@{n}  # where n is the correct state

# Or reset to specific commit
git reset --hard <correct-commit-hash>
```

---

## Quick Reference Commands

### Essential Recovery Commands
```bash
# Find lost commits
git reflog
git log --all --oneline | head -20

# Create branch from commit
git checkout -b branch-name <commit-hash>

# Show commit details  
git show <commit-hash>

# Cherry-pick specific commit
git cherry-pick <commit-hash>
```

### Safety Commands
```bash
# Create backup branch
git checkout -b backup-branch

# Check unpushed commits
git log origin/master..master

# Verify working tree
git status
git diff HEAD
```

### Reset Commands Summary
```bash
# Soft reset (keep changes staged)
git reset --soft HEAD~n

# Mixed reset (keep changes unstaged) 
git reset HEAD~n

# Hard reset (remove changes)
git reset --hard HEAD~n
```

---

## Example Workflow

### Complete Example: Moving 3 Commits from Master to Feature

```bash
# 1. Initial state check
git branch
git log --oneline -5

# 2. Create feature branch (preserves commits)
git checkout -b feature/authentication-system

# 3. Verify commits are in feature branch
git log --oneline -5

# 4. Switch back to master  
git checkout master

# 5. Reset master (remove last 3 commits)
git reset --hard HEAD~3

# 6. Verify master is clean
git log --oneline -5

# 7. Push feature branch
git checkout feature/authentication-system
git push origin feature/authentication-system

# 8. Update remote master (if safe to do so)
git checkout master
git push origin master --force-with-lease

# 9. Final verification
echo "Master branch:"
git log --oneline -5

echo "Feature branch:"  
git checkout feature/authentication-system
git log --oneline -5
```

---

## Remember

- **Commits are rarely truly lost** - they exist in Git's object database
- **Always create a backup branch** before destructive operations
- **Use `git reflog`** as your primary recovery tool
- **Force pushes are dangerous** - use `--force-with-lease` and coordinate with team
- **When in doubt, create a branch** - branches are cheap in Git

This guide should help you confidently handle commit recovery scenarios in your development workflow!