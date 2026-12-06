# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks as it does today, apart from the toggle and the contrast fixes needed to meet the one rule (see Concerns and decisions).
- Colors stay in one place, as tokens, with no scattered overrides.
- Both modes meet one contrast rule, written in `docs/spec.md`: text at least 4.5:1, chart and graphic elements at least 3:1.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- The toggle sits at the bottom of the icon rail, which is on every page.
- The choice is remembered in the browser's localStorage, not in the database, and applied before first paint so there is no flash of light mode.
- The dark palette is derived from the brand: page `#04232E`, Midnight `#073B4C` panels and cards, Sea Mist text. Stage and alert colors keep their hues, adjusted only where needed for contrast.
- `docs/spec.md` changes with this work: "Light mode only" in Constraints is replaced by light and dark modes, and the new tokens are documented.

## Concerns and decisions

Raised while updating `docs/spec.md`, and settled by the user.

1. **One contrast rule for both modes.** The spec had no numeric rule, and light mode falls short in places today: muted text is 3.7:1 on white, `--primary-text` 3.2:1, Raspberry on the late tint 3.0:1. Decision: both modes follow one rule, text at least 4.5:1 and chart and graphic elements at least 3:1. This means light mode changes where it fails the rule, so the constraint "Light mode looks exactly as it does today" now reads "apart from the toggle and the contrast fixes". Each light token that changes is listed in the spec.
2. **Panels are Midnight, not black.** The brand skill says black panels. Decision: dark panels and cards use Midnight `#073B4C`, on the page background `#04232E`. Text is Sea Mist `#CDD8DB`.
3. **New tokens for colors that were hardcoded.** `--alert-text` (a lighter Raspberry for text in dark), `--card-lift`, `--tooltip-bg`, `--tooltip-ink` and `--overlay`. Accepted.
4. **Dragged card color.** `--card-lift` in dark is `#0A3343`. Accepted.
5. **Rail mark.** It stays a Midnight square with a Sea Green "A" in both modes. Accepted. On Midnight panels the square is the same color as the rail, so only the "A" shows.
6. **Weakest stage color.** Decision: use Midnight panels, as in 2.

### Contrast decisions

Midnight panels made some dark colors fail the rule in 1. Decisions:

- **The rule is scoped.** Text on the page or a panel is at least 4.5:1. Chart elements are at least 3:1 against the panel. Bold labels on stage and alert fills (tags, column headings, buttons) are at least 3:1, because the brand puts white on Cerulean (3.96:1) and Raspberry (3.62:1), and 4.5:1 there would mean changing brand hues.
- **Dark:** Negotiation becomes `#2E9FC6` with Midnight text (new `--info-deep-ink`). It is lighter than New in dark, the reverse of light mode. `--alert-text` is `#F77C95`. `--ink-muted` stays at 70% Sea Mist. The page and panel stay 1.35:1 apart, with no outline.
- **Light:** `--ink-muted` goes from Midnight 60% to 70%, `--primary-text` from `#04A57B` to `#037A5A`, and the new `--alert-text` is `#C41F4A`. The `--alert` fill stays `#EF476F`.
- **To check in the plan:** the New and Negotiation pair in dark, and the dragged card, whose `#0A3343` is close to the Midnight column behind it and relies on its shadow.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. `npm run check` passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and pipeline in both modes are saved in `docs/changes/dark-mode/`.
