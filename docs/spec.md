# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows and how it's built. It is the source of truth for the product. Each change to the product updates this spec, so it always matches the code. The stack is in `docs/TECH_STACK.md`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for one person, running on their own computer: a private Salesforce that does the everyday CRM essentials really well. It is sharp, modern and professional, and a pleasure to use.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance.
- **Organizations**: the companies we do business with.
- **Contacts**: the people we deal with, including leads and customers.
- **Deals**: the potential sales.
- **Pipeline**: the deals as cards on a board, one column per stage.

It keeps four kinds of record:

- **Organization**: a company we do business with. It has many contacts and many deals.
- **Contact**: a person we deal with, with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale, at one of six stages: New, Qualified, Proposal, Negotiation, Won or Lost. Values are in US dollars.
- **Activity**: something that happened, or needs to happen, with a contact or deal: a note, call or email, optionally with a follow-up date. Stage changes are recorded as activities too.

### Users and systems

- One salesperson, using Accountable on their own computer every day.
- No other systems are involved.

### Constraints

- It runs locally with one documented command that works on Mac, Linux and Windows, and needs no internet connection to use. Installing it needs the internet once.
- Every change is kept: it's still there after a browser refresh and after a restart.
- One documented command resets the data to the sample data.
- Light and dark modes, light by default, designed for a laptop or desktop screen, 1280 px wide and up.
- The look follows Accountable's brand guidelines (the `brand` skill in `.claude/skills/brand/`), which take priority over any general design guidance.

### Not included

Sign-in, user accounts or several users; a mode that follows the device's own dark mode setting; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data; making Accountable available beyond the computer it runs on.

## Requirements

Each requirement has an ID that tests and `docs/STATUS.md` can refer to.

### General

- **G1** `npm run dev` starts the backend and frontend and prints the address to open. The browser lands on the Dashboard.
- **G2** `npm run seed` deletes the data and fills it with fresh sample data. When the backend starts and its migrations have just created a new database, it fills it the same way. A database the user has emptied stays empty.
- **G3** Every change is saved to the SQLite database as it's made. A refresh or a restart shows it.
- **G4** `npm test` runs the frontend, backend and end-to-end tests against a database of their own.
- **G5** No errors or warnings in the browser console on any screen.
- **G6** Money is shown in US dollars with the currency, such as `$48,000` with a `USD` column heading or `$48k` on charts. Figures use JetBrains Mono with tabular digits.
- **G7** Dates are shown as `5 Dec 2026`. Activity times are shown as `5 Dec 2026, 14:30`.
- **G8** "Today" is the computer's local date. The backend and the browser run on the same machine, so they agree.
- **G9** The fonts are bundled with the app through Fontsource packages, so nothing loads from the internet at run time.

### Dark mode

- **M1** A toggle at the bottom of the icon rail, so on every page, switches between light and dark mode. It shows a moon in light mode and a sun in dark mode, and its label and tooltip say what a click does: "Dark mode" or "Light mode".
- **M2** Light is the default. The choice is kept in the browser's localStorage, under `accountable-theme`, so it survives a refresh and a restart. It is not stored in the database. A missing or unknown value means light. The device's own setting is ignored.
- **M3** The mode is applied before the first paint, so a user who chose dark never sees a flash of light.
- **M4** Every screen follows the mode: pages, tables, forms, dialogs, dropdowns, error messages, charts and the board. The mode changes at once, without a reload, and without a request to the backend.
- **M5** Light mode looks as it did before this feature, apart from the toggle and the contrast fixes in M6: `--ink-muted` (Midnight at 70%, was 60%), `--primary-text` (`#037A5A`, was `#04A57B`) and the new `--alert-text` (`#C41F4A`), which replaces `--alert` wherever Raspberry is used as text.
- **M6** Both modes follow one contrast rule. Text on the page or a panel is at least 4.5:1. Chart segments, rings, bars and icons are at least 3:1 against the panel. Bold labels on stage and alert fills (tags, column headings, buttons) are at least 3:1, because the brand puts white text on Cerulean (3.96:1) and Raspberry (3.62:1). Stage and alert fills keep their hues; only text that would fall short uses a darker (light mode) or lighter (dark mode) shade (`--primary-text`, `--alert-text`), and in dark mode Negotiation uses a lighter blue.

### Tables (Organizations, Contacts, Deals)

- **T1** A search box filters rows as you type, matching any text column, case ignored.
- **T2** Clicking a column heading sorts by it. A second click reverses the order. An arrow shows the sorted column.
- **T3** An "Add" button opens a form in a dialog. Saving adds the row and shows it straight away. This is how a new deal, lead or customer is added.
- **T4** Each row has Edit and Delete. Edit opens the same form, filled in. Clicking the row elsewhere opens the record's page.
- **T5** Delete opens a confirm dialog that names the record and says what happens to linked records, with counts. For example: "Northwind Traders has 4 contacts and 3 deals. They'll be kept, without an organization. 2 activities will be deleted."
- **T6** An empty search result shows "No matches" and a way to clear the search.
- **T7** Contacts can be filtered by status: All, Lead, Qualified, Customer.

### Records and rules

- **R1** Organization: name (required), website, industry, notes. Its page lists its contacts and deals.
- **R2** Contact: name (required), email, phone, job title, organization (optional), status (lead, qualified or customer; starts as lead). Its page shows its organization, its deals and its timeline.
- **R3** Deal: name (required), organization (required), main contact, stage (required), value in USD (required, 0 or more), probability of close (0 to 100), expected or actual close date. Its page shows its details and its timeline.
- **R4** Stage probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A deal takes its new stage's probability when its stage changes. A probability set by hand is kept until the stage changes.
- **R5** Moving a deal to Won or Lost sets its close date to today, which can then be edited. Moving it back to an open stage keeps the date.
- **R6** A deal is **late** when its stage is open (not Won or Lost) and its close date is before today. Late deals show a Raspberry "Late" tag in the Deals table. On the board, a late card has a faint Raspberry tint and shows "Late · 28 Nov" in Raspberry in place of its date.
- **R7** Expected revenue of a deal is value times probability. Open pipeline totals include only open stages.
- **R8** Deleting keeps linked records and unlinks them. Deleting an organization clears it from its contacts and deals. Deleting a contact clears it as main contact on its deals and from its activities. Deleting a deal clears it from its activities. An activity left with neither a contact nor a deal is deleted.
- **R9** A contact's organization field and a deal's organization and contact fields are searchable dropdowns. When a deal's organization is chosen, its contacts are listed first.
- **R10** When the edit form changes a deal's stage and the user also changed the probability or close date in the same save, the user's value wins over R4 and R5. The form sends the probability and close date only when the user changed them, and the backend treats any value sent as set by hand. A drag on the board always applies R4 and R5.
- **R11** A deal left without an organization (because the organization was deleted) shows "No organization" in muted text. The organization is required again the next time the deal is edited.
- **R12** When a deal's stage changes outside the board, it goes to the top of its new column. A deal added from the Deals table goes to the top of its column too.
- **R13** Each deal records the furthest open stage it has reached (`furthest_stage`). It only moves forward. The funnel (D5) uses it.

### Activities and timelines

- **A1** From a contact or deal page, "Log activity" opens a form: type (note, call or email), description (required), when it happened (defaults to now), optional follow-up date. Logged from a deal, the deal's main contact is linked too, and that can be unticked.
- **A2** Activities can be edited and deleted from the timeline. Deleting asks first.
- **A3** A timeline lists everything linked to the record, newest first: activities, follow-ups and stage changes. Each entry shows its type icon, description, time, and the other record it's linked to.
- **A4** Any stage change, from the board or the edit form, including to Won or Lost, adds a `stage_change` entry such as "Moved from Proposal to Negotiation", linked to the deal and its main contact at the time, so it appears in both timelines and in the dashboard's recent activity. Creating a deal doesn't add one. Stage-change entries can't be edited or deleted by hand.
- **A5** A follow-up is a task until it's marked done. It can be marked done from the timeline and from the dashboard.

### Dashboard

- **D1** Four headline figures in one band: open pipeline value (with a bar split by stage), expected revenue (with its share of open value), revenue won this month (with the change on last month, month to date), and deals won this month (with lost this month and won last month).
- **D2** A line chart of revenue won per month over the last 12 months, including this one, by close date of Won deals, with the 12-month total.
- **D3** A bar chart of deals won and lost per month over the same 12 months.
- **D4** A pipeline visual: a donut of open value by stage, with the open value and expected revenue in its middle, and a legend giving each stage's count, value and expected revenue.
- **D5** A sales funnel: a funnel shape of the value reaching each stage from New to Won, with each step's share of the one before. A deal's value counts at every stage up to its `furthest_stage` (R13), so a Lost deal counts at the stages it reached before it was lost. Won deals count at every stage.
- **D6** Follow-ups, in the Today column: the overdue ones (due before today, Raspberry) and the upcoming ones (due in the next 7 days), each with a checkbox that marks it done and a link to its contact or deal. Done follow-ups are left out.
- **D7** Recent activity, in the Today column: the 10 latest entries, stage changes included, each linking to its record. An entry whose deal was deleted links to its contact.
- **D8** All figures are computed from the database on each visit. Marking a deal Won or adding a follow-up shows up next time the dashboard loads.

### Pipeline

- **P1** Six columns in stage order: New, Qualified, Proposal, Negotiation, Won, Lost. All deals, including every closed one, are on the board.
- **P2** A card shows the deal name, organization, value, close date, and its probability as a small ring in the stage colour. A late card is marked as in R6. Clicking it opens the deal's page.
- **P3** Dragging a card to another column changes the stage (applying R4, R5 and A4). Dragging within or across columns drops it exactly where it's let go, and it stays there after a refresh.
- **P4** The page heading shows the number of open deals, open value and expected revenue, and a bar under it shows each open stage's share of open value. Each column heading shows its count, total value and expected revenue. The Won heading's count and value cover the last 12 months, labelled "Last 12 months"; older Won deals still show as cards. The Lost heading says "Not counted". All update as soon as a card moves, before the server replies.
- **P5** Each column ends with an "Add deal" button that opens the deal form with that stage set.
- **P6** Dragging works with mouse and keyboard.
- **P7** If saving a move fails, the card goes back and an error message shows.
- **P8** Every column scrolls on its own, and its coloured heading always shows the count and totals.

## Design

### Architecture

```
browser  --(Vite dev server :5173, proxies /api)-->  FastAPI :8000  -->  SQLite file data/accountable.db
```

- **Backend** (`backend/`): FastAPI app, SQLAlchemy Core tables, Pydantic models for requests and responses. Dashboard figures are computed in the backend. The code is grouped by business area, so the ERP can later sit beside the CRM:
  ```
  backend/
    main.py          the app: mounts each area's routers, applies migrations, seeds a new database
    db.py            engine, table definitions (one MetaData), the only SQLite-specific code
    clock.py         today() and now(), so tests can fix the date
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
- **Theme**: the mode is the `data-theme` attribute (`light` or `dark`) on `<html>`. `styles/tokens.css` defines every colour token for light under `:root` and overrides them for dark under `[data-theme="dark"]`. Components and Recharts props use the tokens (`var(--ink)`), never a colour value, so a mode needs no per-component code. A small inline script in `index.html` reads localStorage and sets the attribute before the first paint (M3). No new dependency.
- **Data**: `data/accountable.db`, ignored by git. Tests use a temporary file set by the `ACCOUNTABLE_DB` environment variable.
- **Migrations**: the database schema is created and changed only by Alembic migrations, never by `create_all`, so a later version can add or change columns without losing the user's data. The backend applies any pending migrations when it starts. Every schema change comes with a new migration. Batch mode is on in `env.py`, since SQLite can't alter some columns in place.

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Data tables (sort, search) | TanStack Table |
| Charts (line, bars, donut, funnel) | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Dialogs, dropdowns, selects | Radix UI primitives |
| Searchable dropdown | cmdk, inside a Radix popover |
| Icons | Lucide React |
| Dates | date-fns |
| Fonts | `@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource-variable/jetbrains-mono` |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, Uvicorn, SQLAlchemy Core, Pydantic |
| Database migrations | Alembic |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |
| Code checks | Prettier, ESLint (typescript-eslint, React Hooks, jsx-a11y), tsc (TypeScript 6.0, the newest typescript-eslint supports), ruff, ty, gitleaks |

### Data model

All IDs are integers. Columns use SQLAlchemy's own types, not text stand-ins: `Date` for dates (`close_date`, `follow_up_date`), `DateTime` for times (`occurred_at`, `created_at`), `Boolean` for `done`, `Integer` for money and probability. These work on SQLite now and map to native Postgres types when Supabase arrives. The API sends dates as `YYYY-MM-DD` and times as ISO 8601.

**organizations**: `id`, `name`, `website`, `industry`, `notes`, `created_at`

**contacts**: `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (nullable, set null on delete), `status` (`lead` | `qualified` | `customer`), `created_at`

**deals**: `id`, `name`, `organization_id` (nullable, set null on delete), `contact_id` (nullable, set null on delete), `stage` (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value` (whole dollars), `probability` (0 to 100), `close_date` (nullable), `position` (order within its column), `furthest_stage` (an open stage), `created_at`

**activities**: `id`, `type` (`note` | `call` | `email` | `stage_change`), `description`, `occurred_at`, `contact_id` (nullable, set null on delete), `deal_id` (nullable, set null on delete), `follow_up_date` (nullable), `done` (boolean), `created_at`

After a contact or deal is deleted, activities with neither link are deleted (R8). SQLite foreign keys are turned on for each connection.

### API

All under `/api`, JSON in and out.

| Method and path | Purpose |
|---|---|
| `GET /health` | Health check |
| `GET /organizations` | List, each with its contact and deal counts |
| `POST /organizations`, `PATCH /organizations/{id}`, `DELETE /organizations/{id}` | Create, update, delete |
| `GET /organizations/{id}` | One, with its contacts and deals |
| `GET /organizations/{id}/delete-impact` | Counts for the confirm dialog |
| `GET /contacts?status=` | List, with organization name |
| `POST`, `PATCH`, `DELETE /contacts/{id}`, `GET /contacts/{id}` | As above; one includes organization, deals and timeline |
| `GET /contacts/{id}/delete-impact` | Counts for the confirm dialog |
| `GET /deals` | List, with organization and contact names, expected revenue and `late` |
| `POST`, `PATCH`, `DELETE /deals/{id}`, `GET /deals/{id}` | As above; one includes timeline. `PATCH` applies R4, R5, R10, A4 |
| `GET /deals/{id}/delete-impact` | Counts for the confirm dialog |
| `POST /deals/{id}/move` | Body `{stage, index}`. Sets stage and place in the column and renumbers both columns |
| `POST /activities`, `PATCH /activities/{id}`, `DELETE /activities/{id}` | Log, edit (including marking done), delete. `stage_change` entries refuse edit and delete |
| `GET /dashboard` | All dashboard figures, follow-ups and recent activity in one response |

Errors come back as FastAPI's standard `{"detail": ...}` with 404 or 422. A `null` for a required field is refused with a 422.

The search and sorting in tables happen in the browser, since one person's data fits easily in memory. The frontend shows the backend's `late` flag rather than working it out again.

### Frontend structure

Grouped by feature. Each feature folder holds its own pages, query hooks and the components only it uses. `ui/` holds the parts any feature can use and that know nothing about CRM.

```
frontend/src/
  main.tsx, App.tsx          fonts, query client, routes, layout
  lib/                       api (fetch and errors), format (money, dates),
                             theme (read, set and remember the mode)
  ui/                        IconRail, ThemeToggle, DataTable, Dialog, ConfirmDelete,
                             EntityPicker, form fields, Money
  styles/                    tokens.css, global.css
  features/
    organizations/           OrganizationsPage, OrganizationPage, OrganizationForm, api
    contacts/                ContactsPage, ContactPage, ContactForm, api
    deals/                   DealsPage, DealPage, DealForm, StageBadge, LateTag,
                             stages (order, colours, probabilities), api
    activities/              Timeline, ActivityForm, api
    pipeline/                PipelinePage, DealCard, ProbabilityRing, board (moving a card,
                             column totals)
    dashboard/               DashboardPage, TodayColumn, the chart panels, api
```

A feature may import from `ui/`, `lib/` and another feature's exports. `ui/` and `lib/` never import from `features/`. A later area such as invoices adds a folder under `features/`.

Routes: `/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.

### Visual design

The brand guidelines come first. The reference is mockup C: `docs/mockups/c-dashboard.html` and `docs/mockups/c-pipeline.html`, with screenshots beside them: a slim icon rail, a "Today" column on the Dashboard, and a dense board with coloured column headings. Mockups A and B in the same folder are for reference only. Where this section and the mockup disagree, this section wins.

**Tokens**

Every colour is a token, defined once for each mode in `styles/tokens.css` (see Theme). Light is the default and keeps its brand colours; only three tokens changed for contrast (M5). Dark follows the brand skill: page `#04232E`, Midnight panels and cards, Sea Mist ink.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F0F4F5` | `#04232E` | Page background |
| `--panel` | `#FFFFFF` | `#073B4C` Midnight | Panels, table, dialogs, the rail |
| `--ink` | `#073B4C` Midnight | `#CDD8DB` Sea Mist | Text |
| `--ink-muted` | Midnight at 70% | Sea Mist at 70% | Secondary text, column headings |
| `--line` | Midnight at 8% | Sea Mist at 10% | Row dividers inside tables only |
| `--primary` | `#06D6A0` Sea Green | same | Primary buttons (Midnight text), Won |
| `--primary-text` | `#037A5A` | `#06D6A0` | Sea Green for small text and links: darkened on light, the full colour on dark |
| `--secondary` | `#FFC145` Marigold | same | Qualified |
| `--tertiary` | `#F78C6B` Coral | same | Proposal |
| `--info` | `#118AB2` Cerulean | same | New, info notes (white text) |
| `--info-deep` | `#0B6E8F` | `#2E9FC6` | Negotiation. Text on it: `--info-deep-ink` |
| `--info-deep-ink` | `#FFFFFF` | `#073B4C` | Text on Negotiation (tags, column heading) |
| `--alert` | `#EF476F` Raspberry | same | Late tag, delete button, overdue checkbox (white text), alert fills |
| `--alert-text` | `#C41F4A` | `#F77C95` | Raspberry as text: late dates, overdue follow-ups, a fall on last month, errors |
| `--lost` | `#9CB1B7` (Midnight at 35% on white) | same | Lost |
| `--card-lift` | `#FFFFFF` | `#0A3343` | A card while it is dragged |
| `--tooltip-bg`, `--tooltip-ink` | `#073B4C`, `#FFFFFF` | `#CDD8DB`, `#073B4C` | Chart tooltips |
| `--midnight` | `#073B4C` | same | Text and fills that stay Midnight in both modes: the rail mark, the active rail icon, primary button text, Qualified and Customer tags |
| `--on-ink`, `--on-alert` | `#FFFFFF`, `#FFFFFF` | `#073B4C`, `#FFFFFF` | Text on an `--ink` fill (the chosen filter) and on an `--alert` fill |
| `--tag-lead-bg`, `--tag-lead-ink` | `#118AB2` at 14%, `#0B6E8F` | `#2E9FC6` at 22%, `#8FD4EE` | Lead tag (4.9:1 light, 5.4:1 dark) |
| `--act-note`, `--act-call`, `--act-email`, `--act-stage` (and `-bg` tints) | `#B07A00`, `#0B6E8F`, `#C2552F`, `#04A57B` | `#FFC145`, `#7FCDEA`, `#FA9F85`, `#06D6A0` | Activity icons (4.6:1 or better in dark) |
| `--card-lift-edge` | transparent | Sea Mist at 35% | A 1px edge on a dragged card, because `#0A3343` is only 1.1:1 from the Midnight column |
| `--stage-*-fill`, `--stage-*-ink` | the stage colours above | same, except Negotiation | One pair per stage; `stages.ts` returns these as `var()` strings |
| `--hover-tint`, `--field-border`, `--box-border`, `--dash-border`, `--focus-ring`, `--ring-track`, `--late-tint`, `--error-tint`, `--drop-gap`, `--count-pill`, `--chart-cursor` | Midnight or Cerulean tints | Sea Mist or Cerulean tints | Small tints for hover, borders, focus, rings, late cards, error banners and chart cursors |
| `--overlay` | Midnight at 40% | Black at 60% | Behind dialogs |
| `--shadow` | `0 1px 2px rgba(7,59,76,.05), 0 6px 18px rgba(7,59,76,.06)` | `0 1px 2px rgba(0,0,0,.4), 0 6px 18px rgba(0,0,0,.4)` | Panels, columns and the rail, instead of outlines |
| `--radius` | 16px panels and columns, 10px cards, buttons and inputs, 12px icon-rail items, 999px tags | same | |

In dark mode a panel is separated from the page by its colour (Midnight on `#04232E`, 1.35:1), not by its shadow or an outline. Cards on the board sit on `--bg`, so they are darker than their Midnight column. Contrast, measured: on `--panel` (and on `--bg`), `--ink` is 8.3:1 (11.2:1); `--ink-muted` 4.9:1 (6.6:1); `--primary-text` 6.4:1 (8.7:1); `--alert-text` 4.8:1 (6.4:1), and 6.1:1 on a late card. In light mode on white (and on `--bg`), `--ink-muted` is 4.9:1 (4.7:1), `--primary-text` 5.3:1 (4.8:1) and `--alert-text` 5.8:1 (4.7:1 on a late card). Chart colours on the dark panel: Cerulean 3.1:1, Negotiation 4.0:1, Coral 5.1:1, Sea Green 6.4:1, Lost 5.4:1, Marigold 7.5:1.

**Stage colours.** The brand gives five colours for things side by side, and Raspberry is also the alert colour. So: New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is the deeper Cerulean (`--info-deep`; a lighter blue in dark mode, where the deep one would vanish on Midnight), Won is Sea Green, Lost is the muted Midnight grey (`--lost`). Raspberry is kept for late deals and overdue follow-ups, so alerts can't be mistaken for a stage. Marigold and Coral are close for colour-blind eyes and three colours are light on white, so every stage segment has a gap in the panel colour and a visible name label or legend entry.

Panels have rounded corners, a soft shadow and no outline. No borders on one edge of a panel and no line across the top of the page. Gradients only as a faint fill under the line chart.

**Type.** Instrument Sans for headings and body: page titles 26px semibold, panel titles 15px semibold, body 14px. Instrument Serif in one place: italic, beside the Dashboard title, "Your sales, at a glance." JetBrains Mono for money, percentages, counts and dates, and for chart axes.

**Layout.** A fixed icon rail 76px wide on the left, full height, in `--panel`, with a soft shadow. At the top, the Accountable mark: a Midnight rounded square with a Sea Green "A" (the same in both modes). Below it, one 48px item per section with a Lucide icon and a short label under it: Home, Pipeline, Deals, Contacts, Orgs. The current item is a Sea Green rounded square with Midnight icon; the others are `--ink-muted`. At the bottom of the rail, apart from the section items, is the mode toggle (M1): a 48px item like the others, with a Lucide `Moon` or `Sun` icon and the label "Dark" or "Light" under it. It is never shown as the current item. The main area has a page heading row (title on the left; figures, search and the Add button on the right) and a 20px grid of panels.

**Dashboard.** Three columns: the rail, the main area, and a "Today" column in `--panel`, 360px wide on the right, full height.
- Heading row: "Dashboard" with the serif line beside it; today's date ("Saturday 5 Dec 2026") and "+ Add deal" on the right.
- Headline band: one panel split into four by thin dividers. Each part has a muted label, a big Mono figure (30px), a thin meter bar and a one-line note. Expected revenue is in `--primary-text`; a fall on last month is in `--alert-text`.
- Second row, about 8 to 7 (mockup C's proportions, so the donut legend fits its full dollar values): the revenue line chart (Sea Green line, faint fill, the highest month labelled in a tooltip (`--tooltip-bg`), the 12-month total top right) beside the open pipeline donut and its legend. Below about 1400 px wide the legend moves under the donut.
- Third row, 2 to 3: won and lost bars (Sea Green and Lost grey) beside the funnel, drawn as stacked trapezoids in stage colours with their value inside and the stage name and step share to the right.
- Today column: "Today, 5 Dec" title, then three sections with small uppercase headings and counts: Overdue (`--alert-text` heading and dates, `--alert` checkboxes), Next 7 days, and Recent activity. A follow-up is a checkbox, its text, a link to its record and its due date. A recent entry has a tinted type icon, its text or deal name, stage tags for stage changes, a link and a time.
- Charts use the stage colours, gridlines at `--line` and Mono axis labels in `--ink-muted`. Recharts gets its colours as `var(--token)` strings, so charts follow the mode with no extra code.

**Tables.** A `--panel` panel, 48px rows, row dividers at `--line`, headings in small muted uppercase. Money right-aligned in Mono. Stage and status shown as pill tags in their colours. Row actions (Edit, Delete) as icon buttons that show on row hover and on focus. The contacts status filter is a segmented control.

**Record pages.** A heading panel with the name, key facts and Edit and Delete buttons. Then two columns: linked records on the left (organization, contacts, deals as compact lists) and the timeline on the right with a "Log activity" button. Timeline entries have a coloured type icon on a vertical line; stage changes show both stage tags; follow-ups show their due date, in Raspberry when overdue, with a Done checkbox.

**Pipeline.** A heading row: "Pipeline" on the left; open deals, open value, expected revenue (in `--primary-text`) and "+ Add deal" on the right. Below it, a slim panel with a rounded bar split by each open stage's share of open value, and the hint "Drag a card to change its stage or its place". Then six equal columns, each a `--panel` panel:
- The column heading is filled with the stage colour and its ink: the stage name in bold, the count in a small pill, the total value in Mono 18px, and the expected revenue (or "Last 12 months" / "Not counted") under it.
- Cards sit inside the column on `--bg`, 10px radius, no shadow: the deal name in semibold 13px, the organization muted, the probability ring top right, and the value and close date ("8 Apr '27") on the bottom line.
- A late card is tinted Raspberry at 8% and shows "Late · 28 Nov" in `--alert-text`.
- Won and Lost show "N more below" when the column scrolls.
- Each column ends with a dashed "+ Add deal" button.
- While dragging, the card takes the `--card-lift` colour, lifts with a larger shadow and tilts slightly, and the drop spot shows as a Sea Green tinted gap.

**Forms and dialogs.** Radix dialogs on the `--overlay` colour, 520px wide, in `--panel`. Labels above fields; required fields marked. Primary action in Sea Green, delete in Raspberry. Errors in plain words under the field in `--alert-text`, such as "Enter a name".

**Copy.** Plain business English, short labels, no exclamation marks. Empty states say what to do next, such as "No follow-ups due. Log one from a contact or deal."

### Sample data

Created by `backend/seed.py` relative to the seeding day, so it never goes stale: there are always recent wins, upcoming closes, late deals and overdue follow-ups.

- 12 organizations across software, manufacturing, retail, healthcare, finance, logistics and hospitality.
- About 36 contacts: roughly a third each lead, qualified and customer, a few with no organization.
- About 45 deals: Won and Lost deals spread over the last 12 months (more won than lost, rising over time so the line chart has a shape), open deals at every stage with close dates over the next 4 months, and 4 or 5 late ones. Values from $3,000 to $120,000. Each deal's `furthest_stage` matches the history the seed creates.
- About 120 activities: notes, calls and emails over the last 3 months, stage-change entries that match each deal's history, about 6 follow-ups due in the next 7 days, 4 overdue, and some done.

The seed uses a fixed random seed, so the data is the same each time apart from the dates. It applies any pending migrations, then empties and refills the tables; it never drops the schema.

### Commands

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
- CI (`.github/workflows/ci.yml`): on every push to any branch, one `check` job scans the repo with gitleaks first, then installs Node and uv and runs `npm run check` with the runner's Google Chrome. If it fails, it uploads the Playwright HTML report and traces. It uses no secrets.

`docs/STATUS.md` lists the prerequisites (Node.js, uv, and Google Chrome for the end-to-end tests) and the one-time `npm install`. After that, everything works offline.

### Testing

- **Backend (pytest)**: migrations build an empty database that matches the table definitions; CRUD for each resource; delete unlinking (R8); stage defaults and hand-set values (R4, R5, R10); stage-change entries (A4); move and positions (P3); late flag (R6); `furthest_stage` (R13); every dashboard figure against a small known dataset with today fixed; the seed's coverage.
- **Frontend (Vitest)**: money and date formatting, the theme helper (default light, saving and reading the choice, ignoring an unknown value) and the toggle, stage helpers, moving a card and column totals, tables (search, sort, no matches), the delete dialog, cards and the activity form.
- **End to end (Playwright Test, installed Chrome)**: each spec resets to the sample data and fails on any console error or warning. They cover landing on the Dashboard with sample data; add, search, sort, edit and delete on each table; the contact status filter; dragging a card to another column and within a column, then refreshing; adding a deal in a column; logging a follow-up and seeing it on the Dashboard; marking a deal Won and seeing the Dashboard change; persistence across a restart and the seed command; the dark mode toggle switching the whole app and the choice surviving a reload. The e2e servers use their own ports, database and Vite cache, so `npm test` works while `npm run dev` is running.
