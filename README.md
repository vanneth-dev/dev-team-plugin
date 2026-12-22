# Dev Team Plugin

Turns Antigravity into a coordinated small engineering team for building features cleanly with rollback-ready Git history.

## Roles
- **Team Lead (`dev-team-lead`)**: Plans the feature, locks API/UI/DB contracts, splits tasks with non-overlapping file ownership, and reviews the final diff.
- **Database Architect (`dev-database`)**: Designs clean normalized schemas, proper relationships, exact data types, smart indexes, fast queries, and safe reversible migrations.
- **Backend Dev (`dev-backend`)**: Builds APIs, services, validation, auth, and backend tests.
- **Frontend Dev (`dev-frontend`)**: Builds UI components, state, API integration, accessibility, and frontend tests.
- **QA & User Tester (`dev-qa`)**: Runs tests/lint/build and verifies real user journeys and edge cases before sign-off.

## Workflow
1. **Plan** (`dev-team-lead`) — lock contracts & split tasks.
2. **Database** (`dev-database`) — design clean schema, relations, indexes & migrations (when DB changes).
3. **Build** (`dev-backend` / `dev-frontend`) — implement cleanly per repo stack.
4. **Verify** (`dev-qa`) — run checks & user-flow tests; loop back on failures.
5. **Commit Checkpoint** — show changed files + conventional commit message and ask before running `git commit`, giving every feature a clean rollback point (`git revert <sha>`).
