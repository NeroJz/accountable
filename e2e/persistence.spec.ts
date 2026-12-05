import { spawn } from 'node:child_process'
import { execSync } from 'node:child_process'
import { E2E_DB } from './env'
import { expect, resetData, test } from './helpers'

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
    env: { ...process.env, ACCOUNTABLE_DB: E2E_DB },
    stdio: 'ignore',
  })
  try {
    const base = `http://127.0.0.1:${SECOND_PORT}`
    await expect.poll(async () => (await request.get(`${base}/api/health`).catch(() => null))?.ok() ?? false, { timeout: 20000 }).toBe(true)
    const names = (await (await request.get(`${base}/api/organizations`)).json()).map((o: { name: string }) => o.name)
    expect(names).toContain('Restart Proof Ltd')
  } finally {
    server.kill()
  }
})

test('npm run seed brings back the sample data', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Delete Northwind Traders' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(page.getByRole('row', { name: /Northwind Traders/ })).toHaveCount(0)

  execSync('npm run seed', { env: { ...process.env, ACCOUNTABLE_DB: E2E_DB }, stdio: 'ignore' })
  await page.reload()
  await expect(page.getByRole('row', { name: /Northwind Traders/ })).toBeVisible()
  await expect(page.locator('tbody tr')).toHaveCount(12)
})
