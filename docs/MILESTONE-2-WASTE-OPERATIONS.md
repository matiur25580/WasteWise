# Milestone 2 — tenant identity and waste operations
- Organization registration/login with scrypt password hashing, HMAC-signed 15-minute access tokens, opaque refresh-token rotation and revocation.
- Every authenticated request rechecks active membership and current role. Tenant context comes only from the verified token.
- Roles: owner, admin, operator, viewer. Writes are role-gated; audit history is owner/admin only.
- Tenant-scoped facilities, material classifications, service providers, collection scheduling and validated status transitions.
- Transfers require a collected collection in the same organization. Evidence records store metadata and private storage references only.
- API: /auth/register, /auth/login, /auth/refresh, /auth/logout, /me, /facilities, /materials, /providers, /collections, /transfers, /evidence, /audit.
## Security boundaries
No file bytes or upload URLs are accepted; configure private storage and malware scanning separately. Browser refresh tokens should move to Secure HttpOnly SameSite cookies with CSRF protection before production. Audit records are append-oriented by convention, not database-immutable. Organization registration is not transactional. The signed access token is an application token, not a standards-compliant JWT. No carrier, recycler, regulator, weighing or carbon-accounting integration is claimed.