import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { describe, it } from "node:test";
import { CSRF_COOKIE, OAUTH_COOKIE, SESSION_COOKIE } from "./cookies.js";
import { createMemorySiteCollectionRepository } from "./collectionRepository.js";
import { createMemoryCollectionShareRepository } from "./collectionShareRepository.js";
import { createSiteAuthHandler, isSiteAuthPath } from "./http.js";
import { IdentityConflictError, toSiteUserView } from "./identity.js";
import { hashSessionToken } from "./session.js";
import type {
  NewIdentity,
  SessionRecord,
  SiteAuthProvider,
  SiteAuthRepository,
  SiteOAuth2Provider,
  StoredIdentity,
} from "./types.js";
import type { Logger } from "../logic/logger.js";

const silent: Logger = { info() {}, warn() {}, error() {} };
const now = new Date("2026-11-29T12:00:00.000Z");

function memoryRepository() {
  const identities: StoredIdentity[] = [];
  const sessions = new Map<string, { id: string; userId: string; expiresAt: Date }>();
  let seq = 0;
  const repository: SiteAuthRepository = {
    async findIdentity(provider, providerUserId) {
      return (
        identities.find((row) => row.provider === provider && row.providerUserId === providerUserId) ??
        null
      );
    },
    async listIdentities(userId) {
      return identities.filter((row) => row.userId === userId);
    },
    async createUserWithIdentity(input: NewIdentity) {
      seq += 1;
      const row: StoredIdentity = {
        id: `identity-${seq}`,
        userId: `user-${seq}`,
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
      };
      identities.push(row);
      return row;
    },
    async createIdentityForUser(userId, input) {
      if (
        identities.some((row) => row.provider === input.provider && row.providerUserId === input.providerUserId)
      ) {
        throw new IdentityConflictError();
      }
      if (identities.some((row) => row.userId === userId && row.provider === input.provider)) {
        throw new IdentityConflictError();
      }
      seq += 1;
      const row: StoredIdentity = {
        id: `identity-${seq}`,
        userId,
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
      };
      identities.push(row);
      return row;
    },
    async updateIdentityDisplayName(id, displayName) {
      const row = identities.find((item) => item.id === id);
      if (row) row.displayName = displayName;
    },
    async deleteIdentityPreservingLast({ userId, identityId }) {
      const mine = identities.filter((row) => row.userId === userId);
      if (!mine.some((row) => row.id === identityId)) return "missing" as const;
      if (mine.length < 2) return "last_identity" as const;
      const index = identities.findIndex((row) => row.id === identityId);
      if (index >= 0) identities.splice(index, 1);
      return "deleted" as const;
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

function fakeOAuth(id: string, label: string): SiteOAuth2Provider {
  const codeVerifier = `${id}-verifier-`.padEnd(43, "x");
  return {
    id,
    label,
    protocol: "oauth2",
    async start(redirectUri) {
      return {
        authorizationUrl: `https://provider.example/${id}/authorize?redirect_uri=${encodeURIComponent(redirectUri)}`,
        state: `${id}-state-0123456789abcdef`,
        codeVerifier,
      };
    },
    async complete(input) {
      assert.equal(input.codeVerifier, codeVerifier);
      if (input.code === "bad") throw new Error("invalid_grant");
      return {
        providerUserId: input.code === "second" ? `${id}-user-2` : `${id}-user-1`,
        displayName: input.code === "rename" ? "Renamed" : `${label} User`,
      };
    },
  };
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
    assert.match(line, /HttpOnly/);
    assert.match(line, /SameSite=Lax/);
    assert.doesNotMatch(line, /Domain/i);
  }
}

async function withServer(
  providers: readonly SiteAuthProvider[],
  repository: SiteAuthRepository,
  secureCookies: boolean,
  run: (
    call: (path: string, init?: RequestInit) => Promise<Response>,
    jar: Map<string, string>,
    collections: ReturnType<typeof createMemorySiteCollectionRepository>,
  ) => Promise<void>,
) {
  const jar = new Map<string, string>();
  const collections = createMemorySiteCollectionRepository();
  const handler = createSiteAuthHandler({
    config: {
      baseUrl: secureCookies ? "https://aegisarray.com" : "http://localhost:5173",
      secureCookies,
      providers,
    },
    repository,
    collections,
    shares: createMemoryCollectionShareRepository(),
    now: () => now,
    logger: silent,
  });
  const server = createServer((req, res) => {
    void handler(req, res).then((handled) => {
      if (!handled && !res.headersSent) {
        res.statusCode = 404;
        res.end("not-auth");
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const call = async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    if (jar.size > 0) {
      headers.set("cookie", [...jar].map(([key, value]) => `${key}=${encodeURIComponent(value)}`).join("; "));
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
    await run(call, jar, collections);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe("site auth HTTP", () => {
  it("leaves catalog requests and a signed-out visitor alone", async () => {
    const { repository, sessions } = memoryRepository();
  const handler = createSiteAuthHandler({
    config: { baseUrl: null, secureCookies: false, providers: [] },
    repository,
    collections: createMemorySiteCollectionRepository(),
    shares: createMemoryCollectionShareRepository(),
    now: () => now,
    logger: silent,
  });
    assert.equal(isSiteAuthPath("/graphql"), false);
    const req = { method: "POST", url: "/graphql", headers: {} } as IncomingMessage;
    let wrote = false;
    const res = {
      writeHead() {
        wrote = true;
        return res;
      },
      end() {
        wrote = true;
      },
    } as unknown as ServerResponse;
    assert.equal(await handler(req, res), false);
    assert.equal(wrote, false);

    await withServer([], repository, false, async (call) => {
      const me = await call("/auth/me");
      assert.equal(me.status, 200);
      assert.deepEqual(await me.json(), { siteUser: null, csrfToken: null });
      assert.equal(me.headers.getSetCookie().length, 0);
      const providers = await call("/auth/providers");
      assert.deepEqual(await providers.json(), { providers: [], csrfToken: null });
      assert.equal(sessions.size, 0);
    });
  });

  it("requires CSRF, verifies state, and deletes the session on sign-out", async () => {
    const { repository, identities, sessions } = memoryRepository();
    const providers = [fakeOAuth("discord", "Discord"), fakeOAuth("google", "Google")];
    await withServer(providers, repository, true, async (call, jar) => {
      const listed = await call("/auth/providers");
      const listedBody = (await listed.json()) as {
        providers: { id: string }[];
        csrfToken: string;
      };
      assert.deepEqual(
        listedBody.providers.map((provider) => provider.id),
        ["discord", "google"],
      );
      const csrf = listed.headers.getSetCookie().find((line) => line.startsWith(`${CSRF_COOKIE}=`));
      assert.ok(csrf);
      assert.match(csrf, /Secure/);

      const missing = await call("/auth/signin/discord", { method: "POST" });
      assert.equal(missing.status, 403);
      assert.equal(sessions.size, 0);

      const mismatched = await call("/auth/signin/discord", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": "not-the-token" },
        body: "{}",
      });
      assert.equal(mismatched.status, 403);

      const started = await call("/auth/signin/discord", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": listedBody.csrfToken },
        body: JSON.stringify({ returnTo: "https://evil.example/phish" }),
      });
      assert.equal(started.status, 200);
      const startedBody = (await started.json()) as { authorizationUrl: string };
      assert.match(startedBody.authorizationUrl, /redirect_uri=https%3A%2F%2Faegisarray.com%2Fauth%2Fcallback%2Fdiscord/);
      const oauth = JSON.parse(jar.get(OAUTH_COOKIE) ?? "{}") as {
        returnTo: string;
        state: string;
        intent: string;
        sessionId: string | null;
      };
      assert.equal(oauth.returnTo, "/");
      assert.equal(oauth.intent, "signin");
      assert.equal(oauth.sessionId, null);

      const wrongState = await call(
        `/auth/callback/discord?code=ok&state=${encodeURIComponent("wrong-state-value-0001")}`,
      );
      assert.equal(wrongState.status, 302);
      assert.equal(wrongState.headers.get("location"), "/?signin=failed");
      assert.equal(sessions.size, 0);
      assert.equal(jar.has(OAUTH_COOKIE), false);

      const again = await call("/auth/signin/discord", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": listedBody.csrfToken },
        body: JSON.stringify({ returnTo: "/ships?tab=1" }),
      });
      assert.equal(again.status, 200);
      const tx = JSON.parse(jar.get(OAUTH_COOKIE) ?? "{}") as { state: string };
      const callback = await call(
        `/auth/callback/discord?code=ok&state=${encodeURIComponent(tx.state)}`,
      );
      assert.equal(callback.status, 302);
      assert.equal(callback.headers.get("location"), "/ships?tab=1");
      assert.match(
        callback.headers.getSetCookie().find((line) => line.startsWith(`${SESSION_COOKIE}=`)) ?? "",
        /Secure/,
      );
      assert.equal(sessions.size, 1);
      assert.equal(jar.has(OAUTH_COOKIE), false);

      const me = await call("/auth/me");
      const meBody = (await me.json()) as {
        siteUser: { displayName: string; providers: { provider: string }[] } | null;
      };
      assert.equal(meBody.siteUser?.displayName, "Discord User");
      assert.deepEqual(meBody.siteUser?.providers, [
        { provider: "discord", displayName: "Discord User" },
      ]);
      assert.equal(JSON.stringify(meBody).includes("discord-user-1"), false);
      assert.equal(JSON.stringify(meBody).includes("email"), false);

      const googleStart = await call("/auth/signin/google", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": listedBody.csrfToken },
        body: "{}",
      });
      assert.equal(googleStart.status, 200);
      const googleTx = JSON.parse(jar.get(OAUTH_COOKIE) ?? "{}") as { state: string };
      const googleCallback = await call(
        `/auth/callback/google?code=ok&state=${encodeURIComponent(googleTx.state)}`,
      );
      assert.equal(googleCallback.status, 302);
      assert.equal(identities.length, 2);
      assert.notEqual(identities[0]?.userId, identities[1]?.userId);

      const renamedStart = await call("/auth/signin/discord", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": listedBody.csrfToken },
        body: "{}",
      });
      assert.equal(renamedStart.status, 200);
      const renamedTx = JSON.parse(jar.get(OAUTH_COOKIE) ?? "{}") as { state: string };
      await call(`/auth/callback/discord?code=rename&state=${encodeURIComponent(renamedTx.state)}`);
      assert.equal(identities.filter((row) => row.provider === "discord").length, 1);
      assert.equal(identities.find((row) => row.provider === "discord")?.displayName, "Renamed");
      assert.equal(identities.find((row) => row.provider === "discord")?.userId, identities[0]?.userId);

      const blocked = await call("/auth/signout", { method: "POST" });
      assert.equal(blocked.status, 403);
      assert.equal(sessions.size, 3);

      const signedOut = await call("/auth/signout", {
        method: "POST",
        headers: { "x-csrf-token": listedBody.csrfToken },
      });
      assert.equal(signedOut.status, 200);
      assert.equal(sessions.size, 2);
      const after = (await (await call("/auth/me")).json()) as { siteUser: unknown };
      assert.equal(after.siteUser, null);
    });
  });

  it("rejects an unimplemented OpenID 2.0 provider and a failed code exchange", async () => {
    const { repository, sessions } = memoryRepository();
    const steam: SiteAuthProvider = { id: "steam", label: "Steam", protocol: "openid2" };
    await withServer([steam, fakeOAuth("discord", "Discord")], repository, false, async (call) => {
      const listed = (await (await call("/auth/providers")).json()) as { csrfToken: string };
      const steamStart = await call("/auth/signin/steam", {
        method: "POST",
        headers: { "x-csrf-token": listed.csrfToken },
        body: "{}",
      });
      assert.equal(steamStart.status, 501);
      assert.deepEqual(await steamStart.json(), { error: "protocol_not_enabled" });

      const started = await call("/auth/signin/discord", {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": listed.csrfToken },
        body: "{}",
      });
      assert.equal(started.status, 200);
      const tx = JSON.parse(
        decodeURIComponent(
          (started.headers.getSetCookie().find((line) => line.startsWith(`${OAUTH_COOKIE}=`)) ?? "").split(";")[0]?.split("=")[1] ??
            "",
        ),
      ) as { state: string };
      const failed = await call(`/auth/callback/discord?code=bad&state=${encodeURIComponent(tx.state)}`);
      assert.equal(failed.status, 302);
      assert.equal(failed.headers.get("location"), "/?signin=failed");
      assert.equal(sessions.size, 0);

      const getStart = await call("/auth/signin/discord");
      assert.equal(getStart.status, 405);
    });
  });

  it("drops an expired session and slides a stale one", async () => {
    const { repository, sessions, identities } = memoryRepository();
    const token = "a".repeat(43);
    identities.push({
      id: "identity-1",
      userId: "user-1",
      provider: "discord",
      providerUserId: "111",
      displayName: "Zed",
    });
    const hash = hashSessionToken(token);
    sessions.set(hash, {
      id: hash,
      userId: "user-1",
      expiresAt: new Date(now.getTime() - 1000),
    });

    await withServer([fakeOAuth("discord", "Discord")], repository, false, async (call, jar) => {
      jar.set(SESSION_COOKIE, token);
      const expired = await call("/auth/me");
      assert.equal(((await expired.json()) as { siteUser: unknown }).siteUser, null);
      assert.equal(sessions.has(hash), false);

      const freshToken = "b".repeat(43);
      const freshHash = hashSessionToken(freshToken);
      sessions.set(freshHash, {
        id: freshHash,
        userId: "user-1",
        expiresAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      });
      jar.set(SESSION_COOKIE, freshToken);
      const slid = await call("/auth/me");
      const body = (await slid.json()) as { siteUser: { displayName: string } };
      assert.equal(body.siteUser.displayName, "Zed");
      assert.equal(
        sessions.get(freshHash)?.expiresAt.getTime(),
        now.getTime() + 30 * 24 * 60 * 60 * 1000,
      );
    });
  });
});

describe("linking a provider onto the current site user", () => {
  const providers = [fakeOAuth("discord", "Discord"), fakeOAuth("google", "Google")];

  async function csrfToken(call: (path: string, init?: RequestInit) => Promise<Response>) {
    const listed = (await (await call("/auth/providers")).json()) as { csrfToken: string };
    return listed.csrfToken;
  }

  async function startOAuth(
    call: (path: string, init?: RequestInit) => Promise<Response>,
    provider: string,
    path: string,
    csrf: string,
    returnTo = "/",
  ) {
    return call(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf },
      body: JSON.stringify({ returnTo }),
    });
  }

  function transaction(jar: Map<string, string>) {
    return JSON.parse(jar.get(OAUTH_COOKIE) ?? "null") as {
      state: string;
      intent: string;
      sessionId: string | null;
    };
  }

  async function finishOAuth(
    call: (path: string, init?: RequestInit) => Promise<Response>,
    provider: string,
    state: string,
    code = "ok",
  ) {
    return call(`/auth/callback/${provider}?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`);
  }

  function seedCollection(
    collections: ReturnType<typeof createMemorySiteCollectionRepository>,
    userId: string,
    marker: string,
  ) {
    const row = {
      userId,
      payload: { marker },
      formatVersion: 2,
      version: 4,
      updatedAt: new Date(now),
    };
    collections.rows.set(userId, row);
    return structuredClone(row);
  }

  it("links the other provider, leaves the collection, and keeps the same session", async () => {
    const { repository, identities, sessions } = memoryRepository();
    await withServer(providers, repository, true, async (call, jar, collections) => {
      const csrf = await csrfToken(call);
      assert.equal((await startOAuth(call, "google", "/auth/link/google", csrf)).status, 401);
      assert.equal(jar.has(OAUTH_COOKIE), false);
      assert.equal((await startOAuth(call, "discord", "/auth/link/discord", "not-the-token")).status, 403);

      const started = await startOAuth(call, "discord", "/auth/signin/discord", csrf, "/ships");
      assert.equal(started.status, 200);
      const signedIn = await finishOAuth(call, "discord", transaction(jar).state);
      assert.equal(signedIn.status, 302);
      const sessionToken = jar.get(SESSION_COOKIE);
      assert.ok(sessionToken);
      const userId = identities[0]?.userId;
      assert.ok(userId);
      const collection = seedCollection(collections, userId, "discord-collection");

      const link = await startOAuth(call, "google", "/auth/link/google", csrf, "/ships?tab=1");
      assert.equal(link.status, 200);
      const linkBody = (await link.json()) as { authorizationUrl: string };
      assert.match(linkBody.authorizationUrl, /callback%2Fgoogle/);
      const tx = transaction(jar);
      assert.equal(tx.intent, "link");
      assert.equal(tx.sessionId, hashSessionToken(sessionToken));

      const linked = await finishOAuth(call, "google", tx.state);
      assert.equal(linked.status, 302);
      assert.equal(linked.headers.get("location"), "/ships?tab=1&signin=linked");
      assert.equal(jar.get(SESSION_COOKIE), sessionToken);
      assert.equal(jar.has(OAUTH_COOKIE), false);
      assert.equal(sessions.size, 1);
      assert.equal(identities.length, 2);
      assert.equal(identities.every((row) => row.userId === userId), true);
      assert.deepEqual(collections.rows.get(userId), collection);

      const me = (await (await call("/auth/me")).json()) as {
        siteUser: { providers: { provider: string }[] };
      };
      assert.deepEqual(
        me.siteUser.providers.map((provider) => provider.provider),
        ["discord", "google"],
      );
    });
  });

  it("does nothing when that identity is already linked to this site user", async () => {
    const { repository, identities } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar, collections) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      await startOAuth(call, "google", "/auth/link/google", csrf);
      await finishOAuth(call, "google", transaction(jar).state);
      const userId = identities[0]?.userId ?? "";
      const collection = seedCollection(collections, userId, "same-collection");
      const before = identities.map((row) => ({ ...row }));

      await startOAuth(call, "google", "/auth/link/google", csrf);
      const again = await finishOAuth(call, "google", transaction(jar).state, "rename");
      assert.equal(again.headers.get("location"), "/?signin=linked");
      assert.equal(identities.length, 2);
      assert.deepEqual(
        identities.map((row) => ({ ...row })),
        before,
      );
      assert.equal(identities.find((row) => row.provider === "google")?.displayName, "Google User");
      assert.deepEqual(collections.rows.get(userId), collection);
    });
  });

  it("refuses an identity owned by a different site user and changes neither collection", async () => {
    const { repository, identities, sessions } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar, collections) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "google", "/auth/signin/google", csrf);
      await finishOAuth(call, "google", transaction(jar).state);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      const googleUser = identities.find((row) => row.provider === "google")?.userId ?? "";
      const discordUser = identities.find((row) => row.provider === "discord")?.userId ?? "";
      const googleCollection = seedCollection(collections, googleUser, "google-collection");
      const discordCollection = seedCollection(collections, discordUser, "discord-collection");
      const before = identities.map((row) => ({ ...row }));
      const sessionToken = jar.get(SESSION_COOKIE);

      await startOAuth(call, "google", "/auth/link/google", csrf, "/collection");
      const refused = await finishOAuth(call, "google", transaction(jar).state);
      assert.equal(refused.headers.get("location"), "/collection?signin=link-owned");
      assert.equal(jar.get(SESSION_COOKIE), sessionToken);
      assert.equal(sessions.size, 2);
      assert.deepEqual(
        identities.map((row) => ({ ...row })),
        before,
      );
      assert.deepEqual(collections.rows.get(googleUser), googleCollection);
      assert.deepEqual(collections.rows.get(discordUser), discordCollection);
      const me = (await (await call("/auth/me")).json()) as {
        siteUser: { providers: { provider: string }[] };
      };
      assert.deepEqual(
        me.siteUser.providers.map((provider) => provider.provider),
        ["discord"],
      );
    });
  });

  it("does not attach a different identity for a provider this site user already has", async () => {
    const { repository, identities } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      await startOAuth(call, "google", "/auth/link/google", csrf);
      await finishOAuth(call, "google", transaction(jar).state);
      const before = identities.map((row) => ({ ...row }));

      await startOAuth(call, "google", "/auth/link/google", csrf);
      const refused = await finishOAuth(call, "google", transaction(jar).state, "second");
      assert.equal(refused.headers.get("location"), "/?signin=link-present");
      assert.deepEqual(
        identities.map((row) => ({ ...row })),
        before,
      );
      assert.equal(identities.filter((row) => row.provider === "google").length, 1);
      assert.equal(identities.find((row) => row.provider === "google")?.providerUserId, "google-user-1");
    });
  });

  it("does not attach a link when the session that started it is no longer present", async () => {
    const { repository, identities, sessions } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      const sessionToken = jar.get(SESSION_COOKIE) ?? "";
      await startOAuth(call, "google", "/auth/link/google", csrf);
      const state = transaction(jar).state;

      jar.delete(SESSION_COOKIE);
      const signedOut = await finishOAuth(call, "google", state);
      assert.equal(signedOut.headers.get("location"), "/?signin=link-failed");
      assert.equal(identities.length, 1);
      assert.equal(sessions.size, 1);

      jar.set(SESSION_COOKIE, sessionToken);
      const otherToken = "c".repeat(43);
      const otherHash = hashSessionToken(otherToken);
      sessions.set(otherHash, {
        id: otherHash,
        userId: "user-other",
        expiresAt: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000),
      });
      await startOAuth(call, "google", "/auth/link/google", csrf);
      const rebound = transaction(jar);
      assert.equal(rebound.sessionId, hashSessionToken(sessionToken));
      jar.set(SESSION_COOKIE, otherToken);
      const mismatched = await finishOAuth(call, "google", rebound.state);
      assert.equal(mismatched.headers.get("location"), "/?signin=link-failed");
      assert.equal(identities.length, 1);
      assert.equal(identities[0]?.userId === "user-other", false);
      assert.equal(jar.get(SESSION_COOKIE), otherToken);
    });
  });

  it("still creates a separate site user for a signed-out callback that is not a link", async () => {
    const { repository, identities } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      jar.set(
        OAUTH_COOKIE,
        JSON.stringify({
          v: 1,
          provider: "google",
          state: "google-state-0123456789abcdef",
          codeVerifier: "google-verifier-".padEnd(43, "x"),
          returnTo: "/",
        }),
      );
      const callback = await finishOAuth(call, "google", "google-state-0123456789abcdef");
      assert.equal(callback.status, 302);
      assert.equal(callback.headers.get("location"), "/");
      assert.equal(identities.length, 2);
      assert.notEqual(identities[0]?.userId, identities[1]?.userId);
    });
  });

  it("unlinks one provider and refuses to unlink the last identity", async () => {
    const { repository, identities, sessions } = memoryRepository();
    await withServer(providers, repository, false, async (call, jar, collections) => {
      const csrf = await csrfToken(call);
      await startOAuth(call, "discord", "/auth/signin/discord", csrf);
      await finishOAuth(call, "discord", transaction(jar).state);
      await startOAuth(call, "google", "/auth/link/google", csrf);
      await finishOAuth(call, "google", transaction(jar).state);
      const userId = identities[0]?.userId ?? "";
      const collection = seedCollection(collections, userId, "kept");
      const sessionToken = jar.get(SESSION_COOKIE);
      assert.equal(sessions.size, 1);

      const blocked = await call("/auth/unlink/google", { method: "POST" });
      assert.equal(blocked.status, 403);
      assert.equal(identities.length, 2);

      const unlinked = await call("/auth/unlink/discord", {
        method: "POST",
        headers: { "x-csrf-token": csrf },
      });
      assert.equal(unlinked.status, 200);
      const body = (await unlinked.json()) as { siteUser: { displayName: string; providers: { provider: string }[] } };
      assert.deepEqual(
        body.siteUser.providers.map((provider) => provider.provider),
        ["google"],
      );
      assert.equal(body.siteUser.displayName, "Google User");
      assert.equal(jar.get(SESSION_COOKIE), sessionToken);
      assert.equal(sessions.size, 1);
      assert.deepEqual(collections.rows.get(userId), collection);
      assert.equal(JSON.stringify(body).includes("google-user-1"), false);

      const last = await call("/auth/unlink/google", {
        method: "POST",
        headers: { "x-csrf-token": csrf },
      });
      assert.equal(last.status, 409);
      assert.deepEqual(await last.json(), { error: "last_identity" });
      assert.equal(identities.length, 1);
      assert.equal(identities[0]?.provider, "google");
      assert.deepEqual(collections.rows.get(userId), collection);
      const me = (await (await call("/auth/me")).json()) as { siteUser: { providers: { provider: string }[] } };
      assert.deepEqual(
        me.siteUser.providers.map((provider) => provider.provider),
        ["google"],
      );

      const missing = await call("/auth/unlink/discord", {
        method: "POST",
        headers: { "x-csrf-token": csrf },
      });
      assert.equal(missing.status, 404);
      assert.deepEqual(await missing.json(), { error: "not_linked" });
    });
  });
});
