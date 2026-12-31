import { hash, verify } from "@node-rs/argon2";

// Argon2id v=19, 19 MiB, two passes, one lane; memory/time costs are explicit.
const ARGON2ID_OPTIONS = {
  algorithm: 2 as const,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
};

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2ID_OPTIONS);
}

export async function verifyPassword(
  password: string,
  encodedHash: string
): Promise<boolean> {
  try {
    return await verify(encodedHash, password, ARGON2ID_OPTIONS);
  } catch {
    return false;
  }
}
