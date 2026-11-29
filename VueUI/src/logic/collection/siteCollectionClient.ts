import { COLLECTION_BACKUP_FORMAT } from "@/logic/collection/backup";
import { CSRF_HEADER } from "@/logic/siteSignIn/client";
import type { CollectionState } from "@/logic/collection/types";

export type SiteCollectionBody = {
  payload: unknown;
  formatVersion: number;
  version: number;
  updatedAt: string;
};

export type FetchSiteCollectionResult =
  | { ok: true; collection: SiteCollectionBody | null }
  | { ok: false; error: "unauthenticated" | "newer-format" | "invalid" | "unavailable" };

export type SaveSiteCollectionResult =
  | { ok: true; collection: SiteCollectionBody }
  | {
      ok: false;
      error: "conflict";
      collection: SiteCollectionBody | null;
    }
  | {
      ok: false;
      error: "remap_pending" | "csrf" | "unauthenticated" | "invalid" | "unavailable" | "newer-format";
    };

export async function fetchSiteCollection(
  fetchImpl: typeof fetch,
): Promise<FetchSiteCollectionResult> {
  try {
    const response = await fetchImpl("/auth/collection", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (response.status === 401) return { ok: false, error: "unauthenticated" };
    if (!response.ok) return { ok: false, error: "unavailable" };
    return parseFetchBody(await response.json().catch(() => null));
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

export async function saveSiteCollection(
  fetchImpl: typeof fetch,
  input: {
    csrfToken: string;
    payload: CollectionState;
    formatVersion: number;
    expectedVersion: number;
  },
): Promise<SaveSiteCollectionResult> {
  try {
    const response = await fetchImpl("/auth/collection", {
      method: "PUT",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [CSRF_HEADER]: input.csrfToken,
      },
      body: JSON.stringify({
        payload: input.payload,
        formatVersion: input.formatVersion,
        expectedVersion: input.expectedVersion,
      }),
    });
    if (response.status === 401) return { ok: false, error: "unauthenticated" };
    if (response.status === 403) return { ok: false, error: "csrf" };
    if (response.status === 422) {
      const body = await response.json().catch(() => null);
      if (isRecord(body) && body.error === "remap_pending") {
        return { ok: false, error: "remap_pending" };
      }
      return { ok: false, error: "invalid" };
    }
    const body = await response.json().catch(() => null);
    if (response.status === 409) return parseConflict(body);
    if (!response.ok) return { ok: false, error: "unavailable" };
    const collection = parseCollection(isRecord(body) ? body.collection : null);
    if (!collection) return { ok: false, error: "invalid" };
    return { ok: true, collection };
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

function parseFetchBody(body: unknown): FetchSiteCollectionResult {
  if (!isRecord(body) || !("collection" in body)) return { ok: false, error: "invalid" };
  if (body.collection === null) return { ok: true, collection: null };
  if (isNewerFormat(body.collection)) return { ok: false, error: "newer-format" };
  const collection = parseCollection(body.collection);
  if (!collection) return { ok: false, error: "invalid" };
  return { ok: true, collection };
}

function parseConflict(body: unknown): SaveSiteCollectionResult {
  if (!isRecord(body)) return { ok: false, error: "conflict", collection: null };
  if (body.collection === null) return { ok: false, error: "conflict", collection: null };
  if (isNewerFormat(body.collection)) return { ok: false, error: "newer-format" };
  const collection = parseCollection(body.collection);
  if (!collection) return { ok: false, error: "invalid" };
  return { ok: false, error: "conflict", collection };
}

function parseCollection(value: unknown): SiteCollectionBody | null {
  if (!isRecord(value)) return null;
  if (!isFormatVersion(value.formatVersion) || !isVersion(value.version)) return null;
  if (!isCollectionDocument(value.payload)) return null;
  return {
    payload: value.payload,
    formatVersion: value.formatVersion,
    version: value.version,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : "",
  };
}

function isNewerFormat(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.formatVersion === "number" &&
    value.formatVersion > COLLECTION_BACKUP_FORMAT
  );
}

function isFormatVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= COLLECTION_BACKUP_FORMAT
  );
}

function isVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 1_000_000_000;
}

function isCollectionDocument(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const version = value.version;
  return (
    (version === 1 || version === 2 || version === 3 || version === 4 || version === 5) &&
    Array.isArray(value.characters) &&
    Array.isArray(value.entries)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
