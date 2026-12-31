# KODE FLEETS — Product Requirements

## Product and scope

KODE FLEETS is a secure, mobile-first business management system for small and medium businesses in Kenya. Use the existing Next.js App Router, React, TypeScript, Tailwind CSS, Recharts, Lucide, and the planned PostgreSQL/Prisma data model. Kenya defaults are KES, `Africa/Nairobi`, and configurable tax rates. Preserve the Imperial Blue and balance-scale identity. The requested interface supports light and dark appearance, keyboard and screen-reader use, reduced motion, large text, and 44px minimum touch targets.

The user's supplied build brief defines eight eventual service areas: (1) finance, invoicing and payments; (2) CRM; (3) sales, bookings and e-commerce; (4) inventory and supply chain; (5) projects and work; (6) HR and team; (7) marketing and communication; and (8) analytics, automation and integrations. Quotes are one shared record surfaced from Finance and Sales. Unbuilt services must be visibly disabled or labelled “Coming soon”; do not suggest integrations or outcomes that have not been tested.

## Phase gates

- **Phase 0 — Audit:** complete; see `AUDIT.md`.
- **Phase 1 — Secure foundation:** current authorization. Address the high-priority audit findings; implement invite-only account and session foundations, organizations, branches, roles/permissions, tenant context and RLS migrations, audit logging, server-side validation and consistent errors, environment validation, security headers, dependency fixes, tests and CI. At its end, report what changed, tests and results, what remains, risks, required user input, and next step; stop for user approval.
- **Phase 2 — Dock and service launcher:** do not begin until Phase 1 is approved. Implement the top floating dock, account/security navigation, role-filtered launcher, accessible summary and quick actions, favorites, and clearly disabled unbuilt service tiles. Show preview/screenshots and stop for approval before wiring modules.
- **Phase 3 — Services:** only after Phase 2 approval, build in order, stopping after every module: CRM contacts; Finance/invoicing/payments; Inventory/supply chain; Sales/bookings/e-commerce; Projects/work; HR/team; Marketing/communication; Analytics/automation/integrations.

## Phase 1 security and data requirements

- No default administrator, no client-side sign-in acceptance, and no automatic operational sample data. Existing browser workspace data must not be silently deleted or imported; disclose that it is not migrated, and provide an approved export/import path before any destructive change.
- Use app-kept, invitation-only accounts with Argon2id password hashing, short-lived server-verified sessions in HttpOnly/Secure/SameSite cookies, rate limiting, safe password reset, and sign-out-all-sessions. MFA with authenticator-app TOTP (plus recovery codes) is mandatory for Owner, Admin, and Accountant roles. Do not use browser storage as an authentication or authorization source.
- Roles are Owner, Admin, Manager, Accountant, Staff, and Client (portal-only). Deny by default. Resolve an active organization and branch from the verified session and a server-side membership lookup; never trust client-supplied organization IDs. Enforce authorization on every server request.
- Keep PostgreSQL and Prisma. Tenant-owned rows use organization-scoped composite constraints and forced PostgreSQL row-level security. Runtime credentials must not have `BYPASSRLS` or DDL rights; migrations use a separate least-privilege deployment credential. Tenant tests must prove cross-organization read, write, and cross-link attempts fail.
- Audit sensitive authentication, organization, membership, role, and permission events in an append-only log. Never log passwords, session tokens, reset tokens, or unnecessary personal data. Posted financial entries are not edited/deleted; any later correction uses a reversal.
- Validate server inputs, return non-sensitive consistent errors, protect browser/session boundaries against CSRF and unsafe redirects, and set deployment-appropriate CSP, HSTS, and other security headers without breaking Webdev's embedded Preview.
- CI must run lint, type checks, unit and integration tests, dependency audit, and secret scanning. No secret values in source or `.env.example`.

## Explicit constraints and assumptions

- Never delete user data, rewrite Git history, publish publicly, or push to the user's GitHub repository without approval. Work on a feature branch with small commits.
- The currently selected Webdev-managed database is MySQL-compatible. The repository's intended database is PostgreSQL. Do not connect application code or migrations to the MySQL resource or convert the schema to MySQL; preserve PostgreSQL and request the appropriate external PostgreSQL DSNs through protected configuration before deploying database-backed preview behavior.
- No email, SMS, M-Pesa, KRA eTIMS, payment-gateway, or other provider secrets have been supplied. A missing adapter must be disabled or clearly labelled; password recovery must not claim success when email delivery is not configured. List required credentials and setup steps in the phase report.
- Development migrations and tests must run against an isolated or local PostgreSQL database, never a shared or production database.

## Phase 1 implementation status (2026-12-31)

The prototype sign-in/dashboard and browser workspace persistence are disabled; no automatic data seed or demo user remains reachable. The compatibility storage module does not inspect or alter existing browser data. Server-side Better Auth, Argon2id, short database sessions, database-backed throttling, TOTP/recovery challenge support, all-session revocation, PostgreSQL Prisma models/migrations, forced-RLS SQL, an append-only audit trigger, security headers, focused regression tests, and CI configuration are present in source.

This is a source-code foundation only, not a connected authentication deployment. No PostgreSQL runtime/direct DSN, `AUTH_SECRET`, mail delivery implementation/provider, or database runtime/migrator role credentials were provided. Invitation issuance/acceptance and password reset are therefore explicitly blocked; no migrations were applied, no user or organization was provisioned, and no database/RLS/session integration test succeeded or is claimed. CI's PostgreSQL values are dummy schema-generation placeholders and are not contacted. Existing browser records have not been migrated. Phase 2 remains unauthorized and not started.
