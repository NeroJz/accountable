# Records: shared rules

## Requirements

- **R8** Deleting keeps linked records and unlinks them. Deleting an organization clears it from its contacts and deals. Deleting a contact clears it as main contact on its deals and from its activities. Deleting a deal clears it from its activities. An activity left with neither a contact nor a deal is deleted.
- **R9** A contact's organization field and a deal's organization and contact fields are searchable dropdowns. When a deal's organization is chosen, its contacts are listed first.

## Visual design

**Record pages.** A heading panel with the name, key facts, "Added by" and the email address in `--ink-muted` (U11), and Edit and Delete buttons. Then two columns: linked records on the left (organization, contacts, deals as compact lists) and the timeline on the right with a "Log activity" button. Timeline entries have a coloured type icon on a vertical line and show who added them in `--ink-muted` beside the time; stage changes show both stage tags; follow-ups show their due date, in Raspberry when overdue, with a Done checkbox.
