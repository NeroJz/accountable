import os from 'node:os'
import path from 'node:path'

/** The e2e servers use their own ports and database, never the dev ones. */
export const E2E_DB = path.join(os.tmpdir(), 'accountable-e2e.db')
export const API_PORT = 8100
export const WEB_PORT = 5273
export const STANDIN_PORT = 5290
export const TEAM_TIMEZONE = 'Asia/Kuala_Lumpur'

export const STANDIN_URL = `http://127.0.0.1:${STANDIN_PORT}`

/** The sign-in the stand-in for Supabase Auth accepts. */
export const DEMO_USER = { email: 'demo@example.com', password: 'demo-password' }

/** The backend's settings in the e2e runs: SQLite and the stand-in, never Supabase. */
export const BACKEND_ENV = {
  DATABASE_URL: `sqlite:///${E2E_DB}`,
  SUPABASE_URL: STANDIN_URL,
  SUPABASE_PUBLISHABLE_KEY: 'stand-in-publishable-key',
  ACCOUNTABLE_TIMEZONE: TEAM_TIMEZONE,
}
