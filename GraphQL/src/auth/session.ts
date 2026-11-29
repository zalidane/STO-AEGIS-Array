import { createHash, randomBytes } from "node:crypto";

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_REFRESH_AFTER_MS = 24 * 60 * 60 * 1000;

export function generateSessionToken(random: () => Buffer = () => randomBytes(32)): string {
  return random().toString("base64url");
}

/** Stored session id. The cookie holds the raw token; the row holds this hash. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function isSessionToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

export function sessionExpiry(now: Date): Date {
  return new Date(now.getTime() + SESSION_TTL_MS);
}

/**
 * Null when the session is expired. The same date when it is still fresh.
 * A later date when the row should slide forward to a new 30-day expiry.
 */
export function refreshedSessionExpiry(current: Date, now: Date): Date | null {
  if (current.getTime() <= now.getTime()) return null;
  const refreshed = sessionExpiry(now);
  if (current.getTime() < refreshed.getTime() - SESSION_REFRESH_AFTER_MS) {
    return refreshed;
  }
  return current;
}
