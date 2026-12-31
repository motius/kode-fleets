# KODE FLEETS — Phase 0 Repository Audit

**Audit date:** 2026-12-31
**Repository:** `motius/kode-fleets`
**Audited revision:** `fa855abe8eb9edf81dc8cc073518b09dda85560d` (`main`)
**Audit branch:** local `audit/phase-0`; no remote branch or production deployment created

## Finding

KODE FLEETS is a runnable Next.js interface prototype for fleet, property, farm, and local financial tracking. It is not yet a secure multi-tenant business management system. The UI uses browser `localStorage`, seeds sample records on first visit, and treats a fresh browser as an administrator session. There is no server authentication, database connection, API, migration, CI workflow, or tenant authorization. Do not use it for real financial or personal data or deploy it as a production business system in its current state.

The checked-out repository contains a single initial commit. `main` and `chore/submission-readiness` point to the same commit. The audit added this report on the local feature branch only; application source files remain unchanged.

## Current application and how to run it

The application uses Next.js 15 App Router, React 19, TypeScript 5.9 in strict mode, Tailwind CSS 4, Recharts, and Lucide icons. The main interface is a client-rendered workspace in `src/components/workspace/KodeFleetsApp.tsx`. It stores businesses, assets, transactions, and the displayed sign-in email in browser storage through `src/lib/workspace-store.ts`.

`prisma/schema.prisma` defines a proposed PostgreSQL model for organisations, branches, roles, assets, transactions, and audit records. Prisma is not in `package.json`, no migration files exist, and no database or server code uses that schema. The documentation describes planned security controls, including row-level security, append-only financial records, authentication, and role checks. Those controls are not implemented in this revision.

To run the current UI:

```sh
npm ci
npm run dev
```

The checked-in scripts also include `npm run typecheck`, `npm run build`, and `npm run start`. There is no `test` or `lint` script. On Node 22, the existing unit files can be run with:

```sh
node --experimental-strip-types --test tests/unit/*.test.ts
```

## Service coverage

“Partial” means the repository has a limited browser-only prototype for part of the area. It does not mean the feature is production-ready or backed by a server. “Missing” means no implementation was found in the checked-out code.

| Requested service | Status | Evidence and coverage |
|---|---|---|
| Finance, invoicing and payments | **Partial** | The UI records income and expenses, supports local compensating reversals, shows local totals, and exports a CSV (`src/components/workspace/KodeFleetsApp.tsx`, `src/lib/workspace-store.ts`). Quotes/estimates, invoices, recurring invoices, vendor bills, bill payments, subscriptions, hosted card/contactless/mobile payment processing, refunds, and reconciliation are missing. The M-Pesa options are labels on local entries only; there is no Daraja request, callback verification, Paybill/Till flow, or Ratiba integration. |
| CRM | **Missing** | No contacts, customer history, lead pipeline, shared inbox, loyalty, or support-ticket module. Tenants in the local sample workspace are not a CRM implementation. |
| Sales, bookings and e-commerce | **Missing** | No storefront, product catalogue, order flow, click-and-collect, delivery, appointments, reminders, quotes/proposals, or sales APIs. |
| Inventory and supply chain | **Missing** | Vehicle/property/farm asset registers exist as local forms and lists. There is no stock quantity by location, low-stock alert, supplier purchasing workflow, purchase order, fulfilment tracking, or general asset-management service with a backend. |
| Projects and work | **Missing** | No task board, job scheduling, recurring assignment, time tracking, client portal, or document-storage service. |
| HR and team | **Missing** | No employee directory, onboarding, rotas, clock-in/out, leave, performance reviews, or implemented role/permission enforcement. |
| Marketing and communication | **Missing** | No email, SMS, WhatsApp, social campaigns, team chat, meetings, or website chat. `.env.example` contains placeholder SMTP settings, but no mail service is implemented. |
| Analytics, automation and integrations | **Partial** | Browser-derived income/cost charts, period filters, multi-business summaries, and CSV export exist. They operate on local workspace data. Custom reports, automation triggers, public API, webhooks, accounting/productivity sync, and verified provider integrations are missing. The multi-currency comparison has correctness issues described below. |

## Bugs and reproducible behavior

1. **Fresh visits bypass the sign-in screen.** Open the site in a clean browser profile with no `kode_fleets_workspace_v2` local-storage entry. `loadWorkspace()` returns seeded state whose `signedInEmail` is `admin@motius.co.ke` (`src/lib/workspace-store.ts:11-17, 52-82, 125-155`). After hydration, the app sees a non-empty email and renders the dashboard instead of `SignInScreen` (`src/components/workspace/KodeFleetsApp.tsx:225-228, 581-584`). This was observed in the browser smoke test.

2. **Seeded financial values appear without a sample-data label.** The same fresh visit displays the seeded MOTIUS businesses, vehicle records, and ledger totals. The UI shows `Ksh 974,000` income, `Ksh 289,700` running costs, and `Ksh 684,300` profit as dashboard values. The seed is created by default in `src/lib/workspace-store.ts:52-82, 125-155, 322-360`. The interface does not identify the values as sample data. `docs/PROGRESS.md` says the example data is opt-in, but the current implementation seeds it automatically.

3. **Cross-currency reports compare incomparable values.** Add a business in a currency other than KES, record transactions, and open Reports. The chart combines each business’s major-unit values without conversion and formats the axis and tooltip as KES (`src/components/workspace/KodeFleetsApp.tsx:370-390, 1501-1540`). Asset registers also aggregate all businesses (`274-286, 321-333`) while formatting amounts with the currently active business currency (`586`). The transaction form is passed that active currency even when an asset from another business is selected (`1797-1809`). This can mislabel or misstate values.

4. **The sign-in form is not authentication.** If the sign-in screen is reached, enter any email and any password of four or more characters. The client calls `onSignIn` with the email and stores it as the signed-in identity. There is no server verification or session (`src/components/auth/SignInScreen.tsx:15-26`; `src/components/workspace/KodeFleetsApp.tsx:392-399`).

5. **Posted-entry immutability is only a UI convention.** A reversal adds a compensating local entry, but also changes the original entry’s status to `REVERSED` in browser state (`src/components/workspace/KodeFleetsApp.tsx:546-569`). Local storage is editable by the browser owner. No database constraint or trigger enforces the design described in `docs/DATABASE_DESIGN.md`.

6. **Aggregations use JavaScript `number`.** Input parsing rejects an individual amount above the safe-integer limit (`src/lib/money.ts:19-32`), but transactions and sums use `number` (`src/types/workspace.ts:61-77`, `src/components/workspace/KodeFleetsApp.tsx:306-319`). Large cumulative balances can exceed exact integer precision. The proposed Prisma schema uses `BigInt`, but it is not connected to the UI.

## Security findings

| Severity | Finding | Evidence, impact, and fix |
|---|---|---|
| **High** | No real authentication; clean-browser access defaults to an admin identity | `src/lib/workspace-store.ts:11-17, 52-82` and `src/components/workspace/KodeFleetsApp.tsx:225-228, 581-584` prepopulate an administrator email and accept the workspace without credentials. `src/components/auth/SignInScreen.tsx:15-26` accepts a client-side email plus a four-character password. Any browser user can reach the workspace. Replace this preview gate with server-verified authentication and secure sessions before handling real records. |
| **High** | No tenant boundary or server-side authorization | All operational data is in `localStorage` (`src/lib/workspace-store.ts:52-92`). There are no server routes, session checks, permission guards, or database enforcement. The Prisma model and security documents are plans, not controls; no migrations or database connection exist. Implement server-side tenant resolution, deny-by-default permissions, forced PostgreSQL RLS, and tests proving cross-tenant reads and writes fail before production use. |
| **High** | Vulnerable transitive dependency | `npm audit` reported one high and one moderate vulnerability. The installed tree includes `next@15.5.31` with nested `postcss@8.4.31`; the audit flags vulnerable PostCSS versions through `<=8.5.22`, including arbitrary file disclosure and CSS XSS advisories. The audit proposes `next@16.5.3`, a major-version update. Review the advisories, update to a supported fixed dependency combination, and rerun build and security tests. `package.json:13`; `package-lock.json`. |
| **Medium** | Browser storage is not protected or shared | Workspace data is stored as clear JSON in `localStorage` (`src/lib/workspace-store.ts:85-92`). It is accessible to scripts running on the origin and editable by the device user. It provides no server backup, access control, or recovery. Do not place real personal or financial data there. |
| **Medium** | Sample records contain names and phone-number-shaped values | Seed records include driver and tenant contact fields (`src/lib/workspace-store.ts:158-287`). Their provenance is not documented. Confirm they are synthetic and replace them with clearly labelled fixtures before wider distribution; remove any real personal data from source and history if present. |
| **Medium** | No security response headers are configured | `next.config.ts:3-6` enables React strict mode and disables the powered-by header only. No Content Security Policy, HSTS, or other security headers are configured. Add deployment-appropriate headers and verify them on the served response. |
| **Low** | Security architecture is mostly documentation | `docs/SECURITY_ARCHITECTURE.md` and `docs/THREAT_MODEL.md` specify controls that do not exist in the current source. There are no automated tests for authentication, authorization, tenant isolation, ledger constraints, or webhook verification. Keep planned controls clearly distinguished from implemented controls. |

The checked-out files and visible Git history were searched for credential-like patterns. No obvious live credential was found; `.env.example` contains placeholders and `.gitignore` excludes common environment files. The visible history has one commit. A dedicated secret scanner such as Gitleaks or TruffleHog is not installed, so this is not a formal secret-scan result.

## Performance, accessibility, tests, and operations

The app builds as a statically prerendered `/` route. The Next build reports a 157 kB route and 260 kB first-load JavaScript. The entire workspace and Recharts are imported into one large client component (`src/components/workspace/KodeFleetsApp.tsx`, 2,454 lines). There is no route-level module loading, pagination, server query path, background job system, or performance test. LCP and INP were not measured on mobile or a slow network.

Accessibility gaps include form labels in the shared `InputField` component without matching input IDs, modals without dialog semantics or focus management, several inputs that suppress the default outline without a consistent visible focus style, and no observed reduced-motion or large-text support. The site uses a light ivory canvas throughout; there is no dark-mode implementation. Screen-reader and keyboard testing was not present in the repository and was not performed as a full audit.

There is no `.github` workflow, CI configuration, deployment configuration, integration-test suite, or E2E suite. `package.json` has no `test` or `lint` script. The committed unit tests cover money parsing/formatting and seeded ledger totals/reversals only. No tests cover permission checks, tenant isolation, forms, data deletion, mobile navigation, or database behavior.

## Test and run results

| Check | Result |
|---|---|
| `npm ci` | Passed; installed 88 packages. npm reported 2 vulnerabilities: 1 moderate and 1 high. |
| `npm run typecheck` | Passed. |
| `node --experimental-strip-types --test tests/unit/*.test.ts` | Passed; 5 tests, 0 failures. Node emitted a module-type warning for both test files. |
| `npm run build` | Passed. Next.js compiled, type-checked, generated static pages, and completed production build traces. |
| `npm run start -- --hostname 0.0.0.0` and `GET /` | Passed; local production server returned HTTP 200. |
| Browser smoke check | Passed for rendering only; it displayed the dashboard without sign-in and showed the seeded financial figures. |
| `npm run test` / `npm run lint` | Not available; both scripts are missing. |
| Database, provider integrations, phone/network profiles, security headers, and real-device accessibility | Not tested; the required services or suites are not implemented/configured. |

No application source files were changed. `npm ci` and `next build` created ignored local artifacts only. `AUDIT.md` is the only intended working-tree addition.

## Prioritized plan

| Priority | Size | Work |
|---|---:|---|
| 1 | **S** | Remove automatic administrator sign-in and automatic sample-ledger seeding. Make sample content an explicit opt-in and label every fixture. Treat the current preview as local-only until this is done. |
| 2 | **M** | Implement authentication, secure sessions, organizations and branches, server-side RBAC, audit logging, and tenant-scoped server access. Add tests that prove cross-organization access is denied. |
| 3 | **S** | Resolve the PostCSS/Next audit findings with a supported patched dependency set. Add repeatable dependency and secret scanning to CI. |
| 4 | **M** | Add Prisma as an explicit dependency if retained, create reviewed PostgreSQL migrations, apply RLS and ledger constraints, and test with least-privilege runtime credentials. Reconcile schema names and role design with the product specification. |
| 5 | **M** | Correct currency behavior: prevent cross-currency aggregation without FX conversion, bind transaction input currency to the selected asset/business, and use exact integer/decimal arithmetic end to end. |
| 6 | **M** | Add lint, test, CI, integration, and E2E workflows. Test core auth, tenant, financial, and destructive-action journeys. |
| 7 | **M** | Address accessibility gaps, implement the requested color modes, keyboard focus and dialog behavior, and verify on phone, tablet, and desktop profiles. Split the monolithic client bundle and measure LCP/INP under the target network profile. |
| 8 | **L** | After the foundation is approved, build the requested product areas in the specified sequence. Start with CRM contacts, then finance, inventory, sales/bookings, projects, HR, marketing, and integrations/analytics. Use official provider documentation and sandbox credentials for M-Pesa and KRA eTIMS adapters. |

## Phase 0 disposition

Phase 0 audit is complete. No product implementation was started. The next decision is whether to approve Phase 1 foundation work and whether the intended product remains KODE FLEETS’ asset-operations scope or expands to the broader eight-service business management scope in the supplied build brief.
