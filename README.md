# WasteWise

**Industrial waste traceability and circular resource operations.**

WasteWise is designed to help facility teams coordinate waste material classifications, collection schedules, service-provider handoffs, transfer evidence and downstream recovery/disposal outcomes.

## Current milestone
Milestone 1 establishes the MERN/TypeScript monorepo, API safety baseline, CI and responsive operator shell. Milestone 2 adds tenant identity, facility and material registries, collection scheduling, transfer lifecycle, evidence metadata references and disposition outcome records. Provider integrations, independently verified diversion metrics and regulatory certifications are not claimed.

## Stack
- React 19, TypeScript, Vite
- Node.js 22, Express 5, MongoDB/Mongoose
- Zod, Pino, Helmet, CORS, Vitest, Supertest
- Docker, Docker Compose, GitHub Actions

## Local development
1. Copy .env.example to .env.
2. Run npm install.
3. Start MongoDB (or docker compose up mongo -d).
4. Run npm run dev in apps/api and apps/web separately.
5. Run npm run typecheck, npm test, npm run build.

API defaults to http://localhost:4000; web defaults to http://localhost:5173.

- **M3 — Material flow intelligence:** tenant-scoped collection/transfer analytics, disposition quantities grouped by unit, material-level outcomes and monthly operational reporting.

- **M4 — Waste manifest & chain-of-custody assurance:** tenant-scoped manifest issue, carrier acknowledgment, receiver closeout, weighbridge evidence references and audit trail.


---

## API and security documentation

- [Implemented API reference](docs/API.md)
- [Security test matrix and prioritized assurance gaps](docs/security-test-matrix.md)

## Enterprise project guide

### Product positioning
Sustainability and operations teams coordinate waste streams, collections, transfers, vendors, recovery performance, exceptions and circularity initiatives.

### Capability map
- Circular operations command center
- Facility and site registry
- Waste stream catalog
- Collection schedule workspace
- Manifest and transfer records
- Vendor and hauler directory
- Material recovery analytics
- Diversion target monitoring
- Exception and contamination queue
- Compliance evidence register
- Circular initiative portfolio
- Audit and performance reporting

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![WasteWise — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Circular operations command center** — A concept view showing the workflow context, operational signals and review priorities for circular operations command center.
2. **Facility and site registry** — A concept view showing the workflow context, operational signals and review priorities for facility and site registry.
3. **Waste stream catalog** — A concept view showing the workflow context, operational signals and review priorities for waste stream catalog.
4. **Collection schedule workspace** — A concept view showing the workflow context, operational signals and review priorities for collection schedule workspace.
5. **Manifest and transfer records** — A concept view showing the workflow context, operational signals and review priorities for manifest and transfer records.
6. **Vendor and hauler directory** — A concept view showing the workflow context, operational signals and review priorities for vendor and hauler directory.
7. **Material recovery analytics** — A concept view showing the workflow context, operational signals and review priorities for material recovery analytics.
8. **Diversion target monitoring** — A concept view showing the workflow context, operational signals and review priorities for diversion target monitoring.
9. **Exception and contamination queue** — A concept view showing the workflow context, operational signals and review priorities for exception and contamination queue.
10. **Compliance evidence register** — A concept view showing the workflow context, operational signals and review priorities for compliance evidence register.
11. **Circular initiative portfolio** — A concept view showing the workflow context, operational signals and review priorities for circular initiative portfolio.
12. **Audit and performance reporting** — A concept view showing the workflow context, operational signals and review priorities for audit and performance reporting.
