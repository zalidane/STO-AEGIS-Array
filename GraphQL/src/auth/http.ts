import type { IncomingMessage, ServerResponse } from "node:http";
import { callbackUrl, type SiteAuthConfig } from "./config.js";
import {
  CSRF_COOKIE,
  OAUTH_COOKIE,
  SESSION_COOKIE,
  clearOauthCookie,
  clearSessionCookie,
  csrfCookie,
  headerValue,
  oauthCookie,
  readCookies,
  sessionCookie,
  tokensMatch,
} from "./cookies.js";
import type { SiteCollectionRepository } from "./collectionRepository.js";
import {
  publicActiveShare,
  type CollectionShareRepository,
} from "./collectionShareRepository.js";
import {
  isDeleteConfirmation,
  MAX_COLLECTION_BYTES,
  parseCollectionSaveBody,
  type VersionedCollection,
} from "./collectionPolicy.js";
import { generateCsrfToken, isCsrfToken } from "./csrf.js";
import { linkSiteIdentity, unlinkSiteIdentity, upsertSiteIdentity } from "./identity.js";
import {
  decodeOAuthTransaction,
  encodeOAuthTransaction,
  type OAuthIntent,
  type OAuthTransaction,
} from "./oauthTransaction.js";
import {
  failureRedirect,
  safeAuthorizationUrl,
  safeReturnPath,
  signInResultRedirect,
  successRedirect,
  type SignInResult,
} from "./returnTo.js";
import {
  generateSessionToken,
  hashSessionToken,
  isSessionToken,
  refreshedSessionExpiry,
  sessionExpiry,
} from "./session.js";
import type { SessionRecord, SiteAuthProvider, SiteAuthRepository, SiteOAuth2Provider } from "./types.js";
import { formatErrorFields, type Logger, logger as defaultLogger } from "../logic/logger.js";

const PROVIDER_ID = /^[a-z][a-z0-9]{0,31}$/;

type JsonBody = Record<string, unknown>;

export function isSiteAuthPath(pathname: string): boolean {
  return pathname === "/auth" || pathname.startsWith("/auth/");
}

export function createSiteAuthHandler(options: {
  config: SiteAuthConfig;
  repository: SiteAuthRepository;
  collections: SiteCollectionRepository;
  shares: CollectionShareRepository;
  now?: () => Date;
  logger?: Logger;
}): (req: IncomingMessage, res: ServerResponse) => Promise<boolean> {
  const now = options.now ?? (() => new Date());
  const log = options.logger ?? defaultLogger;
  const policy = { secure: options.config.secureCookies };

  return async (req, res) => {
    const url = requestUrl(req);
    const path = normalizePath(url.pathname);
    if (!isSiteAuthPath(path)) return false;

    try {
      await dispatch({
        req,
        res,
        url,
        path,
        method: (req.method ?? "GET").toUpperCase(),
        config: options.config,
        repository: options.repository,
        collections: options.collections,
        shares: options.shares,
        now,
        log,
        policy,
      });
    } catch (err) {
      log.error(formatErrorFields(err, { msg: "site_auth_error", path }));
      if (!res.headersSent) sendJson(res, 500, { error: "auth_failed" }, []);
    }
    return true;
  };
}

type Dispatch = {
  req: IncomingMessage;
  res: ServerResponse;
  url: URL;
  path: string;
  method: string;
  config: SiteAuthConfig;
  repository: SiteAuthRepository;
  collections: SiteCollectionRepository;
  shares: CollectionShareRepository;
  now: () => Date;
  log: Logger;
  policy: { secure: boolean };
};

async function dispatch(ctx: Dispatch): Promise<void> {
  const { path, method, res } = ctx;
  if (path === "/auth/providers") {
    if (method !== "GET") return methodNotAllowed(res, "GET");
    return sendProviders(ctx);
  }
  if (path === "/auth/me") {
    if (method !== "GET") return methodNotAllowed(res, "GET");
    return sendMe(ctx);
  }
  if (path === "/auth/signout") {
    if (method !== "POST") return methodNotAllowed(res, "POST");
    return signOut(ctx);
  }

  const signIn = /^\/auth\/signin\/([a-z][a-z0-9]{0,31})$/.exec(path);
  if (signIn) {
    if (method !== "POST") return methodNotAllowed(res, "POST");
    return beginOAuth(ctx, signIn[1] ?? "", "signin");
  }

  const link = /^\/auth\/link\/([a-z][a-z0-9]{0,31})$/.exec(path);
  if (link) {
    if (method !== "POST") return methodNotAllowed(res, "POST");
    return beginOAuth(ctx, link[1] ?? "", "link");
  }

  const unlink = /^\/auth\/unlink\/([a-z][a-z0-9]{0,31})$/.exec(path);
  if (unlink) {
    if (method !== "POST") return methodNotAllowed(res, "POST");
    return unlinkProvider(ctx, unlink[1] ?? "");
  }

  const callback = /^\/auth\/callback\/([a-z][a-z0-9]{0,31})$/.exec(path);
  if (callback) {
    if (method !== "GET") return methodNotAllowed(res, "GET");
    return finishSignIn(ctx, callback[1] ?? "");
  }

  if (path === "/auth/collection") return collectionRoute(ctx);
  if (path === "/auth/collection-share") return collectionShareRoute(ctx);
  if (path === "/auth/collection-share/revoke") return revokeCollectionShare(ctx);
  if (path === "/auth/collection-share/regenerate") return regenerateCollectionShare(ctx);
  if (path === "/auth/delete") return deleteSiteUser(ctx);

  sendJson(res, 404, { error: "not_found" }, []);
}

function sendProviders(ctx: Dispatch): void {
  const outgoing: string[] = [];
  const csrfToken =
    ctx.config.providers.length > 0
      ? ensureCsrf(readCookies(headerValue(ctx.req.headers.cookie)), outgoing, ctx.now(), ctx.policy)
      : null;
  sendJson(
    ctx.res,
    200,
    {
      providers: ctx.config.providers.map((provider) => ({
        id: provider.id,
        label: provider.label,
      })),
      csrfToken,
    },
    outgoing,
  );
}

async function sendMe(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  const resolved = await resolveSession(ctx, cookies);
  const outgoing: string[] = [];
  if (resolved.clear) outgoing.push(clearSessionCookie(ctx.policy));
  if (resolved.session?.setCookie) {
    outgoing.push(
      sessionCookie(resolved.session.token, resolved.session.record.expiresAt, ctx.now(), ctx.policy),
    );
  }
  const csrfToken =
    ctx.config.providers.length > 0 || resolved.session
      ? ensureCsrf(cookies, outgoing, ctx.now(), ctx.policy)
      : null;
  sendJson(
    ctx.res,
    200,
    { siteUser: resolved.session?.record.siteUser ?? null, csrfToken },
    outgoing,
  );
}

async function signOut(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const resolved = await resolveSession(ctx, cookies);
  if (resolved.session) await ctx.repository.deleteSession(resolved.session.record.id);
  sendJson(ctx.res, 200, { ok: true }, [clearSessionCookie(ctx.policy)]);
}

async function beginOAuth(ctx: Dispatch, providerId: string, intent: OAuthIntent): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const provider = findProvider(ctx.config.providers, providerId);
  if (!provider || !ctx.config.baseUrl) {
    sendJson(ctx.res, 404, { error: "provider_unavailable" }, []);
    return;
  }
  if (provider.protocol !== "oauth2") {
    sendJson(ctx.res, 501, { error: "protocol_not_enabled" }, []);
    return;
  }

  let sessionId: string | null = null;
  const outgoing: string[] = [];
  if (intent === "link") {
    const resolved = await resolveSession(ctx, cookies);
    if (resolved.clear) outgoing.push(clearSessionCookie(ctx.policy));
    if (!resolved.session) {
      sendJson(ctx.res, 401, { error: "unauthenticated" }, outgoing);
      return;
    }
    sessionId = resolved.session.record.id;
    if (resolved.session.setCookie) {
      outgoing.push(
        sessionCookie(resolved.session.token, resolved.session.record.expiresAt, ctx.now(), ctx.policy),
      );
    }
  }

  const body = await readJsonObject(ctx.req);
  if (!body) {
    sendJson(ctx.res, 400, { error: "invalid_body" }, outgoing);
    return;
  }
  const redirectUri = callbackUrl(ctx.config.baseUrl, provider.id);
  let started: Awaited<ReturnType<SiteOAuth2Provider["start"]>>;
  try {
    started = await provider.start(redirectUri);
  } catch (err) {
    ctx.log.warn({
      msg: "site_auth_start_failed",
      provider: provider.id,
      reason: failureReason(err),
    });
    sendJson(ctx.res, 500, { error: "auth_start_failed" }, outgoing);
    return;
  }
  const transaction: OAuthTransaction = {
    v: 1,
    provider: provider.id,
    state: started.state,
    codeVerifier: started.codeVerifier,
    returnTo: safeReturnPath(body.returnTo),
    intent,
    sessionId,
  };
  if (!decodeOAuthTransaction(encodeOAuthTransaction(transaction))) {
    sendJson(ctx.res, 500, { error: "auth_start_failed" }, outgoing);
    return;
  }
  const authorizationUrl = safeAuthorizationUrl(started.authorizationUrl);
  if (!authorizationUrl) {
    sendJson(ctx.res, 500, { error: "auth_start_failed" }, outgoing);
    return;
  }
  outgoing.push(oauthCookie(encodeOAuthTransaction(transaction), ctx.policy));
  sendJson(ctx.res, 200, { authorizationUrl }, outgoing);
}

async function finishSignIn(ctx: Dispatch, providerId: string): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  const transaction = decodeOAuthTransaction(cookies.get(OAUTH_COOKIE));
  const provider = findProvider(ctx.config.providers, providerId);
  const returnTo = transaction?.returnTo ?? "/";
  const fail = (result: SignInResult = "failed") => {
    redirect(ctx.res, result === "failed" ? failureRedirect(returnTo) : signInResultRedirect(returnTo, result), [
      clearOauthCookie(ctx.policy),
    ]);
  };

  if (!provider || provider.protocol !== "oauth2" || !ctx.config.baseUrl || !transaction) {
    fail(transaction?.intent === "link" ? "link-failed" : "failed");
    return;
  }
  if (transaction.provider !== provider.id || !tokensMatch(transaction.state, ctx.url.searchParams.get("state") ?? undefined)) {
    fail(transaction.intent === "link" ? "link-failed" : "failed");
    return;
  }
  if (ctx.url.searchParams.has("error")) {
    ctx.log.warn({
      msg: "site_auth_provider_denied",
      provider: provider.id,
      reason: failureReason({ code: ctx.url.searchParams.get("error") }),
    });
    fail(transaction.intent === "link" ? "link-failed" : "failed");
    return;
  }
  const code = ctx.url.searchParams.get("code");
  if (!code || code.length > 512) {
    fail(transaction.intent === "link" ? "link-failed" : "failed");
    return;
  }

  if (transaction.intent === "link") {
    await completeLink(ctx, provider, transaction, code);
    return;
  }

  try {
    const profile = await provider.complete({
      code,
      codeVerifier: transaction.codeVerifier,
      redirectUri: callbackUrl(ctx.config.baseUrl, provider.id),
    });
    const identity = await upsertSiteIdentity(ctx.repository, {
      provider: provider.id,
      providerUserId: profile.providerUserId,
      displayName: profile.displayName,
    });
    const token = generateSessionToken();
    const expiresAt = sessionExpiry(ctx.now());
    await ctx.repository.createSession({
      id: hashSessionToken(token),
      userId: identity.userId,
      expiresAt,
    });
    ctx.log.info({ msg: "site_auth_signed_in", provider: provider.id });
    redirect(ctx.res, successRedirect(returnTo), [
      clearOauthCookie(ctx.policy),
      sessionCookie(token, expiresAt, ctx.now(), ctx.policy),
    ]);
  } catch (err) {
    ctx.log.warn({
      msg: "site_auth_callback_failed",
      provider: provider.id,
      reason: failureReason(err),
    });
    fail();
  }
}

async function completeLink(
  ctx: Dispatch,
  provider: SiteOAuth2Provider,
  transaction: OAuthTransaction,
  code: string,
): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  const resolved = await resolveSession(ctx, cookies);
  const outgoing = [clearOauthCookie(ctx.policy)];
  if (resolved.clear) outgoing.push(clearSessionCookie(ctx.policy));
  else if (resolved.session?.setCookie) {
    outgoing.push(
      sessionCookie(resolved.session.token, resolved.session.record.expiresAt, ctx.now(), ctx.policy),
    );
  }
  const fail = (result: SignInResult) => {
    redirect(ctx.res, signInResultRedirect(transaction.returnTo, result), outgoing);
  };

  if (
    !resolved.session ||
    !transaction.sessionId ||
    !tokensMatch(resolved.session.record.id, transaction.sessionId)
  ) {
    ctx.log.warn({ msg: "site_auth_link_refused", provider: provider.id, reason: "session_mismatch" });
    fail("link-failed");
    return;
  }

  if (!ctx.config.baseUrl) {
    fail("link-failed");
    return;
  }

  try {
    const profile = await provider.complete({
      code,
      codeVerifier: transaction.codeVerifier,
      redirectUri: callbackUrl(ctx.config.baseUrl, provider.id),
    });
    const result = await linkSiteIdentity(ctx.repository, resolved.session.record.userId, {
      provider: provider.id,
      providerUserId: profile.providerUserId,
      displayName: profile.displayName,
    });
    if (result.status === "owned_by_other") {
      ctx.log.info({ msg: "site_auth_link_refused", provider: provider.id, reason: "owned_by_other" });
      fail("link-owned");
      return;
    }
    if (result.status === "provider_already_linked") {
      ctx.log.info({
        msg: "site_auth_link_refused",
        provider: provider.id,
        reason: "provider_already_linked",
      });
      fail("link-present");
      return;
    }
    ctx.log.info({ msg: "site_auth_linked", provider: provider.id, result: result.status });
    redirect(ctx.res, signInResultRedirect(transaction.returnTo, "linked"), outgoing);
  } catch (err) {
    ctx.log.warn({
      msg: "site_auth_callback_failed",
      provider: provider.id,
      reason: failureReason(err),
    });
    fail("link-failed");
  }
}

async function unlinkProvider(ctx: Dispatch, providerId: string): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const result = await unlinkSiteIdentity(ctx.repository, auth.userId, providerId);
  if (result.status === "unlinked") {
    ctx.log.info({ msg: "site_identity_unlinked", provider: providerId });
    sendJson(ctx.res, 200, { ok: true, siteUser: result.siteUser }, auth.outgoing);
    return;
  }
  if (result.status === "last_identity") {
    sendJson(ctx.res, 409, { error: "last_identity" }, auth.outgoing);
    return;
  }
  sendJson(ctx.res, 404, { error: "not_linked" }, auth.outgoing);
}

async function resolveSession(
  ctx: Dispatch,
  cookies: Map<string, string>,
): Promise<{ session: { record: SessionRecord; token: string; setCookie: boolean } | null; clear: boolean }> {
  const token = cookies.get(SESSION_COOKIE);
  if (!token) return { session: null, clear: false };
  if (!isSessionToken(token)) return { session: null, clear: true };
  const record = await ctx.repository.findSession(hashSessionToken(token));
  if (!record) return { session: null, clear: true };
  const nextExpiry = refreshedSessionExpiry(record.expiresAt, ctx.now());
  if (!nextExpiry) {
    await ctx.repository.deleteSession(record.id);
    return { session: null, clear: true };
  }
  if (nextExpiry.getTime() === record.expiresAt.getTime()) {
    return { session: { record, token, setCookie: false }, clear: false };
  }
  try {
    await ctx.repository.updateSessionExpiry(record.id, nextExpiry);
  } catch (err) {
    ctx.log.warn({ msg: "site_auth_session_refresh_failed", reason: failureReason(err) });
    return { session: null, clear: true };
  }
  return {
    session: { record: { ...record, expiresAt: nextExpiry }, token, setCookie: true },
    clear: false,
  };
}

function ensureCsrf(
  cookies: Map<string, string>,
  outgoing: string[],
  now: Date,
  policy: { secure: boolean },
): string {
  const current = cookies.get(CSRF_COOKIE);
  if (current && isCsrfToken(current)) return current;
  const token = generateCsrfToken();
  outgoing.push(csrfCookie(token, now, policy));
  return token;
}

function csrfOk(req: IncomingMessage, cookies: Map<string, string>): boolean {
  return tokensMatch(cookies.get(CSRF_COOKIE), headerValue(req.headers["x-csrf-token"]));
}

function findProvider(providers: readonly SiteAuthProvider[], id: string): SiteAuthProvider | undefined {
  if (!PROVIDER_ID.test(id)) return undefined;
  return providers.find((provider) => provider.id === id);
}

async function collectionRoute(ctx: Dispatch): Promise<void> {
  if (ctx.method === "GET") return getCollection(ctx);
  if (ctx.method === "PUT") return putCollection(ctx);
  methodNotAllowed(ctx.res, "GET, PUT");
}

async function getCollection(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const row = await ctx.collections.findByUserId(auth.userId);
  sendJson(ctx.res, 200, { collection: publicCollection(row) }, auth.outgoing);
}

async function putCollection(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const raw = await readBody(ctx.req, MAX_COLLECTION_BYTES);
  if (raw === "too-large") {
    sendJson(ctx.res, 413, { error: "payload_too_large" }, auth.outgoing);
    return;
  }
  let parsed: unknown;
  try {
    parsed = raw.length === 0 ? null : JSON.parse(raw);
  } catch {
    sendJson(ctx.res, 400, { error: "invalid_body" }, auth.outgoing);
    return;
  }
  const inspected = parseCollectionSaveBody(parsed, Buffer.byteLength(raw));
  if (!inspected.ok) {
    const status = inspected.error === "remap_pending" ? 422 : 400;
    sendJson(ctx.res, status, { error: inspected.error }, auth.outgoing);
    return;
  }
  const result = await ctx.collections.save({
    userId: auth.userId,
    payload: inspected.save.payload,
    formatVersion: inspected.save.formatVersion,
    expectedVersion: inspected.save.expectedVersion,
    now: ctx.now(),
  });
  if (result.status === "conflict") {
    sendJson(
      ctx.res,
      409,
      { error: "conflict", collection: publicCollection(result.collection) },
      auth.outgoing,
    );
    return;
  }
  sendJson(ctx.res, 200, { collection: publicCollection(result.collection) }, auth.outgoing);
}

async function collectionShareRoute(ctx: Dispatch): Promise<void> {
  if (ctx.method === "GET") return getCollectionShare(ctx);
  if (ctx.method === "POST") return enableCollectionShare(ctx);
  methodNotAllowed(ctx.res, "GET, POST");
}

async function getCollectionShare(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const row = await ctx.shares.findActiveByUserId(auth.userId);
  sendJson(ctx.res, 200, { share: publicShareBody(row) }, auth.outgoing);
}

async function enableCollectionShare(ctx: Dispatch): Promise<void> {
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const collection = await ctx.collections.findByUserId(auth.userId);
  if (!collection) {
    sendJson(ctx.res, 409, { error: "no_collection" }, auth.outgoing);
    return;
  }
  const row = await ctx.shares.enable(auth.userId, ctx.now());
  ctx.log.info({ msg: "collection_share_enabled" });
  sendJson(ctx.res, 200, { share: publicShareBody(row) }, auth.outgoing);
}

async function revokeCollectionShare(ctx: Dispatch): Promise<void> {
  if (ctx.method !== "POST") {
    methodNotAllowed(ctx.res, "POST");
    return;
  }
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  await ctx.shares.revokeActive(auth.userId, ctx.now());
  ctx.log.info({ msg: "collection_share_revoked" });
  sendJson(ctx.res, 200, { share: null }, auth.outgoing);
}

async function regenerateCollectionShare(ctx: Dispatch): Promise<void> {
  if (ctx.method !== "POST") {
    methodNotAllowed(ctx.res, "POST");
    return;
  }
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const collection = await ctx.collections.findByUserId(auth.userId);
  if (!collection) {
    sendJson(ctx.res, 409, { error: "no_collection" }, auth.outgoing);
    return;
  }
  const row = await ctx.shares.regenerate(auth.userId, ctx.now());
  ctx.log.info({ msg: "collection_share_regenerated" });
  sendJson(ctx.res, 200, { share: publicShareBody(row) }, auth.outgoing);
}

function publicShareBody(
  row: { publicCode: string; createdAt: Date; revokedAt: Date | null } | null,
): Record<string, unknown> | null {
  const active = publicActiveShare(
    row
      ? {
          id: "",
          userId: "",
          publicCode: row.publicCode,
          createdAt: row.createdAt,
          revokedAt: row.revokedAt,
        }
      : null,
  );
  if (!active) return null;
  return { publicCode: active.publicCode, createdAt: active.createdAt.toISOString() };
}

async function deleteSiteUser(ctx: Dispatch): Promise<void> {
  if (ctx.method !== "POST") {
    methodNotAllowed(ctx.res, "POST");
    return;
  }
  const cookies = readCookies(headerValue(ctx.req.headers.cookie));
  if (!csrfOk(ctx.req, cookies)) {
    sendJson(ctx.res, 403, { error: "csrf" }, []);
    return;
  }
  const auth = await authenticated(ctx, cookies);
  if (!auth) return;
  const body = await readJsonObject(ctx.req);
  if (!isDeleteConfirmation(body)) {
    sendJson(ctx.res, 400, { error: "invalid_body" }, auth.outgoing);
    return;
  }
  await ctx.repository.deleteUser(auth.userId);
  await ctx.collections.deleteForUser(auth.userId);
  await ctx.shares.deleteForUser(auth.userId);
  ctx.log.info({ msg: "site_user_deleted" });
  sendJson(ctx.res, 200, { ok: true }, [clearSessionCookie(ctx.policy)]);
}

async function authenticated(
  ctx: Dispatch,
  cookies: Map<string, string>,
): Promise<{ userId: string; outgoing: string[] } | null> {
  const resolved = await resolveSession(ctx, cookies);
  const outgoing: string[] = [];
  if (resolved.clear) outgoing.push(clearSessionCookie(ctx.policy));
  if (!resolved.session) {
    sendJson(ctx.res, 401, { error: "unauthenticated" }, outgoing);
    return null;
  }
  if (resolved.session.setCookie) {
    outgoing.push(
      sessionCookie(resolved.session.token, resolved.session.record.expiresAt, ctx.now(), ctx.policy),
    );
  }
  return { userId: resolved.session.record.userId, outgoing };
}

function publicCollection(row: VersionedCollection | null): Record<string, unknown> | null {
  if (!row) return null;
  return {
    payload: row.payload as Record<string, unknown>,
    formatVersion: row.formatVersion,
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
  };
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  sendJson(res, 405, { error: "method_not_allowed" }, [], { Allow: allow });
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: JsonBody,
  cookies: string[],
  extra: Record<string, string> = {},
): void {
  const headers: Record<string, string | string[]> = {
    "Content-Type": "application/json; charset=utf-8",
    ...cacheHeaders(),
    ...extra,
  };
  if (cookies.length > 0) headers["Set-Cookie"] = cookies;
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}

function redirect(res: ServerResponse, location: string, cookies: string[]): void {
  const headers: Record<string, string | string[]> = {
    Location: location,
    ...cacheHeaders(),
  };
  if (cookies.length > 0) headers["Set-Cookie"] = cookies;
  res.writeHead(302, headers);
  res.end();
}

function cacheHeaders(): Record<string, string> {
  return {
    "Cache-Control": "private, no-store",
    "CDN-Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    Vary: "Cookie",
  };
}

async function readJsonObject(req: IncomingMessage): Promise<JsonBody | null> {
  const raw = await readBody(req, 2048);
  if (raw === "too-large" || raw.length === 0) return raw === "too-large" ? null : {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function readBody(req: IncomingMessage, maxBytes: number): Promise<string | "too-large"> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) return "too-large";
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function requestUrl(req: IncomingMessage): URL {
  return new URL(req.url && req.url.length > 0 ? req.url : "/", "http://localhost");
}

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

function failureReason(err: unknown): string {
  if (isRecord(err) && typeof err.code === "string" && /^[a-z0-9_]{1,64}$/.test(err.code)) {
    return err.code;
  }
  if (err instanceof Error && /^[a-z0-9_]{1,64}$/.test(err.message)) return err.message;
  return "oauth_failed";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
