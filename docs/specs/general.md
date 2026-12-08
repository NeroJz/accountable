# General

## Requirements

- **G1** `npm run dev` starts the backend and frontend and prints the address to open. After sign-in (U1), the browser lands on the Dashboard.
- **G2** When the backend starts and its migrations have just created the tables in a new database, SQLite or Postgres, it fills them with sample data, in the same transaction. A database that has been emptied stays empty. `npm run seed` deletes the data and fills it with fresh sample data, only when `DATABASE_URL` names a SQLite database; for any other it stops with a message and changes nothing.
- **G3** Every change is saved to the database as it's made. A refresh or a restart shows it. Others see it the next time their page loads the data. If two people change the same field, the later save wins.
- **G4** `npm test` runs the frontend, backend and end-to-end tests against SQLite databases of their own, and never touches Supabase, whatever `.env` holds.
- **G5** No errors or warnings in the browser console on any screen, apart from the browser's own record of a refused sign-in.
- **G6** Money is shown in US dollars with the currency, such as `$48,000` with a `USD` column heading or `$48k` on charts. Figures use JetBrains Mono with tabular digits.
- **G7** Dates are shown as `5 Dec 2026`. Activity times are shown as `5 Dec 2026, 14:30`.
- **G8** "Today" and "now" are the date and time in one team timezone, `Asia/Kuala_Lumpur` (set by `ACCOUNTABLE_TIMEZONE`), the same for everyone. They decide late deals, follow-ups, monthly figures, close dates set by a stage change and recorded times. The browser works them out in the team timezone, never its own.
- **G9** The fonts are bundled with the app through Fontsource packages. The only thing the browser loads or calls beyond Accountable itself is Supabase sign-in.

## Sample data

Created by `backend/seed.py` relative to the seeding day, so it never goes stale: there are always recent wins, upcoming closes, late deals and overdue follow-ups.

- 12 organizations across software, manufacturing, retail, healthcare, finance, logistics and hospitality.
- About 36 contacts: roughly a third each lead, qualified and customer, a few with no organization.
- About 45 deals: Won and Lost deals spread over the last 12 months (more won than lost, rising over time so the line chart has a shape), open deals at every stage with close dates over the next 4 months, and 4 or 5 late ones. Values from $3,000 to $120,000. Each deal's `furthest_stage` matches the history the seed creates.
- About 120 activities: notes, calls and emails over the last 3 months, stage-change entries that match each deal's history, about 6 follow-ups due in the next 7 days, 4 overdue, and some done.
- Every record shows "Sample data" as who added it (U12).

The seed uses a fixed random seed, so the data is the same each time apart from the dates. It applies any pending migrations, then empties and refills the tables; it never drops the schema.
