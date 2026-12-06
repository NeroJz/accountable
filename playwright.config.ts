import { defineConfig } from '@playwright/test'
import { API_PORT, E2E_DB, WEB_PORT } from './e2e/env'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  // CI also writes an HTML report, which the workflow uploads when a run fails.
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      name: 'api',
      command: `uv run uvicorn backend.main:app --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { ACCOUNTABLE_DB: E2E_DB },
      reuseExistingServer: false,
    },
    {
      name: 'web',
      command: 'npm run dev --workspace frontend -- --mode e2e',
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: {
        ACCOUNTABLE_WEB_PORT: String(WEB_PORT),
        ACCOUNTABLE_API: `http://127.0.0.1:${API_PORT}`,
      },
      reuseExistingServer: false,
    },
  ],
})
