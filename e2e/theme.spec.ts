import { expect, resetData, test } from './helpers'

const KEY = 'accountable-theme'
const toggle = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: /^(Dark|Light) mode$/ })

test.beforeAll(resetData)

test('defaults to light', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(toggle(page)).toHaveText('Dark')
})

test('the toggle switches the whole app without a request to the backend', async ({ page }) => {
  await page.goto('/')
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api')) requests.push(request.url())
  })
  await toggle(page).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle(page)).toHaveText('Light')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
  expect(requests).toEqual([])
})

test('the choice is remembered after a reload', async ({ page }) => {
  await page.goto('/')
  await toggle(page).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('dark')
  await toggle(page).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('dark is applied before the app mounts', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'dark'), KEY)
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
})

test('every section follows the mode and has the toggle', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'dark'), KEY)
  for (const path of ['/', '/pipeline', '/deals', '/contacts', '/organizations', '/deals/1']) {
    await page.goto(path)
    await expect(page.locator('.rail')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
    await expect(toggle(page)).toHaveText('Light')
  }
})

test('dialogs and charts follow the mode', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'dark'), KEY)
  await page.goto('/')
  const grid = page.locator('.recharts-cartesian-grid line').first()
  await expect(grid).toBeAttached()
  expect(await grid.getAttribute('stroke')).toBe('var(--line)')
  await expect(grid).toHaveCSS('stroke', 'rgba(205, 216, 219, 0.1)')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
})

test('an unknown stored value means light', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'purple'), KEY)
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('the toggle makes no write to the database', async ({ page }) => {
  await page.goto('/')
  const writes: string[] = []
  page.on('request', (request) => {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method())) writes.push(request.url())
  })
  await toggle(page).click()
  await toggle(page).click()
  expect(writes).toEqual([])
})
