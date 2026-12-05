import { expect, resetData, test } from './helpers'

test.beforeAll(resetData)

test('every section opens from the rail', async ({ page }) => {
  await page.goto('/')
  const rail = page.getByRole('navigation', { name: 'Sections' })
  for (const [label, path] of [
    ['Pipeline', '/pipeline'],
    ['Deals', '/deals'],
    ['Contacts', '/contacts'],
    ['Orgs', '/organizations'],
    ['Home', '/'],
  ]) {
    await rail.getByRole('link', { name: label }).click()
    await expect(page).toHaveURL(path)
    await expect(rail.getByRole('link', { name: label })).toHaveClass(/active/)
  }
})
