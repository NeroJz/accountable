# General

## Requirements

- **G1** `npm run dev` starts the backend and frontend and prints the address to open. The browser lands on the Dashboard.
- **G2** `npm run seed` deletes the data and fills it with fresh sample data. When the backend starts and its migrations have just created a new database, it fills it the same way. A database the user has emptied stays empty.
- **G3** Every change is saved to the SQLite database as it's made. A refresh or a restart shows it.
- **G4** `npm test` runs the frontend, backend and end-to-end tests against a database of their own.
- **G5** No errors or warnings in the browser console on any screen.
- **G6** Money is shown in US dollars with the currency, such as `$48,000` with a `USD` column heading or `$48k` on charts. Figures use JetBrains Mono with tabular digits.
- **G7** Dates are shown as `5 Dec 2026`. Activity times are shown as `5 Dec 2026, 14:30`.
- **G8** "Today" is the computer's local date. The backend and the browser run on the same machine, so they agree.
- **G9** The fonts are bundled with the app through Fontsource packages, so nothing loads from the internet at run time.

## Sample data

Created by `backend/seed.py` relative to the seeding day, so it never goes stale: there are always recent wins, upcoming closes, late deals and overdue follow-ups.

- 12 organizations across software, manufacturing, retail, healthcare, finance, logistics and hospitality.
- About 36 contacts: roughly a third each lead, qualified and customer, a few with no organization.
- About 45 deals: Won and Lost deals spread over the last 12 months (more won than lost, rising over time so the line chart has a shape), open deals at every stage with close dates over the next 4 months, and 4 or 5 late ones. Values from $3,000 to $120,000. Each deal's `furthest_stage` matches the history the seed creates.
- About 120 activities: notes, calls and emails over the last 3 months, stage-change entries that match each deal's history, about 6 follow-ups due in the next 7 days, 4 overdue, and some done.

The seed uses a fixed random seed, so the data is the same each time apart from the dates. It applies any pending migrations, then empties and refills the tables; it never drops the schema.
