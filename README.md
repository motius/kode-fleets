# KODE FLEETS

Multi-tenant asset operations and financial management platform owned by **MOTIUS**.

KODE FLEETS manages operations, expenses, reporting, notifications, and immutable double-entry finances across:

- **Vehicles** (fleet registry, assignments, trips, fuel, maintenance)
- **Farms** (farm assets, plots/activities, inputs, harvests, expenses)
- **Properties** (properties, units, leases/occupancy, maintenance, expenses)
- **Finance & Expenses** (immutable double-entry ledger, postings, reversals, approvals)
- **Reports & Notifications** (reconciled financial/operational reports, alerts)

## Development Environment

- **Hardware target:** 8 GB RAM — keep local infrastructure lightweight (no local Docker DB).
- **Database:** Managed PostgreSQL (e.g., Neon or Supabase free tier).
- **ORM:** Prisma (`prisma/schema.prisma`, `prisma/migrations/`).
- **Language:** TypeScript (strict mode).

## Project Structure

```text
kode-fleets/
├── AGENTS.md
├── README.md
├── .env.example
├── .gitignore
├── docs/
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── src/
│   ├── app/
│   ├── components/
│   ├── modules/
│   │   ├── authentication/
│   │   ├── organisations/
│   │   ├── vehicles/
│   │   ├── farms/
│   │   ├── properties/
│   │   ├── finance/
│   │   ├── expenses/
│   │   ├── reports/
│   │   └── notifications/
│   ├── lib/
│   ├── services/
│   ├── server/
│   └── types/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── public/
    └── branding/
```

## Documentation Index

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md)
- [docs/SECURITY_ARCHITECTURE.md](docs/SECURITY_ARCHITECTURE.md)
- [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md)
- [docs/DEVELOPMENT_ROADMAP.md](docs/DEVELOPMENT_ROADMAP.md)
- [docs/REFERENCE_REPOSITORIES.md](docs/REFERENCE_REPOSITORIES.md)
- [docs/PROGRESS.md](docs/PROGRESS.md)

## Status

Architecture & repository scaffold initialized (Phase 0). Business modules have **not** been implemented yet pending specification reconciliation and approval.
