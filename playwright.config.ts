import { defineConfig } from '@playwright/test'
import { API_PORT, BACKEND_ENV, STANDIN_PORT, STANDIN_URL, WEB_PORT } from './e2e/env'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // With CI set, also write an HTML report.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'auth',
      command: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/standin.ts ${STANDIN_PORT}`,
      url: `${STANDIN_URL}/auth/v1/.well-known/jwks.json`,
      reuseExistingServer: false,
    },
    {
      name: 'api',
      command: `uv run uvicorn backend.main:app --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: BACKEND_ENV,
      reuseExistingServer: false,
    },
    {
      name: 'web',
      command: 'npm run dev --workspace frontend -- --mode e2e',
      url: `http://127.0.0.1:${WEB_PORT}`,
      // Vite reads the repository's own settings file in every mode, so the stand-in is set
      // explicitly: a variable in the environment beats the file.
      env: {
        ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
        ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`,
        SUPABASE_URL: BACKEND_ENV.SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY: BACKEND_ENV.SUPABASE_PUBLISHABLE_KEY,
      },
      reuseExistingServer: false,
    },
  ],
})
