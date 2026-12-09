import { expect, resetData, test } from './helpers'

test.beforeEach(resetData)

test('add, search, sort, edit and delete a deal', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog.getByRole('alert')).toHaveText(['Enter a name', 'Choose an organization', 'Enter a value of 0 or more'])

  await dialog.getByLabel('Name').fill('Warehouse robotics pilot')
  await dialog.locator('#deal-org').click()
  await page.getByPlaceholder('Search organizations', { exact: true }).fill('Atlas')
  await page.getByRole('option', { name: /Atlas Freight/ }).click()
  await dialog.locator('#deal-contact').click()
  await page.locator('[cmdk-group]', { hasText: 'At Atlas Freight' }).getByRole('option').first().click()
  await dialog.getByLabel('Value (USD)').fill('48000')
  await dialog.getByRole('button', { name: 'Add deal' }).click()
  await expect(dialog).toBeHidden()
  const row = page.getByRole('row', { name: /Warehouse robotics pilot/ })
  await expect(row).toContainText('$48,000')
  await expect(row).toContainText('New')
  await expect(row).toContainText('10%')

  await page.getByLabel('Search deals', { exact: true }).fill('robotics')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.getByLabel('Search deals', { exact: true }).fill('')

  await page.getByRole('columnheader', { name: 'Value USD' }).click()
  const values = (await page.locator('tbody tr td:nth-child(5)').allInnerTexts()).map((v) => Number(v.replace(/[^0-9]/g, '')))
  expect(values).toEqual([...values].sort((a, b) => a - b))

  await page.getByRole('button', { name: 'Edit Warehouse robotics pilot' }).click()
  await dialog.locator('#deal-stage').click()
  await page.getByRole('option', { name: 'Proposal' }).click()
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('50')
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await page.reload()
  await expect(page.getByRole('row', { name: /Warehouse robotics pilot/ })).toContainText('Proposal')
  await expect(page.getByRole('row', { name: /Warehouse robotics pilot/ })).toContainText('50%')

  await page.getByRole('button', { name: 'Delete Warehouse robotics pilot' }).click()
  await expect(dialog).toContainText('kept')
  await dialog.getByRole('button', { name: 'Delete' }).click()
  await page.reload()
  await expect(page.getByRole('row', { name: /Warehouse robotics pilot/ })).toHaveCount(0)
})

test('a hand-set probability wins over the stage default', async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('row').filter({ hasText: 'Negotiation' }).first().getByRole('button', { name: /^Edit / }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Probability (%)').fill('90')
  await dialog.locator('#deal-stage').click()
  await page.getByRole('option', { name: 'Won' }).click()
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('90')
})

test('late deals show the Late tag', async ({ page }) => {
  await page.goto('/deals')
  const late = page.locator('tbody tr').filter({ has: page.locator('.tag.late') })
  await expect(late.first()).toBeVisible()
  expect(await late.count()).toBeGreaterThanOrEqual(4)
  await expect(late.first().locator('.alert-text')).toBeVisible()
})
