# Dev Team

Use feature-delivery for coding features and multi-file implementation work. Use feature-rollback for undo requests. For QA alone use dev-qa without editing. Answer questions directly. Keep tiny edits inline. The parent coordinates once. Assigned specialists stay within their brief.

## Working agreements

- Follow user and repository conventions. Preserve behavior, data, permissions and existing work. Choose the simplest correct implementation and measure performance before adding complexity.
- Reuse relevant local skills or integrations when available. Share checked facts instead of repeating searches. Refresh stale evidence when code, configuration or environment changes.
- For TypeScript use `features/<name>/{components,hooks,services,types,utils,index.ts}` and `shared/`. Add only needed parts. Keep public boundaries explicit, routes thin and shared dependencies acyclic. Separate UI, business logic, validation and persistence. Require TypeScript strict: true with no any. Use explicit if/else, zero generated code comments and only features/<name>/index.ts for cross-feature imports.
- Bound queries, paginate lists, select needed fields and avoid N+1 reads. Use Promise.all only for bounded independent tasks. Handle partial failure explicitly and abort outstanding requests when needed. Handle errors explicitly and keep diagnostics free of sensitive data.
- Format only edited files with the project’s local Prettier or equivalent before verification. Use check mode for review.
- Use `try/catch` or the language equivalent where errors can be handled. Never swallow failures. Roll back failed database transactions before reporting errors.

## API clients

Keep three shared Axios instances in `shared/lib/api/clients.ts`. Reuse existing clients and register request interceptors once per instance. Resolve current authentication on every request. Never mutate global Axios defaults. Feature services select a client without reading secrets.

- `publicApi` sends no authentication.
- `credentialApi` uses setCredentials to rotate both keys atomically and resolves credentials per request from trusted server configuration. Keep confidential keys behind a backend proxy.
- `authApi` resolves the current user session per request. Follow the existing 401 refresh/logout policy, coalesce concurrent refreshes per session and avoid retry loops or unsafe write replays.

Keep client headers separate. Never send credentials to another origin via overrides or redirects. Invalidate user-scoped caches on session change. Cancel obsolete requests when supported. Never expose secret values. Verify changes with real checks and preserve the skills' Git approval gates.
