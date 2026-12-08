# Commands and testing

## Commands

Root `package.json`, with `frontend/` as a workspace:

- `npm run dev`: `uv sync`, then backend (Uvicorn with reload) and frontend (Vite) together through concurrently, with the settings from `.env`. `.env` holds the development Supabase project (H6).
- `npm run dev:test`: the same app on `http://localhost:5183` with a fresh SQLite database of sample data and a stand-in for Supabase Auth, for trying things out and for `ui-check`. It reads no settings from `.env` and needs no internet. Sign in as `demo@example.com` with the password `demo-password`.
- `npm run build`: builds the frontend into `frontend/dist`.
- `npm start`: serves the built frontend and the API from FastAPI, with the settings from `.env`.
- `npm run seed`: `uv run python -m backend.seed`. SQLite only (G2).
- `npm test`: backend tests, frontend tests, then end-to-end tests; stops at the first failure. Unit tests fail below 80% coverage.
- `npm run check`: every check below, then `npm test`; stops at the first failure. `npm run check:quick` skips the end-to-end tests.
  - Frontend: Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules, complexity at most 15), `tsc -b`.
  - Backend: `ruff format --check`, `ruff check` (defaults plus C901, complexity at most 15), `ty check`.
  - gitleaks over the git history and the working folder; the git-ignored `.env` is allowed.
- `npm run format`: Prettier and ruff format rewrite the code.
- Hooks:
  - lefthook pre-commit (`lefthook.yml`, installed by `npm install`): formats the staged files and stages the result, then runs `npm run lint`, `npm run typecheck` and gitleaks over the staged changes. No tests.
  - Claude Code (`.claude/settings.json`, scripts in `.claude/hooks/`): when the agent finishes a turn, `npm run check:quick` runs and a failure is sent back to it, at most once per stop; any edit to a `.env` file, by a file tool or a shell command naming it, is blocked.
- Claude Code subagents (`.claude/agents/`), neither changing code: `reviewer`, on Haiku, reviews a branch against `docs/REVIEW.md` and reports findings by severity; `ui-check`, on Sonnet, signs in to the `npm run dev:test` app, screenshots each page with the Playwright MCP server, into the git-ignored `.playwright-mcp/`, and reports anything broken or off-brand.
- CI (`.github/workflows/ci.yml`): on every push to any branch, one `check` job scans the repo with gitleaks first, then installs Node and uv and runs `npm run check:quick`, so CI leaves out the end-to-end tests. It uses no secrets.

`docs/STATUS.md` lists the prerequisites (Node.js, uv, and Google Chrome for the end-to-end tests) and the one-time `npm install`. After that, the tests and `npm run dev:test` work offline.

## Testing

- **Backend (pytest)**: migrations build an empty database that matches the table definitions; CRUD for each resource; delete unlinking (R8); stage defaults and hand-set values (R4, R5, R10); stage-change entries (A4); move and positions (P3); late flag (R6); `furthest_stage` (R13); every dashboard figure against a small known dataset with today fixed; the seed's coverage; every route refusing a missing, expired or wrongly signed token (U5); who added and changed each record (U10, U12); the team timezone (G8); the seed refusing a database that isn't SQLite (G2); serving the built frontend (H1). Tokens are signed with a key the tests make.
- **Frontend (Vitest)**: money and date formatting, the theme helper (default light, saving and reading the choice, System, ignoring an unknown value), the user menu and initials (U9), the sign-in screen, search matching and results, stage helpers, moving a card and column totals, tables (search, sort, no matches), the delete dialog, cards and the activity form.
- **Checked by hand against the development project**, because the tests use only SQLite: the built app runs on Postgres with real sign-in (H4); Supabase's own web API, called with the publishable key both signed out and signed in, returns no rows and changes nothing; and card moves made at the same moment leave no shared positions (P9).
- **Unit test speed**: every backend and frontend unit test runs in under a second on the development computer, because CI's is much slower.
- **Stand-in for Supabase Auth** (`e2e/`): a small local server that signs the test user in and publishes its own signing keys. The end-to-end tests and `npm run dev:test` point `SUPABASE_URL` at it, so the app's sign-in and token check run as they do for real, with no test-only path in the app.
- **End to end (Playwright Test, installed Chrome)**: each spec resets to the sample data, signs in through the stand-in and fails on any console error or warning (G5). They cover landing on the Dashboard with sample data; add, search, sort, edit and delete on each table; the contact status filter; dragging a card to another column and within a column, then refreshing; adding a deal in a column; logging a follow-up and seeing it on the Dashboard; marking a deal Won and seeing the Dashboard change; persistence across a restart and the seed command; signing in and out, and every page showing the sign-in screen when signed out; "Added by" on a record made in the test; the top bar search finding an organization, a contact and a deal; the theme choice switching the whole app, surviving a reload and, for System, following the device. The e2e servers use their own ports, database and Vite cache, so `npm test` works while `npm run dev` is running.
