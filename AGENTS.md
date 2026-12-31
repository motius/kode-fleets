# KODE FLEETS — Agent Instructions

**Product:** KODE FLEETS  
**Owner:** MOTIUS  
**Repository:** `kode-fleets`

## Before Changing Code

1. Read [README.md](README.md).
2. Read `AGENTS.md` (this file).
3. Read [docs/PROGRESS.md](docs/PROGRESS.md).
4. Inspect the existing codebase and relevant docs under `docs/`.
5. Understand the architecture before implementing features.

## Engineering Priorities (In Order)

1. Security.
2. Financial accuracy.
3. Data integrity.
4. User experience.
5. Maintainability.
6. Performance.

## Non-Negotiable Rules

- Never expose secrets.
- Never bypass tenant isolation.
- Never trust client-supplied organisation IDs.
- Never fabricate database records or successful integrations.
- Never silently alter posted financial transactions.
- Never perform destructive database operations without approval.
- Never claim tests passed without running them.
- Never leave unfinished functionality disguised as completed functionality.
- Do not spend money, deploy publicly, or run destructive commands without approval.

## Technical Standards

- TypeScript **strict mode** (`strict: true`, `noUncheckedIndexedAccess: true`).
- Prisma ORM with **managed PostgreSQL** for development (keep local infrastructure lightweight for 8 GB RAM — no local Docker database stack).
- Multi-tenant isolation enforced via server-verified `organisation_id`, composite foreign keys `(organisation_id, id)`, and PostgreSQL Row-Level Security (RLS).
- Financial amounts stored as **integer minor units (`BigInt`)** with explicit ISO-4217 `currency`. Corrections use compensating reversal entries only.
- Test all important workflows (`tests/unit/`, `tests/integration/`, `tests/e2e/`).
- Keep documentation and `docs/PROGRESS.md` updated after every milestone.

## Design System

- **Brand palette:** Imperial Blue (`#102A43`), Deep Imperial Blue (`#0B1B2B`), Secondary Blue (`#183B56`), Warm Ivory (`#F6F3EA`), White (`#FFFFFF`), Muted Grey (`#7B858D`), Financial Green (`#216B4D`), Financial Red (`#A13C3C`), with restrained Metallic Gold (`#B18B32`) accents.
- **Typography:** Playfair Display (selected high-impact headings) + Inter (body & `tabular-nums` financial figures).
- **Symbol:** Balance scale ("weighing every shilling").
- Mobile-first (`375px` baseline), ultra-premium industrial luxury, accessible (WCAG 2.1 AA minimum), and intuitive.
- **Initial market defaults:** `KES` (`KSh`), timezone `Africa/Nairobi`, configurable multi-currency architecture.
- **Charts:** Performance graphs via Recharts styled strictly in brand tokens.

## Required Report Format

After every task, always report:

- What you implemented.
- Files changed.
- Tests executed.
- Test results.
- Known problems.
- Next recommended task.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
