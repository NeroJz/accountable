import os from 'node:os'
import path from 'node:path'

/** The e2e servers use their own ports and database, never the dev ones. */
export const E2E_DB = path.join(os.tmpdir(), 'accountable-e2e.db')
export const API_PORT = 8100
export const WEB_PORT = 5273
