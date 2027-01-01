import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemorySiteCollectionRepository } from "../auth/collectionRepository.js";
import { createMemoryCollectionShareRepository } from "../auth/collectionShareRepository.js";
import {
  payloadLeaksIdentity,
  publicCollectionPayload,
} from "./collectionSharePayload.js";
import {
  COLLECTION_SHARE_CODE_LENGTH,
  collectionShareUrlPath,
  generateCollectionShareCode,
  isCollectionShareCode,
} from "./collectionShareTokens.js";
import { createShareLookupLimit } from "./shareLookupLimit.js";
import { loadSharedCollection } from "./sharedCollection.js";
import {
  applyShareCacheHeaders,
  isShareGraphqlOperation,
  SHARE_CACHE_CONTROL,
  SHARE_CDN_CACHE_CONTROL,
} from "./shareCacheHeaders.js";

describe("collection share tokens", () => {
  it("mints a 12-character unlisted code", () => {
    const bytes = Uint8Array.from({ length: 12 }, (_, i) => i + 3);
    const code = generateCollectionShareCode(() => bytes);
    assert.equal(code.length, COLLECTION_SHARE_CODE_LENGTH);
    assert.equal(isCollectionShareCode(code), true);
    assert.equal(collectionShareUrlPath(code), `/c/${code}`);
    assert.equal(isCollectionShareCode("short"), false);
    assert.equal(isCollectionShareCode("!!!!!!!!!!!"), false);
  });
});

describe("public collection payload", () => {
  it("keeps captains, accounts, owned items, and bind, and drops identity keys", () => {
    const payload = publicCollectionPayload({
      version: 5,
      userId: "site-user-1",
      displayName: "Discord Name",
      email: "hidden@example.com",
      provider: "discord",
      providerUserId: "123",
      accounts: [{ id: "a1", name: "PC", platform: "pc" }],
      characters: [{ id: "c1", name: "Ada", accountId: "a1" }],
      entries: [{ id: "e1", characterId: "c1", kind: "ship", catalogId: 9, bind: "account" }],
      loadouts: [],
    });
    assert.ok(payload);
    assert.equal(payloadLeaksIdentity(payload), false);
    assert.equal((payload.characters as { name: string }[])[0]?.name, "Ada");
    assert.equal((payload.entries as { bind: string }[])[0]?.bind, "account");
    assert.equal("userId" in payload, false);
    assert.equal("email" in payload, false);
    assert.equal("displayName" in payload, false);
  });

  it("keeps saved builds on the public share payload", () => {
    const payload = publicCollectionPayload({
      version: 5,
      accounts: [],
      characters: [{ id: "c1", name: "Antonel Darksky", accountId: "a1" }],
      entries: [],
      loadouts: [{ id: "b1", name: "Science Tester", characterId: "c1", shipKey: "Rallus Temporal Dyson Science Destroyer", slots: [] }],
    });
    assert.ok(payload);
    assert.equal((payload.loadouts as { name: string }[])[0]?.name, "Science Tester");
    assert.equal(payloadLeaksIdentity(payload), false);
  });
});

describe("shared collection lookup", () => {
  it("returns the collection for an active code and null after revoke", async () => {
    const collections = createMemorySiteCollectionRepository();
    const shares = createMemoryCollectionShareRepository({ mint: () => "abcdefghjkmn" });
    const now = new Date("2026-12-31T00:00:00.000Z");
    await collections.save({
      userId: "user-a",
      payload: {
        version: 5,
        accounts: [{ id: "a1", name: "PC", platform: "pc" }],
        characters: [{ id: "c1", name: "Ada", accountId: "a1" }],
        entries: [],
        loadouts: [],
      },
      formatVersion: 2,
      expectedVersion: 0,
      now,
    });
    const share = await shares.enable("user-a", now);
    const viewed = await loadSharedCollection(shares, collections, share.publicCode);
    assert.equal(viewed?.publicCode, "abcdefghjkmn");
    assert.equal("userId" in (viewed ?? {}), false);
    await shares.revokeActive("user-a", now);
    assert.equal(await loadSharedCollection(shares, collections, share.publicCode), null);
    assert.equal(await loadSharedCollection(shares, collections, "missingcode1"), null);
  });
});

describe("share lookup limit", () => {
  it("caps lookups in a window", () => {
    let stamp = 0;
    const limiter = createShareLookupLimit({ windowMs: 1000, max: 2, now: () => stamp });
    assert.equal(limiter.allow("1.1.1.1"), true);
    assert.equal(limiter.allow("1.1.1.1"), true);
    assert.equal(limiter.allow("1.1.1.1"), false);
    stamp = 1000;
    assert.equal(limiter.allow("1.1.1.1"), true);
  });
});

describe("share cache headers", () => {
  it("marks SharedCollection responses private and uncached", () => {
    assert.equal(isShareGraphqlOperation("SharedCollection"), true);
    assert.equal(isShareGraphqlOperation("SharedBuild"), false);
    const headers = new Map<string, string>();
    applyShareCacheHeaders({
      setHeader(name: string, value: string) {
        headers.set(name, value);
      },
    } as never);
    assert.equal(headers.get("Cache-Control"), SHARE_CACHE_CONTROL);
    assert.equal(headers.get("CDN-Cache-Control"), SHARE_CDN_CACHE_CONTROL);
  });
});
