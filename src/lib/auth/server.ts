import "server-only";

import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { twoFactor } from "better-auth/plugins";
import type { AuthConfiguration } from "@/lib/auth/config";
import { getAuthConfiguration } from "@/lib/auth/config";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getPrisma } from "@/lib/db";

function createConfiguredAuth(config: AuthConfiguration) {
  return betterAuth({
    appName: "KODE Fleets",
    baseURL: { allowedHosts: config.allowedHosts },
    basePath: "/api/auth",
    secret: config.secret,
    database: prismaAdapter(getPrisma(), { provider: "postgresql" }),
    advanced: {
      trustedProxyHeaders: true,
      database: { generateId: "uuid" },
      useSecureCookies: config.secureCookies,
      cookies: {
        session_token: {
          attributes: {
            httpOnly: true,
            secure: config.secureCookies,
            sameSite: config.secureCookies ? "none" : "lax",
            path: "/",
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      password: {
        hash: hashPassword,
        verify: ({ password, hash }) => verifyPassword(password, hash),
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 5,
      storage: "database",
      modelName: "RateLimit",
    },
    user: { modelName: "User" },
    account: { modelName: "AuthAccount" },
    session: {
      modelName: "AuthSession",
      expiresIn: 60 * 60 * 4,
      updateAge: 60 * 15,
      cookieCache: { enabled: false },
    },
    verification: { modelName: "Verification" },
    plugins: [
      twoFactor({
        issuer: "KODE Fleets",
        twoFactorTable: "TwoFactor",
        accountLockout: {
          enabled: true,
          maxFailedAttempts: 5,
          durationSeconds: 15 * 60,
        },
      }),
    ],
    hooks: {
      before: createAuthMiddleware(async (context) => {
        const path = context.path;
        // No signup, invitation issuer, or reset mailer is enabled in this build.
        if (
          path === "/sign-up/email" ||
          path === "/request-password-reset" ||
          path === "/reset-password"
        ) {
          throw new APIError("SERVICE_UNAVAILABLE", {
            message: "Account enrollment and recovery are not configured.",
          });
        }
      }),
    },
  });
}

type AuthInstance = ReturnType<typeof createConfiguredAuth>;
let authInstance: AuthInstance | undefined;

/** Lazily initialize so an unconfigured Preview fails closed with a safe 503. */
export function getAuth(): AuthInstance {
  if (authInstance) return authInstance;
  authInstance = createConfiguredAuth(getAuthConfiguration());
  return authInstance;
}

export function authIsConfigured(): boolean {
  try {
    getAuthConfiguration();
    return true;
  } catch {
    return false;
  }
}
