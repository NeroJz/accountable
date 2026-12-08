# Tables

## Requirements

- **T1** A search box filters rows as you type, matching any text column, case ignored.
- **T2** Clicking a column heading sorts by it. A second click reverses the order. An arrow shows the sorted column.
- **T3** An "Add" button opens a form in a dialog. Saving adds the row and shows it straight away. This is how a new deal, lead or customer is added.
- **T4** Each row has Edit and Delete. Edit opens the same form, filled in. Clicking the row elsewhere opens the record's page.
- **T5** Delete opens a confirm dialog that names the record and says what happens to linked records, with counts. For example: "Northwind Traders has 4 contacts and 3 deals. They'll be kept, without an organization. 2 activities will be deleted."
- **T6** An empty search result shows "No matches" and a way to clear the search.
- **T7** Contacts can be filtered by status: All, Lead, Qualified, Customer.

## Visual design

**Tables.** A `--panel` panel, 48px rows, row dividers at `--line`, headings in small muted uppercase. Money right-aligned in Mono. Stage and status shown as pill tags in their colours. Row actions (Edit, Delete) as icon buttons that show on row hover and on focus. The contacts status filter is a segmented control.
