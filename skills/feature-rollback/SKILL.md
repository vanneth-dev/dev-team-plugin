---
name: feature-rollback
description: Safely inspect feature commit history and roll back a completed feature or task without losing work. Use when the user asks to undo, revert, or roll back a feature or commit.
---

# Feature Rollback Runbook

## 1. Inspect History & Working Tree
Run:
```bash
git status --short && git log --oneline -n 15
```
Show the user the recent commits and identify the target commit SHA(s) for the feature they want to roll back.

## 2. Choose the Safe Rollback Method
- **Recommended (safe, preserves history):** `git revert --no-edit <sha>`
  - Works safely even if commits were already pushed.
  - Can itself be undone later.
- **Hard/Mixed Reset (destructive):** Only if the user explicitly asks to erase local unpushed commits. Always warn and ask for explicit confirmation first.

## 3. Confirm Before Running
Show the exact commit SHA, commit message, and affected files (`git show --stat <sha>`), and ask the user to confirm before running `git revert` or `git reset`.

## 4. Verify After Rollback
After executing the approved rollback:
- Run the narrowest relevant test or build check to confirm the codebase is healthy.
- Report the new `git log --oneline -n 3` and check results.
