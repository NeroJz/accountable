# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as `docs/spec.md`.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Decisions

- The toggle sits at the bottom of the icon rail, which is on every page.
- The choice is remembered in the browser's localStorage, not in the database, and applied before first paint so there is no flash of light mode.
- The dark palette is derived from the brand: deep Midnight-based backgrounds and panels with light text. Stage and alert colors keep their hues, adjusted only where needed for contrast.
- `docs/spec.md` changes with this work: "Light mode only" in Constraints is replaced by light and dark modes, and the new tokens are documented.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. `npm run check` passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and pipeline in both modes are saved in `docs/changes/dark-mode/`.
