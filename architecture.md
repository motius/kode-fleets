# KODE FLEETS — Architecture and Design

## Product direction

A trusted Kenyan SME operations and finance platform: every asset accounted for, every transaction traceable, every organization protected. Preserve the existing Imperial Blue visual identity (`#102A43`, `#0B1B2B`, `#183B56`), warm ivory/light surfaces, restrained metallic gold (`#B18B32`), financial green/red tokens, balance-scale mark, Playfair Display for selected headings, and Inter with tabular figures. The supplied brief calls for both light and dark modes; keep that requirement alongside the user's general preference for dark-first presentation. The product is mobile-first at 375px, accessible, and operational rather than decorative.

Phase 1 changes only the secure foundation and the minimum authentication boundary needed to remove the preview bypass. It does not implement Phase 2's top dock/service launcher or any Phase 3 service module. Existing service-looking screens must not imply that browser-local values are live, tenant-protected business data.

## Runtime and stack

- Next.js App Router, React 19, TypeScript strict mode; preserve Tailwind CSS 4, Recharts, and Lucide.
- Node.js 22 runtime. Pin npm in `package.json` and retain the committed npm lockfile.
- Upgrade Next.js to a patched supported release after verifying the current audit remediation and compatibility; do not change framework families.
- Better Auth is the application-owned account/session layer because the brief explicitly requires app-kept password accounts. Configure its supported Argon2id password callbacks; use TOTP MFA and recovery codes for protected privileged roles. Disable public sign-up and gate account creation on verified, expiring invitations. Account recovery is only available when a real mail transport is configured; do not return fake success.
- Prisma ORM with PostgreSQL remains the application data layer. The existing full PostgreSQL domain schema is the baseline; add the authentication support models/relations without discarding its organization, branch, role, permission, asset, or ledger design.

## Database boundary and tenancy

The Webdev-managed Database resource is MySQL-compatible, while this application's selected data model is PostgreSQL. The app must not use that resource. In this Webdev project use app-specific protected environment names `POSTGRES_DATABASE_URL` and `POSTGRES_DIRECT_URL` for the external PostgreSQL runtime and migrator DSNs, because the platform reserves `DATABASE_URL` for its MySQL resource. Keep only placeholders in `.env.example`. Use an application `PrismaClient` singleton with bounded pooling; do not put credentials in source, logs, browser bundles, or command output.

Every tenant query receives its tenant from the verified session and a server-side membership lookup. `withTenantTransaction` sets `app.current_org_id` and `app.current_user_id` transaction-locally before scoped reads/writes. Never trust client-provided tenant IDs as authority. PostgreSQL migrations enable and force RLS on tenant-owned tables, create policies for tenant-scoped reads/writes, preserve global permission/catalog data intentionally, add composite `(organization_id, id)` relations, and append-only audit plus posted-ledger immutability/balance enforcement. Runtime and migration roles are distinct; the runtime role is non-superuser, has no `BYPASSRLS` and no DDL rights.

A first migration is additive on an empty development database. Do not apply migrations to shared data before an isolated-Postgres migration test and explicit review. Do not auto-seed users, organizations, financial records, or other business data.

## Authentication and application authorization

Better Auth runs server-side through a Next.js App Router handler and Prisma/PostgreSQL adapter. Use Argon2id with a maintained native binding and reviewed memory/time costs. Configure invitation-gated enrollment, secure reset tokens, session revocation, MFA enrollment and verification, and rate limiting. Use short-lived database-backed sessions; use `HttpOnly`, `Secure`, and `SameSite=None` for the HTTPS embedded Preview and production, with a separate safe local-HTTP mode. Do not infer cookie security from `NODE_ENV` or the internal proxied request scheme. Trust proxy headers only as described by the platform.

Map application roles to explicit permission keys. Server route handlers and domain services call a deny-by-default permission guard. For Owner, Admin, and Accountant, require verified TOTP/recovery completion before privileged routes work. Client role copies are display-only. Organization and branch membership changes are audited, with no client-controlled role escalation.

## HTTP, validation and observability

Use Zod schemas at server boundaries, parameterized Prisma APIs, stable non-sensitive error envelopes, request IDs, and structured redacted logging. Set CSP, `X-Content-Type-Options`, `Referrer-Policy`, and production HSTS. Do not use `X-Frame-Options: DENY` or a restrictive `frame-ancestors` policy that breaks the managed Preview iframe. Redirects are allowlisted; writes use CSRF/origin protections supported by Better Auth and explicit same-origin checks where needed.

## Tests and CI

- Vitest unit tests for RBAC matrices, invitation tokens, Argon2 wrapper behavior, and tenant-context construction.
- PostgreSQL integration tests on an isolated disposable database for migration replay, forced RLS and cross-tenant access/link denial, membership scoping, and append-only audit behavior. Never run test writes against the Webdev-shared database.
- Next build, lint, `tsc --noEmit`, unit/integration tests, `npm audit --audit-level=high`, and Gitleaks in GitHub Actions.
- Keep regression tests for every fixed audited bug. Report tests not possible without the user's external PostgreSQL/mail credentials.

## Environment and release rules

Use `npm ci` from the lockfile. Required variables are `POSTGRES_DATABASE_URL`, `POSTGRES_DIRECT_URL`, and `AUTH_SECRET`; mail settings are optional until recovery is enabled. Expose no secret via `NEXT_PUBLIC_*`. Do not push to the user's GitHub remote, publish, or deploy production without explicit approval. Work on `feature/phase-1-secure-foundation` and report/stop at the end of Phase 1.

## Phase 1 implementation state (2026-12-31)

The live browser workspace and simulated sign-in have been removed from the mounted app; client storage is neither used for auth nor read, written, imported, or cleared. The application renders only a server-session sign-in boundary or a Phase 1 status card. Better Auth is configured in source for email/password with Argon2id, DB-backed rate limits, four-hour database sessions, TOTP and recovery codes, secure HTTPS embedded Preview cookies (`SameSite=None; Secure; HttpOnly`; `AUTH_COOKIE_MODE=local` is the explicit loopback-only variant), and all-session revocation. Public signup, invitation/recovery flows are denied until an actual invitation service and mail provider exist.

Prisma uses only `POSTGRES_DATABASE_URL` and `POSTGRES_DIRECT_URL`; `.env.example` leaves the secret empty and calls out that platform `DATABASE_URL` is MySQL and ignored. The committed initial schema and forced-RLS/audit-trigger migration were generated offline. They have not been applied. Since PostgreSQL DSNs, mail-provider credentials, a least-privilege role setup, and an `AUTH_SECRET` are unavailable, login, TOTP provisioning, session revocation, role/membership provisioning, invitation, password reset, migration replay, and cross-tenant enforcement have not been end-to-end verified. Phase 1 tests and CI cover static/unit boundaries only; do not claim DB flow success. No demo data/user exists. Historical browser data remains untouched and unimported. Stop for approval before Phase 2.
