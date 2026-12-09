import { DEMO_USER } from './env'
import { expect, resetData, test } from './helpers'

test.beforeEach(resetData)

const rowNames = (page: import('@playwright/test').Page) => page.locator('tbody tr td:first-child').allInnerTexts()

test('add, search, sort, edit and delete an organization', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog.getByText('Enter a name')).toBeVisible()
  await dialog.getByLabel('Name').fill('Zephyr Robotics')
  await dialog.getByLabel('Industry').fill('Manufacturing')
  await dialog.getByRole('button', { name: 'Add organization' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('row', { name: /Zephyr Robotics/ })).toBeVisible()

  await page.reload()
  await page.getByLabel('Search organizations', { exact: true }).fill('zephyr')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByLabel('Search organizations', { exact: true }).fill('no such thing')
  await expect(page.getByText('No matches')).toBeVisible()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(page.locator('tbody tr')).toHaveCount(13)

  const names = await rowNames(page)
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
  await page.getByRole('columnheader', { name: 'Name' }).click()
  await expect.poll(() => rowNames(page)).toEqual([...names].reverse())

  await page.getByRole('row', { name: /Zephyr Robotics/ }).hover()
  await page.getByRole('button', { name: 'Edit Zephyr Robotics' }).click()
  await expect(dialog.getByLabel('Name')).toHaveValue('Zephyr Robotics')
  await dialog.getByLabel('Name').fill('Zephyr Robotics Ltd')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await page.reload()
  await expect(page.getByRole('row', { name: /Zephyr Robotics Ltd/ })).toBeVisible()

  await page.getByRole('button', { name: 'Delete Zephyr Robotics Ltd' }).click()
  await expect(dialog.getByText('Zephyr Robotics Ltd has no contacts or deals.')).toBeVisible()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await page.reload()
  await expect(page.getByRole('row', { name: /Zephyr Robotics/ })).toHaveCount(0)
})

test('deleting an organization warns about linked records and keeps them', async ({ page }) => {
  await page.goto('/organizations')
  const row = page.getByRole('row', { name: /Northwind Traders/ })
  const contacts = await row.locator('td').nth(3).innerText()
  const deals = await row.locator('td').nth(4).innerText()
  await page.getByRole('button', { name: 'Delete Northwind Traders' }).click()
  await expect(page.getByRole('dialog')).toContainText(
    `Northwind Traders has ${contacts} contacts and ${deals} deals. They'll be kept, without an organization.`,
  )
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(row).toHaveCount(0)

  await page.goto('/deals')
  await page.getByLabel('Search deals', { exact: true }).fill('Northwind')
  await expect(page.locator('tbody tr')).toHaveCount(Number(deals))
  await expect(page.locator('tbody tr').first()).toContainText('No organization')
})

test('an organization page lists its contacts and deals', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('row', { name: /Harbor Logistics/ }).click()
  await expect(page.getByRole('heading', { name: 'Harbor Logistics', level: 1 })).toBeVisible()
  const contacts = page.locator('section', { has: page.getByRole('heading', { name: 'Contacts' }) })
  const deals = page.locator('section', { has: page.getByRole('heading', { name: 'Deals' }) })
  await expect(contacts.getByRole('link').first()).toBeVisible()
  await expect(deals.getByRole('link').first()).toBeVisible()
  await contacts.getByRole('link').first().click()
  await expect(page).toHaveURL(/\/contacts\/\d+/)
})

test('a record shows who added it: the signed-in user, or Sample data', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill('Added By Me Ltd')
  await page.getByRole('dialog').getByRole('button', { name: 'Add organization' }).click()
  await page.getByRole('row', { name: /Added By Me Ltd/ }).click()
  const addedBy = page.locator('.facts div', { has: page.getByText('Added by', { exact: true }) })
  await expect(addedBy).toContainText(DEMO_USER.email)

  await page.goto('/organizations')
  await page.getByRole('row', { name: /Northwind Traders/ }).click()
  await expect(page.locator('.facts div', { has: page.getByText('Added by', { exact: true }) })).toContainText('Sample data')
})
