# KODE FLEETS — Security Architecture

## Security Layers (Defense in Depth)

1. **Transport & Browser Security**
   - HTTPS enforced in non-local environments.
   - Strict security headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`).
   - Session cookies marked `HttpOnly`, `Secure` (production), `SameSite=Lax`.
2. **Authentication**
   - Passwords hashed with Argon2id (or scrypt with strong parameters if native modules are avoided).
   - Rate limiting on login, signup, and password reset endpoints.
   - Server-verified sessions; never trust unsigned client JWT claims.
3. **Authorisation (Tenant Isolation + RBAC)**
   - **Never trust client-supplied `organisationId`.** Resolve active organisation strictly from server session + `OrganisationMembership` lookup in PostgreSQL.
   - Deny-by-default permission checks (`requirePermission(ctx, permission)`) inside every domain service method.
   - Baseline roles: `OWNER`, `ADMIN`, `FINANCE`, `MANAGER`, `OPERATOR`, `VIEWER`.
4. **Database Enforcement**
   - Prisma runtime connects as non-superuser role `kode_app` (`rolbypassrls = false`).
   - Forced PostgreSQL RLS on all tenant tables via transaction-local `set_config('app.current_org_id', ..., true)`.
   - Composite foreign keys `(organisation_id, id)` blocking cross-tenant joins/inserts.
5. **Input Validation & Output Safety**
   - Zod schemas validate every API / Server Action payload.
   - Parameterized Prisma queries only (no string-interpolated raw SQL).
   - Strict allow-lists for file upload types and sizes if receipt/document uploads are added later.
6. **Secrets & Logging Hygiene**
   - Zod-validated `src/lib/env.ts` fails fast on missing server secrets.
   - `.env*` gitignored; only `.env.example` committed with placeholders.
   - Structured logs redact passwords, tokens, session cookies, and DB URLs.
7. **Auditability**
   - Append-only `AuditLog` records every sensitive action (auth events, membership/role changes, asset mutations, expense approvals, journal postings, reversals).
   - Never silently alter posted financial transactions.
