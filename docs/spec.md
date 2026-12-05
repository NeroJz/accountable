# Spec: the Accountable MVP

What we're building is set out in `docs/intent.md`, and the stack in `docs/TECH_STACK.md`. This spec turns them into requirements and a design. Where they leave something open, this spec decides it and says so.

## Concerns

These are risks or gaps in the intent. Each one has a proposed answer, which the rest of this spec follows. Change any you disagree with before building starts.

1. **Offline fonts.** The brand fonts come from Google Fonts, but the app must work with no internet connection. *Proposed:* bundle the three fonts with the app through npm packages (`@fontsource-variable/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource-variable/jetbrains-mono`), so nothing loads from Google at run time.
2. **"No internet" and first install.** Installing dependencies (`npm install`, `uv sync`) needs the internet once. Someone non-technical also needs Node.js and uv installed first. *Proposed:* `docs/STATUS.md` lists the prerequisites and a one-time `npm install`. After that, `npm run dev` works offline. `npm run dev` runs `uv sync` itself, so the only one-time step is `npm install`.
3. **Six stages, five brand colours.** The brand gives five colours for things side by side, and red (Raspberry) is also the alert colour, which late deals need. *Proposed:* New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is a deeper Cerulean (`#0B6E8F`), Won is Sea Green, Lost is a muted Midnight grey. Raspberry is kept for late deals and overdue follow-ups, so alerts can't be mistaken for a stage.
4. **Deals left without an organization.** A deal needs an organization when it's created, but deleting that organization leaves the deal with none. *Proposed:* the deal shows "No organization" in muted text. The organization is required again the next time the deal is edited.
5. **The sales funnel needs history.** "How much value reaches each stage" means counting a deal at every stage it has been through, not only where it is now. A Lost deal also reached some stages before it was lost. *Proposed:* each deal records the furthest open stage it has reached (`furthest_stage`). The funnel counts a deal's value at every stage up to that one, and Won deals count at every stage. The sample data sets this field to match the history it creates.
6. **Stage-change entries are not activities the user wrote.** *Proposed:* they're stored with the activities, as their own type (`stage_change`). They can't be edited or deleted by hand. They're linked to the deal and to its main contact at the time, so they appear in both timelines.
7. **Hand-set values when the stage changes in the edit form.** The intent says a deal takes its new stage's probability, and gets today's close date when it moves to Won or Lost. *Proposed:* when the form changes the stage, those defaults apply, unless the user changed the probability or close date in the same save. In that case their value wins. A drag on the board always applies the defaults.
8. **Where a deal goes when its stage changes outside the board.** *Proposed:* to the top of its new column. A deal added from the Deals table goes to the top of its column too.
9. **Won and Lost columns grow forever.** All closed deals stay on the board, as the intent asks. *Proposed:* every column scrolls on its own, and its heading always shows the count and totals. Hiding older closed deals can come later.
10. **What "today" means.** *Proposed:* the computer's local date. The backend and the browser run on the same machine, so they agree.

## Requirements

Each requirement has an ID that tests and `docs/STATUS.md` can refer to.

### General

- **G1** `npm run dev` starts the backend and frontend and prints the address to open. The browser lands on the Dashboard.
- **G2** `npm run seed` deletes the data and fills it with fresh sample data. A new, empty database is filled the same way when the backend starts.
- **G3** Every change is saved to the SQLite database as it's made. A refresh or a restart shows it.
- **G4** `npm test` runs the frontend, backend and end-to-end tests against a database of their own.
- **G5** No errors or warnings in the browser console on any screen.
- **G6** Money is shown in US dollars with the currency, such as `$48,000` with a `USD` column heading or `$48k` on charts. Figures use JetBrains Mono with tabular digits.
- **G7** Dates are shown as `5 Dec 2026`. Activity times are shown as `5 Dec 2026, 14:30`.

### Tables (Organizations, Contacts, Deals)

- **T1** A search box filters rows as you type, matching any text column, case ignored.
- **T2** Clicking a column heading sorts by it. A second click reverses the order. An arrow shows the sorted column.
- **T3** An "Add" button opens a form in a dialog. Saving adds the row and shows it straight away.
- **T4** Each row has Edit and Delete. Edit opens the same form, filled in. Clicking the row elsewhere opens the record's page.
- **T5** Delete opens a confirm dialog that names the record and says what happens to linked records, with counts. For example: "Northwind Traders has 4 contacts and 3 deals. They'll be kept, without an organization. 2 activities will be deleted."
- **T6** An empty search result shows "No matches" and a way to clear the search.

### Records and rules

- **R1** Organization: name (required), website, industry, notes.
- **R2** Contact: name (required), email, phone, job title, organization, status (lead, qualified or customer; starts as lead).
- **R3** Deal: name (required), organization (required), main contact, stage (required), value in USD (required, 0 or more), probability (0 to 100), close date.
- **R4** Stage probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A deal takes its new stage's probability when its stage changes (see Concern 7).
- **R5** Moving a deal to Won or Lost sets its close date to today (see Concern 7). Moving it back to an open stage keeps the date.
- **R6** A deal is **late** when its stage is open (not Won or Lost) and its close date is before today. Late deals show a Raspberry "Late" tag in the Deals table and on their pipeline card.
- **R7** Expected revenue of a deal is value times probability. Open pipeline totals include only open stages.
- **R8** Deleting keeps linked records and unlinks them. Deleting an organization clears it from its contacts and deals. Deleting a contact clears it as main contact on its deals and from its activities. Deleting a deal clears it from its activities. An activity left with neither a contact nor a deal is deleted.
- **R9** A contact's organization field and a deal's organization and contact fields are searchable dropdowns. When a deal's organization is chosen, its contacts are listed first.

### Activities and timelines

- **A1** From a contact or deal page, "Log activity" opens a form: type (note, call or email), description (required), when it happened (defaults to now), optional follow-up date. Logged from a deal, the deal's main contact is linked too, and that can be unticked.
- **A2** Activities can be edited and deleted from the timeline. Deleting asks first.
- **A3** A timeline lists everything linked to the record, newest first: activities, follow-ups and stage changes. Each entry shows its type icon, description, time, and the other record it's linked to.
- **A4** Any stage change, from the board or the edit form, adds a `stage_change` entry such as "Moved from Proposal to Negotiation", linked to the deal and its main contact. Creating a deal doesn't add one.
- **A5** A follow-up is a task until it's marked done. It can be marked done from the timeline and from the dashboard.

### Dashboard

- **D1** Four headline figures: open pipeline value, expected revenue, revenue won this month (with the change on last month), and deals won this month.
- **D2** A line chart of revenue won per month over the last 12 months, including this one, by close date of Won deals.
- **D3** A bar chart of deals won and lost per month over the same 12 months.
- **D4** A pipeline visual: one bar per open stage, its length showing value, with its count, value and expected revenue.
- **D5** A sales funnel: the value reaching each stage from New to Won (see Concern 5), with the conversion rate between steps.
- **D6** Follow-ups: the overdue ones (due before today, Raspberry) and the upcoming ones (due in the next 7 days), each with a "Done" button and a link to its contact or deal.
- **D7** Recent activity: the 10 latest entries, stage changes included, each linking to its record.
- **D8** All figures are computed from the database on each visit. Marking a deal Won or adding a follow-up shows up next time the dashboard loads.

### Pipeline

- **P1** Six columns in stage order: New, Qualified, Proposal, Negotiation, Won, Lost.
- **P2** A card shows the deal name, organization, value, probability, close date, and the Late tag when late. Clicking it opens the deal's page.
- **P3** Dragging a card to another column changes the stage (applying R4, R5 and A4). Dragging within or across columns drops it exactly where it's let go, and it stays there after a refresh.
- **P4** The board heading shows open total value and expected revenue. Each column heading shows its count, total value and expected revenue. All update as soon as a card moves, before the server replies.
- **P5** Each column has a "+" button that opens the deal form with that stage set.
- **P6** Dragging works with mouse and keyboard.
- **P7** If saving a move fails, the card goes back and an error message shows.

## Design

### Architecture

```
browser  --(Vite dev server :5173, proxies /api)-->  FastAPI :8000  -->  SQLite file data/accountable.db
```

- **Backend** (`backend/`): FastAPI app, SQLAlchemy Core tables, Pydantic models for requests and responses. One module per resource. Dashboard figures are computed in the backend.
- **Frontend** (`frontend/`): React, TypeScript, Vite. Pages fetch through TanStack Query, so a change refreshes everything that shows it.
- **Data**: `data/accountable.db`, ignored by git. Tests use a temporary file set by the `ACCOUNTABLE_DB` environment variable.

### Libraries

Popular, well-supported libraries rather than custom code:

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Data tables (sort, search) | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Dialogs, dropdowns, selects | Radix UI primitives |
| Searchable dropdown | cmdk, inside a Radix popover |
| Icons | Lucide React |
| Dates | date-fns |
| Fonts | Fontsource packages (Concern 1) |
| Running backend and frontend together | concurrently |
| Backend | FastAPI, Uvicorn, SQLAlchemy Core, Pydantic |
| Tests | Vitest with Testing Library, pytest with FastAPI's TestClient, Playwright Test |

### Data model

All IDs are integers. Times are stored as ISO 8601 text; dates as `YYYY-MM-DD`.

**organizations**: `id`, `name`, `website`, `industry`, `notes`, `created_at`

**contacts**: `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (nullable, set null on delete), `status` (`lead` | `qualified` | `customer`), `created_at`

**deals**: `id`, `name`, `organization_id` (nullable, set null on delete), `contact_id` (nullable, set null on delete), `stage` (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value` (whole dollars), `probability` (0 to 100), `close_date` (nullable), `position` (order within its column), `furthest_stage` (an open stage), `created_at`

**activities**: `id`, `type` (`note` | `call` | `email` | `stage_change`), `description`, `occurred_at`, `contact_id` (nullable, set null on delete), `deal_id` (nullable, set null on delete), `follow_up_date` (nullable), `done` (boolean), `created_at`

After a contact or deal is deleted, activities with neither link are deleted (R8). SQLite foreign keys are turned on for each connection.

### API

All under `/api`, JSON in and out.

| Method and path | Purpose |
|---|---|
| `GET /organizations` | List, each with its contact and deal counts |
| `POST /organizations`, `PATCH /organizations/{id}`, `DELETE /organizations/{id}` | Create, update, delete |
| `GET /organizations/{id}` | One, with its contacts and deals |
| `GET /organizations/{id}/delete-impact` | Counts for the confirm dialog |
| `GET /contacts?status=` | List, with organization name |
| `POST`, `PATCH`, `DELETE /contacts/{id}`, `GET /contacts/{id}` | As above; one includes organization, deals and timeline |
| `GET /contacts/{id}/delete-impact` | Counts for the confirm dialog |
| `GET /deals` | List, with organization and contact names, expected revenue and `late` |
| `POST`, `PATCH`, `DELETE /deals/{id}`, `GET /deals/{id}` | As above; one includes timeline. `PATCH` applies R4, R5, A4 |
| `GET /deals/{id}/delete-impact` | Counts for the confirm dialog |
| `POST /deals/{id}/move` | Body `{stage, index}`. Sets stage and place in the column and renumbers the column |
| `POST /activities`, `PATCH /activities/{id}`, `DELETE /activities/{id}` | Log, edit (including marking done), delete. `stage_change` entries refuse edit and delete |
| `GET /dashboard` | All dashboard figures, follow-ups and recent activity in one response |

Errors come back as FastAPI's standard `{"detail": ...}` with 404 or 422.

The search and sorting in tables happen in the browser, since one person's data fits easily in memory.

### Frontend structure

```
frontend/src/
  main.tsx, App.tsx          routes and layout
  api/                       fetch helpers and TanStack Query hooks per resource
  components/                DataTable, ConfirmDelete, RecordForm fields, Timeline,
                             ActivityForm, StageBadge, LateTag, Money, EntityPicker
  pages/                     Dashboard, Organizations, OrganizationDetail, Contacts,
                             ContactDetail, Deals, DealDetail, Pipeline
  lib/                       stages (order, colours, probabilities), format (money, dates)
  styles/                    tokens.css, global.css
```

Routes: `/` Dashboard, `/organizations`, `/organizations/:id`, `/contacts`, `/contacts/:id`, `/deals`, `/deals/:id`, `/pipeline`.

### Visual design

The brand guidelines come first. Light mode only, designed for screens 1280 px wide and up.

**Tokens**

| Token | Value | Use |
|---|---|---|
| `--bg` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Panels, cards, table, dialogs |
| `--ink` | `#073B4C` Midnight | Text |
| `--ink-muted` | Midnight at 60% | Secondary text, column headings |
| `--line` | Midnight at 8% | Row dividers inside tables only |
| `--primary` | `#06D6A0` Sea Green | Primary buttons (Midnight text), Won |
| `--primary-text` | `#04A57B` | Sea Green darkened for small text and links |
| `--secondary` | `#FFC145` Marigold | Qualified |
| `--tertiary` | `#F78C6B` Coral | Proposal |
| `--info` | `#118AB2` Cerulean | New, info notes (white text) |
| `--info-deep` | `#0B6E8F` | Negotiation (white text) |
| `--alert` | `#EF476F` Raspberry | Late, overdue, delete (white text) |
| `--lost` | Midnight at 35% | Lost |
| `--radius` | 14px panels, 10px cards and inputs, 999px tags | |
| `--shadow` | `0 1px 2px rgba(7,59,76,.06), 0 4px 16px rgba(7,59,76,.06)` | Panels and cards, instead of outlines |

Panels have rounded corners, a soft shadow and no outline. No borders on one edge of a panel and no line across the top of the page. Gradients only as a faint fill under the line chart.

**Type.** Instrument Sans for headings and body: page titles 28px semibold, panel titles 16px semibold, body 14px. Instrument Serif in one place: the short line under the Dashboard title, such as "Your sales, at a glance." JetBrains Mono for money, percentages, counts and dates in tables.

**Layout.** A fixed sidebar 232px wide on Midnight, with Sea Mist text: the Accountable wordmark, then Dashboard, Pipeline, Deals, Contacts, Organizations, with Lucide icons. The current item is a Sea Green pill with Midnight text. The main area has a page heading row (title on the left, search and Add button on the right) and a 24px grid of panels.

**Dashboard.** Top row: four figure panels, each with a big Mono figure, a label, and a small sparkline or change indicator. Second row: the revenue line chart (two-thirds) beside the pipeline-by-stage bars (one-third). Third row: won and lost bar chart (Sea Green and muted Midnight) beside the funnel, drawn as stacked tapering bars in stage colours with conversion rates between them. Bottom row: follow-ups (overdue first, Raspberry dot) beside recent activity. Charts use the stage colours, light gridlines, Mono axis labels and tooltips on white panels.

**Tables.** White panel, 48px rows, row dividers at `--line`, headings in small muted uppercase. Money right-aligned in Mono. Stage and status shown as pill tags in their colours. Row actions (Edit, Delete) as icon buttons that show on row hover and on focus. Contacts have a status filter as a segmented control: All, Lead, Qualified, Customer.

**Record pages.** A heading panel with the name, key facts and Edit and Delete buttons. Then two columns: linked records on the left (organization, contacts, deals as compact lists) and the timeline on the right with a "Log activity" button. Timeline entries have a coloured type icon on a vertical line; stage changes show both stage tags; follow-ups show their due date, in Raspberry when overdue, with a Done checkbox.

**Pipeline.** A heading row with open value and expected revenue. Six columns, each a light panel with a coloured dot, the stage name, count, total and expected revenue, and a "+" button. Cards are white, 10px radius, soft shadow, with the deal name in semibold, the organization muted, value in Mono, and probability and close date on one line. A late card has a Raspberry "Late" tag and its close date in Raspberry. While dragging, the card lifts with a larger shadow and the drop spot shows as a gap.

**Forms and dialogs.** Radix dialogs on a Midnight 40% overlay, 520px wide. Labels above fields; required fields marked. Primary action in Sea Green, delete in Raspberry. Errors in plain words under the field, such as "Enter a name".

**Copy.** Plain business English, short labels, no exclamation marks. Empty states say what to do next, such as "No follow-ups due. Log one from a contact or deal."

### Sample data

Created by `backend/seed.py` relative to the seeding day:

- 12 organizations across software, manufacturing, retail, healthcare, finance, logistics and hospitality.
- About 36 contacts: roughly a third each lead, qualified and customer, a few with no organization.
- About 45 deals: Won and Lost deals spread over the last 12 months (more won than lost, rising over time so the line chart has a shape), open deals at every stage with close dates over the next 4 months, and 4 or 5 late ones. Values from $3,000 to $120,000.
- About 120 activities: notes, calls and emails over the last 3 months, stage-change entries that match each deal's history, about 6 follow-ups due in the next 7 days, 4 overdue, and some done.

The seed uses a fixed random seed, so the data is the same each time apart from the dates.

### Testing

- **Backend (pytest)**: CRUD for each resource; delete unlinking (R8); stage defaults and hand-set values (R4, R5, Concern 7); stage-change entries (A4); move and positions (P3); late flag (R6); every dashboard figure against a small known dataset.
- **Frontend (Vitest)**: money and date formatting, stage helpers, column totals after a move, the late rule.
- **End to end (Playwright Test, installed Chrome)**: lands on the Dashboard with sample data; add, search, sort, edit and delete on each table; contact status filter; drag a card to another column and within a column, then refresh; add a deal in a column; log a follow-up and see it on the Dashboard; mark a deal Won and see the Dashboard change; no console errors on any page.

### Commands

Root `package.json`, with `frontend/` as a workspace:

- `npm run dev`: `uv sync`, then backend (Uvicorn with reload) and frontend (Vite) together through concurrently.
- `npm run seed`: `uv run python -m backend.seed`.
- `npm test`: backend tests, frontend tests, then end-to-end tests; stops at the first failure.
