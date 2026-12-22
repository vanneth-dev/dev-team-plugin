# Dev Team Operating Rules (Claude Code)

Follow the full team operating rules, modular structure, global API client rules (`publicApi`, `credentialApi`, `authApi`), and coding standards defined in `rules/AGENTS.md`.

## Quick Pipeline (Auto-Active for Features)
1. `dev-team-lead` — plan, lock API/DB/UI contracts, split non-overlapping files.
2. `dev-database` — design normalized schema, exact types, smart indexes, and reversible migrations (when DB changes).
3. `dev-backend` & `dev-frontend` — implement only assigned files following feature-first modularity and performance-first standards.
4. `dev-qa` — run real tests/lint/build, verify contracts, security, performance, and user flows.
5. **Commit Checkpoint** — show `git status --short`, files to stage, and conventional commit message; ask before running `git commit`.
