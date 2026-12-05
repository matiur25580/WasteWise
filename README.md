# WasteWise

**Industrial waste traceability and circular resource operations.**

WasteWise helps facility teams coordinate waste material classifications, collection schedules, service-provider handoffs, transfer evidence and downstream recovery/disposal outcomes.

## Current milestones
- **Milestone 1:** React/TypeScript/Vite + Express/TypeScript/MongoDB monorepo, API safety baseline, tests, Docker and CI.
- **Milestone 2:** organization identity, tenant membership/RBAC, facilities, materials, service providers, collections, transfers, evidence metadata and audit events.

## Stack
React 19, TypeScript, Vite, Node.js 22, Express 5, MongoDB/Mongoose, Zod, Pino, Helmet, Vitest, Supertest, Docker and GitHub Actions.

## Local development
1. Copy .env.example to .env and set a unique AUTH_SECRET (at least 32 characters).
2. Start MongoDB with docker compose up mongo -d.
3. Run npm install.
4. Run npm run dev in apps/api and apps/web separately.
5. Validate with npm run typecheck, npm test and npm run build.

API defaults to http://localhost:4000; web defaults to http://localhost:5173. See docs/MILESTONE-2-WASTE-OPERATIONS.md for API scope and security boundaries.
