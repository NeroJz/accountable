# Organizations

## Requirements

- **R1** Organization: name (required), website, industry, notes. Its page lists its contacts and deals.

## Data model

**organizations**: `id`, `name`, `website`, `industry`, `notes`, `created_at`

## API

| Method and path | Purpose |
|---|---|
| `GET /organizations` | List, each with its contact and deal counts |
| `POST /organizations`, `PATCH /organizations/{id}`, `DELETE /organizations/{id}` | Create, update, delete |
| `GET /organizations/{id}` | One, with its contacts and deals |
| `GET /organizations/{id}/delete-impact` | Counts for the confirm dialog |
