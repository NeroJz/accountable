This project uses the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root
3. Postgres on Supabase for the data, and Supabase Auth for sign-in with an email and password
4. Render's free plan for hosting, as one web service described by `render.yaml`

The frontend gets its data from the backend's JSON API. The backend keeps the data in Postgres, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new. The tests use SQLite instead.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

There are two Supabase projects: a live one used by Render, and a development one for work on a developer's computer. The settings are in `docs/specs/deployment.md`.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together, against the development project
- `npm run dev:test` does the same with sample data in SQLite and a stand-in for sign-in
- `npm run build` and `npm start` build the app and run it as Render does
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets a SQLite database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use databases of their own and never touch Supabase, so running them never changes your data and needs no internet connection.
