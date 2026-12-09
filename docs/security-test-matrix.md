# WasteWise security test matrix

This matrix distinguishes automated evidence from remaining assurance work. A missing test is an assurance gap, not proof of a vulnerability.

## Existing automated evidence

| Area | Current automated evidence | Remaining limitation |
|---|---|---|
| HTTP foundation | Liveness, public capability metadata, stable 404, explicit MongoDB connection-state mapping and MongoDB-backed connected/disconnected readiness integration tests | Operational startup/shutdown and transient reconnect behavior still need deployment-level verification |
| Authentication | Existing smoke tests reject unauthenticated materials, collection, transfer, analytics and manifest requests | Partial route coverage; no complete authenticated role/tenant matrix |
| Manifest lifecycle | Unit tests cover forward transitions and invalid terminal transitions | Does not verify persisted compare-and-set updates or attestation/evidence validation end to end |

## Prioritized gaps

### P0 — before production exposure
- Two-organization isolation tests for facilities, materials, collections, transfers, evidence, outcomes, manifests, analytics and audit.
- Role matrix for owner/admin/operator/viewer across every write route and owner/admin-only audit access.
- Access-token tests for expired/tampered/wrong-organization claims and membership revocation after token issuance.
- Refresh rotation replay, logout revocation, concurrent refresh and expiry tests.
- Manifest concurrent transition tests and evidence/attestation ownership checks.
- Registration/login transaction behavior and duplicate-account race tests.

### P1 — high value
- Cross-tenant facility/material/collection/transfer/evidence/outcome/manifest reference rejection.
- Collection and transfer lifecycle validation, including invalid and concurrent state changes.
- Manifest generator/carrier name matching, hazardous regulatory reference requirement, linked manifest evidence requirement and weighbridge evidence closeout.
- Unit mismatch and received-transfer preconditions on manifest closeout.
- Audit actor/tenant attribution, append-only behavior and sensitive-data exclusion.
- Analytics tenant filtering, date-window limits, unit grouping and facility filter correctness.
- Pagination bounds, malformed identifiers and validation/error response consistency.

### P2 — operational hardening
- Exercise startup/shutdown and transient MongoDB reconnect behavior in the deployment environment; the readiness endpoint now reports actual connection state and is covered with a live MongoDB integration test.
- Move browser refresh credentials from localStorage to Secure, HttpOnly, SameSite cookies with CSRF protections before production use.
- Add rate limiting and account-enumeration review for registration/login/refresh.
- Add structured log redaction, request correlation, backup/restore and retention exercises.
- Add dependency/container scanning and threat-model review for hazardous-waste data, evidence references and manual attestations.
- Consider MongoDB transactions for multi-document registration and audit/workflow writes where deployment topology supports them.

## Validation

Run `npm run typecheck`, `npm test`, `npm run audit` and `npm run build` at repository root. CI evidence applies only to the exact PR commit and workflow run. No production deployment, regulator submission or external integration validation is implied.
