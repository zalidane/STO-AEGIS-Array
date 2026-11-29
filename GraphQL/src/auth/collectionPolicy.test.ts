import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import {
  applyVersionedWrite,
  collectionNeedsLegacyRemap,
  MAX_COLLECTION_BYTES,
  parseCollectionSaveBody,
  type VersionedCollection,
} from "./collectionPolicy.js";

const NOW = new Date("2026-11-29T12:00:00.000Z");
const BEFORE = "2026-11-01T00:00:00.000Z";
const AFTER = "2026-11-23T00:00:00.000Z";

function document(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    version: 5,
    characters: [],
    entries: [],
    accounts: [],
    loadouts: [],
    ...extra,
  };
}

function body(payload: Record<string, unknown>, expectedVersion = 0): Record<string, unknown> {
  return { payload, formatVersion: 2, expectedVersion };
}

function repoRoot(): string {
  const candidates = [process.cwd(), resolve(process.cwd(), ".."), resolve(process.cwd(), "../..")];
  for (const candidate of candidates) {
    if (existsSync(resolve(candidate, "packages/database/prisma/schema.prisma"))) return candidate;
  }
  throw new Error("repo root not found");
}

describe("collection remap gate", () => {
  it("blocks a pre-cutoff ship or starship trait that is still keyed only by the old id", () => {
    const ship = document({
      entries: [{ kind: "ship", catalogId: 127, collectedAt: BEFORE }],
    });
    const trait = document({
      entries: [{ kind: "starshipTrait", catalogId: 42, collectedAt: BEFORE }],
    });
    assert.equal(collectionNeedsLegacyRemap(ship), true);
    assert.equal(collectionNeedsLegacyRemap(trait), true);
    const rejected = parseCollectionSaveBody(body(ship), 80);
    assert.equal(rejected.ok, false);
    if (!rejected.ok) assert.equal(rejected.error, "remap_pending");
  });

  it("allows a keyed row, an unmapped key, a post-cutoff id, and personal traits or items", () => {
    const keyed = document({
      entries: [
        {
          kind: "ship",
          catalogId: 127,
          collectedAt: BEFORE,
          catalogKey: { name: "Denorios Bajoran Interceptor" },
        },
      ],
    });
    const unmapped = document({
      entries: [
        {
          kind: "ship",
          catalogId: 200,
          collectedAt: BEFORE,
          catalogKey: { name: "", unmapped: true },
        },
      ],
    });
    const current = document({
      entries: [{ kind: "ship", catalogId: 133, collectedAt: AFTER }],
    });
    const item = document({
      entries: [{ kind: "item", catalogId: 5, collectedAt: BEFORE, bind: "account" }],
    });
    const personal = document({
      entries: [{ kind: "trait", catalogId: 9, collectedAt: BEFORE }],
    });
    for (const payload of [keyed, unmapped, current, item, personal]) {
      assert.equal(collectionNeedsLegacyRemap(payload), false);
      const parsed = parseCollectionSaveBody(body(payload), 200);
      assert.equal(parsed.ok, true);
      if (parsed.ok) assert.equal(parsed.save.payload, payload);
    }
  });

  it("blocks a pre-cutoff hull or seated starship trait that has no wiki key", () => {
    const hull = document({
      loadouts: [
        {
          shipId: 127,
          createdAt: BEFORE,
          updatedAt: AFTER,
          slots: [{ slotId: "fore1", itemId: 5, catalogKind: "item" }],
        },
      ],
    });
    const seated = document({
      loadouts: [
        {
          shipId: 133,
          shipKey: "Denorios Bajoran Interceptor",
          createdAt: BEFORE,
          slots: [{ slotId: "trait", itemId: 42, catalogKind: "starshipTrait" }],
        },
      ],
    });
    const stamped = document({
      loadouts: [
        {
          shipId: 127,
          shipUnmapped: true,
          createdAt: BEFORE,
          slots: [],
        },
      ],
    });
    assert.equal(collectionNeedsLegacyRemap(hull), true);
    assert.equal(collectionNeedsLegacyRemap(seated), true);
    assert.equal(collectionNeedsLegacyRemap(stamped), false);
  });

  it("rejects a body that is not a collection document or is too large", () => {
    const missing = parseCollectionSaveBody({ formatVersion: 2, expectedVersion: 0, payload: { version: 5 } }, 40);
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.error, "invalid_body");
    const huge = parseCollectionSaveBody(body(document()), MAX_COLLECTION_BYTES + 1);
    assert.equal(huge.ok, false);
    if (!huge.ok) assert.equal(huge.error, "payload_too_large");
  });
});

describe("collection version check", () => {
  it("creates version 1 from expectedVersion 0 and conflicts otherwise", () => {
    const created = applyVersionedWrite(null, {
      userId: "user-a",
      payload: document(),
      formatVersion: 2,
      expectedVersion: 0,
      now: NOW,
    });
    assert.equal(created.status, "saved");
    if (created.status !== "saved") return;
    assert.equal(created.collection.version, 1);
    assert.equal(created.collection.userId, "user-a");

    const again = applyVersionedWrite(created.collection, {
      userId: "user-a",
      payload: document({ activeCharacterId: "c1" }),
      formatVersion: 2,
      expectedVersion: 0,
      now: NOW,
    });
    assert.equal(again.status, "conflict");
    if (again.status === "conflict") assert.equal(again.collection?.version, 1);

    const saved = applyVersionedWrite(created.collection, {
      userId: "user-a",
      payload: document({ activeCharacterId: "c1" }),
      formatVersion: 2,
      expectedVersion: 1,
      now: NOW,
    });
    assert.equal(saved.status, "saved");
    if (saved.status !== "saved") return;
    assert.equal(saved.collection.version, 2);
    assert.equal(
      (saved.collection.payload as { activeCharacterId?: string }).activeCharacterId,
      "c1",
    );

    const stale = applyVersionedWrite(saved.collection, {
      userId: "user-a",
      payload: document(),
      formatVersion: 2,
      expectedVersion: 1,
      now: NOW,
    });
    assert.equal(stale.status, "conflict");
    if (stale.status === "conflict") {
      assert.equal(stale.collection?.version, 2);
      assert.equal(
        (stale.collection?.payload as { activeCharacterId?: string }).activeCharacterId,
        "c1",
      );
    }
  });

  it("does not invent a row when the expected version is missing", () => {
    const missing: VersionedCollection | null = null;
    const result = applyVersionedWrite(missing, {
      userId: "user-a",
      payload: document(),
      formatVersion: 2,
      expectedVersion: 3,
      now: NOW,
    });
    assert.deepEqual(result, { status: "conflict", collection: null });
  });
});

describe("prisma collection writes", () => {
  it("scopes the version check to that site user and increments", () => {
    const source = readFileSync(resolve(repoRoot(), "GraphQL/src/auth/collectionRepository.ts"), "utf8");
    assert.match(source, /where: \{ userId: input\.userId, version: input\.expectedVersion \}/);
    assert.match(source, /version: \{ increment: 1 \}/);
    assert.match(source, /userId: input\.userId/);
    assert.doesNotMatch(source, /body\.userId/);
  });
});
