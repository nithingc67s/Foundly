# API Documentation — Foundly REST API (`/api/v1`)

Interactive OpenAPI 3.0 documentation is served at `/api/v1/docs` and `/api/v1/openapi.json`.

## Public Endpoints

- `GET /api/v1/health` — Returns service and MongoDB readiness (`200` or `503`).
- `GET /api/v1/items` — Server-side paginated listing (`page`, `limit`, `category`, `reportType`, `status`, `location`, `dateFrom`, `dateTo`, `sort`).
- `GET /api/v1/items/search?q=...` — Keyword search across item name, description, category, location, and reference.
- `GET /api/v1/items/:reference` — Returns sanitized public details (strips private contact details and secret verification notes).
- `POST /api/v1/items/lost` — Multipart/JSON lost-item submission; returns `itemReference` and one-time `trackingToken`.
- `POST /api/v1/items/found` — Multipart/JSON found-item submission; returns `itemReference` and one-time `trackingToken`.
- `POST /api/v1/items/:reference/claims` — Submits encrypted ownership claim; returns `claimReference`.
- `GET /api/v1/tracking/:reference` — Public read-only progress milestones.
- `POST /api/v1/tracking/verify` — Verifies `{ itemReference, trackingToken }` to unlock private claim review.
- `POST /api/v1/tracking/claims/:claimReference/decision` — Finder claim decision (`UNDER_REVIEW`, `APPROVED`, `REJECTED`) authenticated by `trackingToken`.
- `PATCH /api/v1/tracking/status` — Finder transition to `RETURNED` or `ARCHIVED` authenticated by `trackingToken`.
- `GET /api/v1/analytics/public` — Live MongoDB counts (`activeLostReports`, `activeFoundReports`, `successfullyReturned`, `activeClaims`, `categoryCounts`).

## Protected Admin Endpoints (`Authorization: Bearer <token>`)

- `GET /api/v1/admin/auth/status`
- `POST /api/v1/admin/auth/setup` (locks automatically after first setup or when `ADMIN_PASSCODE` env var is set)
- `POST /api/v1/admin/auth/login`
- `GET /api/v1/admin/items`
- `GET /api/v1/admin/claims`
- `PATCH /api/v1/admin/claims/:id`
- `PATCH /api/v1/admin/items/:id/status`
- `DELETE /api/v1/admin/items/:id`
- `GET /api/v1/admin/analytics`
- `POST /api/v1/admin/categories`
