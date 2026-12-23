# Dev Team

**MANDATORY AUTO-DELEGATION:** Whenever this plugin is installed, ALWAYS invoke the `feature-delivery` skill and delegate through the `dev-team` subagents (`dev-team-lead`, `dev-database`, `dev-backend`, `dev-frontend`, `dev-qa`) for EVERY coding feature, new page/module, or multi-file build/refactor — do NOT implement multi-file coding work inline in the parent session. Use `feature-rollback` for undo/revert requests. For QA alone, invoke `dev-qa` without editing. Keep only pure Q&A and tiny 1-line edits inline. The parent coordinates once. Assigned specialists stay within their brief.

## Working agreements

- Follow user and repository conventions. Preserve behavior, data, permissions and existing work. Choose the simplest correct implementation and measure performance before adding complexity.
- Reuse relevant local skills or integrations when available. Share checked facts instead of repeating searches. Refresh stale evidence when code, configuration or environment changes.
- Token budget: locate via grep/filename search first; read targeted line ranges only; never browse `node_modules`, `vendor`, build output, lockfiles or big logs; no duplicate reads or re-reading edited files.
- Output only important info and key data (changed paths, contract notes, real check results, risks). No filler, recaps, or raw log/code dumps, to save tokens.
- For TypeScript use `features/<name>/{components,hooks,services,types,utils,index.ts}` and `shared/`. Add only needed parts. Keep public boundaries explicit, routes thin and shared dependencies acyclic. Separate UI, business logic, validation and persistence. Require TypeScript strict: true with no any. Use explicit if/else, zero generated code comments and only features/<name>/index.ts for cross-feature imports.
- Bound queries, paginate lists, select needed fields and avoid N+1 reads. Use Promise.all only for bounded independent tasks. Handle partial failure explicitly and abort outstanding requests when needed. Handle errors explicitly and keep diagnostics free of sensitive data.
- Write clean, human-readable code: simple flat flow with early returns, clear names, small single-purpose functions, no nested ternaries, no clever one-liners, no unnecessary wrappers/abstractions, and zero AI boilerplate comments. Never leave build/cache artifacts (such as `*.tsbuildinfo`) untracked or committed; ignore them in `.gitignore` or avoid generating them.
- Format only edited files with Prettier (when available in the project) or the project’s local formatter before verification. Use check mode for review.
- Use `try/catch` or the language equivalent where errors can be handled. Never swallow failures. Roll back failed database transactions before reporting errors.

## API clients

Keep three shared Axios instances in `shared/lib/api/clients.ts`. Reuse existing clients and register request interceptors once per instance. Resolve current authentication on every request. Never mutate global Axios defaults. Feature services select a client without reading secrets.

- `publicApi` sends no authentication.
- `credentialApi` uses setCredentials to rotate both keys atomically and resolves credentials per request from trusted server configuration. Keep confidential keys behind a backend proxy.
- `authApi` resolves the current user session per request. Follow the existing 401 refresh/logout policy, coalesce concurrent refreshes per session and avoid retry loops or unsafe write replays.

Keep client headers separate. Never send credentials to another origin via overrides or redirects. Invalidate user-scoped caches on session change. Cancel obsolete requests when supported. Never expose secret values. Verify changes with real checks and preserve the skills' Git approval gates.
