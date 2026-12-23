# Dev Team

Plan a feature, assign database, backend and frontend work, then verify the result before offering a commit. The five roles are `dev-team-lead`, `dev-database`, `dev-backend`, `dev-frontend` and `dev-qa`. Tiny 1-line edits stay inline. Hosts without delegation can follow the skills in one session.

## Auto-activation on install

Once installed in Antigravity, [rules/AGENTS.md](rules/AGENTS.md) is loaded automatically in every session. You do not need to mention `dev-team` in every prompt: any coding feature, new module, or multi-file refactor automatically triggers `feature-delivery` and delegates to `dev-team-lead`, `dev-database`, `dev-backend`, `dev-frontend`, and `dev-qa`. Pure questions and tiny 1-line edits stay inline.

## Use

- “Use feature-delivery to add search with empty results and permission tests.”
- “Run QA on the current changes without editing.” Required checks without evidence block PASS.
- “Use feature-rollback to inspect the last search feature.” Review the target and risks before approving any revert.

Commit and rollback require explicit approval. Preserve unrelated work. A Git revert does not undo a migration, deployment or external write.

## Load the plugin

**Antigravity** — For an existing checkout at `~/.gemini/config/plugins/dev-team`, start a new session. For a fresh remote installation use `agy plugin install https://github.com/vanneth-dev/dev-team-plugin`. Select `agy --agent dev-team-lead` for read-only planning. Use the normal parent session for implementation and verification.

**Claude Code** — From the checkout run `claude --plugin-dir .`, then use `/dev-team:feature-delivery` or `/dev-team:feature-rollback`. For a persistent install after publication, run these commands in Claude Code.

```text
/plugin marketplace add vanneth-dev/dev-team-plugin
/plugin install dev-team@vanneth-dev
```

**Codex or Cursor** — Copy the two folders under `skills/` into the target project's `.agents/skills/` or your user `~/.agents/skills/`. Check for existing names before copying. This installs the workflows only. Invoke by name if automatic selection misses. To adopt the shared conventions, merge relevant sections of [the rules](rules/AGENTS.md) into the project's instructions.

## Personal stack

For a TypeScript feature, keep UI, hooks, services, types and utilities under its feature and export through index.ts. The delivery skill includes a [server-side Axios example](skills/feature-delivery/examples/shared/lib/api/clients.ts) tested with Axios 1.22.0. Reuse one set per trusted endpoint and session scope. Pass a live token reader. Rotate both server keys with `credentialApi.setCredentials`. Never forward user-supplied Axios options or serialize full errors. Public browser code should call a backend proxy for confidential operations.

## Formatting

Run `npm run format` to apply Prettier to code and JSON or `npm run format:check` to check without writing. For selected files use `npm exec --offline -- prettier --write tests/workflows.test.cjs`. The lint command includes the read-only format check.

## Verify locally

Run `agy plugin validate . --strict`, `claude plugin validate . --strict` and `claude plugin validate .claude-plugin/marketplace.json --strict`. These validate packaging. They do not execute agent tasks.

From a trusted source checkout with Node 26.15 or later run `npm ci --ignore-scripts`, `npm run lint`, `npm test` and `npm run build`. The build type-checks the fixture and packs a runtime archive without test files or node_modules. The tests use a DOM simulation, a loopback HTTP server with random credentials, and in-memory SQLite. No live keys or services are needed.

The parent runs `node skills/feature-delivery/scripts/validate.cjs tsconfig.json src/features/search/index.ts` with the actual config and changed paths. Pass all affected files together per project. The script resolves TypeScript from its installation or a trusted `NODE_PATH`. For untrusted projects run a trusted external copy of the skill and compiler in isolation. Local node_modules can override NODE_PATH. The validator checks whole files, including existing comments. Review non-TypeScript code separately.
