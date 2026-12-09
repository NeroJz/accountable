import { accessToken, expect, resetData, test } from './helpers'

test.beforeAll(resetData)

async function firstName(request: import('@playwright/test').APIRequestContext, resource: string) {
  const headers = { Authorization: `Bearer ${await accessToken(request)}` }
  const rows = await (await request.get(`/api/${resource}`, { headers })).json()
  return rows[0].name as string
}

for (const [resource, heading] of [
  ['organizations', 'Organizations'],
  ['contacts', 'Contacts'],
  ['deals', 'Deals'],
] as const) {
  test(`typing part of a ${resource.slice(0, -1)} name in lower case finds it and opens its page`, async ({ page, request }) => {
    const name = await firstName(request, resource)
    const part = name.slice(1, 8).toLowerCase()
    await page.goto('/pipeline')
    const search = page.getByPlaceholder('Search organizations, contacts and deals')
    await search.fill(part)
    const result = page.getByRole('option', { name: new RegExp(name) }).first()
    await expect(page.getByText(heading, { exact: true }).first()).toBeVisible()
    await result.click()
    await expect(page).toHaveURL(new RegExp(`/${resource}/\\d+$`))
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
    await expect(search).toHaveValue('')
  })
}

test('no match says so, and Escape closes the results', async ({ page }) => {
  await page.goto('/')
  const search = page.getByPlaceholder('Search organizations, contacts and deals')
  await search.fill('zzzzzz')
  await expect(page.getByText('No matches')).toBeVisible()
  await search.fill('north')
  await expect(page.getByRole('option').first()).toBeVisible()
  await search.press('Escape')
  await expect(page.getByRole('option')).toHaveCount(0)
})
