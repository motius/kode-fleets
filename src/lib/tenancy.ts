import "server-only";

import type { OrganizationRole, Prisma } from "@prisma/client";
import { getAuth } from "@/lib/auth/server";
import { assertSafeRuntimeRole, getPrisma } from "@/lib/db";
import { isAuthorizedForPermission, type OrganizationRoleName } from "@/lib/rbac";

export type TenantPermission =
  | "organization.read"
  | "organization.manage"
  | "members.read"
  | "members.manage"
  | "audit.read"
  | "audit.write"
  | "finance.read"
  | "finance.write"
  | "finance.approve"
  | "assets.read"
  | "assets.write"
  | "reports.read"
  | "portal.read";

export class AuthorizationError extends Error {
  readonly code = "FORBIDDEN";
  constructor() {
    super("The requested operation is not permitted.");
    this.name = "AuthorizationError";
  }
}

async function setRlsContext(
  transaction: Prisma.TransactionClient,
  userId: string,
  organizationId?: string,
  branchId?: string
) {
  await transaction.$queryRaw`
    SELECT
      set_config('app.current_user_id', ${userId}, true),
      set_config('app.current_org_id', ${organizationId ?? ""}, true),
      set_config('app.current_branch_id', ${branchId ?? ""}, true)
  `;
}

/** Runs a callback with transaction-local context; no context is held in a pooled session. */
async function withTenantTransaction<T>(
  userId: string,
  organizationId: string,
  branchId: string | null,
  callback: (transaction: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  await assertSafeRuntimeRole();
  const prisma = getPrisma();
  return prisma.$transaction(async (transaction) => {
    await setRlsContext(transaction, userId, organizationId, branchId ?? undefined);
    return callback(transaction);
  });
}

export type TenantContext = {
  userId: string;
  organizationId: string;
  branchId: string | null;
  role: OrganizationRole;
  permissions: string[];
};

/** Resolve a caller-selected tenant only after verifying an active DB membership. */
async function resolveTenantContext(
  userId: string,
  organizationId?: string,
  branchId?: string
): Promise<TenantContext> {
  await assertSafeRuntimeRole();
  const prisma = getPrisma();
  const candidate = await prisma.$transaction(async (transaction) => {
    await setRlsContext(transaction, userId);
    return transaction.organizationMembership.findFirst({
      where: {
        userId,
        status: "ACTIVE",
        organization: { isActive: true },
        ...(organizationId ? { organizationId } : {}),
      },
      select: { organizationId: true },
      orderBy: { createdAt: "asc" },
    });
  });
  if (!candidate) throw new AuthorizationError();

  return withTenantTransaction(userId, candidate.organizationId, branchId ?? null, async (transaction) => {
    const membership = await transaction.organizationMembership.findFirst({
      where: {
        userId,
        organizationId: candidate.organizationId,
        status: "ACTIVE",
        ...(branchId ? { OR: [{ branchId }, { branchId: null }] } : {}),
      },
      include: {
        organization: { select: { isActive: true } },
        role: { include: { permissions: { include: { permission: true } } } },
      },
      orderBy: { createdAt: "asc" },
    });
    if (!membership || !membership.organization.isActive) throw new AuthorizationError();
    return {
      userId,
      organizationId: membership.organizationId,
      branchId: branchId ?? membership.branchId,
      role: membership.role.key,
      permissions: membership.role.permissions.map(({ permission }) => permission.key),
    };
  });
}

/** All authorization derives identity from a Better Auth server session, never from browser state. */
export async function requireTenantPermission(input: {
  request: Request;
  organizationId?: string;
  branchId?: string;
  permission: TenantPermission;
}): Promise<TenantContext> {
  let session;
  try {
    await assertSafeRuntimeRole();
    session = await getAuth().api.getSession({ headers: input.request.headers });
  } catch {
    throw new AuthorizationError();
  }
  if (!session) throw new AuthorizationError();

  const context = await resolveTenantContext(
    session.user.id,
    input.organizationId,
    input.branchId
  );
  if (!isAuthorizedForPermission({
    role: context.role as OrganizationRoleName,
    grantedPermissions: context.permissions,
    permission: input.permission,
    twoFactorEnabled: Boolean(session.user.twoFactorEnabled),
  })) {
    throw new AuthorizationError();
  }
  return context;
}

export async function appendAuditEvent(input: {
  request: Request;
  organizationId: string;
  branchId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  requestId?: string;
  metadata?: Prisma.InputJsonValue;
}) {
  const context = await requireTenantPermission({
    request: input.request,
    organizationId: input.organizationId,
    branchId: input.branchId ?? undefined,
    permission: "audit.write",
  });
  return withTenantTransaction(
    context.userId,
    input.organizationId,
    input.branchId ?? null,
    (transaction) =>
      transaction.auditLog.create({
        data: {
          organizationId: input.organizationId,
          actorUserId: context.userId,
          action: input.action,
          entityType: input.entityType,
          entityId: input.entityId,
          requestId: input.requestId,
          metadata: input.metadata,
        },
        select: { id: true, createdAt: true },
      })
  );
}
