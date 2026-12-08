# Architecture

```
development:  browser --> Vite :5173 (proxies /api) --> FastAPI :8000 --> Postgres on Supabase
deployed:     browser --> FastAPI on Render (built frontend and /api)  --> Postgres on Supabase
sign-in:      browser --> Supabase Auth
```

- **Backend** (`backend/`): FastAPI app, SQLAlchemy Core tables, Pydantic models for requests and responses. Dashboard figures are computed in the backend. The code is grouped by business area, so the ERP can later sit beside the CRM:
  ```
  backend/
    main.py          the app: mounts each area's routers, applies migrations, seeds a new database,
                     serves the built frontend
    settings.py      the settings read from the environment
    auth.py          checks the token and gives each request its user
    db.py            engine, table definitions (one MetaData), the only database-specific code
    clock.py         today() and now() in the team timezone, so tests can fix the date
    seed.py          sample data
    migrations/      Alembic: env.py and versions/
    crm/
      stages.py      stage order, default probabilities, furthest stage
      organizations.py, contacts.py, deals.py, activities.py, dashboard.py
                     one module per resource: its router, its Pydantic models, its queries and rules
    tests/
  ```
  A later area (for example `backend/erp/`) adds its own folder and its own tables in `db.py`, and `main.py` mounts its routers.
- **Frontend** (`frontend/`): React, TypeScript, Vite. Pages fetch through TanStack Query, so a change refreshes everything that shows it. Code is grouped by feature (see Frontend structure).
- **Theme**: what is shown is the `data-theme` attribute (`light` or `dark`) on `<html>`; for System it comes from the device's `prefers-color-scheme`. `styles/tokens.css` defines every colour token for light under `:root` and overrides them for dark under `[data-theme="dark"]`. Components and Recharts props use the tokens (`var(--ink)`), never a colour value, so a mode needs no per-component code. A small inline script in `index.html` reads localStorage and sets the attribute before the first paint (M3).
- **Data**: Postgres on Supabase, through SQLAlchemy Core with the psycopg driver. Tests use temporary SQLite files, named by `DATABASE_URL`. SQLite foreign keys are turned on for each connection.
- **Access**: every router but the health check requires a signed-in user (see `accounts.md`). FastAPI's `/docs`, `/redoc` and `/openapi.json` are turned off.
- **Migrations**: the database schema is created and changed only by Alembic migrations, never by `create_all`, so a later version can add or change columns without losing the team's data. The backend applies any pending migrations when it starts. Every schema change comes with a new migration. Batch mode is on in `env.py`, since SQLite can't alter some columns in place. Migrations run on both SQLite and Postgres, and on Postgres turn row level security on for every table, Alembic's version table included.

## Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Data tables (sort, search) | TanStack Table |
| Charts (line, bars, donut, funnel) | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Dialogs, dropdowns, menus, selects | Radix UI primitives |
| Searchable dropdown | cmdk, inside a Radix popover |
| Icons | Lucide React |
| Dates | date-fns |
| Fonts | `@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource-variable/jetbrains-mono` |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, Uvicorn, SQLAlchemy Core, Pydantic |
| Database migrations | Alembic |
| Postgres driver | psycopg |
| Checking sign-in tokens | PyJWT |
| Sign-in in the browser | `@supabase/supabase-js` |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |
| Code checks | Prettier, ESLint (typescript-eslint, React Hooks, jsx-a11y), tsc (TypeScript 6.0, the newest typescript-eslint supports), ruff, ty, gitleaks |

## Data model

All IDs are integers. Columns use SQLAlchemy's own types, not text stand-ins: `Date` for dates (`close_date`, `follow_up_date`), `DateTime` for times (`occurred_at`, `created_at`), `Boolean` for `done`, `Integer` for money and probability. These work on SQLite and map to native Postgres types. Times are stored without a zone, as team time (G8). The API sends dates as `YYYY-MM-DD` and times as ISO 8601.

After a contact or deal is deleted, activities with neither link are deleted (R8).

## API

All under `/api`, JSON in and out. All but `GET /health` need a signed-in user (U5).

| Method and path | Purpose |
|---|---|
| `GET /health` | Health check, open to anyone |

Errors come back as FastAPI's standard `{"detail": ...}` with 401, 404 or 422. A `null` for a required field is refused with a 422.

The search and sorting in tables happen in the browser, since a small team's data fits easily in memory. So does the top bar search. The frontend shows the backend's `late` flag rather than working it out again.

## Frontend structure

Grouped by feature. Each feature folder holds its own pages, query hooks and the components only it uses. `ui/` holds the parts any feature can use and that know nothing about CRM.

```
frontend/src/
  main.tsx, App.tsx          fonts, query client, routes, layout
  lib/                       api (fetch, token and errors), auth (the Supabase client and
                             session), format (money, dates), theme (read, set and
                             remember the choice)
  ui/                        IconRail, TopBar, DataTable, Dialog, ConfirmDelete,
                             EntityPicker, form fields, Money
  styles/                    tokens.css, global.css
  features/
    account/                 SignInPage, UserMenu, api (the signed-in user)
    search/                  SearchBox, matching
    organizations/           OrganizationsPage, OrganizationPage, OrganizationForm, api
    contacts/                ContactsPage, ContactPage, ContactForm, api
    deals/                   DealsPage, DealPage, DealForm, StageBadge, LateTag,
                             stages (order, colours, probabilities), api
    activities/              Timeline, ActivityForm, api
    pipeline/                PipelinePage, DealCard, ProbabilityRing, board (moving a card,
                             column totals)
    dashboard/               DashboardPage, TodayColumn, the chart panels, api
```

A feature may import from `ui/`, `lib/` and another feature's exports. `ui/` and `lib/` never import from `features/`. A later area such as invoices adds a folder under `features/`. `TopBar` only lays out what it is given; `App.tsx` puts the search box and user menu in it.

Routes: `/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.
