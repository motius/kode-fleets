import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getAuthConfiguration, AuthConfigurationError } from "../../src/lib/auth/config.ts";
import { createInvitationSecret, hashInvitationSecret, normalizeInvitationEmail } from "../../src/lib/auth/invitation-token.ts";
import { hashPassword, verifyPassword } from "../../src/lib/auth/password.ts";

describe("Phase 1 auth boundary", () => {
  it("refuses to use the managed DATABASE_URL or an absent PostgreSQL DSN", () => {
    const old = {
      pg: process.env.POSTGRES_DATABASE_URL,
      direct: process.env.POSTGRES_DIRECT_URL,
      secret: process.env.AUTH_SECRET,
      app: process.env.APP_URL,
      mode: process.env.AUTH_COOKIE_MODE,
      managed: process.env.DATABASE_URL,
    };
    try {
      delete process.env.POSTGRES_DATABASE_URL;
      delete process.env.POSTGRES_DIRECT_URL;
      process.env.DATABASE_URL = "mysql://managed.invalid/database";
      process.env.AUTH_SECRET = "x".repeat(48);
      assert.throws(() => getAuthConfiguration(), AuthConfigurationError);
    } finally {
      if (old.pg === undefined) delete process.env.POSTGRES_DATABASE_URL;
      else process.env.POSTGRES_DATABASE_URL = old.pg;
      if (old.direct === undefined) delete process.env.POSTGRES_DIRECT_URL;
      else process.env.POSTGRES_DIRECT_URL = old.direct;
      if (old.secret === undefined) delete process.env.AUTH_SECRET;
      else process.env.AUTH_SECRET = old.secret;
      if (old.app === undefined) delete process.env.APP_URL;
      else process.env.APP_URL = old.app;
      if (old.mode === undefined) delete process.env.AUTH_COOKIE_MODE;
      else process.env.AUTH_COOKIE_MODE = old.mode;
      if (old.managed === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = old.managed;
    }
  });

  it("accepts only explicit PostgreSQL DSNs and selects embedded secure cookies", () => {
    const names = ["POSTGRES_DATABASE_URL", "POSTGRES_DIRECT_URL", "AUTH_SECRET", "APP_URL", "AUTH_COOKIE_MODE"] as const;
    const old = Object.fromEntries(names.map((name) => [name, process.env[name]]));
    try {
      process.env.POSTGRES_DATABASE_URL = "postgresql://user:password@db.example/kode";
      process.env.POSTGRES_DIRECT_URL = "postgresql://migrator:password@db.example/kode";
      process.env.AUTH_SECRET = "x".repeat(48);
      process.env.APP_URL = "https://preview.example.test";
      process.env.AUTH_COOKIE_MODE = "embedded";
      const config = getAuthConfiguration();
      assert.equal(config.secureCookies, true);
      assert.ok(config.allowedHosts.includes("*.manus.computer"));
    } finally {
      for (const name of names) {
        const value = old[name];
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  });

  it("uses an Argon2id password hash that verifies only the matching password", async () => {
    const encoded = await hashPassword("a sufficiently long test-only password");
    assert.match(encoded, /^\$argon2id\$/);
    assert.equal(await verifyPassword("a sufficiently long test-only password", encoded), true);
    assert.equal(await verifyPassword("a different test-only password", encoded), false);
  });

  it("stores only a one-way invitation digest and normalizes email consistently", () => {
    const invitation = createInvitationSecret();
    assert.notEqual(invitation.token, invitation.tokenHash);
    assert.equal(invitation.tokenHash, hashInvitationSecret(invitation.token));
    assert.equal(normalizeInvitationEmail("  Admin@EXAMPLE.test "), "admin@example.test");
  });
});
