# KODE FLEETS — Development Roadmap

Build complete, tested vertical slices incrementally. Never mark a phase complete until linting, type checking, and automated tests pass.

| Phase | Milestone | Key Deliverables |
|---|---|---|
| **0** | **Discovery & Architecture** | Audit repo, verify all 7 reference repository licences, create master architecture, DB design, security architecture, threat model, design tokens, baseline Prisma schema |
| **1** | **Secure Foundation** | Strict TS Next.js scaffold, Imperial Blue design system, invite-only auth, accounts, organisations, branches, memberships, RBAC, tenant isolation + RLS, app shell & **balance scale** branding |
| **2** | **Financial Foundation** | Money in, expenses, transaction references, immutable double-entry ledger, audit logs, **Overview Dashboard with Recharts performance graphs** |
| **3** | **Vehicle Management** | Vehicle register, drivers, trips, maintenance, vehicle financial ledger & performance chart |
| **4** | **Property Management** | Properties, buildings, rooms, tenants, leases, partial rent collection, arrears, property performance chart |
| **5** | **Farm Management** | Farm register, crops, livestock, harvests, farm expenses, farm income & performance chart |
| **6** | **Reporting** | Consolidated dashboard, cross-asset performance graphs, arrears, CSV/PDF exports enforcing RBAC |
| **7** | **Integrations** | M-Pesa sandbox (STK Push + trusted verification), KRA eTIMS adapter boundary, email/SMS, private S3-compatible document storage |
| **8** | **Production Preparation** | OWASP ASVS/Top 10 review, performance testing, backup & restore rehearsal, accessibility audit, deployment, monitoring, final docs |
