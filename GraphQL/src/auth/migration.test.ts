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
