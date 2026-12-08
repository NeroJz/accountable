# Commands and testing

## Commands

Root `package.json`, with `frontend/` as a workspace:

- `npm run dev`: `uv sync`, then backend (Uvicorn with reload) and frontend (Vite) together through concurrently.
- `npm run seed`: `uv run python -m backend.seed`.
- `npm test`: backend tests, frontend tests, then end-to-end tests; stops at the first failure. Unit tests fail below 80% coverage.
- `npm run check`: every check below, then `npm test`; stops at the first failure. `npm run check:quick` skips the end-to-end tests.
  - Frontend: Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules, complexity at most 15), `tsc -b`.
  - Backend: `ruff format --check`, `ruff check` (defaults plus C901, complexity at most 15), `ty check`.
  - gitleaks over the git history and the working folder; the git-ignored `.env` is allowed.
- `npm run format`: Prettier and ruff format rewrite the code.
- Hooks:
  - lefthook pre-commit (`lefthook.yml`, installed by `npm install`): formats the staged files and stages the result, then runs `npm run lint`, `npm run typecheck` and gitleaks over the staged changes. No tests.
  - Claude Code (`.claude/settings.json`, scripts in `.claude/hooks/`): when the agent finishes a turn, `npm run check:quick` runs and a failure is sent back to it, at most once per stop; any edit to a `.env` file, by a file tool or a shell command naming it, is blocked.
- Claude Code subagents (`.claude/agents/`), both on Haiku and neither changing code: `reviewer` reviews a branch against `docs/REVIEW.md` and reports findings by severity; `ui-check` screenshots each page of the running app with the Playwright MCP server, into the git-ignored `.playwright-mcp/`, and reports anything broken or off-brand.
- CI (`.github/workflows/ci.yml`): on every push to any branch, one `check` job scans the repo with gitleaks first, then installs Node and uv and runs `npm run check:quick`, so CI leaves out the end-to-end tests. It uses no secrets.

`docs/STATUS.md` lists the prerequisites (Node.js, uv, and Google Chrome for the end-to-end tests) and the one-time `npm install`. After that, everything works offline.

## Testing

- **Backend (pytest)**: migrations build an empty database that matches the table definitions; CRUD for each resource; delete unlinking (R8); stage defaults and hand-set values (R4, R5, R10); stage-change entries (A4); move and positions (P3); late flag (R6); `furthest_stage` (R13); every dashboard figure against a small known dataset with today fixed; the seed's coverage.
- **Frontend (Vitest)**: money and date formatting, the theme helper (default light, saving and reading the choice, ignoring an unknown value) and the toggle, stage helpers, moving a card and column totals, tables (search, sort, no matches), the delete dialog, cards and the activity form.
- **End to end (Playwright Test, installed Chrome)**: each spec resets to the sample data and fails on any console error or warning. They cover landing on the Dashboard with sample data; add, search, sort, edit and delete on each table; the contact status filter; dragging a card to another column and within a column, then refreshing; adding a deal in a column; logging a follow-up and seeing it on the Dashboard; marking a deal Won and seeing the Dashboard change; persistence across a restart and the seed command; the dark mode toggle switching the whole app and the choice surviving a reload. The e2e servers use their own ports, database and Vite cache, so `npm test` works while `npm run dev` is running.
