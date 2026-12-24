import mysql from "mysql2/promise";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "./schema";

type GlobalWithDb = typeof globalThis & {
  __tikaFreshPool?: mysql.Pool;
  __tikaFreshDb?: MySql2Database<typeof schema>;
};

export function getDb(): MySql2Database<typeof schema> {
  const globalForDb = globalThis as GlobalWithDb;
  if (globalForDb.__tikaFreshDb) {
    return globalForDb.__tikaFreshDb;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      "DATABASE_URL belum diatur. Isi connection string MySQL Hostinger di .env.local.",
    );
  }

  const pool =
    globalForDb.__tikaFreshPool ??
    mysql.createPool({
      uri: databaseUrl,
      waitForConnections: true,
      connectionLimit: 10,
      maxIdle: 5,
      idleTimeout: 60000,
    });

  const db = drizzle(pool, { schema, mode: "default" });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.__tikaFreshPool = pool;
    globalForDb.__tikaFreshDb = db;
  }

  return db;
}

export type Database = MySql2Database<typeof schema>;
export { schema };
