export const ORGANIZATION_ROLES = [
  "Owner",
  "Admin",
  "Manager",
  "Accountant",
  "Staff",
  "Client",
] as const;

export type OrganizationRoleName = (typeof ORGANIZATION_ROLES)[number];

const PRIVILEGED_ROLES = new Set<OrganizationRoleName>([
  "Owner",
  "Admin",
  "Accountant",
]);

/** Permission grants must come from the resolved database membership, never the client. */
export function isAuthorizedForPermission(input: {
  role: OrganizationRoleName;
  grantedPermissions: readonly string[];
  permission: string;
  twoFactorEnabled: boolean;
}): boolean {
  if (input.role === "Client" && input.permission !== "portal.read") return false;
  if (PRIVILEGED_ROLES.has(input.role) && !input.twoFactorEnabled) return false;
  return input.grantedPermissions.includes(input.permission);
}
