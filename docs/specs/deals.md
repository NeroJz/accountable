# Deals

## Requirements

- **R3** Deal: name (required), organization (required), main contact, stage (required), value in USD (required, 0 or more), probability of close (0 to 100), expected or actual close date. Its page shows its details and its timeline.
- **R4** Stage probabilities: New 10, Qualified 25, Proposal 50, Negotiation 75, Won 100, Lost 0. A deal takes its new stage's probability when its stage changes. A probability set by hand is kept until the stage changes.
- **R5** Moving a deal to Won or Lost sets its close date to today, which can then be edited. Moving it back to an open stage keeps the date.
- **R6** A deal is **late** when its stage is open (not Won or Lost) and its close date is before today. Late deals show a Raspberry "Late" tag in the Deals table. On the board, a late card has a faint Raspberry tint and shows "Late · 28 Nov" in Raspberry in place of its date.
- **R7** Expected revenue of a deal is value times probability. Open pipeline totals include only open stages.
- **R10** When the edit form changes a deal's stage and the user also changed the probability or close date in the same save, the user's value wins over R4 and R5. The form sends the probability and close date only when the user changed them, and the backend treats any value sent as set by hand. A drag on the board always applies R4 and R5.
- **R11** A deal left without an organization (because the organization was deleted) shows "No organization" in muted text. The organization is required again the next time the deal is edited.
- **R12** When a deal's stage changes outside the board, it goes to the top of its new column. A deal added from the Deals table goes to the top of its column too.
- **R13** Each deal records the furthest open stage it has reached (`furthest_stage`). It only moves forward. The funnel (D5) uses it.

## Data model

**deals**: `id`, `name`, `organization_id` (nullable, set null on delete), `contact_id` (nullable, set null on delete), `stage` (`new` | `qualified` | `proposal` | `negotiation` | `won` | `lost`), `value` (whole dollars), `probability` (0 to 100), `close_date` (nullable), `position` (order within its column), `furthest_stage` (an open stage), `created_at`, `created_by`, `updated_by` (U10)

## API

| Method and path | Purpose |
|---|---|
| `GET /deals` | List, with organization and contact names, expected revenue and `late` |
| `POST`, `PATCH`, `DELETE /deals/{id}`, `GET /deals/{id}` | As above; one includes timeline and `created_by`. `PATCH` applies R4, R5, R10, A4 |
| `GET /deals/{id}/delete-impact` | Counts for the confirm dialog |

## Visual design

**Stage colours.** The brand gives five colours for things side by side, and Raspberry is also the alert colour. So: New is Cerulean, Qualified is Marigold, Proposal is Coral, Negotiation is the deeper Cerulean (`--info-deep`; a lighter blue in dark mode, where the deep one would vanish on Midnight), Won is Sea Green, Lost is the muted Midnight grey (`--lost`). Raspberry is kept for late deals and overdue follow-ups, so alerts can't be mistaken for a stage. Marigold and Coral are close for colour-blind eyes and three colours are light on white, so every stage segment has a gap in the panel colour and a visible name label or legend entry.
