import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it } from "node:test";
import { createMemorySiteCollectionRepository } from "./collectionRepository.js";
import { createMemoryCollectionShareRepository } from "./collectionShareRepository.js";
import { CSRF_COOKIE, SESSION_COOKIE } from "./cookies.js";
import { createSiteAuthHandler } from "./http.js";
import { toSiteUserView } from "./identity.js";
import { hashSessionToken } from "./session.js";
import { loadSharedCollection } from "../logic/sharedCollection.js";
import { payloadLeaksIdentity } from "../logic/collectionSharePayload.js";
import { COLLECTION_SHARE_CODE_LENGTH } from "../logic/collectionShareTokens.js";
import type { SessionRecord, SiteAuthRepository, StoredIdentity } from "./types.js";
import type { Logger } from "../logic/logger.js";

const silent: Logger = { info() {}, warn() {}, error() {} };
const now = new Date("2026-12-31T12:00:00.000Z");
const future = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
const CSRF = "csrf-token-value-0001";

type AuthStore = {
  repository: SiteAuthRepository;
  identities: StoredIdentity[];
  sessions: Map<string, { id: string; userId: string; expiresAt: Date }>;
};

function collectionWith(name: string): Record<string, unknown> {
  return {
    version: 5,
    activeCharacterId: "c1",
    activeAccountId: "a1",
    accounts: [{ id: "a1", name, platform: "pc", createdAt: "2026-11-23T00:00:00.000Z" }],
    characters: [
      {
        id: "c1",
        name: "Ada",
        createdAt: "2026-11-23T00:00:00.000Z",
        accountId: "a1",
        career: "tactical",
      },
    ],
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "item",
        catalogId: 5,
        collectedAt: "2026-11-23T00:00:00.000Z",
        bind: "character",
        catalogKey: { name: "Phaser Beam Array", type: "ship fore weapon" },
      },
    ],
    loadouts: [],
  };
}

function memoryAuth(): AuthStore {
  const identities: StoredIdentity[] = [];
  const sessions = new Map<string, { id: string; userId: string; expiresAt: Date }>();
  const repository: SiteAuthRepository = {
    async findIdentity() {
      return null;
    },
    async listIdentities(userId) {
      return identities.filter((row) => row.userId === userId);
    },
    async createUserWithIdentity() {
      throw new Error("not_used");
    },
    async createIdentityForUser() {
      throw new Error("not_used");
    },
    async updateIdentityDisplayName() {},
    async deleteIdentityPreservingLast() {
      return "missing";
    },
    async createSession(input) {
      sessions.set(input.id, { ...input });
    },
    async findSession(id): Promise<SessionRecord | null> {
      const row = sessions.get(id);
      if (!row) return null;
      const linked = identities.filter((item) => item.userId === row.userId);
      return { ...row, siteUser: toSiteUserView(linked) };
    },
    async updateSessionExpiry(id, expiresAt) {
      const row = sessions.get(id);
      if (!row) throw new Error("missing_session");
      row.expiresAt = expiresAt;
    },
    async deleteSession(id) {
      sessions.delete(id);
    },
    async deleteUser(userId) {
      for (const [id, row] of sessions) {
        if (row.userId === userId) sessions.delete(id);
      }
      for (let index = identities.length - 1; index >= 0; index -= 1) {
        if (identities[index]?.userId === userId) identities.splice(index, 1);
      }
    },
  };
  return { repository, identities, sessions };
}

function plantUser(auth: AuthStore, userId: string, token: string) {
  auth.identities.push({
    id: `identity-${userId}`,
    userId,
    provider: "discord",
    providerUserId: `provider-${userId}`,
    displayName: `Display ${userId}`,
  });
  const id = hashSessionToken(token);
  auth.sessions.set(id, { id, userId, expiresAt: future });
}

function storeCookies(response: Response, jar: Map<string, string>) {
  for (const line of response.headers.getSetCookie()) {
    const [pair, ...attrs] = line.split(";").map((part) => part.trim());
    if (!pair) continue;
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq);
    const value = pair.slice(eq + 1);
    const cleared = attrs.some((attr) => attr.toLowerCase() === "max-age=0");
    if (cleared) jar.delete(name);
    else jar.set(name, decodeURIComponent(value));
  }
}

async function withServer(
  run: (env: {
    call: (path: string, init?: RequestInit) => Promise<Response>;
    jar: Map<string, string>;
    auth: AuthStore;
    collections: ReturnType<typeof createMemorySiteCollectionRepository>;
    shares: ReturnType<typeof createMemoryCollectionShareRepository>;
  }) => Promise<void>,
) {
  const auth = memoryAuth();
  const collections = createMemorySiteCollectionRepository();
  const shares = createMemoryCollectionShareRepository();
  const jar = new Map<string, string>();
  const handler = createSiteAuthHandler({
    config: { baseUrl: "https://aegisarray.com", secureCookies: true, providers: [] },
    repository: auth.repository,
    collections,
    shares,
    now: () => now,
    logger: silent,
  });
  const server = createServer((req, res) => {
    void handler(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const call = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (jar.size > 0) {
      headers.set(
        "cookie",
        [...jar].map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("; "),
      );
    }
    const response = await fetch(`http://127.0.0.1:${port}${path}`, {
      ...init,
      headers,
      redirect: "manual",
    });
    storeCookies(response, jar);
    return response;
  };
  try {
    await run({ call, jar, auth, collections, shares });
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

function signIn(jar: Map<string, string>, token: string) {
  jar.set(SESSION_COOKIE, token);
  jar.set(CSRF_COOKIE, CSRF);
}

function mutate(path: string) {
  return {
    method: "POST",
    headers: { "content-type": "application/json", "x-csrf-token": CSRF },
    body: "{}",
  };
}

function putCollection(payload: Record<string, unknown>) {
  return {
    method: "PUT",
    headers: { "content-type": "application/json", "x-csrf-token": CSRF },
    body: JSON.stringify({ payload, formatVersion: 2, expectedVersion: 0 }),
  };
}

type ShareBody = { share: { publicCode: string; createdAt: string } | null };

describe("collection share HTTP", () => {
  it("is off by default and requires sign-in, CSRF, and a saved collection", async () => {
    await withServer(async ({ call, jar, auth, collections }) => {
      const anonymous = await call("/auth/collection-share");
      assert.equal(anonymous.status, 401);

      const token = "a".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);

      const initial = await call("/auth/collection-share");
      assert.equal(initial.status, 200);
      assert.deepEqual(await initial.json(), { share: null });
      assert.equal(initial.headers.get("cache-control"), "private, no-store");

      const missingCsrf = await call("/auth/collection-share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      assert.equal(missingCsrf.status, 403);

      const noCollection = await call("/auth/collection-share", mutate("/auth/collection-share"));
      assert.equal(noCollection.status, 409);
      assert.deepEqual(await noCollection.json(), { error: "no_collection" });
      assert.equal(collections.rows.size, 0);
    });
  });

  it("creates, copies, revokes, and regenerates a view-only code", async () => {
    await withServer(async ({ call, jar, auth, collections, shares }) => {
      const token = "b".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);
      assert.equal((await call("/auth/collection", putCollection(collectionWith("PC")))).status, 200);

      const created = await call("/auth/collection-share", mutate("/auth/collection-share"));
      assert.equal(created.status, 200);
      const createdBody = (await created.json()) as ShareBody;
      assert.equal(createdBody.share?.publicCode.length, COLLECTION_SHARE_CODE_LENGTH);
      assert.equal(createdBody.share?.createdAt, now.toISOString());
      const firstCode = createdBody.share?.publicCode ?? "";
      assert.equal(JSON.stringify(createdBody).includes("user-a"), false);
      assert.equal(JSON.stringify(createdBody).includes("discord"), false);
      assert.equal(JSON.stringify(createdBody).includes("Display"), false);

      const again = await call("/auth/collection-share", mutate("/auth/collection-share"));
      assert.equal(((await again.json()) as ShareBody).share?.publicCode, firstCode);

      const viewed = await loadSharedCollection(shares, collections, firstCode);
      assert.ok(viewed);
      assert.equal(viewed.publicCode, firstCode);
      assert.equal((viewed.payload.characters as { name: string }[])[0]?.name, "Ada");
      assert.equal((viewed.payload.accounts as { name: string }[])[0]?.name, "PC");
      assert.equal((viewed.payload.entries as { bind: string }[])[0]?.bind, "character");
      assert.equal(payloadLeaksIdentity(viewed), false);
      assert.equal("userId" in viewed, false);
      const encoded = JSON.stringify(viewed);
      assert.equal(encoded.includes("user-a"), false);
      assert.equal(encoded.includes("provider-user-a"), false);
      assert.equal(encoded.includes("Display user-a"), false);
      assert.equal(encoded.includes("discord"), false);

      const revoked = await call("/auth/collection-share/revoke", mutate("/revoke"));
      assert.equal(revoked.status, 200);
      assert.deepEqual(await revoked.json(), { share: null });
      assert.equal(await loadSharedCollection(shares, collections, firstCode), null);

      const regenerated = await call("/auth/collection-share/regenerate", mutate("/regenerate"));
      assert.equal(regenerated.status, 200);
      const nextCode = ((await regenerated.json()) as ShareBody).share?.publicCode ?? "";
      assert.notEqual(nextCode, firstCode);
      assert.equal(await loadSharedCollection(shares, collections, firstCode), null);
      const nextView = await loadSharedCollection(shares, collections, nextCode);
      assert.equal(nextView?.publicCode, nextCode);

      assert.equal(await loadSharedCollection(shares, collections, "not-a-real-code"), null);
      assert.equal(await loadSharedCollection(shares, collections, "zzzzzzzzzzzz"), null);
    });
  });

  it("does not let one site user read or revoke another user's share", async () => {
    await withServer(async ({ call, jar, auth }) => {
      const tokenA = "c".repeat(43);
      const tokenB = "d".repeat(43);
      plantUser(auth, "user-a", tokenA);
      plantUser(auth, "user-b", tokenB);
      signIn(jar, tokenA);
      assert.equal((await call("/auth/collection", putCollection(collectionWith("PC")))).status, 200);
      const created = (await (await call("/auth/collection-share", mutate("/"))).json()) as ShareBody;
      const codeA = created.share?.publicCode ?? "";

      signIn(jar, tokenB);
      const other = (await (await call("/auth/collection-share")).json()) as ShareBody;
      assert.equal(other.share, null);
      const revokeOther = await call("/auth/collection-share/revoke", mutate("/revoke"));
      assert.equal(revokeOther.status, 200);

      signIn(jar, tokenA);
      const stillA = (await (await call("/auth/collection-share")).json()) as ShareBody;
      assert.equal(stillA.share?.publicCode, codeA);
    });
  });

  it("deletes shares when the site user is deleted", async () => {
    await withServer(async ({ call, jar, auth, collections, shares }) => {
      const token = "e".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);
      assert.equal((await call("/auth/collection", putCollection(collectionWith("PC")))).status, 200);
      const created = (await (await call("/auth/collection-share", mutate("/"))).json()) as ShareBody;
      const code = created.share?.publicCode ?? "";
      assert.ok(await loadSharedCollection(shares, collections, code));

      const deleted = await call("/auth/delete", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": CSRF },
        body: JSON.stringify({ confirm: "delete-site-user" }),
      });
      assert.equal(deleted.status, 200);
      assert.equal(shares.rows.length, 0);
      assert.equal(await loadSharedCollection(shares, collections, code), null);
    });
  });
});
