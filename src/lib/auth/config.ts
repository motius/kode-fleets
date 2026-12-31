export type AuthConfiguration = {
  databaseUrl: string;
  secret: string;
  appUrl: URL;
  allowedHosts: string[];
  secureCookies: boolean;
};

export class AuthConfigurationError extends Error {
  constructor() {
    super("Authentication services are not configured.");
    this.name = "AuthConfigurationError";
  }
}

/** Reads only app-owned PostgreSQL settings; DATABASE_URL is deliberately ignored. */
export function getAuthConfiguration(): AuthConfiguration {
  const databaseUrl = process.env.POSTGRES_DATABASE_URL;
  const directUrl = process.env.POSTGRES_DIRECT_URL;
  const secret = process.env.AUTH_SECRET;
  const appUrlRaw = process.env.APP_URL ?? "http://localhost:3000";
  const cookieMode = process.env.AUTH_COOKIE_MODE ?? "embedded";

  if (
    !databaseUrl ||
    !directUrl ||
    !secret ||
    secret.length < 32 ||
    (cookieMode !== "embedded" && cookieMode !== "local")
  ) {
    throw new AuthConfigurationError();
  }

  let dbUrl: URL;
  let directDbUrl: URL;
  let appUrl: URL;
  try {
    dbUrl = new URL(databaseUrl);
    directDbUrl = new URL(directUrl);
    appUrl = new URL(appUrlRaw);
  } catch {
    throw new AuthConfigurationError();
  }
  if (dbUrl.protocol !== "postgresql:" && dbUrl.protocol !== "postgres:") {
    throw new AuthConfigurationError();
  }
  if (directDbUrl.protocol !== "postgresql:" && directDbUrl.protocol !== "postgres:") {
    throw new AuthConfigurationError();
  }
  if (!appUrl.hostname || (appUrl.protocol !== "https:" && appUrl.hostname !== "localhost" && appUrl.hostname !== "127.0.0.1")) {
    throw new AuthConfigurationError();
  }
  if (cookieMode === "embedded" && appUrl.protocol !== "https:") {
    // APP_URL is an explicit deployment setting, not a forwarded request value.
    // During Preview configure its https URL; choose local mode for loopback only.
    if (appUrl.hostname !== "localhost" && appUrl.hostname !== "127.0.0.1") {
      throw new AuthConfigurationError();
    }
  }

  const allowedHosts = new Set([
    appUrl.host,
    "localhost:3000",
    "127.0.0.1:3000",
    "*.manus.computer",
    "*.manus.space",
  ]);

  return {
    databaseUrl,
    secret,
    appUrl,
    allowedHosts: [...allowedHosts],
    secureCookies: cookieMode === "embedded",
  };
}
