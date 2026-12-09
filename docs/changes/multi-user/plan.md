# Plan: sign-in, search and a user menu

Implements `intent.md`. The requirement IDs (U, S, M, H, G) are in `docs/specs/`, which already describes the finished product, so this plan covers only what has to change in the code to match it.

## Files that change

The files are grouped into eight parts. Every file belongs to exactly one part, so parts built by different agents never edit the same file. The parts meet only at the contracts below.

**Contracts between parts**

- `backend/auth.py` gives routers `CurrentUser`, a FastAPI dependency that returns the signed-in user's email as a string. Routers never read a user from anywhere else (U6).
- The tables have `created_by` and `updated_by`, both required text. The API returns `created_by` on each record, and on each activity in timelines and the Today column. `updated_by` is never returned (U10, U11).
- `GET /api/me` returns `{email, timezone, today}`.
- `frontend/src/lib/auth.ts` exports `useSession()`, `signIn(email, password)` and `signOut()`. `signOut()` ends the session in this browser and clears the query cache.
- `frontend/src/lib/format.ts` exports `setTeamTimezone(zone)`, `teamToday()` and `teamNow()`. Nothing else in the frontend calls `new Date()` for "today".
- `frontend/src/lib/theme.ts` exports `getTheme()`, `setTheme('light' | 'dark' | 'system')` and `useTheme()`.

**New dependencies, and the case for each.** The specs already list them.

| Dependency | Why nothing existing will do |
|---|---|
| `psycopg[binary]` (Python) | The Postgres driver SQLAlchemy needs. The binary build avoids a C compiler on Render and on Windows. |
| `PyJWT[crypto]` (Python) | Checks the token's signature, issuer, audience and expiry against Supabase's public keys. Hand-rolled token checking is a security risk. The `crypto` extra brings `cryptography`, which the tests also use to make a signing key. |
| `tzdata` (Python) | `zoneinfo` needs it on Windows, and the setup command must work there (G8). It costs nothing on Mac and Linux. |
| `@supabase/supabase-js` (frontend) | Signs in, stores the session and renews it. Writing that against Supabase's Auth API by hand would repeat this library's job. |

The stand-in for Supabase Auth in the end-to-end tests uses Node's own `crypto` and runs on Node's built-in TypeScript support, so it adds no dependency. Search reuses `cmdk` and Radix, which are already installed.

### Part A: backend foundation (settings, database, auth, clock, serving)

| File | Change |
|---|---|
| `backend/settings.py` (new) | Reads `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `ACCOUNTABLE_TIMEZONE` from the environment. A missing required one stops the start with a clear message (H5). It never reads `.env` itself. |
| `backend/auth.py` (new) | `CurrentUser`, the token check (signature through a cached JWKS client, issuer, audience `authenticated`, expiry), and `GET /me`. |
| `backend/db.py` | The engine comes from `DATABASE_URL`, SQLite or Postgres. `postgresql://` is rewritten to `postgresql+psycopg://`. The SQLite foreign-key pragma applies only to SQLite. Adds `created_by` and `updated_by` to the four tables. Adds `lock_positions(conn)` for P9: a Postgres advisory transaction lock, and nothing on SQLite. `use_database` takes a URL. |
| `backend/clock.py` | `today()` and `now()` in the team timezone, through `zoneinfo`. |
| `backend/main.py` | Checks the settings at startup, puts the sign-in requirement on every router except health, turns off `/docs`, `/redoc` and `/openapi.json`, serves `frontend/dist` and falls back to `index.html` for any address that isn't an API route or a file (H1), and migrates and seeds as before. |
| `backend/migrations/env.py` | After the migrations, on Postgres only, turns row level security on for every table in the schema, Alembic's version table included. New tables are covered without each migration remembering. |
| `backend/migrations/versions/0002_who_added.py` (new) | Adds `created_by` and `updated_by` to the four tables. Existing rows get "Sample data", through a server default that batch mode then drops. |
| `pyproject.toml`, `uv.lock` | The three Python dependencies. |
| `backend/tests/conftest.py` | Makes an EC P-256 signing key once per test session and patches the JWKS lookup to use it. The `client` fixture signs in as `tester@example.com` by default. The `add_*` helpers fill `created_by` and `updated_by`. `database` takes a SQLite URL. The existing tests need no change to be signed in. |
| `backend/tests/test_settings.py`, `test_auth.py`, `test_clock.py`, `test_static.py` (new) | See Proof. |
| `backend/tests/test_migrations.py`, `test_health.py` | Updated for the new columns, the URL and the open health check. |

### Part B: backend records (who added and who changed)

Depends on Part A.

| File | Change |
|---|---|
| `backend/crm/common.py` | One helper that stamps `created_by` and `updated_by` on an insert, and `updated_by` on an update. |
| `backend/crm/organizations.py`, `contacts.py` | Take `CurrentUser`, stamp on create and edit, return `created_by`. |
| `backend/crm/deals.py` | The same, plus: a move, a stage change and an add call `db.lock_positions` first (P9). A move stamps only the moved deal. Renumbered neighbours keep theirs. The stage-change entry is added by the person who changed the stage. |
| `backend/crm/activities.py` | The same, and marking a follow-up done stamps `updated_by`. |
| `backend/crm/dashboard.py` | Today's date comes from the team clock. Today-column activities carry `created_by`. |
| `backend/seed.py` | Every record is added by "Sample data". `python -m backend.seed` refuses any `DATABASE_URL` that isn't SQLite and changes nothing (G2). Reads `DATABASE_URL`, not `ACCOUNTABLE_DB`. |
| `backend/tests/test_organizations.py`, `test_contacts.py`, `test_deals.py`, `test_activities.py`, `test_move.py`, `test_dashboard.py`, `test_seed.py` | Updated for the new fields and for `ACCOUNTABLE_DB` becoming `DATABASE_URL`. |
| `backend/tests/test_added_by.py` (new) | U10 and U12 across all four resources. |

### Part C: frontend sign-in and shell

Depends on Part A's `/me`. The agent for this part wires search and the user menu into the top bar in phases 2 and 3, so `App.tsx` and `TopBar.tsx` have one owner throughout.

| File | Change |
|---|---|
| `frontend/package.json`, `package-lock.json` | `@supabase/supabase-js`. |
| `frontend/src/lib/auth.ts` (new), `auth.test.ts` | A lazily created Supabase client (the URL and publishable key come from the build), the session hook, `signIn` and `signOut`. |
| `frontend/src/lib/api.ts`, `api.test.ts` | Adds `Authorization: Bearer`. A 401 ends the session, so the sign-in screen returns (U4). |
| `frontend/src/features/account/SignInPage.tsx` (new), `SignInPage.test.tsx`, `signin.css` | Email, password, "Sign in", and the two error messages (U3). |
| `frontend/src/features/account/api.ts` (new), `api.test.ts` | `useMe()`. |
| `frontend/src/ui/TopBar.tsx` (new), `TopBar.test.tsx` | Search at the left, user menu at the right. It only lays out what it is given. |
| `frontend/src/ui/ui.css` | The top bar's layout styles. |
| `frontend/src/App.tsx`, `App.test.tsx` | The sign-in gate: signed out shows the sign-in screen at every address, and signing in returns to the address that was opened (U1). Loads `/me`, calls `setTeamTimezone`, and renders the top bar above the pages. |
| `frontend/src/main.tsx`, `main.test.ts`, `test-utils.tsx`, `test-setup.ts` | Provider wiring. The test setup replaces the Supabase client so no unit test imports the real one. |

### Part D: frontend records (who added, team time)

| File | Change |
|---|---|
| `frontend/src/features/{organizations,contacts,deals,activities,dashboard}/api.ts` | Add `created_by` to the types. |
| `frontend/src/ui/RecordHead.tsx`, `RecordHead.test.tsx` | "Added by" and the email address (U11). |
| `frontend/src/features/{organizations/OrganizationPage,contacts/ContactPage,deals/DealPage}.tsx` and their tests | Pass `created_by` to `RecordHead`. |
| `frontend/src/features/activities/Timeline.tsx`, `Timeline.test.tsx` | Who added each entry, beside the time. |
| `frontend/src/features/activities/ActivityForm.tsx`, `ActivityForm.test.tsx`, `sampleActivity.ts` | The default time comes from `teamNow()`. |
| `frontend/src/features/dashboard/TodayColumn.tsx`, `TodayColumn.test.tsx`, `sampleDashboard.ts` | Who added each activity. |
| `frontend/src/lib/format.ts`, `format.test.ts` | `setTeamTimezone`, `teamToday`, `teamNow`, built on `Intl.DateTimeFormat` with the zone. The old `new Date()` helper goes. |

### Part E: frontend search (phase 2)

| File | Change |
|---|---|
| `frontend/src/features/search/matching.ts` (new), `matching.test.ts` | Case-insensitive match on any part of the name. Groups, at most 5 each. |
| `frontend/src/features/search/SearchBox.tsx` (new), `SearchBox.test.tsx`, `search.css` | The 420px box and its results dropdown. It uses the existing `useOrganizations`, `useContacts` and `useDeals` hooks, fetched when the box is first used, so a record added, renamed or deleted refreshes through TanStack Query (S5). Built on `cmdk` with its own filtering off. Arrow keys, Enter and Escape. Choosing a result navigates, clears and closes. This is separate from `ui/SearchBox.tsx`, the table search box, which is not touched (S6). |

### Part F: frontend user menu and theme (phase 3)

| File | Change |
|---|---|
| `frontend/src/features/account/initials.ts` (new), `initials.test.ts` | U9. |
| `frontend/src/features/account/UserMenu.tsx` (new), `UserMenu.test.tsx`, `usermenu.css` | The initials button, a Radix dropdown with the email, Light, Dark and System with a tick, and "Sign out". |
| `frontend/src/lib/theme.ts`, `theme.test.ts` | Adds `system`. An unknown or missing value means light. System follows `prefers-color-scheme` and its changes while the app is open. The choice is kept under `accountable-theme`. |
| `frontend/index.html` | The inline script before first paint understands `system` (M3). |
| `frontend/src/ui/ThemeToggle.tsx`, `ThemeToggle.test.tsx` | Deleted. |
| `frontend/src/ui/IconRail.tsx`, `IconRail.test.tsx` | The dark mode button leaves the rail. |

### Part G: tooling, deployment and end-to-end tests

Depends on Parts A and C for the app to start. Specs can be written against the contracts before then.

| File | Change |
|---|---|
| `package.json` | `dev`, `start` and `seed` read `.env` through `uv run --env-file .env`. `build` builds the frontend. `start` serves the built app. `dev:test` runs the app on port 5183 against a fresh SQLite database and the stand-in. `check` and `test` are unchanged and read no `.env`. |
| `frontend/vite.config.ts` | Reads `.env` from the repository root and exposes only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the browser. |
| `render.yaml` (new) | One free web service. The build installs, builds the frontend and syncs Python. The start command runs Uvicorn. `/api/health` is the health check path. `ACCOUNTABLE_TIMEZONE` is `Asia/Kuala_Lumpur`. The three Supabase settings are `sync: false`. |
| `.env.example` (new) | The three names, with placeholder values. |
| `README.md` | Concise: setup, the two Supabase projects, `.env`, the commands, deploying to Render. |
| `.claude/agents/ui-check.md` | Signs in to `npm run dev:test` as `demo@example.com`. |
| `e2e/standin.ts` (new) | A local server that mimics the parts of Supabase Auth that `supabase-js` uses: password sign-in, refresh, sign-out and the JWKS. It signs tokens with a key it makes at start. |
| `e2e/env.ts`, `e2e/helpers.ts`, `playwright.config.ts` | A third web server for the stand-in. The test fixture signs in before each test unless a spec opts out. `resetData` sets `DATABASE_URL`. `isoDaysFromToday` uses the team timezone. |
| `e2e/auth.spec.ts`, `e2e/search.spec.ts` (new) | See Proof. |
| `e2e/theme.spec.ts`, `e2e/organizations.spec.ts`, `e2e/navigation.spec.ts`, `e2e/persistence.spec.ts` | Updated for the menu, "Added by", sign-in and `DATABASE_URL`. The other specs are untouched. |

### Part H: documentation (last)

| File | Change |
|---|---|
| `docs/STATUS.md` | Progress, the manual checks done, review findings. |
| `docs/specs/*`, `docs/spec.md` | Only to fix drift found while building. |

## Order of work

Each step ends with `npm run check:quick` green before the next starts. The end-to-end tests join from step 1.7, and `npm run check` runs at the end of each phase.

**Before any code (by the user).** In the development Supabase project: turn sign-ups off, add a user, confirm the project signs with an asymmetric key (its JWKS isn't empty), and copy the session pooler connection string. Fill in `.env`. Agents can't edit `.env`. Look up the current docs for `supabase-js`, PyJWT and `uv run --env-file` before using them.

### Phase 1: sign-in and the database

1. **Part A, settings and database.** `settings.py`, `db.py` on `DATABASE_URL`, `conftest.py`, and migration 0002. At the end every existing test passes against a SQLite URL.
2. **Part A, clock.** The team timezone, with its test.
3. **Part A, auth.** `auth.py`, `/me`, the sign-in requirement on every router but health, and the signing-key fixture. Parametrised tests prove each route refuses.
4. **Part B.** Stamp who added and changed each record, the position lock, and the seed. Update the backend tests.
5. **Part A, serving and Postgres.** Static serving with the fallback, row level security in `env.py`. Then, by hand, start the app against the development project: the tables appear, row level security is on, the sample data arrives once.
6. **Parts C and D in parallel**, after step 3 fixes the API. Frontend auth, the sign-in gate and top bar with empty slots, "Added by" and team time.
7. **Part G.** The stand-in, Playwright config, the sign-in fixture, `dev:test`, `render.yaml`, `.env.example` and the scripts. Run `npm run check`, then `npm run build` and `npm start` against the development project (success criterion 6).

### Phase 2: search

1. **Part E.** Matching with its tests, then the box and dropdown.
2. **Part C's agent** puts the search box in the top bar.
3. **Part G.** `e2e/search.spec.ts`. Then `npm run check`.

### Phase 3: the user menu

1. **Part F.** Initials, the theme helper with System, the inline script, then the menu. Remove the dark mode button and its tests.
2. **Part C's agent** puts the menu in the top bar.
3. **Part G.** Update `e2e/theme.spec.ts`. Then `npm run check`.
4. **Part H.** Update `STATUS.md`. Run `ui-check` on the signed-in and signed-out screens in both themes.

## Risks

- **Postgres behaves differently from SQLite, and only SQLite is tested.** Three differences to check by hand on the development project: ordering by a nullable date (SQLite sorts nulls first, Postgres last), a seed that inserts explicit ids leaving the id sequences behind (the first new record would then collide), and the position lock. Look at every `order_by` on `close_date` and `follow_up_date`, and check how the seed assigns ids. If it sets them, the seed must advance the sequences on Postgres.
- **Row level security, the publishable key and the position lock can't be proved by the automated tests.** The tests are SQLite only (G4). The manual checks in `docs/specs/tooling.md` cover them: Supabase's own web API returns nothing with the publishable key, signed out and signed in, and two moves at once leave no shared positions. A unit test covers only that the row level security statements are issued for Postgres and not for SQLite.
- **The project may still use the legacy shared secret to sign tokens.** The backend checks asymmetric keys through the JWKS. A project on the old shared secret would reject every sign-in. Confirm the development project's JWKS lists a key before step 3.
- **`.env` must never reach `npm run check`.** `uv run --env-file` is only in `dev`, `start` and `seed`. Vite does read `.env` in every mode, including `e2e` and `test`, so Playwright's web server sets `SUPABASE_URL` explicitly (a variable in the environment beats the file). To verify, run `npm run check` with a bogus `.env` and with none. I also need to confirm that an exported variable beats the `.env` value under `uv run --env-file`, since the spec says it does.
- **Unit tests must stay under one second each.** Making the signing key is the likeliest slow step, so it uses EC P-256 once per session. Every test builds a migrated database, so `--durations` is checked after step 1. The real `supabase-js` is never imported in unit tests, and the client is created lazily because `createClient` throws without a URL. Run `pytest --durations=10` and Vitest's slow-test report at each phase end.
- **Moving "today" to the team timezone touches many places.** `clock.py` is used by the backend and seed, but the browser also has `new Date()` calls. Part D grep-checks for stragglers. A test fixes the instant near midnight in Kuala Lumpur, where UTC and the team zone give different dates.
- **The console guard (G5) will catch the refused sign-in.** The browser logs a failed sign-in request. The fixture allows only that one record, as the spec says, and nothing else.
- **A stale session after an expired or revoked token.** The backend doesn't call Supabase per request (U5), so a removed user keeps access until the token expires. This is accepted in the spec. The frontend still has to handle a 401 on any call by returning to sign-in without a loop.
- **The top bar changes every page's layout.** Pages may have their own headers. Part C reads `global.css` and `ui.css` first and checks all eight routes with `ui-check`, at 1280px wide.
- **Free-plan cold starts.** Render's first request after idle takes about a minute, so the e2e and manual checks must not time out on `GET /api/health`. This only matters for the final manual run on Render, which is a deployment step, not part of this plan.
- **`render.yaml` needs the Supabase settings at build time.** The frontend reads them when built, so changing one means a new deploy. The build command must run with them present, so they are marked as set in Render, not left out.

## Proof

Every unit test runs in under a second. The tests use SQLite files and the stand-in, never Supabase, and read no `.env`.

### Backend unit tests (pytest)

| File | Proves |
|---|---|
| `test_settings.py` | Each missing required setting stops the start with a message naming it (H5). The timezone is optional. `DATABASE_URL` forms for SQLite and Postgres are accepted. |
| `test_auth.py` | Every route in `app.routes` except `GET /api/health` answers 401 with no token, a malformed one, an expired one, one signed with another key, and one with the wrong issuer or audience (U5). The list comes from the app, so a new route can't escape. A good token passes. The user is the token's email, not a header or body field (U6). `GET /me` returns the email, the timezone and today's date. |
| `test_clock.py` | At a UTC instant just before midnight, `today()` and `now()` give the Kuala Lumpur date and time, not UTC (G8). |
| `test_migrations.py` | Migrations build a database matching the table definitions, including the new columns. Rows that existed before 0002 get "Sample data". Row level security statements are issued for Postgres and not for SQLite. |
| `test_added_by.py` | For all four resources: creating sets both fields to the user, editing changes only `updated_by`, marking a follow-up done and moving a deal change `updated_by` of that record only, renumbered cards and records unlinked by a delete keep theirs, a stage-change entry is added by the person who changed the stage (U10). API responses carry `created_by` and never `updated_by` (U11). |
| `test_seed.py` | Every sample record shows "Sample data" (U12). A new database is seeded once at startup and an emptied one stays empty. `npm run seed` refuses a Postgres URL and changes nothing (G2). |
| `test_static.py` | The built app is served at `/`. A record page address, such as `/deals/3`, returns `index.html`. An unknown `/api/...` address is a JSON 404, not the app. A file in `dist` is served as itself (H1). |
| `test_dashboard.py`, `test_deals.py`, `test_activities.py`, `test_organizations.py`, `test_contacts.py`, `test_move.py`, `test_health.py` | The existing cases still pass signed in. Late flags and monthly figures use the team date. Health answers without a token. |

### Frontend unit tests (Vitest)

| File | Proves |
|---|---|
| `lib/auth.test.ts`, `lib/api.test.ts` | The token goes in `Authorization`. A 401 signs out and clears the cache (U4, U8). |
| `features/account/SignInPage.test.tsx` | Fields and button. "Wrong email or password" for a refusal. "Can't reach the sign-in service. Try again." for a network failure (U3). |
| `App.test.tsx` | Signed out, any address shows the sign-in screen. After signing in, the opened address shows (U1). |
| `ui/TopBar.test.tsx` | Search at the left, menu at the right, and no icon rail or top bar on the sign-in screen. |
| `features/account/initials.test.ts` | `jane.doe@example.com` is JD, `sam@example.com` is S, and splits at dots, underscores, hyphens and plus signs (U9). |
| `features/account/UserMenu.test.tsx` | Shows the email, the three theme choices with a tick on the current one, and "Sign out" ends the session (U7, U8). |
| `lib/theme.test.ts` | Light by default. Unknown value means light. Saving and reading `light`, `dark` and `system`. System follows the device and a change in it while open (M1, M2). |
| `features/search/matching.test.ts` | Part of a name in any case. Name only, not other fields. Grouped. At most 5 each. Empty groups left out (S2, S3). |
| `features/search/SearchBox.test.tsx` | Results as you type. "No matches". Arrow keys, Enter and Escape. Choosing navigates and clears and closes. A record added, renamed or deleted is reflected (S4, S5). |
| `ui/RecordHead.test.tsx`, `features/activities/Timeline.test.tsx`, `features/dashboard/TodayColumn.test.tsx` | "Added by" and the email show (U11). |
| `lib/format.test.ts` | `teamToday` and `teamNow` use the set zone, not the browser's, at an instant where they differ (G8). |
| `ui/IconRail.test.tsx` | The rail has no theme button. |
| Existing suites | Table search still works (S6). The rest pass unchanged. |

### End-to-end tests (Playwright, against the stand-in and a SQLite database)

| File | Proves |
|---|---|
| `auth.spec.ts` | Signed out, every page shows the sign-in screen. A wrong password shows the message. Signing in lands on the address that was opened. A refresh and a browser restart keep the session. Sign out returns to the sign-in screen and the pages show no data. A request with no token to an API route gets 401 and to `/api/health` gets 200 (success criterion 2). |
| `search.spec.ts` | Typing part of an organization, a contact and a deal name in lower case finds each, and choosing one opens its page (criterion 4). |
| `theme.spec.ts` | Choosing Dark in the menu changes the whole app and survives a reload. System follows the device's colour scheme, and changes with it (criterion 5). |
| `organizations.spec.ts` | An organization made in the test shows "Added by" with the test user's email. A sample one shows "Sample data" (criterion 3). |
| `navigation.spec.ts`, `persistence.spec.ts`, and the other existing specs | Signed in, everything works as before (criterion 2): every section, add, edit and delete, the pipeline, the dashboard, persistence across a restart and the seed command. No console errors or warnings apart from the refused sign-in (G5). |

### Checks by hand against the development project (criteria 1 and 6)

- `npm run check` passes with the real `.env`, with a bogus one and with none, and never contacts Supabase.
- `npm run build`, then `npm start`: the built app signs in against the development project, runs on Postgres, and the first start created the tables with row level security and the sample data, once.
- Supabase's own web API, called with the publishable key signed out and signed in, returns no rows and changes nothing.
- Two card moves at the same moment leave no shared positions (P9).
- A restart of `npm start` does not seed again, and `npm run seed` refuses the Postgres `DATABASE_URL`.
- `ui-check` on the sign-in screen, the top bar, the search results and the open menu, in light and dark, at 1280px wide.
