# Settings and deployment

## Requirements

- **H1** Accountable runs on Render's free plan as one web service at its `onrender.com` address. FastAPI serves both the built frontend and the API, and any address that isn't an API route or a file gets the app, so a refresh on a record page works.
- **H2** Pending migrations run when the service starts.
- **H3** `render.yaml` describes the service. The Supabase settings are entered in Render and not written in the file.
- **H4** `npm run build` then `npm start` runs the built app on this computer the way Render runs it.
- **H5** The app refuses to start when a required setting is missing.
- **H6** There are two free Supabase projects, each with its own database and accounts: the live one, whose settings are entered only in Render, and a development one, whose settings are in `.env`. Running the app on a developer's computer never touches the team's data.

## Settings

| Name | Holds | Where it's set |
|---|---|---|
| `DATABASE_URL` | The database: Postgres on Supabase, or a SQLite file for tests | `.env`; Render |
| `SUPABASE_URL` | The Supabase project's address | `.env`; Render |
| `SUPABASE_PUBLISHABLE_KEY` | The key the browser signs in with. It is public by design | `.env`; Render |
| `ACCOUNTABLE_TIMEZONE` | The team timezone (G8) | `Asia/Kuala_Lumpur` in `render.yaml`; unset, the computer's own zone, read from `/etc/localtime`, or UTC where that doesn't exist (Windows: set it) |

All but the timezone are required. `.env` is ignored by git. `npm run dev`, `npm start` and `npm run seed` read it, the tests don't, and a variable already set in the environment wins over it.

The frontend gets `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, and nothing else from the settings, when it is built or served by Vite. Changing either needs a new build.

On Render, `DATABASE_URL` is the connection string of Supabase's session pooler, because the direct connection needs IPv6.

## Free plan behaviour

Render stops a free service after 15 minutes without traffic, and the next visit waits about a minute while it starts. Supabase pauses a free project after about a week of little use; it is resumed from Supabase's dashboard.
