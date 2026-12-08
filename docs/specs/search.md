# Search

## Requirements

- **S1** A search box in the top bar, on every page, finds organizations, contacts and deals.
- **S2** It matches any part of a record's name, case ignored. It doesn't search other fields.
- **S3** Results appear as you type, grouped as Organizations, Contacts and Deals, at most 5 in each. A group with no match is left out. No match at all shows "No matches".
- **S4** Choosing a result opens that record's page, then clears and closes the search. The arrow keys move through the results, Enter chooses and Escape closes.
- **S5** A record just added, renamed or deleted in this browser is reflected in the results.
- **S6** The table search boxes (T1) work as before.

## How it works

The browser searches the organization, contact and deal lists the API already returns, fetched when the search box is first used. Matching is done in the browser, so it is the same whether the database is SQLite or Postgres. There is no search route.

## Visual design

**Search box.** In the top bar, at the left: a `--panel` field, 420px wide, with a soft shadow, 10px radius, a Lucide `Search` icon and the placeholder "Search organizations, contacts and deals". The results are a `--panel` dropdown under it, with small uppercase group headings in `--ink-muted`. Each result shows the name and, for a contact or deal, its organization in `--ink-muted`. The highlighted result has `--hover-tint`.
