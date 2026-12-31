import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

const publicMessages: Record<string, string> = {
  AUTH_UNAVAILABLE: "Authentication services are not configured or are temporarily unavailable.",
  UNAUTHENTICATED: "Sign in is required.",
  FORBIDDEN: "The requested operation is not permitted.",
  INVALID_REQUEST: "The request could not be processed.",
};

export function safeErrorResponse(code: keyof typeof publicMessages, status: number) {
  const requestId = randomUUID();
  return NextResponse.json(
    { ok: false, error: { code, message: publicMessages[code], requestId } },
    {
      status,
      headers: { "cache-control": "no-store", "x-request-id": requestId },
    }
  );
}
