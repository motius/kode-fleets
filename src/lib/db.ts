import "server-only";

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  kodePrisma?: PrismaClient;
  kodeRuntimeRoleCheck?: Promise<void>;
};

export function getPrisma(): PrismaClient {
  const url = process.env.POSTGRES_DATABASE_URL;
  if (!url || (!url.startsWith("postgresql://") && !url.startsWith("postgres://"))) {
    throw new Error("PostgreSQL runtime connection is not configured.");
  }
  if (!globalForPrisma.kodePrisma) {
    globalForPrisma.kodePrisma = new PrismaClient({
      datasources: { db: { url } },
      log: ["error"],
    });
  }
  return globalForPrisma.kodePrisma;
}

/** Refuse auth/tenant queries unless the actual DB login is least-privileged. */
export async function assertSafeRuntimeRole(): Promise<void> {
  if (globalForPrisma.kodeRuntimeRoleCheck) return globalForPrisma.kodeRuntimeRoleCheck;
  globalForPrisma.kodeRuntimeRoleCheck = (async () => {
    const rows = await getPrisma().$queryRaw<Array<{
      isSuperuser: boolean;
      bypassRls: boolean;
      canCreateRole: boolean;
      canCreateDb: boolean;
      canCreateInDatabase: boolean;
      canCreateInPublic: boolean;
      ownsPublicTables: boolean;
    }>>`
      SELECT
        role.rolsuper AS "isSuperuser",
        role.rolbypassrls AS "bypassRls",
        role.rolcreaterole AS "canCreateRole",
        role.rolcreatedb AS "canCreateDb",
        has_database_privilege(current_user, current_database(), 'CREATE') AS "canCreateInDatabase",
        has_schema_privilege(current_user, 'public', 'CREATE') AS "canCreateInPublic",
        EXISTS (
          SELECT 1 FROM pg_class relation
          JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
          WHERE namespace.nspname = 'public'
            AND relation.relkind IN ('r', 'p')
            AND relation.relowner = role.oid
        ) AS "ownsPublicTables"
      FROM pg_roles role
      WHERE role.rolname = current_user
    `;
    const role = rows[0];
    if (
      !role ||
      role.isSuperuser ||
      role.bypassRls ||
      role.canCreateRole ||
      role.canCreateDb ||
      role.canCreateInDatabase ||
      role.canCreateInPublic ||
      role.ownsPublicTables
    ) {
      throw new Error("PostgreSQL runtime role is not least-privileged.");
    }
  })();
  return globalForPrisma.kodeRuntimeRoleCheck;
}
