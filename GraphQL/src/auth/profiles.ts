import type { ProviderProfile } from "./types.js";

const PROVIDER_USER_ID = /^[A-Za-z0-9._:-]{1,128}$/;

export function cleanDisplayName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return null;
  return cleaned.slice(0, 80);
}

export function cleanProviderUserId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  if (value.includes("@")) return null;
  if (!PROVIDER_USER_ID.test(value)) return null;
  return value;
}

/** Discord `identify` payload. Email is ignored when the provider includes it. */
export function profileFromDiscordUser(body: unknown): ProviderProfile | null {
  if (!isRecord(body)) return null;
  const providerUserId = cleanProviderUserId(body.id);
  if (!providerUserId) return null;
  const globalName = cleanDisplayName(body.global_name);
  const username = cleanDisplayName(body.username);
  return { providerUserId, displayName: globalName ?? username };
}

/** Google ID-token claims. Only `sub` and `name` are read. */
export function profileFromGoogleClaims(claims: unknown): ProviderProfile | null {
  if (!isRecord(claims)) return null;
  const providerUserId = cleanProviderUserId(claims.sub);
  if (!providerUserId) return null;
  return { providerUserId, displayName: cleanDisplayName(claims.name) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
