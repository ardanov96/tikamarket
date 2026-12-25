import mysql from "mysql2/promise";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "./schema";
import { resolveMysqlSslConfig } from "./ssl";

type GlobalWithDb = typeof globalThis & {
  __tikaFarmsPool?: mysql.Pool;
  __tikaFarmsDb?: MySql2Database<typeof schema>;
};

export function getDb(): MySql2Database<typeof schema> {
  const globalForDb = globalThis as GlobalWithDb;
  if (globalForDb.__tikaFarmsDb) {
    return globalForDb.__tikaFarmsDb;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL belum diatur. Isi connection string MySQL Hostinger/TiDB di environment variables.",
    );
  }

  const ssl = resolveMysqlSslConfig(databaseUrl);
  const pool =
    globalForDb.__tikaFarmsPool ??
    mysql.createPool({
      uri: databaseUrl,
      ...(ssl ? { ssl } : {}),
      waitForConnections: true,
      connectionLimit: process.env.VERCEL ? 5 : 10,
      maxIdle: process.env.VERCEL ? 2 : 5,
      idleTimeout: 60000,
    });

  const db = drizzle(pool, { schema, mode: "default" });
  globalForDb.__tikaFarmsPool = pool;
  globalForDb.__tikaFarmsDb = db;

  return db;
}

export type Database = MySql2Database<typeof schema>;
export { schema };
