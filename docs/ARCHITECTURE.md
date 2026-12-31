# KODE FLEETS — System Architecture & Visual Design System

**Project codename:** KODE  
**Application name:** KODE FLEETS  
**Product owner:** MOTIUS  
**Initial market:** Kenya (`KES` / `KSh`, timezone `Africa/Nairobi`, Kenyan phone support)  
**Expansion:** International multi-currency SaaS  
**Guiding principle:** *Every asset accounted for. Every transaction traceable. Every organisation protected.*

## Technical Stack (Modular Monolith)

- **Framework:** Next.js App Router, React, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- **UI & Charts:** Tailwind CSS, shadcn/ui (MIT), **Recharts** (interactive performance graphs), React Hook Form, Zod
- **Database:** Managed PostgreSQL (development: lightweight free tier — no local Docker DB for 8 GB RAM) + **Prisma ORM**
- **Auth:** Auth.js or assessed server-session framework — **administrator-issued / invitation-only accounts** (no unrestricted public registration)
- **Testing:** Vitest (unit/integration), Playwright (E2E)
- **Storage & CI:** Private S3-compatible object storage (time-limited signed URLs), GitHub Actions

## Module Architecture (`src/modules/`)

| Module | Responsibilities |
|---|---|
| `authentication/` | Invite-only sign-in, email verification, password reset, MFA, session revocation, rate limiting |
| `organisations/` | Orgs, branches, memberships, configurable roles/permissions, invitations, settings, subscriptions |
| `vehicles/` | Vehicle register, drivers, trips, fuel, maintenance, insurance/inspection, vehicle ledger |
| `farms/` | Farm register, crops, livestock, harvests, farm inputs, farm operating performance |
| `properties/` | Properties, buildings, rooms (`Available`, `Occupied`, `Reserved`, `Under maintenance`, `Unavailable`), tenants, leases, rent collection, arrears |
| `finance/` | Central Money In register, accounts, immutable double-entry journal entries, reversals, reconciliation, KES/multi-currency math |
| `expenses/` | Central expense register, categories, suppliers, approvals, receipts, asset attribution |
| `reports/` | Consolidated overview dashboard, **performance graphs**, asset-level P&L, arrears, CSV/PDF export |
| `notifications/` | In-app alerts first (expiry, arrears, maintenance, approvals); email/SMS adapters prepared |

### Integration Boundaries (Kenya & International)

- **M-Pesa** (`https://developer.safaricom.co.ke/`): Payment provider interface for STK Push, callbacks, and **trusted server-side transaction verification** (never trust a raw callback alone). Sandbox credentials only in dev.
- **KRA eTIMS** (`https://www.kra.go.ke/`): Separate adapter boundary. Do not claim tax compliance without validated implementation.
- **Document Storage:** Private S3-compatible bucket with signed, time-limited URLs; validated MIME types and sizes.

## Imperial Blue Visual Design System

**Philosophy:** Ultra-premium industrial luxury — trustworthy, authoritative, calm, mobile-first (`375px` baseline).

### Exact Brand Colour Tokens

| Token | Hex | Role |
|---|---|---|
| `--color-imperial-blue` | `#102A43` | **Primary Brand — Imperial Blue** (sidebar, primary buttons, key chrome) |
| `--color-imperial-deep` | `#0B1B2B` | Deep Imperial Blue (deepest surfaces, high-contrast headers) |
| `--color-imperial-secondary` | `#183B56` | Secondary Blue (hover states, active navigation, chart accents) |
| `--color-metallic-gold` | `#B18B32` | **Restrained Metallic Gold** (accent bars, balance scale, subtle highlights) |
| `--color-warm-ivory` | `#F6F3EA` | Warm Ivory (primary app canvas) |
| `--color-white` | `#FFFFFF` | Card and table surfaces |
| `--color-muted-grey` | `#7B858D` | Secondary labels, captions, neutral borders |
| `--color-financial-green` | `#216B4D` | Money in, net positive, paid, compliant |
| `--color-financial-red` | `#A13C3C` | Money out, arrears, negative variance, destructive actions |

### Typography

- **Headings (selective high-impact):** `Playfair Display` (serif)
- **Body & UI:** `Inter`
- **Financial & operational figures:** `Inter` with `tabular-nums`

### Brand Symbol

- **Balance scale** — representing financial accountability and *weighing every shilling*.
- Reusable logo system in `public/branding/`: primary wordmark, standalone symbol, compact app icon, monochrome, light and dark variants.

### Performance Graphs (Recharts)

Required on the Overview Dashboard and asset-level reports:
1. **Money In vs. Money Out & Net Operating Result** trend chart (line/area or grouped bar) across selectable periods (`Today`, `This week`, `This month`, `Last month`, `Last 30 days`, `Custom period`).
2. **Asset Category Performance** comparison (Vehicles vs. Farms vs. Properties).
3. **Expense Breakdown** by category.
4. Styled strictly with Imperial Blue (`#102A43`), Secondary Blue (`#183B56`), Metallic Gold (`#B18B32`), Financial Green (`#216B4D`), and Financial Red (`#A13C3C`) — zero neon colours, readable `tabular-nums` tooltips, responsive on `375px` mobile.
