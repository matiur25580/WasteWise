# WasteWise architecture

## Milestone 1 — platform foundation
The repository is an npm-workspaces monorepo with a React 19 + TypeScript + Vite operator shell and an Express 5 + TypeScript API. MongoDB/Mongoose is provisioned for later tenant-scoped operational models; this milestone intentionally does not connect or persist domain records.

## API boundaries
- Zod validates runtime environment configuration.
- Helmet, explicit CORS, a bounded JSON body parser and Pino redaction are enabled.
- Liveness and platform-capability endpoints are public; operational endpoints are not yet implemented.
- Errors use stable response envelopes without exposing stack traces.

## Next milestone
Implement tenant identity, material classifications, facility records, collection scheduling, transfer/evidence references and lifecycle-safe operations. External carrier, weighing, recycling and regulatory integrations remain out of scope until explicitly implemented.
