# Dashboard

## Requirements

- **D1** Four headline figures in one band: open pipeline value (with a bar split by stage), expected revenue (with its share of open value), revenue won this month (with the change on last month, month to date, worded "Up 12% on Nov" or "Down 12% on Nov"), and deals won this month (with lost this month and won last month).
- **D2** A line chart of revenue won per month over the last 12 months, including this one, by close date of Won deals, with the 12-month total.
- **D3** A bar chart of deals won and lost per month over the same 12 months.
- **D4** A pipeline visual: a donut of open value by stage, with the open value and expected revenue in its middle, and a legend giving each stage's count, value and expected revenue.
- **D5** A sales funnel: a funnel shape of the value reaching each stage from New to Won, with each step's share of the one before. A deal's value counts at every stage up to its `furthest_stage` (R13), so a Lost deal counts at the stages it reached before it was lost. Won deals count at every stage.
- **D6** Follow-ups, in the Today column: the overdue ones (due before today, Raspberry) and the upcoming ones (due in the next 7 days), each with a checkbox that marks it done, a link to its contact or deal and who added it. Done follow-ups are left out.
- **D7** Recent activity, in the Today column: the 10 latest entries, stage changes included, each linking to its record and showing who added it. An entry whose deal was deleted links to its contact.
- **D8** All figures are computed from the database on each visit. Marking a deal Won or adding a follow-up shows up next time the dashboard loads.

## API

| Method and path | Purpose |
|---|---|
| `GET /dashboard` | All dashboard figures, follow-ups and recent activity in one response |

## Visual design

**Dashboard.** Three columns: the rail, the main area, and a "Today" column in `--panel`, 360px wide on the right, filling the height below the top bar.
- Heading row: "Dashboard" with the serif line beside it; today's date ("Saturday 5 Dec 2026") and "+ Add deal" on the right.
- Headline band: one panel split into four by thin dividers. Each part has a muted label, a big Mono figure (30px), a thin meter bar and a one-line note. Expected revenue is in `--primary-text`; a fall on last month is in `--alert-text`.
- Second row, about 8 to 7 (mockup C's proportions, so the donut legend fits its full dollar values): the revenue line chart (Sea Green line, faint fill, the highest month labelled in a tooltip (`--tooltip-bg`), the 12-month total top right) beside the open pipeline donut and its legend. Below about 1400 px wide the legend moves under the donut.
- Third row, 2 to 3: won and lost bars (Sea Green and Lost grey) beside the funnel, drawn as stacked trapezoids in stage colours with their value inside and the stage name and step share to the right.
- Today column: "Today, 5 Dec" title, then three sections with small uppercase headings and counts: Overdue (`--alert-text` heading and dates, `--alert` checkboxes), Next 7 days, and Recent activity. A follow-up is a checkbox, its text, a link to its record, its due date and, in small `--ink-muted` text, who added it. A recent entry has a tinted type icon, its text or deal name, stage tags for stage changes, a link, a time and who added it.
- Charts use the stage colours, gridlines at `--line` and Mono axis labels in `--ink-muted`. Recharts gets its colours as `var(--token)` strings, so charts follow the mode with no extra code.
