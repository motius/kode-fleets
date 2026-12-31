import { toNextJsHandler } from "better-auth/next-js";
import { authIsConfigured, getAuth } from "@/lib/auth/server";
import { safeErrorResponse } from "@/lib/http-errors";
import { assertSafeRuntimeRole } from "@/lib/db";

export const runtime = "nodejs";

function unavailable() {
  return safeErrorResponse("AUTH_UNAVAILABLE", 503);
}

async function dispatch(method: "GET" | "POST", request: Request) {
  if (!authIsConfigured()) return unavailable();
  try {
    await assertSafeRuntimeRole();
    return await toNextJsHandler(getAuth())[method](request);
  } catch {
    return safeErrorResponse("AUTH_UNAVAILABLE", 503);
  }
}

export const GET = (request: Request) => dispatch("GET", request);
export const POST = (request: Request) => dispatch("POST", request);
