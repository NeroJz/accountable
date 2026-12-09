# Status

## How to run Accountable

You need, installed once:

- [Node.js](https://nodejs.org) 24 or later
- [uv](https://docs.astral.sh/uv/getting-started/installation/) (it fetches Python 3.12 itself)
- Google Chrome (only for the end-to-end tests)

Then, in this folder:

1. `npm install` (once, needs the internet)
2. `npm run dev:test`, then open http://localhost:5183 and sign in as `demo@example.com` with `demo-password`. It uses sample data and works offline.

To run against Supabase instead, copy `.env.example` to `.env`, fill it in with a development project, then `npm run dev` and open http://127.0.0.1:5173. This needs the internet.

Other commands:

- `npm run seed` resets a SQLite database to fresh sample data; it refuses Postgres
- `npm test` runs the backend, frontend and end-to-end tests, using a database of their own
- `npm run check` runs formatting, lint, type and secret checks, then `npm test`; `npm run check:quick` skips the end-to-end tests; `npm run format` fixes formatting
- gitleaks must be installed for the checks (`brew install gitleaks`)

With `npm run dev` your data lives in the Postgres database named in `.env`.

## Progress

Following `docs/changes/mvp/plan.md`.

- Phase 1, skeleton: done. `npm run dev` serves the app with `/api/health`; `npm test` runs pytest, Vitest and Playwright (installed Chrome).
- Phases 2 to 6, backend: done. Tables and Alembic migrations, organizations, contacts, deals (stage rules R4 to R7, moves, stage-change entries), activities and timelines, the dashboard endpoint and the sample data. 73 pytest tests.
- Phases 7 to 11, frontend: done. Icon rail and routes, the three tables (search, sort, add, edit, delete with linked-record counts), record pages with timelines and Log activity, the drag-and-drop pipeline (mouse and keyboard, instant totals, rollback on a failed save) and the dashboard with its Today column. 36 Vitest tests.
- Phase 12, end to end: done. 23 Playwright tests covering every section, the console guard (G5) and persistence. `npm test` is green and was stable over repeated runs.

The MVP is complete against `docs/spec.md`.

## Manual walkthrough (success criterion 8)

Done in Chrome at 1440 and 1280 px wide, with the console open: every section and record page, add, edit and delete, the contact status filter, logging and editing activities, marking follow-ups done, dragging cards by mouse and keyboard, chart tooltips. No console errors or warnings. Each screen was compared by eye with mockup C.

Fixed during the walkthrough: sort headings only reacted to clicks on their text; follow-up checkboxes flickered back until the server replied; deleting a record logged a 404 from its own dialog refreshing; the dashboard donut legend clipped at narrower widths.

## Review findings (against `docs/REVIEW.md`)

Found reviewing the `mvp` branch against main:

1. **Important: a hand-set close date or probability was overwritten on a stage change (Concern 7).** The backend took a value as set by hand only if it differed from the stored one. Marking a deal Won in the edit form and keeping its existing close date saved today's date instead. Fixed: the form now sends probability and close date only when the user changed them, and the backend treats any value sent as set by hand.
2. **Important: Recent activity on the Dashboard linked to `/deals/null` (D7).** Deleting a deal leaves its stage-change entries linked to the contact only, and the Today column still drew a deal link with no name. Fixed: such entries link to their contact.
3. **Minor: `null` for a required field gave a 500 instead of a 422.** PATCH with `null` for a contact's name or status, an organization's name, or a deal's probability failed in the database. Fixed: refused with a 422, using one helper shared by every resource.

New tests cover each fix (4 pytest, 4 Vitest). `npm test` is green: 72 pytest, 36 Vitest, 23 Playwright.

Found on a second review:

4. **Minor: the Won column's count and value covered different periods (P4).** The count included every Won deal, but the value only the last 12 months, under a "Last 12 months" label. Fixed: the count covers the last 12 months too, like the value. Older Won deals still show as cards.
5. **Minor: sample data came back after the user deleted every record (G2).** The backend seeded at startup whenever all four tables were empty, so a user who cleared the sample data got it back on restart. Fixed: it seeds only when the migrations have just created the database.

Tests updated for both (1 pytest added, 1 pytest and 1 Vitest changed). `npm test` is green: 73 pytest, 36 Vitest, 23 Playwright.

## Notes and deviations

- The dashboard's second row uses mockup C's proportions (about 8:7) rather than the spec's 3:2, because at 3:2 the donut legend can't fit its full dollar values. Below about 1400 px the legend moves under the donut.
- The stage colours are kept as the brand sets them. A colour-blindness check shows Marigold and Coral are close to each other and three colours are light on white, so every stage segment has a white gap and a visible name label or legend entry.
- The e2e Vite server runs in its own `e2e` mode with its own cache, so `npm test` works while `npm run dev` is running.

## Dark mode (`dark-mode` branch)

- Requirements M1 to M6 in `docs/spec.md`. A moon or sun toggle at the bottom of the icon rail switches the whole app between light and dark. The choice is kept in localStorage (`accountable-theme`), and an inline script in `index.html` applies it before the first paint.
- Every colour is a token in `styles/tokens.css`: light under `:root`, dark under `[data-theme="dark"]`. No colour value is left in components, CSS or chart props (`stages.ts` and the chart props now hold `var(--token)` strings).
- Light mode changed only for contrast: `--ink-muted` 70%, `--primary-text` `#037A5A`, and the new `--alert-text` `#C41F4A` for Raspberry text.
- Added tokens beyond the plan's list, to keep components free of colour values: `--midnight`, `--on-ink`, `--on-alert`, `--tag-lead-ink`, the activity icon colours, `--card-lift-edge` and a set of small tints (see the spec).
- Tests: `lib/theme.test.ts` (including the inline script), `ThemeToggle.test.tsx`, a rail test, and `e2e/theme.spec.ts` (8 tests). `e2e/screenshots.spec.ts` saves the four screenshots in `docs/changes/dark-mode/` and only runs with `SCREENSHOTS=1`.
- Open point: in dark, New (`#118AB2`) and Negotiation (`#2E9FC6`) are 1.3:1 apart, the same hue at two lightnesses. They stay distinguishable on the board and funnel, but it is the pair the intent said to check.

## Docs

- `docs/spec.md`: a summary of the whole product with an index.
- `docs/specs/`: the requirements and design, one file per area.
- `docs/mockups/`: three design directions; C was chosen and written into the spec.
- `docs/changes/mvp/`: the MVP's intent and plan (files, order of work in 12 phases, risks and proof).

## Code checks (`harness` branch)

- `npm run check` runs Prettier, ESLint (typescript-eslint, React Hooks, jsx-a11y, complexity at most 15), `tsc -b`, ruff format and ruff check (with C901, at most 15), ty, gitleaks, then `npm test` with at least 80% unit test coverage. `npm run check:quick` skips the end-to-end tests; `npm run format` fixes formatting.
- TypeScript is pinned to 6.0, because typescript-eslint doesn't yet support TypeScript 7.
- Fixed to pass the checks, without changing any rule: FastAPI dependencies use `Annotated` (`Conn`); inserts read their id with `RETURNING`; `seed`, `ContactForm` and `DealForm` split into smaller functions; dialogs focus the field marked `data-autofocus` instead of using `autoFocus`; pipeline cards state the button role that dnd-kit already gives them.
- Frontend unit coverage went from 30% to 99%: 190 Vitest tests. 73 pytest tests at 98%.
- Found while running the e2e tests: logging an activity in the same minute as a sample entry for later today put it below that entry on the Dashboard, because sample times were capped at the current second and the form records to the minute. Sample times are now capped at the start of the current minute.
- Hooks: a lefthook pre-commit hook formats the staged files, then runs lint, types and gitleaks over the staged changes (about 5 seconds; no tests). Claude Code hooks run `npm run check:quick` when the agent stops, sending a failure back once, and block any edit to `.env`.
- CI: `.github/workflows/ci.yml` runs one `check` job on every push to any branch: gitleaks over the repo first, then `npm run check:quick`. The end-to-end tests don't run in CI, so run `npm run check` locally. Playwright writes an HTML report only when `CI` is set.
- Improve step: `docs/IMPROVE.md` is run at Deploy, after the review fixes and before the merge, to turn repeated mistakes into rules or checks. `AGENTS.md` points to it.

## Subagents (`subagents` branch)

- `.claude/agents/reviewer.md` and `.claude/agents/ui-check.md` (see Commands in the spec). First runs: `reviewer` on commit `20c96e3` (no Important findings); `ui-check` on the Dashboard and Pipeline (no console errors; layout and contrast findings not yet fixed).

## Sign-in, search and user menu (`multi-user` branch)

Built following `docs/changes/multi-user/plan.md`, all three phases.

- Backend: `settings.py` (H5), `DATABASE_URL` for SQLite or Postgres, `auth.py` (token check against the JWKS, `CurrentUser`, `GET /api/me`), the team clock (G8), `created_by` and `updated_by` on every record (migration 0002), the position lock (P9), row level security after migrations on Postgres, serving `frontend/dist` with the app fallback (H1), and a seed that refuses non-SQLite (G2). 119 pytest tests at 98%.
- Frontend: sign-in screen and gate, top bar, search box (matching in the browser), user menu with Light, Dark and System, "Added by" on record pages, timelines and the Today column, team time through `teamToday` and `teamNow`. 261 Vitest tests.
- Tooling: `npm run dev:test` (port 5183, SQLite and a stand-in for Supabase Auth in `e2e/standin.ts`), `build`, `start`, `seed`, `render.yaml`, `.env.example`, README. 44 Playwright tests.
Checked by hand against the development Supabase project: `npm run build` then `npm start` created the tables with row level security on for all five, `alembic_version` included, and seeded once (12 organizations, 36 contacts, 46 deals, 128 activities). A restart left the counts unchanged. `npm run seed` refused the Postgres URL. No `order_by` uses a nullable date, and the seed sets no ids, so those two Postgres risks don't apply.

Not yet checked by hand (needs the user):

- Supabase's own web API, called with the publishable key signed out and signed in, returns no rows and changes nothing.
- Two card moves at the same moment leave no shared positions (needs two real clients on Postgres).
- Signing in with a real Supabase user in the browser, and `npm run check` with a bogus settings file (agents can't edit it).
- Deploying to Render.

Deviations from the plan:

- Migration 0002 adds the columns with a default and drops it only on Postgres. Dropping it on SQLite rebuilds the table, and a test showed that set every contact's organization to null.
- Migration 0002 and the columns landed in step 4 with Part B, not step 1, because routers can't stamp a user until `CurrentUser` exists.
- The e2e seed test runs `uv run python -m backend.seed`, not `npm run seed`: `uv run --env-file` fails when the file is missing, and `npm run check` must pass without one.
- The position lock also covers deleting a deal. With no `ACCOUNTABLE_TIMEZONE`, the zone is read from `/etc/localtime`, else UTC.
- Added `lib/queryClient.ts` so signing out can clear the cache.

`ui-check` (signed in and out, both themes, 1280px): nothing broken. Fixed: the sign-in mark vanished in dark. Then fixed in this change at the user's request: the "Late" date now wraps in narrow pipeline cards; follow-up checkboxes in timelines are drawn by the app, so they are not white in dark; the revenue note reads "Up 12% on Nov" / "Down 12% on Nov". Decision: dark panels stay Midnight, and the brand skill now says Midnight instead of black. Left alone: the Negotiation blue is close to New's in dark.

Review fixes (`reviewer`, Important findings), each reproduced by a test first: a deal edit now takes the position lock before reading the deal; the query cache is cleared however a session ends; unreachable signing keys answer 503, not 401. The review's nits are not fixed.

Improve step: no mistake had happened twice, so no rule was added. Seen once, to watch for:

- A value was read before the lock that protects it (deal edit).
- Cleanup ran on only one of the ways a state ends (cache cleared on the sign-out button only).
- A broad `except` turned an outage into "not signed in" (`PyJWTError`).
- This file still described how to run the app as it was before the change.
- The brand skill and `docs/specs/design.md` disagreed on the dark panel colour.
