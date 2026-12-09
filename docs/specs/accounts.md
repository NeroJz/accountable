# Accounts: sign-in, people and the user menu

## Requirements

- **U1** Signed out, every address shows the sign-in screen: email, password and "Sign in". There's no sign-up, password reset, magic link or sign-in with another service. After signing in, the user sees the page at the address they opened.
- **U2** People are added in Supabase's dashboard, and new sign-ups stay turned off in both Supabase projects (H6). Everyone who can sign in can see and change everything: there are no roles or permissions.
- **U3** A wrong email or password shows "Wrong email or password". If the sign-in service can't be reached, the screen says "Can't reach the sign-in service. Try again."
- **U4** The sign-in lasts across a refresh and a browser restart, and renews itself. When it can't be renewed, or the backend refuses it, the sign-in screen returns.
- **U5** Every API route except `GET /api/health` answers 401 without a valid token. If the keys that check a token can't be fetched, it answers 503 instead, so nobody is signed out by an outage.
- **U6** The backend takes the user from the token it has checked, never from anything else in the request.
- **U7** A button showing the user's initials, at the right of the top bar on every page, opens a menu: the user's email address, the theme choice (M1) and "Sign out".
- **U8** "Sign out" ends the sign-in in this browser only, drops the data the page had loaded and shows the sign-in screen. A sign-in that ends any other way (it can't be renewed, or another tab signed out) drops the data too.
- **U9** A person is shown by their email address. Their initials are the first letters of the first two parts of what comes before the @, split at dots, underscores, hyphens and plus signs, in capitals: `jane.doe@example.com` is JD and `sam@example.com` is S.
- **U10** Each organization, contact, deal and activity records who added it and who last changed it, as email addresses. Adding sets both. Editing a record, moving a deal on the board and marking a follow-up done set the second. Other cards renumbered by a move, and records unlinked by a delete (R8), keep theirs. A stage-change entry is added by the person who changed the stage.
- **U11** Each organization, contact and deal page shows "Added by" and the email address in its heading panel. Each activity shows who added it, in timelines and in the dashboard's Today column. Who last changed a record is stored but not shown.
- **U12** Sample records are added and last changed by "Sample data".

## How sign-in works

- The browser signs in with Supabase Auth, using the project URL and the publishable key, and holds no other key. It uses Supabase only for sign-in; all data comes from Accountable's API.
- Each API request carries the access token as `Authorization: Bearer <token>`.
- The backend checks the token's signature against the project's public signing keys (`SUPABASE_URL` + `/auth/v1/.well-known/jwks.json`, cached), and its issuer, audience (`authenticated`) and expiry. It makes no call to Supabase for each request, so a token stays good until it expires, even if its owner has just been removed.
- Supabase also offers its own web API to the database, open to anyone with the publishable key. Row level security is on for every table Accountable creates, with no policies, so that API can read and change nothing. The backend connects as the tables' owner, which row level security doesn't limit.

## Data model

There is no users table; accounts live in Supabase Auth. `organizations`, `contacts`, `deals` and `activities` each have `created_by` and `updated_by` (email address or "Sample data", required). Migration 0002 adds them with the default "Sample data" so existing rows get it. Postgres then drops the default; SQLite keeps it, because dropping it would rebuild the table and unlink its children. The app always supplies both, so the default is never used.

## API

| Method and path | Purpose |
|---|---|
| `GET /me` | The signed-in user's email, the team timezone and today's date (G8) |

## Visual design

**Sign-in screen.** One `--panel` panel, 360px wide, centred on `--bg`: the Accountable mark, the heading "Sign in", the Email and Password fields with labels above, and a full-width Sea Green "Sign in" button. Errors show above the button in `--alert-text`. There is no icon rail or top bar. It follows the theme.

**User menu.** The button is a 36px Sea Green circle with the initials in Midnight, the same in both modes. The menu is a `--panel` dropdown with a soft shadow, aligned to the button's right edge: the email in `--ink-muted`; "Theme" with Light, Dark and System, each with a Lucide icon (`Sun`, `Moon`, `Monitor`) and a tick on the chosen one; then "Sign out" with `LogOut`.
