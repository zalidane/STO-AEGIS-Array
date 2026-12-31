import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it } from "node:test";
import { createMemorySiteCollectionRepository } from "./collectionRepository.js";
import { createMemoryCollectionShareRepository } from "./collectionShareRepository.js";
import { CSRF_COOKIE, SESSION_COOKIE } from "./cookies.js";
import { createSiteAuthHandler } from "./http.js";
import { toSiteUserView } from "./identity.js";
import { hashSessionToken } from "./session.js";
import type { SessionRecord, SiteAuthRepository, StoredIdentity } from "./types.js";
import type { Logger } from "../logic/logger.js";

const silent: Logger = { info() {}, warn() {}, error() {} };
const now = new Date("2026-11-29T12:00:00.000Z");
const future = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000);
const BEFORE = "2026-11-01T00:00:00.000Z";
const CSRF = "csrf-token-value-0001";

type AuthStore = {
  repository: SiteAuthRepository;
  identities: StoredIdentity[];
  sessions: Map<string, { id: string; userId: string; expiresAt: Date }>;
};

function emptyCollection(): Record<string, unknown> {
  return { version: 5, characters: [], entries: [], accounts: [], loadouts: [] };
}

function collectionWith(name: string): Record<string, unknown> {
  return {
    version: 5,
    activeCharacterId: "c1",
    activeAccountId: "a1",
    accounts: [{ id: "a1", name, platform: "pc", createdAt: "2026-11-23T00:00:00.000Z" }],
    characters: [
      { id: "c1", name: "Ada", createdAt: "2026-11-23T00:00:00.000Z", accountId: "a1" },
    ],
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "item",
        catalogId: 5,
        collectedAt: "2026-11-23T00:00:00.000Z",
        bind: "character",
      },
    ],
    loadouts: [],
  };
}

function pendingShip(): Record<string, unknown> {
  return {
    version: 5,
    characters: [],
    entries: [{ id: "e1", characterId: "c1", kind: "ship", catalogId: 127, collectedAt: BEFORE }],
    accounts: [],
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
    async createUserWithIdentity(input) {
      const row: StoredIdentity = {
        id: "identity",
        userId: "user",
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
      };
      identities.push(row);
      return row;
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
    providerUserId: userId,
    displayName: userId,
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

function put(payload: Record<string, unknown>, expectedVersion: number, extra: Record<string, unknown> = {}) {
  return {
    method: "PUT",
    headers: { "content-type": "application/json", "x-csrf-token": CSRF },
    body: JSON.stringify({ payload, formatVersion: 2, expectedVersion, ...extra }),
  };
}

type PublicCollection = {
  payload: { accounts?: { name?: string }[]; entries?: { bind?: string; catalogKey?: { unmapped?: boolean } }[] };
  formatVersion: number;
  version: number;
  updatedAt: string;
};

describe("site collection HTTP", () => {
  it("requires a signed-in session and a matching CSRF token", async () => {
    await withServer(async ({ call, jar, auth, collections }) => {
      const anonymous = await call("/auth/collection");
      assert.equal(anonymous.status, 401);
      assert.deepEqual(await anonymous.json(), { error: "unauthenticated" });

      const token = "a".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);

      const missingCsrf = await call("/auth/collection", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ payload: emptyCollection(), formatVersion: 2, expectedVersion: 0 }),
      });
      assert.equal(missingCsrf.status, 403);
      assert.deepEqual(await missingCsrf.json(), { error: "csrf" });
      assert.equal(collections.rows.size, 0);

      jar.set(CSRF_COOKIE, CSRF);
      const wrongCsrf = await call("/auth/collection", {
        method: "PUT",
        headers: { "content-type": "application/json", "x-csrf-token": "not-the-cookie-token" },
        body: JSON.stringify({ payload: emptyCollection(), formatVersion: 2, expectedVersion: 0 }),
      });
      assert.equal(wrongCsrf.status, 403);
      assert.equal(collections.rows.size, 0);

      jar.delete(SESSION_COOKIE);
      const noSession = await call("/auth/collection", put(emptyCollection(), 0));
      assert.equal(noSession.status, 401);
      assert.equal(collections.rows.size, 0);

      const getOnly = await call("/auth/collection", { method: "POST" });
      assert.equal(getOnly.status, 405);
    });
  });

  it("saves with a version check and does not expose another site user's collection", async () => {
    await withServer(async ({ call, jar, auth, collections }) => {
      const tokenA = "a".repeat(43);
      const tokenB = "b".repeat(43);
      plantUser(auth, "user-a", tokenA);
      plantUser(auth, "user-b", tokenB);
      signIn(jar, tokenA);

      const created = await call("/auth/collection", put(collectionWith("PC"), 0, { userId: "user-b" }));
      assert.equal(created.status, 200);
      const createdBody = (await created.json()) as { collection: PublicCollection };
      assert.equal(createdBody.collection.version, 1);
      assert.equal(createdBody.collection.formatVersion, 2);
      assert.equal(createdBody.collection.updatedAt, now.toISOString());
      assert.equal(createdBody.collection.payload.accounts?.[0]?.name, "PC");
      assert.equal(createdBody.collection.payload.entries?.[0]?.bind, "character");
      assert.equal(JSON.stringify(createdBody).includes("user-b"), false);
      assert.equal(collections.rows.get("user-a")?.version, 1);
      assert.equal(collections.rows.has("user-b"), false);

      const renamed = collectionWith("Steam");
      const updated = await call("/auth/collection", put(renamed, 1));
      assert.equal(updated.status, 200);
      assert.equal(((await updated.json()) as { collection: PublicCollection }).collection.version, 2);

      const stale = await call("/auth/collection", put(collectionWith("Lost"), 1));
      assert.equal(stale.status, 409);
      const staleBody = (await stale.json()) as { error: string; collection: PublicCollection };
      assert.equal(staleBody.error, "conflict");
      assert.equal(staleBody.collection.version, 2);
      assert.equal(staleBody.collection.payload.accounts?.[0]?.name, "Steam");
      assert.equal(collections.rows.get("user-a")?.version, 2);

      signIn(jar, tokenB);
      const other = await call("/auth/collection?userId=user-a");
      assert.equal(other.status, 200);
      assert.deepEqual(await other.json(), { collection: null });

      const otherWrite = await call("/auth/collection", put(collectionWith("Other"), 2, { userId: "user-a" }));
      assert.equal(otherWrite.status, 409);
      assert.deepEqual(await otherWrite.json(), { error: "conflict", collection: null });
      assert.equal(
        (collections.rows.get("user-a")?.payload as { accounts: { name: string }[] }).accounts[0]?.name,
        "Steam",
      );

      const own = await call("/auth/collection", put(collectionWith("Bee"), 0));
      assert.equal(own.status, 200);
      assert.equal(collections.rows.get("user-b")?.version, 1);
      assert.equal(
        (collections.rows.get("user-a")?.payload as { accounts: { name: string }[] }).accounts[0]?.name,
        "Steam",
      );

      signIn(jar, tokenA);
      const stillA = (await (await call("/auth/collection")).json()) as { collection: PublicCollection };
      assert.equal(stillA.collection.version, 2);
      assert.equal(stillA.collection.payload.accounts?.[0]?.name, "Steam");
    });
  });

  it("refuses a remap-pending collection without writing", async () => {
    await withServer(async ({ call, jar, auth, collections }) => {
      const token = "c".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);
      const rejected = await call("/auth/collection", put(pendingShip(), 0));
      assert.equal(rejected.status, 422);
      assert.deepEqual(await rejected.json(), { error: "remap_pending" });
      assert.equal(collections.rows.size, 0);

      const existing = collectionWith("PC");
      assert.equal((await call("/auth/collection", put(existing, 0))).status, 200);
      const overwrite = await call("/auth/collection", put(pendingShip(), 1));
      assert.equal(overwrite.status, 422);
      assert.equal(collections.rows.get("user-a")?.version, 1);
      assert.equal(
        (collections.rows.get("user-a")?.payload as { accounts: { name: string }[] }).accounts[0]?.name,
        "PC",
      );
    });
  });

  it("keeps an unmapped catalog key instead of turning it into a new catalog row", async () => {
    await withServer(async ({ call, jar, auth }) => {
      const token = "d".repeat(43);
      plantUser(auth, "user-a", token);
      signIn(jar, token);
      const payload = {
        version: 5,
        characters: [],
        entries: [
          {
            id: "e1",
            characterId: "c1",
            kind: "ship",
            catalogId: 200,
            collectedAt: BEFORE,
            catalogKey: { name: "", unmapped: true },
          },
        ],
        accounts: [],
        loadouts: [],
      };
      const saved = await call("/auth/collection", put(payload, 0));
      assert.equal(saved.status, 200);
      const body = (await saved.json()) as { collection: PublicCollection };
      assert.equal(body.collection.payload.entries?.[0]?.catalogKey?.unmapped, true);
      assert.equal((body.collection.payload.entries?.[0] as { catalogId?: number }).catalogId, 200);
    });
  });

  it("deletes only the signed-in site user, identities, sessions, and collection", async () => {
    await withServer(async ({ call, jar, auth, collections, shares }) => {
      const tokenA = "e".repeat(43);
      const tokenB = "f".repeat(43);
      plantUser(auth, "user-a", tokenA);
      plantUser(auth, "user-b", tokenB);
      signIn(jar, tokenA);
      assert.equal((await call("/auth/collection", put(collectionWith("PC"), 0))).status, 200);
      signIn(jar, tokenB);
      assert.equal((await call("/auth/collection", put(collectionWith("Bee"), 0))).status, 200);

      signIn(jar, tokenA);
      const blocked = await call("/auth/delete", { method: "POST" });
      assert.equal(blocked.status, 403);
      assert.equal(collections.rows.has("user-a"), true);

      const unconfirmed = await call("/auth/delete", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": CSRF },
        body: JSON.stringify({ confirm: "no" }),
      });
      assert.equal(unconfirmed.status, 400);
      assert.equal(auth.sessions.size, 2);

      const deleted = await call("/auth/delete", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": CSRF },
        body: JSON.stringify({ confirm: "delete-site-user" }),
      });
      assert.equal(deleted.status, 200);
      assert.equal(jar.has(SESSION_COOKIE), false);
      assert.equal(collections.rows.has("user-a"), false);
      assert.equal(collections.rows.has("user-b"), true);
      assert.equal(shares.rows.some((row) => row.userId === "user-a"), false);
      assert.equal([...auth.sessions.values()].some((row) => row.userId === "user-a"), false);
      assert.equal(auth.identities.some((row) => row.userId === "user-a"), false);

      jar.set(SESSION_COOKIE, tokenA);
      jar.set(CSRF_COOKIE, CSRF);
      const gone = await call("/auth/collection");
      assert.equal(gone.status, 401);

      signIn(jar, tokenB);
      const stillB = (await (await call("/auth/collection")).json()) as { collection: PublicCollection };
      assert.equal(stillB.collection.payload.accounts?.[0]?.name, "Bee");
    });
  });
});
