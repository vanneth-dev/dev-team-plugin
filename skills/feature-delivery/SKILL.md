---
name: feature-delivery
description: Multi-agent feature delivery workflow using Team Lead, Backend Dev, Frontend Dev, and QA/User Tester, ending with an approval-gated atomic Git commit for easy rollback. Use whenever building a new feature or multi-layer task.
---

# Feature Delivery Workflow

Follow these 4 stages in order for any non-trivial feature or multi-layer task.

## Stage 1: Plan & Contract (`dev-team-lead`)
Invoke `dev-team-lead` with the user's goal and current repo context.
Wait for the lead to return:
- **Tasks**: smallest split by owner (`dev-database`, `dev-backend`, `dev-frontend`) with exact file paths (no overlapping files between parallel owners).
- **Contract**: DB tables/relations/indexes (if any), API routes, payload/response shapes, and UI states (loading, empty, error, success).
- **Acceptance criteria**: concrete user flows and checks `dev-qa` must verify.

If anything in the user request is ambiguous or risky, ask the user before starting Stage 2.

## Stage 2: Implementation (`dev-database`, `dev-backend`, `dev-frontend`)
- Give each specialist a clear, self-contained brief: goal, exact files they own, locked contract, repo conventions, and the narrowest check to run.
- **Database first**: If the feature changes DB schema, relations, indexes, migrations, or heavy queries, run `dev-database` first so models/migrations/indexes are locked before backend/frontend code builds on them.
- Run `dev-backend` and `dev-frontend` in parallel **only** when their file lists do not overlap and the API/data contract is locked. Otherwise run `dev-backend` first, then `dev-frontend`.
- Do not modify unrelated files or refactor outside feature scope.

## Stage 3: QA & User Testing (`dev-qa`)
Invoke `dev-qa` with:
- The acceptance criteria and user flows from Stage 1.
- The list of changed files and contracts from Stage 2.

`dev-qa` must:
1. Run the narrowest relevant tests, typecheck/lint, or build.
2. Review the diff against the contract (API <-> UI field match, validation, error handling, edge cases).
3. Walk through user testing scenarios (happy path, invalid input, empty state, unauthorized/error state).
4. Return **PASS** or **FAIL** with exact file/line bugs and failing commands.

If **FAIL**: send the exact bug list back to the responsible owner (`dev-backend` or `dev-frontend`), fix, and re-run `dev-qa` (max 2 fix loops before escalating blockers to the user).

## Stage 4: Review & Rollback-Ready Commit Checkpoint
Once `dev-qa` returns **PASS**:
1. Check `git status --short` and `git diff --stat` to confirm only feature files are modified and no secrets (`.env*`, keys, tokens) are present.
2. Draft a clean Conventional Commit message:
   - `feat(<scope>): <concise summary>` (or `fix(<scope>): ...`)
   - Short body listing key changes so `git log` is easy to read and roll back.
3. Present a short summary to the user:
   - `Changed`: files & roles completed
   - `Checked`: real test/build/QA results
   - `Commit ready`: files to stage + exact commit message
   - Ask: **"Commit this feature now for rollback history? (yes/no)"**
4. Only after the user says yes: stage the specific feature files (`git add <files>`) and run `git commit -m "..."`. Report the commit SHA and note that `git revert <sha>` cleanly rolls back this feature.
