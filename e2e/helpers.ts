import { execFileSync } from 'node:child_process'
import { test as base, expect } from '@playwright/test'
import { E2E_DB } from './env'

/** Reset the e2e database to fresh sample data. */
export function resetData() {
  execFileSync('uv', ['run', 'python', '-m', 'backend.seed'], {
    env: { ...process.env, ACCOUNTABLE_DB: E2E_DB },
    stdio: 'ignore',
  })
}

/** Playwright's test, failing on any console error or warning in the page (G5). */
export const test = base.extend<{ consoleProblems: string[] }>({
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
})

export { expect }

/** A date some days from today, as YYYY-MM-DD in local time. */
export function isoDaysFromToday(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The whole-dollar amount in a figure such as $48,000. */
export function dollars(text: string): number {
  return Number(text.replace(/[^0-9]/g, ''))
}
