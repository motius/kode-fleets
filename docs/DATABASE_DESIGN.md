# KODE FLEETS — Multi-Tenant Database Design

**Engine:** External PostgreSQL (separate from Webdev's managed MySQL resource)  
**ORM:** Prisma (`prisma/schema.prisma`, `prisma/migrations/`)  
**Tenancy Model:** Shared database, shared schema, strict `organisation_id` scoping + composite foreign keys + **forced Row-Level Security (RLS)**

## Design Principles

1. **Every tenant-owned table has `organisation_id UUID NOT NULL`.**
2. **Composite foreign keys `(organisation_id, id)`** prevent cross-tenant entity linking even if application code has a bug.
3. **PostgreSQL RLS** enabled and forced (`ALTER TABLE ... FORCE ROW LEVEL SECURITY`) on all tenant tables.
4. **Least-privilege DB roles:**
   - App runtime receives `POSTGRES_DATABASE_URL`: non-superuser, no `BYPASSRLS`, no DDL, and no ownership of public tables. Startup checks fail closed if those constraints are violated.
   - Prisma migration deployment uses the separately provisioned `POSTGRES_DIRECT_URL` migrator identity.
5. **Transaction-local tenant context:** Every tenant query runs inside a Prisma interactive transaction that executes:
   ```sql
   SELECT set_config('app.current_user_id', $1, true);
   SELECT set_config('app.current_org_id', $2, true);
   SELECT set_config('app.current_branch_id', $3, true);
   ```
   Using `set_config(..., true)` (transaction-local) ensures compatibility with PgBouncer / managed PostgreSQL transaction pooling.
6. **Financial precision:** Store all monetary values as **integer minor units (`BigInt`)** with explicit ISO-4217 `currency CHAR(3)` — never floats.
7. **Ledger immutability:** Posted-entry triggers/balance enforcement are planned for the future finance phase and are not included in Phase 1. The Phase 1 migration does enforce the audit log's append-only behavior.

## Entity Overview

```mermaid
erDiagram
    Organisation ||--o{ OrganisationMembership : has
    User ||--o{ OrganisationMembership : belongs_to
    Organisation ||--o{ Vehicle : owns
    Organisation ||--o{ Farm : manages
    Organisation ||--o{ Property : manages
    Organisation ||--o{ Expense : records
    Organisation ||--o{ LedgerAccount : defines
    Organisation ||--o{ JournalEntry : posts
    JournalEntry ||--|{ JournalLine : contains
    LedgerAccount ||--o{ JournalLine : receives
    Organisation ||--o{ Notification : sends
    Organisation ||--o{ AuditLog : records
```

## Asset Attribution Model

Expenses and journal lines can be attributed cleanly to an operational cost center:
- `asset_type`: `VEHICLE` | `FARM` | `PROPERTY` | `GENERAL`
- `asset_id`: optional UUID referencing the corresponding asset within the same `organisation_id` (validated by module service + DB check constraints).

## Required Migration-Level SQL (Beyond Prisma Schema)

Prisma manages tables, indexes, and relations; raw SQL migrations in `prisma/migrations/` must additionally add:

1. **Committed Phase 1 migration:** enables and forces RLS for tenant-owned tables, applies tenant/user/branch context helpers, and restricts membership lookups to the current user. This source migration is not yet applied to a database:
   ```sql
   ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
   ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation ON <table>
     USING (organisation_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
     WITH CHECK (organisation_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);
   ```
2. **Append-only trigger** on `audit_logs` blocking `UPDATE` and `DELETE` is present in the committed RLS migration.
3. Posted-journal immutability and double-entry balance triggers are deferred until the finance module phase; do not treat the proposed ledger schema as an operational ledger.

## Verification Rules (CI / Integration Tests)

- On a provisioned isolated database, verify the runtime role's RLS/DDL attributes and migration replay before enabling database-backed behavior.
- PostgreSQL cross-tenant read/write/link tests are still blocked because no isolated test DSN was provided; unit tests inspect the migration source only and are not DB evidence.
- Ledger trigger tests are not applicable until the finance module is authorized and its triggers are implemented.
