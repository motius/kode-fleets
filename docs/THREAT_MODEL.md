# KODE FLEETS — Threat Model (STRIDE)

| ID | Category | Threat / Attack Vector | Severity | Impact | Mitigation | Verification |
|---|---|---|---|---|---|---|
| T-01 | Spoofing | Client submits another tenant's `organisationId` in header, query, or body | Critical | Unauthorized cross-tenant access | Derive tenant strictly from verified server session + DB `OrganisationMembership` check | Integration test with spoofed `orgId` |
| T-02 | Information Disclosure | Missing `WHERE organisation_id = ...` in a Prisma query leaks another tenant's data | Critical | Cross-tenant data breach | Forced PostgreSQL RLS + `set_config('app.current_org_id', ..., true)` inside `withTenantTransaction()` | Cross-tenant isolation integration test |
| T-03 | Tampering | Silent edit or deletion of posted financial journal entries | Critical | Fraud, corrupted books, audit failure | PostgreSQL trigger rejects `UPDATE`/`DELETE` when `status = 'POSTED'`; reversal-only workflow | DB trigger test expecting rejection |
| T-04 | Tampering | Floating-point drift or unbalanced debit/credit posting | High | Inaccurate financial statements | `BigInt` minor units + ISO-4217 currency + deferred commit balance trigger | Unit + DB constraint tests |
| T-05 | Repudiation | User denies approving an expense or posting a reversal | High | Lack of accountability | Append-only `audit_logs` capturing actor, org, entity, action, timestamp, request ID | Audit log insertion test |
| T-06 | Elevation of Privilege | `VIEWER` or `OPERATOR` invokes finance posting or org admin action | High | Unauthorized financial/admin changes | Centralized `requirePermission()` guard inside every service method (deny-by-default) | RBAC matrix tests |
| T-07 | Information Disclosure | Secret or DB credential leaked in Git, client bundle, or logs | Critical | Full DB/service compromise | Server-only `env.ts`, `.gitignore`, no `NEXT_PUBLIC_` secrets, log redaction | Secret scan + bundle check |
| T-08 | Tampering | Duplicate posting on network retry or double-click | High | Double-counted expenses/ledger entries | `idempotency_keys` unique `(organisation_id, scope, key)` checked in same transaction | Concurrent duplicate-request test |
| T-09 | Denial of Service | Unbounded queries exhausting free-tier managed PostgreSQL pool | Medium | App slowdown / downtime | Mandatory pagination, `(organisation_id, ...)` composite indexes, small Prisma pool | Query review + load smoke test |
| T-10 | Information Disclosure | Cross-tenant pooler leakage via session-level `SET` | Critical | Tenant B sees Tenant A's session var | Always use transaction-local `set_config(..., true)` inside explicit transactions | Pooler behavior verification |
