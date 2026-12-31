# KODE FLEETS — Reference Repositories & Licence Review

All seven reference repositories listed in the KODE FLEETS Master Specification have been reviewed for licence compatibility with a **proprietary commercial SaaS owned by MOTIUS**.

> **Rule:** Never copy code from copyleft repositories (`GPL-3.0`, `AGPL-3.0`, `LGPL-3.0`) into KODE FLEETS without explicit legal approval. Use them strictly for architectural, domain-model, and workflow inspiration.

| # | Repository | URL | Licence | Commercial SaaS Verdict | Permitted Use |
|---|---|---|---|---|---|
| 1 | **ERPNext** (`frappe/erpnext`) | https://github.com/frappe/erpnext | **GPL-3.0** (docs: CC-BY-SA-3.0) | **Do not copy code** | Domain & accounting workflow inspiration only (strong copyleft) |
| 2 | **Twenty CRM** (`twentyhq/twenty`) | https://github.com/twentyhq/twenty | **AGPL-3.0** (some packages MIT; enterprise features commercial) | **Do not copy core code** | UX/workspace inspiration only (network copyleft on core) |
| 3 | **Odoo Community** (`odoo/odoo`) | https://github.com/odoo/odoo | **LGPL-3.0** (Enterprise is proprietary) | **Do not copy/embed code** | Modular multi-business architecture & workflow inspiration only |
| 4 | **shadcn/ui** (`shadcn-ui/ui`) | https://github.com/shadcn-ui/ui | **MIT** | **Permitted** | Copy/adapt UI primitives with MIT notice preserved |
| 5 | **Next.js** (`vercel/next.js`) | https://github.com/vercel/next.js | **MIT** | **Permitted** | Core web framework dependency |
| 6 | **Prisma** (`prisma/prisma`) | https://github.com/prisma/prisma | **Apache-2.0** | **Permitted** | ORM & migrations dependency (preserve Apache-2.0/NOTICE) |
| 7 | **Auth.js** (`nextauthjs/next-auth`) | https://github.com/nextauthjs/next-auth | **ISC** | **Permitted** | Authentication framework candidate (or assessed alternative) |

## Architectural Takeaway from Odoo / ERPNext / Twenty

- Adopt **modular, multi-business separation** (vehicles, farms, properties, finance, expenses, reports, notifications) without adopting Odoo's Python/ORM stack or ERPNext's Frappe framework.
- Keep KODE FLEETS as a clean, **MIT/Apache/ISC-based** TypeScript modular monolith owned 100% by MOTIUS.
- Never couple core code to any external ERP framework.
