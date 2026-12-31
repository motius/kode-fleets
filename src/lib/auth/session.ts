import "server-only";

import { headers } from "next/headers";
import { authIsConfigured, getAuth } from "@/lib/auth/server";
import { assertSafeRuntimeRole } from "@/lib/db";

export async function getRequestSession() {
  if (!authIsConfigured()) return null;
  try {
    await assertSafeRuntimeRole();
    return await getAuth().api.getSession({ headers: await headers() });
  } catch {
    // Do not disclose database, DSN, cookie, or authentication internals.
    return null;
  }
}
