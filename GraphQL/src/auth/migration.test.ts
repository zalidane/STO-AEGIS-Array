import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";

function repoRoot(): string {
  const candidates = [process.cwd(), resolve(process.cwd(), ".."), resolve(process.cwd(), "../..")];
  for (const candidate of candidates) {
    if (existsSync(resolve(candidate, "packages/database/prisma/schema.prisma"))) return candidate;
  }
  throw new Error("repo root not found");
}

const root = repoRoot();
const migrationSql = readFileSync(
  resolve(root, "packages/database/prisma/migrations/20261129180000_add_site_sign_in/migration.sql"),
  "utf8",
);
const rootPackage = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8")) as {
  scripts: Record<string, string>;
};
const databasePackage = JSON.parse(
  readFileSync(resolve(root, "packages/database/package.json"), "utf8"),
) as { scripts: Record<string, string> };

describe("site collection migration", () => {
  const collectionSql = readFileSync(
    resolve(root, "packages/database/prisma/migrations/20261129200000_add_site_collection/migration.sql"),
    "utf8",
  );

  it("only adds SiteCollection and cascades from SiteUser", () => {
    assert.equal(collectionSql.split('CREATE TABLE "SiteCollection"').length - 1, 1);
    assert.match(collectionSql, /"payload" JSONB NOT NULL/);
    assert.match(collectionSql, /"formatVersion" INTEGER NOT NULL/);
    assert.match(collectionSql, /"version" INTEGER NOT NULL DEFAULT 1/);
    assert.match(
      collectionSql,
      /FOREIGN KEY \("userId"\) REFERENCES "SiteUser"\("id"\) ON DELETE CASCADE/,
    );
    for (const line of collectionSql.split("\n")) {
      assert.doesNotMatch(line.trim(), /^(DROP|TRUNCATE|DELETE FROM|UPDATE|INSERT)\b/i);
    }
    assert.doesNotMatch(collectionSql, /ALTER TABLE "(?!SiteCollection)/);
    assert.doesNotMatch(collectionSql, /"Ship"|"Build"|"SiteIdentity"|"SiteSession"/);
  });
});

describe("collection share migration", () => {
  const shareSql = readFileSync(
    resolve(root, "packages/database/prisma/migrations/20261231180000_add_collection_share/migration.sql"),
    "utf8",
  );

  it("only adds CollectionShare and cascades from SiteUser", () => {
    assert.equal(shareSql.split('CREATE TABLE "CollectionShare"').length - 1, 1);
    assert.match(shareSql, /"publicCode" TEXT NOT NULL/);
    assert.match(shareSql, /"revokedAt" TIMESTAMP\(3\)/);
    assert.match(shareSql, /CREATE UNIQUE INDEX "CollectionShare_publicCode_key"/);
    assert.match(
      shareSql,
      /FOREIGN KEY \("userId"\) REFERENCES "SiteUser"\("id"\) ON DELETE CASCADE/,
    );
    for (const line of shareSql.split("\n")) {
      assert.doesNotMatch(line.trim(), /^(DROP|TRUNCATE|DELETE FROM|UPDATE|INSERT)\b/i);
    }
    assert.doesNotMatch(shareSql, /ALTER TABLE "(?!CollectionShare)/);
    assert.doesNotMatch(shareSql, /"Ship"|"Build"|"SiteIdentity"|"SiteSession"|"SiteCollection"/);
    assert.doesNotMatch(shareSql, /\bemail\b/i);
  });
});

describe("site identity provider uniqueness", () => {
  const sql = readFileSync(
    resolve(root, "packages/database/prisma/migrations/20261209120000_site_identity_one_provider/migration.sql"),
    "utf8",
  );

  it("only adds one identity per provider on a site user", () => {
    assert.match(sql, /CREATE UNIQUE INDEX "SiteIdentity_userId_provider_key"/);
    assert.match(sql, /ON "SiteIdentity"\("userId", "provider"\)/);
    assert.doesNotMatch(sql, /\bemail\b/i);
    for (const line of sql.split("\n")) {
      assert.doesNotMatch(line.trim(), /^(DROP|TRUNCATE|DELETE FROM|UPDATE|INSERT|ALTER TABLE)\b/i);
    }
    assert.doesNotMatch(sql, /"Ship"|"Build"|"SiteUser"|"SiteSession"|"SiteCollection"/);
  });
});

describe("site sign-in migration", () => {
  it("only creates the three site tables", () => {
    for (const table of ["SiteUser", "SiteIdentity", "SiteSession"]) {
      assert.equal(
        migrationSql.split(`CREATE TABLE "${table}"`).length - 1,
        1,
        table,
      );
    }
    assert.match(migrationSql, /CREATE UNIQUE INDEX "SiteIdentity_provider_providerUserId_key"/);
    assert.match(migrationSql, /ON DELETE CASCADE/);
    assert.doesNotMatch(migrationSql, /\bemail\b/i);
    for (const line of migrationSql.split("\n")) {
      assert.doesNotMatch(line.trim(), /^(DROP|TRUNCATE|DELETE FROM|UPDATE|INSERT)\b/i);
    }
    assert.doesNotMatch(migrationSql, /ALTER TABLE "(?!Site)/);
  });

  it("is applied by the existing GraphQL pre-deploy command", () => {
    assert.equal(
      rootPackage.scripts["railway:predeploy"],
      "npm run db:wait && npm run db:migrate && npm run import:deploy",
    );
    assert.equal(rootPackage.scripts["db:migrate"], "npm run migrate:deploy -w @sto-aegis/database");
    assert.equal(databasePackage.scripts["migrate:deploy"], "prisma migrate deploy");
  });
});
