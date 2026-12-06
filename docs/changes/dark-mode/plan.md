# Plan: dark mode

Implements `intent.md` and the Dark mode requirements (M1 to M6) in `docs/spec.md`. No new dependency and no backend change.

## Files that change

### New

| File | Purpose |
|---|---|
| `frontend/src/lib/theme.ts` | `getTheme()`, `setTheme()`, `toggleTheme()`. Reads and writes `accountable-theme` in localStorage, sets `data-theme` on `<html>`. Unknown or missing value means light. |
| `frontend/src/lib/theme.test.ts` | Vitest for the helper. |
| `frontend/src/ui/ThemeToggle.tsx` | The rail button: Lucide `Moon` or `Sun`, label "Dark" or "Light", tooltip "Dark mode" or "Light mode". |
| `frontend/src/ui/ThemeToggle.test.tsx` | Vitest for the toggle. |
| `e2e/theme.spec.ts` | Playwright: toggle works and is remembered after a reload. |
| `e2e/screenshots.spec.ts` | Playwright: saves the four screenshots (see Phase 6). Skipped in `npm test`; run on demand. |
| `docs/changes/dark-mode/*.png` | Dashboard and pipeline, light and dark. |

### Edited

| File | Change |
|---|---|
| `frontend/index.html` | Inline script before first paint: read localStorage, set `data-theme` (M3). |
| `frontend/src/styles/tokens.css` | Light tokens under `:root` with the three contrast fixes (M5). New tokens: `--alert-text`, `--info-deep-ink`, `--card-lift`, `--tooltip-bg`, `--tooltip-ink`, `--overlay`, plus stage fill and ink tokens, so no component needs a colour value. Dark overrides under `[data-theme="dark"]`, including `--shadow` and `--shadow-lift`. |
| `frontend/src/ui/IconRail.tsx` | Render `ThemeToggle` at the bottom of the rail, outside the section nav. |
| `frontend/src/ui/ui.css` | Replace raw colours: overlay (line 5), input border and focus ring, `#fff` button text, hover tint (line 281). Add the bottom-pinned toggle style. |
| `frontend/src/styles/global.css` | Replace `#fff` button text and the `rgba(239, 71, 111, .1)` error tint. Use `--alert-text` for error text. |
| `frontend/src/features/deals/stages.ts` | Stage fill and ink become `var(--stage-...)` strings, so Negotiation changes in dark. Check `stages.test.ts` for assertions on hex values. |
| `frontend/src/features/contacts/StatusTag.tsx` | Tag colours to tokens (lead uses `--info-deep` text on a tint; check in dark). |
| `frontend/src/features/activities/ActivityIcon.tsx` | Per-type colours (`#B07A00`, `#0B6E8F`, `#C2552F`, `#04A57B`) and the `#fff` base to tokens, with a dark value that passes 4.5:1. |
| `frontend/src/features/pipeline/pipeline.css` | Raw colours at lines 63, 107, 153, 160, 181 and 187: ring track, drop gap, late tint, `--card-lift` for the dragged card, dashed add button. Late date uses `--alert-text`. |
| `frontend/src/features/pipeline/ProbabilityRing.tsx` | Track stroke to a token. |
| `frontend/src/features/dashboard/dashboard.css` | `#fff` at lines 88, 92 and 253 (funnel text, checkbox). Overdue heading and dates use `--alert-text`. |
| `frontend/src/features/dashboard/axis.ts` | Axis fill to `var(--ink-muted)`. |
| `frontend/src/features/dashboard/RevenueChart.tsx`, `WonLostChart.tsx`, `PipelineDonut.tsx`, `SalesFunnel.tsx` | Replace hex and rgba in props with `var(--token)` strings: line colour, grid, cursor, dot fill, segment gap stroke (the panel colour, not `#fff`), label ink. |
| `frontend/src/features/dashboard/ChartTooltip.tsx` | Use `--tooltip-bg` and `--tooltip-ink`. |
| `frontend/src/features/dashboard/HeadlineBand.tsx` and `TodayColumn.tsx` | A fall on last month and overdue items use `--alert-text`. |
| `frontend/src/main.test.ts`, `ui/IconRail.test.tsx` | Adjust for the toggle if they assert the rail's contents. |
| `docs/spec.md` | Already updated. Re-read at the end and fix anything the build changed. |
| `docs/STATUS.md` | Record the change and requirements M1 to M6 when finished. |

Not touched: backend, migrations, the API and the database.

## Order of work

Each phase ends with `npm run check:quick` passing, and is a small commit on its own.

**Phase 1: tokens, no visible change.** Add the new tokens and the three light contrast fixes to `tokens.css`, with dark overrides. Nothing uses the dark block yet. Stage fills and inks become tokens. Light mode is unchanged apart from the three fixes.

**Phase 2: replace raw colours, light stays the same.** Go through every file in the table above and swap each hex or rgba for a token whose light value equals the old one. Finish with a search of `frontend/src` (excluding `tokens.css` and tests) for `#` colours, `rgb(` and `rgba(`; the only hits left should be none. Check light mode by eye against the pre-change screenshots: it should look the same.

**Phase 3: the helper and the first-paint script.** Write `lib/theme.ts` and its Vitest tests first. Then add the inline script in `index.html`. The script is a second copy of the "read the value, default to light" logic, so keep it to a few lines and have a test pin that it matches `theme.ts`.

**Phase 4: the toggle.** Write `ThemeToggle` and add it to the bottom of `IconRail`. Run the app, click it, and see the whole app change with no reload and no network request.

**Phase 5: tune dark.** Walk every screen in dark: Dashboard, the three tables, the three record pages, Pipeline, each dialog, the dropdowns, and an error message. Fix anything that falls short of the rule in M6. Settle the two open checks from the intent: the New and Negotiation pair side by side, and the dragged card against the Midnight column. Update the token values and the spec's measured-contrast paragraph if a value changes.

**Phase 6: end-to-end test and screenshots.** Write `e2e/theme.spec.ts`. Capture the four screenshots into `docs/changes/dark-mode/`.

**Phase 7: finish.** Run `npm run check`. Re-read `docs/spec.md` against the code. Update `docs/STATUS.md`. Then follow `docs/IMPROVE.md` at Deploy, as AGENTS.md asks.

## Risks

1. **A missed raw colour.** One leftover `#fff` shows as a white patch in dark. Mitigation: the Phase 2 search, then the Phase 5 walk through every screen. The Phase 6 test could also fail if a known-white element remains, but the walk is the main guard.
2. **Recharts reads colours in props, not CSS.** `var(--token)` works in SVG `fill` and `stroke` attributes, but not everywhere (for example some computed or animated values). Check each chart in dark. If one fails, read the token with `getComputedStyle` in that chart only.
3. **Flash of light mode.** If the inline script is missing, late or blocked, a dark user sees light first. Mitigation: the script is inline in `<head>`, not a module. Vite keeps it as written. Test with a hard reload and a throttled CPU.
4. **Tests that assert hex values.** `stages.test.ts`, `StatusTag`, chart tests and `DealCard.test.tsx` may expect colour strings. Changing to `var(...)` will break them. Update these tests to the token, not the other way round.
5. **Light mode drift.** The intent allows only three light changes. A slip in Phase 2 would change light mode. Mitigation: compare against the screenshots from before Phase 1.
6. **Contrast figures were computed on paper.** Real surfaces mix tints (the late card, the status tags, activity icons on a panel). Some may miss 4.5:1. Mitigation: Phase 5 measures the actual rendered pair for each tinted surface, and the token values change if needed.
7. **Dark New and Negotiation look alike**, and the dragged card (`#0A3343`) is close to its Midnight column. Both are in Phase 5. If the card fails, it gains a stronger shadow or a thin outline for the drag only; if the stage pair fails, it goes back to the user, because it changes a decision in the intent.
8. **Playwright and localStorage.** Each Playwright test starts with empty storage, so the existing specs run in light. The theme spec must reset storage and must not leak dark mode into other specs. Playwright gives each test its own context, so this holds.
9. **Console errors (G5).** Any new warning fails every e2e spec. Watch for a localStorage access error if storage is blocked; the helper reads inside a `try` only if a test proves the need, to keep it simple.

## Proof

### Unit tests (Vitest)

`lib/theme.test.ts`
- With nothing stored, `getTheme()` returns `light`.
- A stored `dark` returns `dark`; a stored `light` returns `light`.
- A stored unknown value (`"blue"`, empty string) returns `light`.
- `setTheme('dark')` writes `accountable-theme` and sets `data-theme="dark"` on `<html>`; `setTheme('light')` does the reverse.
- `toggleTheme()` flips the mode and returns the new one.
- The inline script in `index.html`, run against a stored `dark`, sets the same attribute `theme.ts` would (keeps the two copies in step).

`ui/ThemeToggle.test.tsx`
- In light, it shows the moon, the label "Dark" and the accessible name "Dark mode".
- In dark, it shows the sun, the label "Light" and the name "Light mode".
- Clicking it changes `data-theme` on `<html>` and the stored value, and the label flips.
- It starts from the stored mode, not always light.

`ui/IconRail.test.tsx`
- The toggle is present, sits after the section nav, and is not a link (never "current").

Existing tests changed
- `stages.test.ts`, chart and tag tests: expect tokens instead of hex values.
- Coverage stays at or above 80%.

### End-to-end tests (Playwright, `e2e/theme.spec.ts`)

Each test uses the shared `test` from `helpers.ts`, so any console error or warning fails it (G5).

1. **Defaults to light.** On a fresh context, `<html>` has `data-theme="light"` and the rail shows "Dark".
2. **Toggle switches the whole app (M1, M4).** Click the toggle on the Dashboard: `data-theme` becomes `dark`, the label becomes "Light", and the body's computed background is `#04232E`. Record that no `/api` request was made by the click.
3. **Remembered after reload (M2).** Choose dark, reload: `data-theme` is `dark` straight away and `localStorage["accountable-theme"]` is `dark`. Toggle back, reload: light.
4. **No flash (M3).** Set `dark` in localStorage with `addInitScript`, load the page, and check `data-theme` is `dark` at `DOMContentLoaded`, before the app has mounted.
5. **Every section follows (M4).** In dark, visit Dashboard, Pipeline, Deals, Contacts, Orgs and a record page. On each, the rail and main panel computed colours are the dark ones. The toggle is on every page.
6. **Dialog and chart follow.** In dark, open "Add deal" and check the dialog panel is `#073B4C`. On the Dashboard, check a chart's grid stroke is not the light one.
7. **Unknown value means light.** Store `"purple"`, reload: light.
8. **Not in the database.** The toggle makes no `PATCH` or `POST` request.

### Checks and screenshots

- `npm run check` passes (success criterion 1): Prettier, ESLint, `tsc -b`, ruff, ty, gitleaks, then backend, frontend and e2e tests with 80% coverage.
- A contrast script, kept in the scratchpad and not committed, measures the rendered text and fill pairs from Phase 5 against M6 and the numbers in the spec's measured-contrast paragraph.
- `npm run check` includes the e2e suite, so success criterion 2 is the passing `e2e/theme.spec.ts`.
- Four screenshots saved in `docs/changes/dark-mode/` (success criterion 3): `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png`, `pipeline-dark.png`. They are taken at 1440 px wide from the sample data.
