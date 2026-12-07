# WasteWise API reference

Base path: `/api/v1`. This document describes the routes mounted by the current Express application. It is a source-level contract, not a deployed availability guarantee.

## Health and public metadata

| Method | Path | Authentication | Contract |
|---|---|---|---|
| GET | `/health/live` | Public | Process liveness |
| GET | `/health/ready` | Public | Returns HTTP 200 only when MongoDB is connected; otherwise returns HTTP 503 with `not-ready` and the current connection state |
| GET | `/api/v1/platform` | Public | Product version, implemented capability identifiers and declared integrations (currently empty) |

## Identity and sessions

| Method | Path | Authentication | Contract |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Public | Creates organization, user, owner membership and refresh session; password length 12–128 |
| POST | `/api/v1/auth/login` | Public | Verifies credentials and issues access/refresh tokens; optional organization selection |
| POST | `/api/v1/auth/refresh` | Refresh token | Rotates the supplied refresh session |
| POST | `/api/v1/auth/logout` | Refresh token | Revokes the supplied refresh session |
| GET | `/api/v1/me` | Bearer | Returns current identity and organization membership context |

Access tokens are HMAC-SHA256 signed and expire after 15 minutes. Refresh tokens are opaque random values, stored as keyed hashes, with a 30-day expiry. Membership is checked for protected requests. Configure a unique `AUTH_SECRET` in production; the development fallback is rejected in production.

## Facilities and materials

| Method | Path | Role | Contract |
|---|---|---|---|
| GET | `/api/v1/facilities` | Any member | Lists tenant facilities |
| POST | `/api/v1/facilities` | owner/admin/operator | Creates a facility with organization-unique code |
| GET | `/api/v1/materials` | Any member | Lists tenant materials |
| POST | `/api/v1/materials` | owner/admin/operator | Creates a material classification, unit and handling profile |

Material classifications: general, recyclable, hazardous, organic, construction, electronic and other. Units: kg, tonne, litre, m3 and item. Hazard profile and handling notes are operator-provided metadata, not regulatory determinations.

## Collections and transfers

| Method | Path | Role | Contract |
|---|---|---|---|
| POST | `/api/v1/collections` | owner/admin/operator | Schedules a collection after validating tenant facility/material references |
| GET | `/api/v1/collections` | Any member | Lists tenant collections |
| PATCH | `/api/v1/collections/:id/status` | owner/admin/operator | Applies validated scheduled/confirmed/completed/cancelled lifecycle |
| POST | `/api/v1/transfers` | owner/admin/operator | Records a material transfer linked to a tenant collection |
| GET | `/api/v1/transfers` | Any member | Lists tenant transfers |
| PATCH | `/api/v1/transfers/:id/status` | owner/admin/operator | Applies transfer lifecycle transitions |
| POST | `/api/v1/transfers/:id/evidence` | owner/admin/operator | Records evidence metadata and opaque storage reference |
| POST | `/api/v1/transfers/:id/outcomes` | owner/admin/operator | Records a disposition outcome for an eligible transfer |

Transfer status includes prepared, picked_up, received, closed and void. Evidence metadata does not upload or serve file binaries. Outcome quantities are operator-recorded and retain their original units; no unit conversion or independently verified diversion claim is made.

## Material-flow analytics

| Method | Path | Role | Contract |
|---|---|---|---|
| GET | `/api/v1/analytics/overview?from=&to=&facilityId=` | Any member | Returns collection/transfer activity, quantities grouped by unit, disposition outcomes, monthly trends and material breakdowns |

The reporting window is bounded (maximum 366 days); quantities are not combined across units. Analytics are operational summaries of recorded data, not verified environmental impact or emissions accounting.

## Waste manifests and chain of custody

| Method | Path | Role | Contract |
|---|---|---|---|
| POST | `/api/v1/transfers/:id/manifests` | owner/admin/operator | Creates a draft manifest for an eligible prepared/picked-up transfer |
| GET | `/api/v1/manifests?status=&transferId=` | Any member | Lists tenant manifests |
| GET | `/api/v1/manifests/:id` | Any member | Retrieves a tenant manifest and associated evidence metadata |
| PATCH | `/api/v1/manifests/:id/issue` | owner/admin/operator | Issues draft with matching generator attestation and manifest evidence |
| PATCH | `/api/v1/manifests/:id/acknowledge` | owner/admin/operator | Records matching carrier attestation |
| PATCH | `/api/v1/manifests/:id/close` | owner/admin/operator | Closes acknowledged manifest after transfer receipt, receiver attestation and quantity/unit validation |
| PATCH | `/api/v1/manifests/:id/void` | owner/admin/operator | Voids draft/issued manifest with reason |

Lifecycle: draft → issued → acknowledged → closed; void is allowed only from draft or issued. Hazardous manifests require a supplied regulatory reference. Mass-based closeout requires a linked weighbridge-ticket evidence reference. Attestations are manually recorded and are not cryptographic signatures or identity verification.

## Audit

| Method | Path | Role | Contract |
|---|---|---|---|
| GET | `/api/v1/audit` | owner/admin | Lists latest tenant audit records |

## Cross-cutting security and errors

- Protected routes require `Authorization: Bearer <accessToken>`; tenant scope is derived from verified claims and membership, never a client-supplied organization ID.
- Role checks protect mutations and audit reads. Resource lookups are organization-scoped.
- Common responses include `UNAUTHENTICATED` (401), `FORBIDDEN` (403), resource-specific 404/409 errors, validation errors and generic `INTERNAL_ERROR` (500).
- JSON body limit is 256 KB; Helmet and configured-origin CORS middleware are enabled.
- No external carrier, regulator, weighbridge, processor or cloud-storage integration is currently declared. Regulatory references and evidence are records supplied by operators, not verified third-party assertions.
