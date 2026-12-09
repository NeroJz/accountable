import { accessToken, dollars, expect, resetData, test } from './helpers'

test.beforeEach(resetData)

test('the app lands on the Dashboard with figures, charts and the Today column filled', async ({ page, request }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Dashboard/ })).toBeVisible()
  await expect(page.getByText('Your sales, at a glance.')).toBeVisible()
  for (const title of ['Revenue won', 'Open pipeline', 'Deals won and lost', 'Sales funnel']) {
    const panel = page.locator('.chart-panel', { has: page.getByRole('heading', { name: title }) })
    await expect(panel.locator('svg').first()).toBeVisible()
  }
  await expect(page.locator('.recharts-area-curve')).toBeVisible()
  await expect(page.locator('.recharts-bar-rectangle').first()).toBeVisible()
  await expect(page.locator('.recharts-pie-sector')).toHaveCount(4)
  await expect(page.locator('.recharts-funnel-trapezoid')).toHaveCount(5)

  const api = await (await request.get('/api/dashboard', { headers: { Authorization: `Bearer ${await accessToken(request)}` } })).json()
  const band = page.getByRole('region', { name: 'Headline figures' })
  expect(dollars(await band.locator('.k').nth(0).locator('.v').innerText())).toBe(api.headline.open_value)
  expect(dollars(await band.locator('.k').nth(1).locator('.v').innerText())).toBe(Math.round(api.headline.expected_revenue))
  expect(dollars(await band.locator('.k').nth(2).locator('.v').innerText())).toBe(api.headline.revenue_this_month)

  const today = page.getByRole('complementary', { name: 'Today' })
  await expect(today.locator('.task.over')).toHaveCount(api.follow_ups.overdue.length)
  await expect(today.locator('.task:not(.over)')).toHaveCount(api.follow_ups.upcoming.length)
  await expect(today.locator('.act')).toHaveCount(10)
})

test('marking a follow-up done removes it', async ({ page }) => {
  await page.goto('/')
  const today = page.getByRole('complementary', { name: 'Today' })
  const overdue = today.locator('.task.over')
  await expect(overdue.first()).toBeVisible()
  const before = await overdue.count()
  const text = await overdue.first().locator('b').innerText()
  await overdue.first().getByRole('checkbox').check()
  await expect(overdue).toHaveCount(before - 1)
  await expect(today.getByText(text, { exact: true })).toHaveCount(0)
})

test('marking a deal Won changes the headline figures', async ({ page }) => {
  await page.goto('/')
  const band = page.getByRole('region', { name: 'Headline figures' })
  const wonBefore = Number(await band.locator('.k').nth(3).locator('.v').innerText())
  const revenueBefore = dollars(await band.locator('.k').nth(2).locator('.v').innerText())

  await page.goto('/pipeline')
  const card = page.getByRole('region', { name: 'Negotiation column' }).locator('.sortable-card').first()
  const value = dollars(await card.locator('.val').innerText())
  await card.click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.locator('#deal-stage').click()
  await page.getByRole('option', { name: 'Won' }).click()
  await expect(page.getByLabel('Probability (%)')).toHaveValue('100')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.locator('.record-title').getByText('Won')).toBeVisible()

  await page.getByRole('link', { name: 'Home' }).click()
  await expect(band.locator('.k').nth(3).locator('.v')).toHaveText(String(wonBefore + 1))
  expect(dollars(await band.locator('.k').nth(2).locator('.v').innerText())).toBe(revenueBefore + value)
  await expect(page.getByRole('complementary', { name: 'Today' }).locator('.act').first()).toContainText('Won')
})
