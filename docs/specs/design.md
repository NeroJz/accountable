# Design and theme

## Theme

- **M1** The user menu (U7) offers Light, Dark and System, and marks the one in use. System follows the device's setting, and changes with it while the app is open.
- **M2** Light is the default. The choice (`light`, `dark` or `system`) is kept in the browser's localStorage, under `accountable-theme`, so it survives a refresh, a restart and signing out. It is not stored in the database, so it belongs to the browser, not the person. A missing or unknown value means light.
- **M3** The theme is applied before the first paint, so nobody who sees dark gets a flash of light.
- **M4** Every screen follows the mode: pages, tables, forms, dialogs, dropdowns, error messages, charts, the board, the top bar, search results, the user menu and the sign-in screen. The mode changes at once, without a reload, and without a request to the backend.
- **M5** Light mode keeps the brand colours, apart from three contrast fixes (M6): `--ink-muted` (Midnight at 70%, was 60%), `--primary-text` (`#037A5A`, was `#04A57B`) and `--alert-text` (`#C41F4A`), which replaces `--alert` wherever Raspberry is used as text.
- **M6** Both modes follow one contrast rule. Text on the page or a panel is at least 4.5:1. Chart segments, rings, bars and icons are at least 3:1 against the panel. Bold labels on stage and alert fills (tags, column headings, buttons) are at least 3:1, because the brand puts white text on Cerulean (3.96:1) and Raspberry (3.62:1). Stage and alert fills keep their hues; only text that would fall short uses a darker (light mode) or lighter (dark mode) shade (`--primary-text`, `--alert-text`), and in dark mode Negotiation uses a lighter blue.

## Visual design

The brand guidelines come first. The reference is mockup C: `docs/mockups/c-dashboard.html` and `docs/mockups/c-pipeline.html`, with screenshots beside them: a slim icon rail, a "Today" column on the Dashboard, and a dense board with coloured column headings. Mockups A and B in the same folder are for reference only. Where this section and the mockup disagree, this section wins. The Visual design sections of the other area files are part of the visual design too.

**Tokens**

Every colour is a token, defined once for each mode in `styles/tokens.css` (see Theme). Light is the default and keeps its brand colours; only three tokens changed for contrast (M5). Dark follows the brand skill: page `#04232E`, Midnight panels and cards, Sea Mist ink. The brand skill once said black panels; Midnight was chosen on purpose, and the skill now says so too.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F0F4F5` | `#04232E` | Page background |
| `--panel` | `#FFFFFF` | `#073B4C` Midnight | Panels, table, dialogs, dropdowns, the rail, the search box |
| `--ink` | `#073B4C` Midnight | `#CDD8DB` Sea Mist | Text |
| `--ink-muted` | Midnight at 70% | Sea Mist at 70% | Secondary text, column headings |
| `--line` | Midnight at 8% | Sea Mist at 10% | Row dividers inside tables only |
| `--primary` | `#06D6A0` Sea Green | same | Primary buttons (Midnight text), Won |
| `--primary-text` | `#037A5A` | `#06D6A0` | Sea Green for small text and links: darkened on light, the full colour on dark |
| `--secondary` | `#FFC145` Marigold | same | Qualified |
| `--tertiary` | `#F78C6B` Coral | same | Proposal |
| `--info` | `#118AB2` Cerulean | same | New, info notes (white text) |
| `--info-deep` | `#0B6E8F` | `#2E9FC6` | Negotiation. Text on it: `--info-deep-ink` |
| `--info-deep-ink` | `#FFFFFF` | `#073B4C` | Text on Negotiation (tags, column heading) |
| `--alert` | `#EF476F` Raspberry | same | Late tag, delete button, overdue checkbox (white text), alert fills |
| `--alert-text` | `#C41F4A` | `#F77C95` | Raspberry as text: late dates, overdue follow-ups, a fall on last month, errors |
| `--lost` | `#9CB1B7` (Midnight at 35% on white) | same | Lost |
| `--card-lift` | `#FFFFFF` | `#0A3343` | A card while it is dragged |
| `--tooltip-bg`, `--tooltip-ink` | `#073B4C`, `#FFFFFF` | `#CDD8DB`, `#073B4C` | Chart tooltips |
| `--midnight` | `#073B4C` | same | Text and fills that stay Midnight in both modes: the rail mark, the active rail icon, primary button text, the user's initials, Qualified and Customer tags |
| `--on-ink`, `--on-alert` | `#FFFFFF`, `#FFFFFF` | `#073B4C`, `#FFFFFF` | Text on an `--ink` fill (the chosen filter) and on an `--alert` fill |
| `--tag-lead-bg`, `--tag-lead-ink` | `#118AB2` at 14%, `#0B6E8F` | `#2E9FC6` at 22%, `#8FD4EE` | Lead tag (4.9:1 light, 5.4:1 dark) |
| `--act-note`, `--act-call`, `--act-email`, `--act-stage` (and `-bg` tints) | `#B07A00`, `#0B6E8F`, `#C2552F`, `#04A57B` | `#FFC145`, `#7FCDEA`, `#FA9F85`, `#06D6A0` | Activity icons (4.6:1 or better in dark) |
| `--card-lift-edge` | transparent | Sea Mist at 35% | A 1px edge on a dragged card, because `#0A3343` is only 1.1:1 from the Midnight column |
| `--stage-*-fill`, `--stage-*-ink` | the stage colours above | same, except Negotiation | One pair per stage; `stages.ts` returns these as `var()` strings |
| `--hover-tint`, `--field-border`, `--box-border`, `--dash-border`, `--focus-ring`, `--ring-track`, `--late-tint`, `--error-tint`, `--drop-gap`, `--count-pill`, `--chart-cursor` | Midnight or Cerulean tints | Sea Mist or Cerulean tints | Small tints for hover, borders, focus, rings, late cards, error banners and chart cursors |
| `--overlay` | Midnight at 40% | Black at 60% | Behind dialogs |
| `--shadow` | `0 1px 2px rgba(7,59,76,.05), 0 6px 18px rgba(7,59,76,.06)` | `0 1px 2px rgba(0,0,0,.4), 0 6px 18px rgba(0,0,0,.4)` | Panels, columns and the rail, instead of outlines |
| `--radius` | 16px panels and columns, 10px cards, buttons and inputs, 12px icon-rail items, 999px tags | same | |

In dark mode a panel is separated from the page by its colour (Midnight on `#04232E`, 1.35:1), not by its shadow or an outline. Cards on the board sit on `--bg`, so they are darker than their Midnight column. Contrast, measured: on `--panel` (and on `--bg`), `--ink` is 8.3:1 (11.2:1); `--ink-muted` 4.9:1 (6.6:1); `--primary-text` 6.4:1 (8.7:1); `--alert-text` 4.8:1 (6.4:1), and 6.1:1 on a late card. In light mode on white (and on `--bg`), `--ink-muted` is 4.9:1 (4.7:1), `--primary-text` 5.3:1 (4.8:1) and `--alert-text` 5.8:1 (4.7:1 on a late card). Chart colours on the dark panel: Cerulean 3.1:1, Negotiation 4.0:1, Coral 5.1:1, Sea Green 6.4:1, Lost 5.4:1, Marigold 7.5:1.

Panels have rounded corners, a soft shadow and no outline. No borders on one edge of a panel and no line across the top of the page. Gradients only as a faint fill under the line chart.

**Type.** Instrument Sans for headings and body: page titles 26px semibold, panel titles 15px semibold, body 14px. Instrument Serif in one place: italic, beside the Dashboard title, "Your sales, at a glance." JetBrains Mono for money, percentages, counts and dates, and for chart axes.

**Layout.** A fixed icon rail 76px wide on the left, full height, in `--panel`, with a soft shadow. At the top, the Accountable mark: a Midnight rounded square with a Sea Green "A" (the same in both modes). Below it, one 48px item per section with a Lucide icon and a short label under it: Home, Pipeline, Deals, Contacts, Orgs. The current item is a Sea Green rounded square with Midnight icon; the others are `--ink-muted`. Right of the rail, across the full width, is a top bar 64px high on `--bg`, with no line, border or shadow of its own: the search box (see `search.md`) on the left and the user menu button (see `accounts.md`) on the right. It stays in place while the page scrolls. Below it, the main area has a page heading row (title on the left; figures, search and the Add button on the right) and a 20px grid of panels.

**Checkboxes.** Follow-up checkboxes (timeline and Today column) are drawn by the app, not the browser: 2px `--box-border` outline on `--panel`, Sea Green when ticked, Raspberry outline when overdue. A native checkbox would be a bright white square in dark mode.

**Forms and dialogs.** Radix dialogs on the `--overlay` colour, 520px wide, in `--panel`. Labels above fields; required fields marked. Primary action in Sea Green, delete in Raspberry. Errors in plain words under the field in `--alert-text`, such as "Enter a name".

**Copy.** Plain business English, short labels, no exclamation marks. Empty states say what to do next, such as "No follow-ups due. Log one from a contact or deal."
