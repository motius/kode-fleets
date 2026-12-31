# KODE FLEETS

KODE FLEETS is a multi-tenant operations and finance platform under staged development. Only the Phase 1 secure-foundation boundary is in scope now; Phase 2 and all business services remain blocked pending approval.

## Current Phase 1 state

The former prototype dashboard, client-side sign-in, browser identity, and automatic MOTIUS/sample-data seeding are no longer mounted. The app uses a server-side Better Auth email/password path with Argon2id callbacks, secure database sessions, database-backed rate limiting, TOTP support, and all-session revocation code. Public signup, invitations, and password recovery are explicitly disabled because no PostgreSQL connection or mail provider is configured. No demo user or operational sample records are created.

The PostgreSQL Prisma schema and initial plus forced-RLS migrations are committed as source artifacts only. They have **not** been applied or integration-tested: there are no approved PostgreSQL DSNs. Configure only `POSTGRES_DATABASE_URL` and `POSTGRES_DIRECT_URL`; never use the platform's MySQL `DATABASE_URL`. Existing browser data is not read, imported, overwritten, or deleted and has not been migrated.

## Local checks

1. Install with `npm ci`.
2. Copy `.env.example` to a private `.env`, set `AUTH_COOKIE_MODE=local`, and provide `POSTGRES_DATABASE_URL`, `POSTGRES_DIRECT_URL`, and a generated `AUTH_SECRET` before expecting server authentication to work.
3. Run `npm run dev`.

The code safely displays an unavailable state without those settings. Do not run migrations except against an isolated PostgreSQL database with reviewed least-privilege roles. No owner/bootstrap account exists; do not create one manually for a preview. Reset/invitation e-mail, provider integrations and data migration are not currently available.

## Checks

`npm run lint`, `npm run typecheck`, `npm test`, `npm audit --audit-level=high`, Prisma schema validation and production build are CI checks. Unit tests do not claim database/RLS behavior. PostgreSQL integration tests require a separate disposable database and are still blocked by absent DSNs.

## Phase gates

- Phase 0 audit: `AUDIT.md` (historical findings; superseded items are called out in `docs/PROGRESS.md`).
- Phase 1 secure foundation: current; report and stop for approval.
- Phase 2 dock/launcher and Phase 3 business services: not started.
