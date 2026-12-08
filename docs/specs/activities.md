# Activities and timelines

## Requirements

- **A1** From a contact or deal page, "Log activity" opens a form: type (note, call or email), description (required), when it happened (defaults to now, in the team timezone), optional follow-up date. Logged from a deal, the deal's main contact is linked too, and that can be unticked.
- **A2** Activities can be edited and deleted from the timeline. Deleting asks first.
- **A3** A timeline lists everything linked to the record, newest first: activities, follow-ups and stage changes. Each entry shows its type icon, description, time, who added it (U11), and the other record it's linked to.
- **A4** Any stage change, from the board or the edit form, including to Won or Lost, adds a `stage_change` entry such as "Moved from Proposal to Negotiation", linked to the deal and its main contact at the time, so it appears in both timelines and in the dashboard's recent activity. Creating a deal doesn't add one. Stage-change entries can't be edited or deleted by hand.
- **A5** A follow-up is a task until it's marked done. It can be marked done from the timeline and from the dashboard.

## Data model

**activities**: `id`, `type` (`note` | `call` | `email` | `stage_change`), `description`, `occurred_at`, `contact_id` (nullable, set null on delete), `deal_id` (nullable, set null on delete), `follow_up_date` (nullable), `done` (boolean), `created_at`, `created_by`, `updated_by` (U10)

## API

| Method and path | Purpose |
|---|---|
| `POST /activities`, `PATCH /activities/{id}`, `DELETE /activities/{id}` | Log, edit (including marking done), delete. `stage_change` entries refuse edit and delete. Every activity returned includes `created_by` |
