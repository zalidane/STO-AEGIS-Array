/**
 * Public view of a saved collection. The stored document is CollectionState.
 * Site-user identity is not a field on that document; this still copies only
 * the keys needed for build advice and drops anything that looks like a
 * site user, provider, or email if a later save ever grew those keys.
 */

const IDENTITY_KEYS = new Set([
  "userId",
  "siteUserId",
  "siteUser",
  "provider",
  "providerId",
  "providerUserId",
  "displayName",
  "email",
  "identities",
]);

export type PublicCollectionPayload = Record<string, unknown>;

export function publicCollectionPayload(payload: unknown): PublicCollectionPayload | null {
  if (!isCollectionDocument(payload)) return null;
  return stripIdentity(payload) as PublicCollectionPayload;
}

export function payloadLeaksIdentity(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(payloadLeaksIdentity);
  if (!isRecord(value)) return false;
  for (const [key, nested] of Object.entries(value)) {
    if (IDENTITY_KEYS.has(key)) return true;
    if (payloadLeaksIdentity(nested)) return true;
  }
  return false;
}

function stripIdentity(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripIdentity);
  if (!isRecord(value)) return value;
  const next: Record<string, unknown> = {};
  for (const [key, nested] of Object.entries(value)) {
    if (IDENTITY_KEYS.has(key)) continue;
    next[key] = stripIdentity(nested);
  }
  return next;
}

function isCollectionDocument(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const version = value.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== 5) return false;
  return Array.isArray(value.characters) && Array.isArray(value.entries);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
