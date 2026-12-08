# Contacts

## Requirements

- **R2** Contact: name (required), email, phone, job title, organization (optional), status (lead, qualified or customer; starts as lead). Its page shows its organization, its deals and its timeline.

## Data model

**contacts**: `id`, `name`, `email`, `phone`, `job_title`, `organization_id` (nullable, set null on delete), `status` (`lead` | `qualified` | `customer`), `created_at`, `created_by`, `updated_by` (U10)

## API

| Method and path | Purpose |
|---|---|
| `GET /contacts?status=` | List, with organization name |
| `POST`, `PATCH`, `DELETE /contacts/{id}`, `GET /contacts/{id}` | As above; one includes organization, deals, timeline and `created_by` |
| `GET /contacts/{id}/delete-impact` | Counts for the confirm dialog |
