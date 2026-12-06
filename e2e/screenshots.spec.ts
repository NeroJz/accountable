import { resetData, test } from './helpers'

// Saves the screenshots kept with the dark mode change. Run on demand:
//   SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
test.skip(!process.env.SCREENSHOTS, 'run on demand with SCREENSHOTS=1')

test.beforeAll(resetData)

for (const mode of ['light', 'dark']) {
  for (const [name, path] of [
    ['dashboard', '/'],
    ['pipeline', '/pipeline'],
  ]) {
    test(`${name} in ${mode}`, async ({ page }) => {
      await page.addInitScript((m) => localStorage.setItem('accountable-theme', m), mode)
      await page.goto(path)
      await page.waitForTimeout(1500)
      await page.screenshot({
        path: `docs/changes/dark-mode/${name}-${mode}.png`,
      })
    })
  }
}
