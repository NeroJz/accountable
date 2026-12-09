import { expect, resetData, test } from './helpers'

const KEY = 'accountable-theme'
type Page = import('@playwright/test').Page

test.beforeAll(resetData)

async function choose(page: Page, theme: 'Light' | 'Dark' | 'System') {
  await page.getByRole('button', { name: 'User menu' }).click()
  await page.getByRole('menuitemradio', { name: theme }).click()
}

const html = (page: Page) => page.locator('html')

test('defaults to light, with Light ticked in the menu', async ({ page }) => {
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'User menu' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Light' })).toBeChecked()
})

test('choosing Dark changes the whole app without a request to the backend', async ({ page }) => {
  await page.waitForLoadState('networkidle')
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api')) requests.push(request.method() + request.url())
  })
  await choose(page, 'Dark')
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
  await expect(page.locator('.rail')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
  await expect(page.locator('.topbar')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
  expect(requests).toEqual([])
})

test('the choice survives a reload', async ({ page }) => {
  await choose(page, 'Dark')
  await page.reload()
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('dark')
  await choose(page, 'Light')
  await page.reload()
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
})

test('System follows the device and changes with it', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await choose(page, 'System')
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload()
  await expect(html(page)).toHaveAttribute('data-theme', 'dark')
  expect(await page.evaluate((k) => localStorage.getItem(k), KEY)).toBe('system')
})

test('dark is applied before the app mounts', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'dark'), KEY)
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark')
})

test('every section follows the mode and has the user menu', async ({ page }) => {
  await choose(page, 'Dark')
  for (const path of ['/', '/pipeline', '/deals', '/contacts', '/organizations', '/deals/1']) {
    await page.goto(path)
    await expect(page.locator('.rail')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)')
    await expect(page.getByRole('button', { name: 'User menu' })).toBeVisible()
  }
})

test('dialogs, the menu, search results and charts follow the mode', async ({ page }) => {
  await choose(page, 'Dark')
  await page.goto('/')
  const grid = page.locator('.recharts-cartesian-grid line').first()
  await expect(grid).toBeAttached()
  await expect(grid).toHaveCSS('stroke', 'rgba(205, 216, 219, 0.1)')
  await page.getByRole('button', { name: 'User menu' }).click()
  await expect(page.getByRole('menu')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
  await page.keyboard.press('Escape')
  await page.getByPlaceholder('Search organizations, contacts and deals').fill('a')
  await expect(page.locator('.topsearch-dropdown')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(7, 59, 76)')
})

test('an unknown stored value means light', async ({ page }) => {
  await page.addInitScript((k) => localStorage.setItem(k, 'purple'), KEY)
  await page.goto('/')
  await expect(html(page)).toHaveAttribute('data-theme', 'light')
})

test('choosing a theme makes no write to the database', async ({ page }) => {
  await page.waitForLoadState('networkidle')
  const writes: string[] = []
  page.on('request', (request) => {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(request.method())) writes.push(request.url())
  })
  await choose(page, 'Dark')
  await choose(page, 'System')
  expect(writes).toEqual([])
})
