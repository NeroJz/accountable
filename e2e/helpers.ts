import { execFileSync } from 'node:child_process'
import { test as base, expect, type APIRequestContext } from '@playwright/test'
import { BACKEND_ENV, DEMO_USER, STANDIN_URL, TEAM_TIMEZONE } from './env'

/** Reset the e2e database to fresh sample data. */
export function resetData() {
  execFileSync('uv', ['run', 'python', '-m', 'backend.seed'], {
    env: { ...process.env, ...BACKEND_ENV },
    stdio: 'ignore',
  })
}

/** An access token for the demo user, straight from the stand-in, for calls to the API. */
export async function accessToken(request: APIRequestContext): Promise<string> {
  const response = await request.post(`${STANDIN_URL}/auth/v1/token?grant_type=password`, {
    data: DEMO_USER,
  })
  return (await response.json()).access_token
}

type Options = { signedIn: boolean }

/**
 * Playwright's test. Each test signs in as the demo user first, unless it opts out with
 * `test.use({ signedIn: false })`, and fails on any console error or warning in the page (G5).
 */
export const test = base.extend<{ consoleProblems: string[]; signIn: void } & Options>({
  signedIn: [true, { option: true }],
  consoleProblems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error' || message.type() === 'warning') problems.push(`${message.type()}: ${message.text()}`)
      })
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`))
      await use(problems)
      expect(problems, 'browser console errors or warnings').toEqual([])
    },
    { auto: true },
  ],
  signIn: [
    async ({ page, signedIn }, use) => {
      if (signedIn) await signInAs(page, DEMO_USER.email, DEMO_USER.password)
      await use()
    },
    { auto: true },
  ],
})

/** Open the app, sign in through the screen, and wait for the app to show. */
export async function signInAs(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible()
}

export { expect }

/** A date some days from today in the team timezone, as YYYY-MM-DD. */
export function isoDaysFromToday(days: number): string {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: TEAM_TIMEZONE }).format(new Date())
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** The whole-dollar amount in a figure such as $48,000. */
export function dollars(text: string): number {
  return Number(text.replace(/[^0-9]/g, ''))
}
