# Dev Team — Cross-Agent Plugin

Turns your AI coding agent into a coordinated small engineering team (**Team Lead, Database Architect, Backend Dev, Frontend Dev, QA & User Tester**) with performance-first clean architecture and rollback-ready Git commits.

Works with **Antigravity**, **Claude Code**, **Codex**, and **Cursor**.

---

## Roles
- **Team Lead (`dev-team-lead`)**: Plans features, locks API/DB/UI contracts, enforces feature-first modular boundaries, and splits non-overlapping tasks.
- **Database Architect (`dev-database`)**: Designs normalized schemas, proper relations, exact compact types, smart ESR indexes, concurrency-safe fast queries, and reversible migrations.
- **Backend Dev (`dev-backend`)**: Builds APIs, BFF proxies, services, validation, auth, and backend tests.
- **Frontend Dev (`dev-frontend`)**: Builds UI components, hooks, feature services (`publicApi`, `credentialApi`, `authApi`), React memoization/performance, and frontend tests.
- **QA & User Tester (`dev-qa`)**: Runs real tests/lint/build, audits security/contracts/performance, and verifies user flows before commit.

## Automatic Feature Workflow
1. **Plan** (`dev-team-lead`) — lock contracts & split files.
2. **Database** (`dev-database`) — schema, relations, indexes, migrations (when DB changes).
3. **Build** (`dev-backend` / `dev-frontend`) — implement cleanly per repo stack.
4. **Verify** (`dev-qa`) — run tests/lint/build & user-flow checks; loop back on fail.
5. **Commit Checkpoint** — shows changed files + conventional commit message and asks before running `git commit`, giving every feature a clean rollback point (`git revert <sha>`).

*(Tiny 1-file fixes skip subagents automatically to save tokens.)*

---

## Install

Replace `vanneth-dev/dev-team-plugin` with your GitHub repo URL.

### 1. Antigravity (Global)
```bash
agy plugin install https://github.com/vanneth-dev/dev-team-plugin
```
Or clone directly into your global plugins folder:
```bash
git clone https://github.com/vanneth-dev/dev-team-plugin ~/.gemini/config/plugins/dev-team
```

### 2. Claude Code
Inside Claude Code:
```text
/plugin marketplace add vanneth-dev/dev-team-plugin
/plugin install dev-team
```
Or manual global install:
```bash
git clone https://github.com/vanneth-dev/dev-team-plugin /tmp/dev-team-plugin
cp -R /tmp/dev-team-plugin/agents/* ~/.claude/agents/
cp -R /tmp/dev-team-plugin/skills/* ~/.claude/skills/
```

### 3. Codex / Cursor / Other Agents
**Global (all projects):**
```bash
git clone https://github.com/vanneth-dev/dev-team-plugin /tmp/dev-team-plugin
mkdir -p ~/.agents/skills ~/.agents/rules
cp -R /tmp/dev-team-plugin/skills/* ~/.agents/skills/
cp /tmp/dev-team-plugin/rules/AGENTS.md ~/.agents/rules/dev-team.md
```

**Single project only:**
```bash
mkdir -p .agents/skills .agents/rules
cp -R /tmp/dev-team-plugin/skills/* .agents/skills/
cp /tmp/dev-team-plugin/rules/AGENTS.md .agents/rules/dev-team.md
```

---

## Rollback a Feature
Ask your agent: *"Roll back the last feature"* (triggers `feature-rollback`), or run:
```bash
git log --oneline -n 10
git revert <commit-sha>
```
