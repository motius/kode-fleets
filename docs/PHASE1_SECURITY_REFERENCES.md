# Phase 1 security references

The following official Better Auth documents were reviewed before selecting the application-owned authentication design. The docs describe library capabilities, not verified functionality in this project; server/database/mail integration remains blocked until the required runtime services and credentials are supplied.

- [Email and password authentication](https://better-auth.com/docs/authentication/email-password) — custom password `hash`/`verify` callbacks support Argon2id; password-reset completion requires a configured mail sender.
- [Two-factor authentication plugin](https://better-auth.com/docs/plugins/2fa) — TOTP and backup-code support; the project uses the plugin for its MFA challenge boundary.
- [Prisma adapter](https://better-auth.com/docs/adapters/prisma) — PostgreSQL adapter mapping; project-specific auth account model is named `AuthAccount` to avoid collision with the finance-domain `Account` model.
- [Next.js integration](https://better-auth.com/docs/integrations/next) — App Router catch-all handler integration.
- [Better Auth options](https://better-auth.com/docs/reference/options) — session, cookie, proxy, and database-backed rate-limiting configuration.
- [Hooks and middleware](https://better-auth.com/docs/concepts/hooks) — used for fail-closed route gating where account enrollment and recovery are not configured.
- [Installation and configuration](https://better-auth.com/docs/installation) — setup reference.

## Project-specific limits

The Webdev-managed database for this project is MySQL-compatible. KODE FLEETS preserves PostgreSQL and intentionally reads only `POSTGRES_DATABASE_URL` and `POSTGRES_DIRECT_URL`; platform `DATABASE_URL` is not used. No external PostgreSQL credentials, `AUTH_SECRET`, mail provider or mail credentials were available during Phase 1. Public signup, invitation provisioning, and password recovery therefore remain unavailable, and no database-backed auth/RLS behavior is claimed as tested.
