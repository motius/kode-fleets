import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isAuthorizedForPermission, ORGANIZATION_ROLES } from "../../src/lib/rbac.ts";

describe("tenant role authorization policy", () => {
  it("recognizes exactly the required organization roles", () => {
    assert.deepEqual(ORGANIZATION_ROLES, ["Owner", "Admin", "Manager", "Accountant", "Staff", "Client"]);
  });

  it("denies absent permissions rather than granting by role name", () => {
    assert.equal(isAuthorizedForPermission({
      role: "Manager", grantedPermissions: [], permission: "finance.read", twoFactorEnabled: true,
    }), false);
  });

  it("requires TOTP to use a privileged role permission", () => {
    for (const role of ["Owner", "Admin", "Accountant"] as const) {
      assert.equal(isAuthorizedForPermission({
        role, grantedPermissions: ["finance.read"], permission: "finance.read", twoFactorEnabled: false,
      }), false);
      assert.equal(isAuthorizedForPermission({
        role, grantedPermissions: ["finance.read"], permission: "finance.read", twoFactorEnabled: true,
      }), true);
    }
  });

  it("does not let Client use staff/business permissions", () => {
    assert.equal(isAuthorizedForPermission({
      role: "Client", grantedPermissions: ["finance.read"], permission: "finance.read", twoFactorEnabled: false,
    }), false);
    assert.equal(isAuthorizedForPermission({
      role: "Client", grantedPermissions: ["portal.read"], permission: "portal.read", twoFactorEnabled: false,
    }), true);
  });
});
