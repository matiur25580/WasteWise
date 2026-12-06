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
