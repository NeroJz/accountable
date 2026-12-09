import { DEMO_USER, WEB_PORT } from './env'
import { expect, resetData, signInAs, test } from './helpers'

test.use({ signedIn: false })
test.beforeAll(resetData)

const ADDRESSES = ['/', '/pipeline', '/deals', '/contacts', '/organizations', '/deals/1']

test('signed out, every page shows the sign-in screen and nothing else', async ({ page }) => {
  for (const address of ADDRESSES) {
    await page.goto(address)
    await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Sections' })).toHaveCount(0)
    await expect(page.getByRole('banner')).toHaveCount(0)
  }
})

test('a wrong password shows the message and stays on the screen', async ({ page, consoleProblems }) => {
  await page.goto('/')
  await page.getByLabel('Email').fill(DEMO_USER.email)
  await page.getByLabel('Password').fill('not-the-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('alert')).toHaveText('Wrong email or password')
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  // The browser logs the refused request; that is the one record G5 allows.
  consoleProblems.splice(0, consoleProblems.length, ...consoleProblems.filter((p) => !p.includes('status of 400')))
})

test('signing in lands on the address that was opened', async ({ page }) => {
  await page.goto('/contacts')
  await signInFromScreen(page)
  await expect(page).toHaveURL(/\/contacts$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
})

test('a refresh and a browser restart keep the session', async ({ page, browser }) => {
  await signInAs(page, DEMO_USER.email, DEMO_USER.password)
  await page.goto('/deals')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()

  // A new browser context given only what was stored on disk is a restart.
  const restarted = await browser.newContext({ storageState: await page.context().storageState() })
  const again = await restarted.newPage()
  await again.goto(`http://127.0.0.1:${WEB_PORT}/pipeline`)
  await expect(again.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible()
  await restarted.close()
})

test('signing out returns to the sign-in screen and the pages show no data', async ({ page }) => {
  await signInAs(page, DEMO_USER.email, DEMO_USER.password)
  await page.goto('/organizations')
  await expect(page.getByRole('row', { name: /Northwind Traders/ })).toBeVisible()
  await page.getByRole('button', { name: 'User menu' }).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await expect(page.getByText('Northwind Traders')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
  await page.goto('/deals/1')
  await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible()
})

test('the API answers 401 without a token and its health check answers 200', async ({ request }) => {
  for (const path of ['/api/organizations', '/api/contacts', '/api/deals', '/api/dashboard', '/api/me']) {
    expect((await request.get(path)).status(), path).toBe(401)
  }
  expect((await request.post('/api/organizations', { data: { name: 'Sneaky' } })).status()).toBe(401)
  expect((await request.get('/api/organizations', { headers: { Authorization: 'Bearer nonsense' } })).status()).toBe(401)
  expect((await request.get('/api/health')).status()).toBe(200)
})

async function signInFromScreen(page: import('@playwright/test').Page) {
  await page.getByLabel('Email').fill(DEMO_USER.email)
  await page.getByLabel('Password').fill(DEMO_USER.password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
