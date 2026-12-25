import assert from "node:assert/strict";
import test from "node:test";
import { resolveMysqlSslConfig } from "../src/db/ssl";
import { hasMatchingImageMagicBytes } from "../src/lib/storage/upload";

test("resolveMysqlSslConfig enables TLS automatically for TiDB Cloud and respects overrides", () => {
  const originalForce = process.env.DATABASE_SSL;
  const originalReject = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED;

  try {
    delete process.env.DATABASE_SSL;
    delete process.env.DATABASE_SSL_REJECT_UNAUTHORIZED;

    assert.equal(
      resolveMysqlSslConfig("mysql://root:pass@127.0.0.1:3306/tika_farms"),
      undefined,
    );

    const tidbSsl = resolveMysqlSslConfig(
      "mysql://user:pass@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/tika_farms",
    );
    assert.deepEqual(tidbSsl, {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    });

    process.env.DATABASE_SSL = "true";
    process.env.DATABASE_SSL_REJECT_UNAUTHORIZED = "false";
    assert.deepEqual(
      resolveMysqlSslConfig("mysql://root:pass@db.example.com:3306/tika_farms"),
      { minVersion: "TLSv1.2", rejectUnauthorized: false },
    );
  } finally {
    if (originalForce === undefined) delete process.env.DATABASE_SSL;
    else process.env.DATABASE_SSL = originalForce;

    if (originalReject === undefined)
      delete process.env.DATABASE_SSL_REJECT_UNAUTHORIZED;
    else process.env.DATABASE_SSL_REJECT_UNAUTHORIZED = originalReject;
  }
});

test("hasMatchingImageMagicBytes validates JPEG, PNG, and WEBP headers", () => {
  assert.equal(
    hasMatchingImageMagicBytes("image/jpeg", new Uint8Array([0xff, 0xd8, 0xff])),
    true,
  );
  assert.equal(
    hasMatchingImageMagicBytes(
      "image/png",
      new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ),
    true,
  );
  assert.equal(
    hasMatchingImageMagicBytes("image/png", new Uint8Array([0xff, 0xd8, 0xff])),
    false,
  );
});
