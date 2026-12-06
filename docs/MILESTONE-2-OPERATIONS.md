# WasteWise — Milestone 2: Material traceability & operations

## Implemented capabilities
- Organization registration and email/password login; scrypt password hashing with per-user random salts.
- 15-minute HMAC-SHA256 signed bearer access tokens and opaque 30-day refresh sessions stored as keyed hashes. Refresh rotation is a single conditional database update; logout revokes the supplied refresh session.
- Organization membership and owner/admin/operator/viewer role checks. Protected handlers resolve membership on every request; organization scope is derived from signed claims, never a client-supplied tenant ID.
- Tenant-scoped facility registry and material register with organization-unique codes, classification, hazard profile, unit and handling notes.
- Collection scheduling with future-window validation, facility/material ownership checks and explicit scheduled/confirmed/completed/cancelled transitions.
- Transfer records with lifecycle transitions; evidence metadata references and safe opaque storage keys only (no binary upload implementation).
- Disposition outcome records (recycled/reused/composted/treated/disposed) tied to received transfers and evidence references.
- Append-oriented audit records and a React operator console for authentication, facilities, materials, collections and transfer preparation.

## API routes
All routes are under /api/v1:
- POST /auth/register, POST /auth/login, POST /auth/refresh, POST /auth/logout
- GET /me
- GET|POST /facilities
- GET|POST /materials
- GET|POST /collections; PATCH /collections/:id/status
- GET /transfers; POST /transfers; PATCH /transfers/:id/status
- POST /transfers/:id/evidence; POST /transfers/:id/outcomes
- GET /audit (owner/admin)

Protected routes require Authorization: Bearer <accessToken>. Registration requires a 12-character minimum password. Configure AUTH_SECRET to a unique random value of at least 32 characters in deployed environments; the local fallback is rejected in production.

## Security and data boundaries
- Every domain query is scoped by the authenticated organization.
- Facility and material references are validated against the current organization before collection creation; transfer and evidence/outcome references are similarly tenant-bound.
- Role gates restrict writes; audit reads are owner/admin only.
- Collection and transfer state machines reject invalid transitions.
- Evidence stores only metadata and an opaque storage key. No unsafe upload endpoint or public URL is provided.
- No external carrier, weighing, recycling processor, regulator, waste manifest, or cloud storage integration is connected.
- Outcome values are operator-entered records, not independently verified environmental claims or compliance certifications.

## Known production hardening
The browser currently stores short-lived access and refresh tokens in localStorage for the demonstration workflow. Production deployment should move refresh credentials to Secure, HttpOnly, SameSite cookies with CSRF protection and a server-side session boundary. Audit records are append-oriented by application convention, not tamper-proof immutable storage. Registration spans multiple documents and should use MongoDB transactions where the deployment supports replica sets. Add database-backed integration tests with isolated tenants and concurrent-session tests before production use.

## Validation
CI runs TypeScript checks, API tests, npm audit (production dependencies), and frontend/backend builds. Tests currently cover the foundation health/platform endpoints and unauthenticated rejection of protected material, collection and transfer routes; deeper MongoDB-backed tenant isolation and lifecycle tests remain recommended.


# Milestone 3 — Material flow intelligence & environmental reporting

## Capabilities
- Tenant-scoped analytics over a bounded reporting window (maximum 366 days), optionally filtered to one facility.
- Collection lifecycle counts and transfer lifecycle counts, with transfer quantities grouped by their recorded unit.
- Disposition outcome summaries grouped by disposition and unit, with monthly outcome trends.
- Material-level outcome breakdowns by classification, disposition and unit.
- React dashboard for collection activity, transfer volume, received transfers and operator-recorded material outcomes.

## API
- `GET /api/v1/analytics/overview?from=&to=&facilityId=` — material flow and operational reporting. Defaults to the previous 90 days; reporting windows are capped at 366 days.

## Data interpretation
Collection and transfer counts reflect records created/scheduled in the reporting window. Disposition quantities are operator-recorded outcomes linked to received transfers and grouped by their stored units. Kilograms, tonnes, litres, cubic metres and item counts are never combined or converted. The dashboard does not calculate verified diversion percentages, avoided emissions, lifecycle impact or regulatory compliance. No external weighing, carrier, processor, regulator or emissions-factor integrations are connected.


# Milestone 4 — Waste manifest & chain-of-custody assurance

## Capabilities
- Tenant-scoped waste manifests linked one-to-one with a transfer, material and origin facility.
- Manifest code, jurisdiction, regulatory reference, waste description, hazardous-material flag, declared quantity/unit, generator, carrier, receiving facility and planned pickup.
- Explicit lifecycle: draft → issued → acknowledged → closed, with void permitted only from draft or issued.
- Generator attestation must match the declared generator and requires a linked manifest evidence reference.
- Carrier acknowledgment must match the declared carrier. Receiver closeout records the receiving party, actual quantity/unit and received timestamp.
- Mass-based closeout (kg/tonne) requires a linked weighbridge-ticket evidence reference; actual unit must match the declared unit.
- Tenant-scoped manifest list/detail endpoints, role-gated transitions, compare-and-set state changes and audit events.
- React manifest register for draft creation, issue, acknowledgment, closeout and void actions.

## API
- `POST /api/v1/transfers/:id/manifests` — create a draft manifest for a prepared or picked-up transfer.
- `GET /api/v1/manifests?status=&transferId=`, `GET /api/v1/manifests/:id` — retrieve organization-scoped manifest records and evidence metadata.
- `PATCH /api/v1/manifests/:id/issue` — record generator attestation and manifest evidence.
- `PATCH /api/v1/manifests/:id/acknowledge` — record carrier acknowledgment.
- `PATCH /api/v1/manifests/:id/close` — close after the transfer is marked received, with receiver attestation and actual quantity.
- `PATCH /api/v1/manifests/:id/void` — void a draft or issued manifest with a reason.

## Governance and boundaries
Mutations require owner/admin/operator roles and derive organization scope from the authenticated principal. Evidence uses existing opaque storage-key metadata records; this workflow does not upload, store or expose file binaries. Attestations are manually recorded names, roles, timestamps and notes—not cryptographic signatures or verified identity checks. Hazardous-material regulatory references are recorded as supplied; no legal interpretation, regulator submission, permit validation, carrier licensing verification or compliance certification is performed. Jurisdiction-specific rules must be confirmed by qualified personnel.
