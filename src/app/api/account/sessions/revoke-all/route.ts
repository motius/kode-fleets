import { NextResponse } from "next/server";
import { getRequestSession } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db";
import { safeErrorResponse } from "@/lib/http-errors";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const requestUrl = new URL(request.url);
  if (request.headers.get("origin") !== requestUrl.origin) {
    return safeErrorResponse("FORBIDDEN", 403);
  }

  const session = await getRequestSession();
  if (!session) {
    return safeErrorResponse("UNAUTHENTICATED", 401);
  }

  try {
    const prisma = getPrisma();
    await prisma.authSession.deleteMany({ where: { userId: session.user.id } });
    return NextResponse.redirect(new URL("/", requestUrl), 303);
  } catch {
    return safeErrorResponse("AUTH_UNAVAILABLE", 503);
  }
}
