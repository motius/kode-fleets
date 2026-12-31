# KODE FLEETS — Security Architecture

## Security Layers (Defense in Depth)

1. **Transport & Browser Security**
   - HTTPS enforced in non-local environments.
   - Security headers include CSP, HSTS, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`. CSP permits HTTPS framing for embedded Preview; do not set `X-Frame-Options: DENY`.
   - Embedded HTTPS session cookies are `HttpOnly`, `Secure`, `SameSite=None`; loopback-only local mode explicitly uses `Secure=false`, `SameSite=Lax`.
2. **Authentication**
   - Passwords hashed with Argon2id (or scrypt with strong parameters if native modules are avoided).
   - Rate limiting on login, signup, and password reset endpoints.
   - Server-verified sessions; never trust unsigned client JWT claims.
3. **Authorisation (Tenant Isolation + RBAC)**
   - **Never trust client-supplied `organisationId`.** Resolve active organisation strictly from server session + `OrganisationMembership` lookup in PostgreSQL.
   - Deny-by-default permission checks (`requirePermission(ctx, permission)`) inside every domain service method.
   - Organization roles: `Owner`, `Admin`, `Manager`, `Accountant`, `Staff`, `Client` (portal-only). Owner, Admin, Accountant require verified TOTP before privileged tenant operations.
4. **Database Enforcement**
   - Runtime credentials must be configured separately as a non-superuser without `BYPASSRLS` or DDL rights. The role/DSNs have not been supplied or checked.
   - Committed forced PostgreSQL RLS migration covers tenant-owned tables via transaction-local `app.current_user_id`, `app.current_org_id`, and `app.current_branch_id` context. The migration has not been applied or integration-tested.
   - Composite foreign keys `(organisation_id, id)` blocking cross-tenant joins/inserts.
5. **Input Validation & Output Safety**
   - Zod schemas are required for future API / Server Action payloads; no business-service payloads are implemented in Phase 1.
   - Parameterized Prisma queries only (no string-interpolated raw SQL).
   - Strict allow-lists for file upload types and sizes if receipt/document uploads are added later.
6. **Secrets & Logging Hygiene**
   - Auth configuration requires `POSTGRES_DATABASE_URL`, `POSTGRES_DIRECT_URL`, `AUTH_SECRET`, and explicit cookie mode; it never reads platform `DATABASE_URL`.
   - `.env*` gitignored; `.env.example` contains placeholders only.
   - Structured logs redact passwords, tokens, session cookies, and DB URLs.
7. **Auditability**
   - Append-only `AuditLog` model, forced RLS, and an UPDATE/DELETE-rejecting trigger are present. Event-producing organization and business workflows are not yet implemented.
   - Historical browser records are left untouched and not migrated; no demonstration business data or default user is created.

## Phase 1 status and caveats

Better Auth email/password uses Argon2id callbacks, database sessions, database-backed rate limits, TOTP/recovery challenge support, and an all-session revocation endpoint. Public signup, invitations, and password reset return unavailable because a mail provider/invitation delivery flow is not implemented. No PostgreSQL DSNs or `AUTH_SECRET` were available; no database, MFA enrollment, mail, or tenant-isolation integration has been run. The UI fails closed without those settings. Phase 2 has not started.
