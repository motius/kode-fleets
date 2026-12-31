# KODE FLEETS — Multi-Tenant Database Design

**Engine:** Managed PostgreSQL  
**ORM:** Prisma (`prisma/schema.prisma`, `prisma/migrations/`)  
**Tenancy Model:** Shared database, shared schema, strict `organisation_id` scoping + composite foreign keys + **forced Row-Level Security (RLS)**

## Design Principles

1. **Every tenant-owned table has `organisation_id UUID NOT NULL`.**
2. **Composite foreign keys `(organisation_id, id)`** prevent cross-tenant entity linking even if application code has a bug.
3. **PostgreSQL RLS** enabled and forced (`ALTER TABLE ... FORCE ROW LEVEL SECURITY`) on all tenant tables.
4. **Least-privilege DB roles:**
   - `kode_app`: runtime user (used by `DATABASE_URL`) — **no `SUPERUSER`, no `BYPASSRLS`, no DDL**.
   - `kode_migrator`: schema migration user (used by `DIRECT_URL`).
5. **Transaction-local tenant context:** Every tenant query runs inside a Prisma interactive transaction that executes:
   ```sql
   SELECT set_config('app.current_org_id', $1, true);
   SELECT set_config('app.current_user_id', $2, true);
   ```
   Using `set_config(..., true)` (transaction-local) ensures compatibility with PgBouncer / managed PostgreSQL transaction pooling.
6. **Financial precision:** Store all monetary values as **integer minor units (`BigInt`)** with explicit ISO-4217 `currency CHAR(3)` — never floats.
7. **Immutable double-entry ledger:** Posted `JournalEntry` and `JournalLine` records cannot be `UPDATE`d or `DELETE`d (enforced by PostgreSQL triggers added in migrations). Corrections create a reversing entry pointing to `reverses_entry_id`.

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

1. **RLS enablement & policies** for every tenant table:
   ```sql
   ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;
   ALTER TABLE <table> FORCE ROW LEVEL SECURITY;
   CREATE POLICY tenant_isolation ON <table>
     USING (organisation_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid)
     WITH CHECK (organisation_id = NULLIF(current_setting('app.current_org_id', true), '')::uuid);
   ```
2. **Immutability trigger** on `journal_entries` and `journal_lines` blocking `UPDATE`/`DELETE` once `status = 'POSTED'`.
3. **Double-entry balance constraint trigger** (deferred to commit) verifying `SUM(debit_minor) = SUM(credit_minor)` per `(journal_entry_id, currency)` for every posted entry.
4. **Append-only trigger** on `audit_logs` blocking `UPDATE` and `DELETE`.

## Verification Rules (CI / Integration Tests)

- Query `pg_roles` to confirm the runtime role has `rolbypassrls = false`.
- Query `pg_tables` to confirm every tenant table has `rowsecurity = true`.
- Prove Tenant A cannot read, update, or link to Tenant B's records.
- Prove unbalanced journal entries and mutations of posted entries are rejected by PostgreSQL.
