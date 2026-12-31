import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

const migration = readFileSync(
  join(process.cwd(), "prisma/migrations/20261231130100_force_tenant_rls/migration.sql"),
  "utf8"
);

describe("PostgreSQL RLS migration source", () => {
  it("forces RLS on every listed tenant-owned table", () => {
    const match = migration.match(/tenant_tables text\[\] := ARRAY\[([\s\S]*?)\];/);
    assert.ok(match, "tenant table list is required");
    const names = [...match[1]!.matchAll(/'([a-z_]+)'/g)].map((item) => item[1]);
    assert.ok(names.length >= 25);
    for (const table of names) {
      assert.match(migration, /ENABLE ROW LEVEL SECURITY/);
      assert.match(migration, /FORCE ROW LEVEL SECURITY/);
      assert.ok(migration.includes("organization_id = app_private.current_org_id()"), `${table} must use tenant context`);
    }
  });

  it("restricts membership discovery to the verified user context", () => {
    assert.match(migration, /user_id = app_private\.current_user_id\(\)/);
    assert.match(migration, /CREATE POLICY membership_self_read[\s\S]*?FOR SELECT/);
    assert.match(migration, /no INSERT\/UPDATE\/DELETE policies for runtime credentials/i);
  });

  it("rejects audit updates and deletes at the database trigger boundary", () => {
    assert.match(migration, /CREATE TRIGGER audit_logs_append_only/);
    assert.match(migration, /BEFORE UPDATE OR DELETE ON public\.audit_logs/);
    assert.match(migration, /audit records are append-only/);
  });
});
