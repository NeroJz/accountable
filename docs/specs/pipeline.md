# Pipeline

## Requirements

- **P1** Six columns in stage order: New, Qualified, Proposal, Negotiation, Won, Lost. All deals, including every closed one, are on the board.
- **P2** A card shows the deal name, organization, value, close date, and its probability as a small ring in the stage colour. A late card is marked as in R6. Clicking it opens the deal's page.
- **P3** Dragging a card to another column changes the stage (applying R4, R5 and A4). Dragging within or across columns drops it exactly where it's let go, and it stays there after a refresh.
- **P4** The page heading shows the number of open deals, open value and expected revenue, and a bar under it shows each open stage's share of open value. Each column heading shows its count, total value and expected revenue. The Won heading's count and value cover the last 12 months, labelled "Last 12 months"; older Won deals still show as cards. The Lost heading says "Not counted". All update as soon as a card moves, before the server replies.
- **P5** Each column ends with an "Add deal" button that opens the deal form with that stage set.
- **P6** Dragging works with mouse and keyboard.
- **P7** If saving a move fails, the card goes back and an error message shows.
- **P8** Every column scrolls on its own, and its coloured heading always shows the count and totals.
- **P9** When several people change card positions at the same moment (moving, adding, deleting or changing the stage of a deal), the backend saves the changes one at a time, so no two cards in a column share a position.

## API

| Method and path | Purpose |
|---|---|
| `POST /deals/{id}/move` | Body `{stage, index}`. Sets stage and place in the column and renumbers both columns |

## Visual design

**Pipeline.** A heading row: "Pipeline" on the left; open deals, open value, expected revenue (in `--primary-text`) and "+ Add deal" on the right. Below it, a slim panel with a rounded bar split by each open stage's share of open value, and the hint "Drag a card to change its stage or its place". Then six equal columns, each a `--panel` panel:
- The column heading is filled with the stage colour and its ink: the stage name in bold, the count in a small pill, the total value in Mono 18px, and the expected revenue (or "Last 12 months" / "Not counted") under it.
- Cards sit inside the column on `--bg`, 10px radius, no shadow: the deal name in semibold 13px, the organization muted, the probability ring top right, and the value and close date ("8 Apr '27") on the bottom line.
- A late card is tinted Raspberry at 8% and shows "Late · 28 Nov" in `--alert-text`. When the value and the date don't fit on one line in a narrow card, the date wraps to its own line, never past the card edge.
- Won and Lost show "N more below" when the column scrolls.
- Each column ends with a dashed "+ Add deal" button.
- While dragging, the card takes the `--card-lift` colour, lifts with a larger shadow and tilts slightly, and the drop spot shows as a Sea Green tinted gap.
