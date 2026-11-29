import { timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "aegis_session";
export const CSRF_COOKIE = "aegis_csrf";
export const OAUTH_COOKIE = "aegis_oauth";

export const OAUTH_COOKIE_MAX_AGE_SECONDS = 10 * 60;

export type CookiePolicy = {
  secure: boolean;
};

type CookieAttributes = {
  path: string;
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Lax";
  maxAge?: number;
  expires?: Date;
};

/**
 * Host-only cookie (no Domain attribute). The browser binds it to the host
 * that served the response. Production reaches these routes through the Vue
 * origin, so the host is aegisarray.com rather than the GraphQL service host.
 */
export function serializeCookie(name: string, value: string, attributes: CookieAttributes): string {
  if (!/^[A-Za-z0-9_]+$/.test(name)) {
    throw new Error("invalid_cookie_name");
  }
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${attributes.path}`,
    `SameSite=${attributes.sameSite}`,
  ];
  if (attributes.httpOnly) parts.push("HttpOnly");
  if (attributes.secure) parts.push("Secure");
  if (attributes.maxAge != null) parts.push(`Max-Age=${attributes.maxAge}`);
  if (attributes.expires) parts.push(`Expires=${attributes.expires.toUTCString()}`);
  return parts.join("; ");
}

export function sessionCookie(
  token: string,
  expires: Date,
  now: Date,
  policy: CookiePolicy,
): string {
  return serializeCookie(SESSION_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: policy.secure,
    sameSite: "Lax",
    maxAge: secondsUntil(expires, now),
    expires,
  });
}

export function clearSessionCookie(policy: CookiePolicy): string {
  return clearCookie(SESSION_COOKIE, "/", policy);
}

export function csrfCookie(token: string, now: Date, policy: CookiePolicy): string {
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  return serializeCookie(CSRF_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: policy.secure,
    sameSite: "Lax",
    maxAge: secondsUntil(expires, now),
    expires,
  });
}

export function oauthCookie(payload: string, policy: CookiePolicy): string {
  return serializeCookie(OAUTH_COOKIE, payload, {
    path: "/auth",
    httpOnly: true,
    secure: policy.secure,
    sameSite: "Lax",
    maxAge: OAUTH_COOKIE_MAX_AGE_SECONDS,
  });
}

export function clearOauthCookie(policy: CookiePolicy): string {
  return clearCookie(OAUTH_COOKIE, "/auth", policy);
}

export function readCookies(header: string | undefined): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    const raw = part.slice(eq + 1).trim();
    if (!name) continue;
    try {
      cookies.set(name, decodeURIComponent(raw));
    } catch {
      cookies.set(name, raw);
    }
  }
  return cookies;
}

export function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function tokensMatch(left: string | undefined, right: string | undefined): boolean {
  if (!left || !right) return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length || a.length === 0) return false;
  return timingSafeEqual(a, b);
}

function clearCookie(name: string, path: string, policy: CookiePolicy): string {
  return serializeCookie(name, "", {
    path,
    httpOnly: true,
    secure: policy.secure,
    sameSite: "Lax",
    maxAge: 0,
    expires: new Date(0),
  });
}

function secondsUntil(expires: Date, now: Date): number {
  return Math.max(0, Math.floor((expires.getTime() - now.getTime()) / 1000));
}
