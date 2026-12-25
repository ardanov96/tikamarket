export interface MysqlSslOption {
  minVersion: "TLSv1.2";
  rejectUnauthorized: boolean;
}

/**
 * Menentukan apakah koneksi MySQL memerlukan TLS (mis. TiDB Cloud Serverless atau Aiven).
 */
export function resolveMysqlSslConfig(
  databaseUrl: string,
): MysqlSslOption | undefined {
  const forceSsl = process.env.DATABASE_SSL?.toLowerCase();
  if (forceSsl === "false" || forceSsl === "0") {
    return undefined;
  }

  const lower = databaseUrl.toLowerCase();
  const needsCloudTls =
    forceSsl === "true" ||
    forceSsl === "1" ||
    lower.includes("tidbcloud.com") ||
    lower.includes("aivencloud.com") ||
    lower.includes("psdb.cloud") ||
    lower.includes("ssl-mode=required") ||
    lower.includes("ssl=true");

  if (!needsCloudTls) {
    return undefined;
  }

  return {
    minVersion: "TLSv1.2",
    rejectUnauthorized:
      process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== "false",
  };
}
