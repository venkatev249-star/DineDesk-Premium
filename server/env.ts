import "dotenv/config";
import crypto from "node:crypto";

const isProd = process.env.NODE_ENV === "production";

let fallbackDevSecret: string | null = null;
function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (isProd) {
    throw new Error("SESSION_SECRET must be set (minimum 16 characters) in production.");
  }
  if (!fallbackDevSecret) {
    fallbackDevSecret = crypto.randomBytes(48).toString("hex");
  }
  return fallbackDevSecret;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd,
  port: Number(process.env.PORT ?? 4000),
  appOrigin: process.env.APP_ORIGIN ?? "http://localhost:5173",
  sessionSecret: getSessionSecret(),
  sessionTtlHours: Math.max(1, Number(process.env.SESSION_TTL_HOURS ?? 168)),
  cookieSecure:
    process.env.COOKIE_SECURE === "true" ||
    (isProd && process.env.COOKIE_SECURE !== "false"),
  databaseUrl: process.env.DATABASE_URL?.trim() ?? "",
  cloudSqlConnectionName: process.env.CLOUD_SQL_CONNECTION_NAME?.trim() ?? "",
  pgUser: process.env.PG_USER?.trim() ?? "",
  pgPassword: process.env.PG_PASSWORD ?? "",
  pgDatabase: process.env.PG_DATABASE?.trim() ?? "dinedesk",
  pgSsl: process.env.PG_SSL === "true",
  pgSslRejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED !== "false",
  seedDemoData: process.env.SEED_DEMO_DATA !== "false",
  pgliteDataDir: process.env.PGLITE_DATA_DIR?.trim() || "data/pglite",
};
