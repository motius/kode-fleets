import { createHash, randomBytes } from "node:crypto";

export function normalizeInvitationEmail(email: string): string {
  return email.trim().normalize("NFKC").toLowerCase();
}

export function createInvitationSecret(): { token: string; tokenHash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashInvitationSecret(token) };
}

export function hashInvitationSecret(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}
