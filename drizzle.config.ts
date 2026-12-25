import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";
import { resolveMysqlSslConfig } from "./src/db/ssl";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

const databaseUrl = process.env.DATABASE_URL ?? "";
const ssl = databaseUrl ? resolveMysqlSslConfig(databaseUrl) : undefined;

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle/migrations",
  dialect: "mysql",
  dbCredentials: {
    url: databaseUrl,
    ...(ssl ? { ssl } : {}),
  },
  verbose: true,
  strict: true,
});
