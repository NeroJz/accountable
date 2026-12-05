# Plan: building the Accountable MVP

How we'll build what `docs/spec.md` describes. Requirement IDs (G1, T1, R1 and so on) refer to the spec. No code exists yet, so every file below is new except the docs.

## Files that change

### Repo root

| File | What it holds |
|---|---|
| `package.json` | npm workspace (`frontend/`), the scripts `dev`, `seed` and `test`, and dev dependencies `concurrently` and `@playwright/test` |
| `pyproject.toml`, `uv.lock` | Python 3.12 project: FastAPI, Uvicorn, SQLAlchemy, Pydantic, Alembic; pytest and httpx as dev dependencies |
| `alembic.ini` | Alembic settings, pointing at `backend/migrations/` (the database URL comes from `backend/db.py`, not this file) |
| `.gitignore` | `node_modules/`, `.venv/`, `data/`, `test-results/`, `playwright-report/`, `.playwright-mcp/` |
| `playwright.config.ts` | Uses installed Chrome (`channel: 'chrome'`) and starts backend and frontend on their own ports with a temporary test database |

### Backend (`backend/`)

| File | What it holds |
|---|---|
Grouped as the spec's Architecture section shows: shared modules at the top, CRM code in `crm/`.

| File | What it holds |
|---|---|
| `__init__.py` | Package marker |
| `main.py` | FastAPI app: mounts the CRM routers under `/api`, applies pending migrations at startup, then seeds a new empty database (G2) |
| `db.py` | Engine from `ACCOUNTABLE_DB` (default `data/accountable.db`), the SQLAlchemy Core table definitions with real `Date`, `DateTime` and `Boolean` types, foreign keys turned on for each SQLite connection |
| `clock.py` | `today()` and `now()` from the local clock, in one place so tests can fix the date |
| `seed.py` | Sample data relative to today, with a fixed random seed; runnable as `python -m backend.seed`. Applies migrations, then empties and refills the tables |
| `migrations/env.py` | Alembic environment, using the engine and MetaData from `db.py` |
| `migrations/versions/0001_initial.py` | Creates the four tables |
| `crm/__init__.py` | Package marker |
| `crm/stages.py` | Stage order, open stages, default probabilities, a helper for the furthest stage |
| `crm/organizations.py`, `crm/contacts.py`, `crm/deals.py`, `crm/activities.py`, `crm/dashboard.py` | One module per resource: its router, its Pydantic request and response models, its queries and rules |
| `tests/conftest.py` | A fresh temporary database built by the migrations, a TestClient for each test, and a fixed `today` |
| `tests/test_*.py` | Backend tests (see Proof) |

### Frontend (`frontend/`)

| File | What it holds |
|---|---|
| `package.json`, `vite.config.ts`, `tsconfig*.json`, `index.html` | Vite and React setup; `/api` proxied to the backend; Vitest set up in the Vite config |
Grouped by feature, as the spec's Frontend structure section shows.

| File | What it holds |
|---|---|
| `src/main.tsx`, `src/App.tsx` | Fonts, query client, routes, the layout with the icon rail |
| `src/lib/` | `api.ts` (fetch and errors), `format.ts` (money, dates) |
| `src/ui/` | `IconRail`, `DataTable`, `Dialog`, `ConfirmDelete`, `EntityPicker`, form fields, `Money`: nothing CRM-specific |
| `src/styles/` | `tokens.css` (the spec's tokens), `global.css` |
| `src/features/organizations/` | `OrganizationsPage`, `OrganizationPage`, `OrganizationForm`, `api.ts` (query hooks) |
| `src/features/contacts/` | `ContactsPage`, `ContactPage`, `ContactForm`, `api.ts` |
| `src/features/deals/` | `DealsPage`, `DealPage`, `DealForm`, `StageBadge`, `LateTag`, `stages.ts` (order, colours, probabilities), `api.ts` |
| `src/features/activities/` | `Timeline`, `ActivityForm`, `api.ts` |
| `src/features/pipeline/` | `PipelinePage`, `DealCard`, `ProbabilityRing`, `board.ts` (moving a card in a list, column and board totals) |
| `src/features/dashboard/` | `DashboardPage`, `TodayColumn`, the chart panels, `api.ts` |
| `src/**/*.test.ts(x)` | Frontend tests, next to the code they test (see Proof) |

### End-to-end tests (`e2e/`)

`helpers.ts` (resetting to sample data, watching the console), plus one spec file per area (see Proof).

### Docs

- `docs/STATUS.md`: updated at the end of each phase. In phase 1 it gains how to install and run the app (Concern 2).

## Order of work

Each phase ends with something that runs, and with its tests passing, before the next one starts. Library APIs are checked against current docs (Context7) as each one is first used.

### Phase 1: Skeleton

1. Set up the root `package.json` workspace, `pyproject.toml` with uv, a minimal FastAPI app with `GET /api/health`, and a Vite React TypeScript app with the proxy. Create the folder layout from the start: `backend/crm/`, and `frontend/src/lib`, `ui` and `features`.
2. Add the `npm run dev` script (`uv sync`, then both servers through concurrently), plus `npm test` running pytest, Vitest and Playwright in turn.
3. Write one trivial test of each kind, and the Playwright config using installed Chrome.
4. Write the install and run steps in `docs/STATUS.md`.

**Check:** `npm run dev` serves a page that shows the health response, and `npm test` runs three passing tests.

### Phase 2: Backend data and plain CRUD

1. Write `db.py` with all four tables using real `Date`, `DateTime` and `Boolean` types, plus `clock.py` and `crm/stages.py`.
2. Set up Alembic (`alembic.ini`, `migrations/env.py` using `db.py`'s MetaData) and generate `0001_initial.py`. Make the backend apply pending migrations at startup, and build the test database with the migrations too.
3. Write the organizations and contacts modules in `crm/`: list, get, create, update, delete, and delete-impact. Contacts can be filtered by status.
4. Write the unlinking on delete (R8) for organizations and contacts.

**Check:** pytest shows the migrations match the table definitions, and covers CRUD, validation (R1, R2) and unlinking. Restarting the backend against an existing database keeps its data.

### Phase 3: Deals and their rules

1. Write deals CRUD with list fields `late` and expected revenue.
2. On a stage change, apply the default probability (R4), today's close date for Won and Lost (R5) and hand-set values winning (Concern 7). Update `furthest_stage` and add a `stage_change` entry (A4). Put the deal at the top of its new column (Concern 8).
3. Write `POST /deals/{id}/move`, which sets the stage and the place in the column and renumbers both columns.
4. Write the deal delete-impact.

**Check:** pytest covers every rule above, including moves within a column and across columns.

### Phase 4: Activities and timelines

1. Write activities CRUD. `stage_change` entries refuse edits and deletes.
2. Add timelines to contact and deal responses, newest first.
3. Delete activities left with no contact and no deal (R8).

**Check:** pytest covers timelines, follow-up done, the refusals and the cleanup.

### Phase 5: Dashboard endpoint

`GET /api/dashboard`: headline figures, 12-month revenue, won and lost per month, open stages, funnel, overdue and upcoming follow-ups, the 10 latest entries.

**Check:** pytest checks each figure against a small hand-made dataset, with today fixed.

### Phase 6: Sample data

1. Write `seed.py` to the spec, and the `npm run seed` script. It applies migrations, then empties and refills the tables, never dropping the schema.
2. Seed a new, empty database automatically at startup.

**Check:** pytest confirms that the seed covers every stage and every status, and includes late deals, overdue and upcoming follow-ups, and wins in each of the last 12 months. Running `npm run seed` twice gives the same counts.

### Phase 7: Frontend shell

1. Add the tokens, fonts (Fontsource), `ui/IconRail`, the routes with an empty page in each feature folder, the query client and `lib/api.ts`.
2. Write `lib/format.ts`, `features/deals/stages.ts` and `features/pipeline/board.ts` with their tests.

**Check:** every route opens from the rail with no console errors, and Vitest passes.

### Phase 8: Tables

1. Write the shared `ui/` parts: `DataTable` (TanStack Table: search, sort, row actions), `Dialog`, form fields, `EntityPicker` and `ConfirmDelete`.
2. Build the Organizations, Contacts (with the status filter) and Deals pages in their feature folders, with add, edit and delete.

**Check:** component tests pass, and each table works by hand against the sample data.

### Phase 9: Record pages and timelines

1. Build the organization, contact and deal pages with their linked records.
2. Add `Timeline` and `ActivityForm`: log, edit, delete and mark done.

**Check:** component tests pass, and logging, editing and deleting activities work by hand.

### Phase 10: Pipeline board

1. Build the board with dnd-kit: six columns, `DealCard` with `ProbabilityRing`, and the late tint.
2. Make drops work within a column and across columns, by mouse and by keyboard.
3. Update totals as soon as a card moves, and put the card back if the save fails (P7).
4. Add the open-value share bar and "Add deal" in each column.

**Check:** the `board.ts` move and totals tests pass, and dragging works by hand, including after a refresh.

### Phase 11: Dashboard page

1. Build the headline band, the revenue line chart, the donut, the won and lost bars and the funnel (Recharts).
2. Build the Today column with follow-ups (checkbox to mark done) and recent activity.
3. Compare the page side by side with `docs/mockups/c-dashboard.png`.

**Check:** the figures match the API, and there are no console errors or warnings.

### Phase 12: End-to-end tests and the walkthrough

1. Write the Playwright specs listed under Proof.
2. Do the manual walkthrough (success criterion 8), fix what it finds, and update `docs/STATUS.md`.

**Check:** `npm test` is fully green, and the walkthrough is done with no console errors.

## Risks

| Risk | What we'll do |
|---|---|
| **Drag and drop precision.** Dropping anywhere in a column, across columns, by keyboard, with instant totals and rollback, is the hardest part of the UI. | Keep the list logic in `features/pipeline/board.ts` as pure functions with unit tests. The server renumbers positions on each move, so the client sends only a stage and an index. Build the board early in the UI phases, not last. |
| **Dates and "today".** Relative sample data, late deals, overdue follow-ups and month buckets all depend on the date and time zone. | Keep one `clock.py`. Tests fix today, and the frontend shows the backend's `late` flag rather than working it out again. E2E tests check against the seeded data relative to the real date, never a fixed date. |
| **Console warnings from libraries (G5).** Chart and drag libraries sometimes warn on the current React version. | Check versions with Context7 before adding a library. The e2e helper fails a test on any console error or warning, so a warning is caught at once. |
| **Matching mockup C with Recharts.** The funnel trapezoids, the donut with text in the middle and the probability ring may not come straight out of the box. | Use Recharts' Funnel and Pie with custom labels. The ring is a small SVG component. If the funnel can't match, choose with the user before hand-drawing it. |
| **Running on Windows.** Scripts must work on Mac, Linux and Windows. | No shell syntax in npm scripts. Environment variables are set in the Playwright config and the pytest fixtures, not inline. Paths are built in Python and Node, not in scripts. |
| **Tests touching real data.** | Every backend test gets a temporary database. Playwright starts its own servers with its own `ACCOUNTABLE_DB` and ports, so it never touches `data/accountable.db` or a running dev server. |
| **Installed Chrome required.** Playwright runs against Google Chrome, not a downloaded browser. | Document it in STATUS.md. The config uses `channel: 'chrome'`. |
| **Funnel history (Concern 5).** A wrong `furthest_stage` quietly breaks the funnel. | Backend tests cover moving forward, back and to Lost. The seed sets `furthest_stage` from the same helper the API uses. |
| **Migrations drifting from the table definitions.** A column added to `db.py` without a migration works in tests built one way and fails in another. | Tests build their database from the migrations, not `create_all`, and a test fails if the migrated schema and `db.py` differ. SQLite can't alter some columns in place, so Alembic's batch mode is turned on in `env.py`. |
| **Feature folders reaching into each other.** Without a rule, `ui/` starts importing CRM code and the layering is lost. | `ui/` and `lib/` never import from `features/`, as the spec says. Review each phase for it; add a lint rule only if it starts slipping. |
| **Scope creep.** The mockup shows details the spec doesn't ask for. | The spec wins over the mockup. Anything new goes back into the spec first. |

## Proof

### Backend unit tests (pytest, `backend/tests/`)

| File | Proves |
|---|---|
| `test_health.py` | The app starts and `/api/health` answers |
| `test_migrations.py` | Migrations build an empty database whose schema matches `db.py`; applying them a second time changes nothing; data in an existing database survives a restart (G3) |
| `test_organizations.py` | Create, list with counts, get with contacts and deals, update, delete; a name is required (R1); delete-impact counts; deleting unlinks contacts and deals (R8) |
| `test_contacts.py` | CRUD; status starts as lead and filters work (R2); a name is required; deleting clears it from deals and activities and removes activities left with no links (R8) |
| `test_deals.py` | CRUD; name, organization, stage and value are required, and value is 0 or more (R3); the `late` flag (R6); expected revenue (R7); a stage change sets the default probability (R4) and today's date for Won and Lost (R5); a hand-set probability or date in the same save wins (Concern 7); moving back keeps the date; a stage change adds one `stage_change` entry, creating a deal adds none (A4); `furthest_stage` only moves forward; a deal edited out of the board goes to the top of its column (Concern 8) |
| `test_move.py` | Moving within a column and across columns puts the deal at the given index; both columns are renumbered with no gaps; the order survives a fresh read (P3) |
| `test_activities.py` | Log on a contact, a deal or both (A1); edit, mark done, delete (A2, A5); `stage_change` entries refuse edit and delete; timelines are newest first and include stage changes (A3) |
| `test_dashboard.py` | Against a hand-made dataset with today fixed: open value and expected revenue count only open stages; revenue won and deals won this month and last; 12 monthly buckets including the current month; won and lost counts; donut stage totals; funnel values from `furthest_stage`; follow-ups split into overdue and the next 7 days, done ones left out; the 10 latest entries (D1 to D7) |
| `test_seed.py` | The seed fills an empty database; it covers every stage and status, late deals, overdue and upcoming follow-ups, and wins in each of the last 12 months; reseeding gives the same counts (G2) |

### Frontend unit tests (Vitest, beside the code)

| File | Proves |
|---|---|
| `lib/format.test.ts` | Money as `$48,000` and `$48k`; dates as `5 Dec 2026` and `5 Dec 2026, 14:30`; card dates as `8 Apr '27` (G6, G7) |
| `features/deals/stages.test.ts` | Stage order, open stages, default probabilities (the same as `crm/stages.py`), colours |
| `features/pipeline/board.test.ts` | Moving a card in a list within and across columns; column and board totals and expected revenue after a move; rollback restores the previous lists (P3, P4, P7) |
| `ui/DataTable.test.tsx` | Search filters rows, case ignored; clicking a heading sorts, a second click reverses; "No matches" with a clear button (T1, T2, T6) |
| `ui/ConfirmDelete.test.tsx` | Names the record and shows the linked-record counts (T5) |
| `features/pipeline/ProbabilityRing.test.tsx`, `features/pipeline/DealCard.test.tsx` | The ring shows the probability; a late card shows "Late · date" and the late style (P2, R6) |
| `features/activities/ActivityForm.test.tsx` | A description is required; logged from a deal, the main contact is ticked and can be unticked (A1) |

### End-to-end tests (Playwright Test, `e2e/`)

Each spec resets to the sample data first, and fails on any console error or warning (G5).

| File | Proves |
|---|---|
| `dashboard.spec.ts` | `/` shows the Dashboard with figures, both charts, donut, funnel and the Today column filled (success criteria 1 and 7); marking a follow-up done removes it; marking a deal Won changes the headline figures (criterion 6) |
| `organizations.spec.ts` | Add, search, sort, edit, delete with the linked-record warning; the change is still there after a reload; the page lists contacts and deals (criteria 2 and 3) |
| `contacts.spec.ts` | Add a lead, filter by status, search, sort, edit, delete; the page shows the organization and timeline (criteria 2 and 3) |
| `deals.spec.ts` | Add, search, sort, edit, delete; late deals show the Late tag; changing the stage in the form updates the probability (criterion 2) |
| `pipeline.spec.ts` | Dragging a card to another column changes stage and probability, and the Deals table agrees; dragging within a column, higher and lower, keeps its place after a reload; board and column totals change straight away; "Add deal" in a column starts at that stage; late cards stand out (criterion 4) |
| `activities.spec.ts` | Log an activity with a follow-up on a contact and on a deal; it appears at the top of the timeline and on the Dashboard; a stage change adds its entry; edit and delete an activity (criterion 5) |
| `persistence.spec.ts` | A change survives a server restart; `npm run seed` brings back the sample data (criterion 2, G2, G3) |

### Manual walkthrough (success criterion 8)

Before calling it done: start the app with `npm run dev` in a real browser. Go through every section and every action above the way a salesperson would. Compare each screen by eye with mockup C and the brand. Keep the browser console open throughout. Note the result in `docs/STATUS.md`.
