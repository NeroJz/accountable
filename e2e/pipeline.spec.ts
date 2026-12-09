import type { Locator, Page } from '@playwright/test'
import { expect, resetData, test } from './helpers'

test.beforeEach(resetData)

const column = (page: Page, stage: string) => page.getByRole('region', { name: `${stage} column` })
const cards = (page: Page, stage: string) => column(page, stage).locator('.sortable-card')
const cardNames = (page: Page, stage: string) => cards(page, stage).locator('h3').allInnerTexts()
const money = (text: string) => Number(text.replace(/[^0-9]/g, ''))

async function drag(page: Page, source: Locator, target: Locator, where: 'top' | 'bottom' = 'top') {
  const from = (await source.boundingBox())!
  const to = (await target.boundingBox())!
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
  await page.mouse.down()
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 4 })
  const y = where === 'top' ? to.y + 6 : to.y + to.height - 6
  await page.mouse.move(to.x + to.width / 2, y, { steps: 25 })
  await page.mouse.move(to.x + to.width / 2, y + (where === 'top' ? -2 : 2), { steps: 3 })
  await page.mouse.up()
}

test('dragging a card to another column changes stage and probability, and the totals at once', async ({ page }) => {
  await page.goto('/pipeline')
  const card = cards(page, 'New').first()
  const name = await card.locator('h3').innerText()
  const openBefore = money(await page.locator('.figure', { hasText: 'Expected revenue' }).locator('.v').innerText())
  const newCountBefore = await cards(page, 'New').count()

  const save = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await drag(page, card, cards(page, 'Negotiation').first())
  await expect(cards(page, 'Negotiation').filter({ hasText: name })).toHaveCount(1)
  await expect(cards(page, 'New')).toHaveCount(newCountBefore - 1)
  await expect(column(page, 'New').getByLabel(`${newCountBefore - 1} deals`)).toBeVisible()
  const moved = cards(page, 'Negotiation').filter({ hasText: name })
  await expect(moved.getByRole('img', { name: '75% probability' })).toBeVisible()
  const openAfter = money(await page.locator('.figure', { hasText: 'Expected revenue' }).locator('.v').innerText())
  expect(openAfter).toBeGreaterThan(openBefore)
  await save

  await page.goto('/deals')
  await page.getByLabel('Search deals', { exact: true }).fill(name)
  const row = page.getByRole('row').filter({ hasText: name })
  await expect(row.getByText('Negotiation')).toBeVisible()
  await expect(row.getByText('75%')).toBeVisible()

  await page.goto(`/pipeline`)
  await expect(cards(page, 'Negotiation').filter({ hasText: name })).toHaveCount(1)
})

test('dragging within a column, lower then higher, keeps its place after a reload', async ({ page }) => {
  await page.goto('/pipeline')
  const [first, second, third] = await cardNames(page, 'New')

  let save = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await drag(page, cards(page, 'New').first(), cards(page, 'New').nth(2), 'bottom')
  await save
  await expect.poll(() => cardNames(page, 'New').then((n) => n.slice(0, 3))).toEqual([second, third, first])
  await page.reload()
  await expect.poll(() => cardNames(page, 'New').then((n) => n.slice(0, 3))).toEqual([second, third, first])

  save = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await drag(page, cards(page, 'New').nth(2), cards(page, 'New').first(), 'top')
  await save
  await page.reload()
  await expect.poll(() => cardNames(page, 'New').then((n) => n.slice(0, 3))).toEqual([first, second, third])
})

test('a card moves by keyboard', async ({ page }) => {
  await page.goto('/pipeline')
  const name = (await cardNames(page, 'Qualified'))[0]
  const save = page.waitForResponse((r) => r.url().includes('/move') && r.ok())
  await cards(page, 'Qualified').first().focus()
  const proposalCount = await cards(page, 'Proposal').count()
  await page.keyboard.press('Space')
  await expect(page.locator('.card.lifted')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(cards(page, 'Proposal')).toHaveCount(proposalCount + 1)
  await page.keyboard.press('Space')
  await save
  await expect(cards(page, 'Proposal').filter({ hasText: name })).toHaveCount(1)
  await expect(cards(page, 'Proposal').filter({ hasText: name }).getByRole('img', { name: '50% probability' })).toBeVisible()
})

test('"Add deal" in a column starts the deal at that stage', async ({ page }) => {
  await page.goto('/pipeline')
  await column(page, 'Proposal').getByRole('button', { name: 'Add deal' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Column-made deal')
  await dialog.locator('#deal-org').click()
  await page.getByPlaceholder('Search organizations', { exact: true }).fill('Granite')
  await page.getByRole('option', { name: /Granite Works/ }).click()
  await dialog.getByLabel('Value (USD)').fill('12000')
  await expect(dialog.locator('#deal-stage')).toHaveText(/Proposal/)
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('50')
  await dialog.getByRole('button', { name: 'Add deal' }).click()
  await expect(cards(page, 'Proposal').first()).toContainText('Column-made deal')
})

test('late cards stand out', async ({ page }) => {
  await page.goto('/pipeline')
  const late = page.locator('.card.late')
  await expect(late.first()).toBeVisible()
  expect(await late.count()).toBeGreaterThanOrEqual(4)
  await expect(late.first().locator('.dt')).toHaveText(/^Late · \d{1,2} \w{3}$/)
})

test('a failed save puts the card back and says so', async ({ page, consoleProblems }) => {
  await page.route('**/api/deals/*/move', (route) => route.fulfill({ status: 500, body: '{}' }))
  await page.goto('/pipeline')
  await expect(cards(page, 'New').first()).toBeVisible()
  const name = (await cardNames(page, 'New'))[0]
  await drag(page, cards(page, 'New').first(), cards(page, 'Won').first())
  await expect(page.getByRole('alert')).toContainText("Couldn't save the move")
  await expect(cards(page, 'New').first()).toContainText(name)
  await expect(cards(page, 'Won').filter({ hasText: name })).toHaveCount(0)
  // The browser logs the 500 this test forced; that one is expected.
  consoleProblems.splice(0, consoleProblems.length, ...consoleProblems.filter((p) => !p.includes('status of 500')))
})
