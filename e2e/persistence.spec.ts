import { spawn } from 'node:child_process'
import { execSync } from 'node:child_process'
import { BACKEND_ENV } from './env'
import { accessToken, expect, resetData, test } from './helpers'

test.beforeEach(resetData)

const SECOND_PORT = 8101

test('a change survives a server restart', async ({ page, request }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Restart Proof Ltd')
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click()
  await expect(page.getByRole('row', { name: /Restart Proof Ltd/ })).toBeVisible()

  // A freshly started backend on the same database file sees the change.
  const server = spawn('uv', ['run', 'uvicorn', 'backend.main:app', '--port', String(SECOND_PORT)], {
    env: { ...process.env, ...BACKEND_ENV },
    stdio: 'ignore',
  })
  try {
    const base = `http://127.0.0.1:${SECOND_PORT}`
    await expect.poll(async () => (await request.get(`${base}/api/health`).catch(() => null))?.ok() ?? false, { timeout: 20000 }).toBe(true)
    const headers = { Authorization: `Bearer ${await accessToken(request)}` }
    const names = (await (await request.get(`${base}/api/organizations`, { headers })).json()).map((o: { name: string }) => o.name)
    expect(names).toContain('Restart Proof Ltd')
  } finally {
    server.kill()
  }
})

// npm run seed adds only `--env-file` for the settings file, which a fresh clone lacks, so the
// test runs the command it wraps.
test('the seed command brings back the sample data', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Northwind Traders' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('row', { name: /Northwind Traders/ })).toHaveCount(0)

  execSync('uv run python -m backend.seed', { env: { ...process.env, ...BACKEND_ENV }, stdio: 'ignore' })
  await page.reload()
  await expect(page.getByRole('row', { name: /Northwind Traders/ })).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(12)
})
