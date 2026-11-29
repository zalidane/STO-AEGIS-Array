/**
 * Rules for saving a site user's collection.
 *
 * The payload is the browser CollectionState (the `collection` field of a
 * backup file). `formatVersion` matches that backup's formatVersion.
 * `version` is a separate optimistic-concurrency counter.
 *
 * A save that still needs the pre-2026-11-22 catalog remap is rejected and
 * must not be written. Unmapped catalog keys are already part of that format
 * (the Collection page lists them under Unknown / removed) and are stored
 * as sent. This module does not invent catalog rows.
 *
 * The cutoff and the "needs remap" shape match
 * VueUI/src/logic/collection/legacyCatalogRemap.ts. Personal traits and items
 * kept their ids and do not count as pending.
 */

export const CATALOG_RENUMBER_CUTOFF_ISO = "2026-11-22T06:00:00.000Z";
export const MAX_COLLECTION_FORMAT_VERSION = 2;
export const MIN_COLLECTION_FORMAT_VERSION = 1;
export const MAX_COLLECTION_BYTES = 2_000_000;
export const DELETE_SITE_USER_CONFIRM = "delete-site-user";

const CUTOFF_MS = Date.parse(CATALOG_RENUMBER_CUTOFF_ISO);

export type VersionedCollection = {
  userId: string;
  payload: unknown;
  formatVersion: number;
  version: number;
  updatedAt: Date;
};

export type CollectionSaveInput = {
  payload: Record<string, unknown>;
  formatVersion: number;
  expectedVersion: number;
};

export type CollectionSaveRejection = "invalid_body" | "remap_pending" | "payload_too_large";

export type CollectionWriteResult =
  | { status: "saved"; collection: VersionedCollection }
  | { status: "conflict"; collection: VersionedCollection | null };

export function collectionNeedsLegacyRemap(payload: unknown): boolean {
  if (!isRecord(payload)) return false;
  if (Array.isArray(payload.entries) && payload.entries.some(entryNeedsRemap)) return true;
  if (!Array.isArray(payload.loadouts)) return false;
  return payload.loadouts.some(loadoutNeedsRemap);
}

export function parseCollectionSaveBody(
  body: unknown,
  byteLength: number,
): { ok: true; save: CollectionSaveInput } | { ok: false; error: CollectionSaveRejection } {
  if (byteLength > MAX_COLLECTION_BYTES) return { ok: false, error: "payload_too_large" };
  if (!isRecord(body)) return { ok: false, error: "invalid_body" };
  if (!isFormatVersion(body.formatVersion) || !isExpectedVersion(body.expectedVersion)) {
    return { ok: false, error: "invalid_body" };
  }
  if (!isCollectionDocument(body.payload)) return { ok: false, error: "invalid_body" };
  if (collectionNeedsLegacyRemap(body.payload)) return { ok: false, error: "remap_pending" };
  return {
    ok: true,
    save: {
      payload: body.payload,
      formatVersion: body.formatVersion,
      expectedVersion: body.expectedVersion,
    },
  };
}

export function isDeleteConfirmation(body: unknown): boolean {
  return isRecord(body) && body.confirm === DELETE_SITE_USER_CONFIRM;
}

/**
 * Optimistic concurrency. expectedVersion 0 creates version 1 when no row
 * exists. Any other mismatch, including a create when a row already exists,
 * is a conflict and does not write.
 */
export function applyVersionedWrite(
  current: VersionedCollection | null,
  input: {
    userId: string;
    payload: unknown;
    formatVersion: number;
    expectedVersion: number;
    now: Date;
  },
): CollectionWriteResult {
  if (input.expectedVersion === 0) {
    if (current) return { status: "conflict", collection: current };
    return {
      status: "saved",
      collection: {
        userId: input.userId,
        payload: input.payload,
        formatVersion: input.formatVersion,
        version: 1,
        updatedAt: input.now,
      },
    };
  }
  if (!current || current.version !== input.expectedVersion) {
    return { status: "conflict", collection: current };
  }
  return {
    status: "saved",
    collection: {
      userId: current.userId,
      payload: input.payload,
      formatVersion: input.formatVersion,
      version: current.version + 1,
      updatedAt: input.now,
    },
  };
}

function entryNeedsRemap(entry: unknown): boolean {
  if (!isRecord(entry)) return false;
  if (hasCatalogKey(entry.catalogKey)) return false;
  if (entry.kind !== "ship" && entry.kind !== "starshipTrait") return false;
  return isBeforeCutoff(entry.collectedAt);
}

function loadoutNeedsRemap(loadout: unknown): boolean {
  if (!isRecord(loadout)) return false;
  if (!loadoutUsesLegacyIds(loadout)) return false;
  if (!loadout.shipKey && loadout.shipUnmapped !== true) return true;
  if (!Array.isArray(loadout.slots)) return false;
  return loadout.slots.some((fill) => {
    if (!isRecord(fill)) return false;
    if (hasCatalogKey(fill.catalogKey)) return false;
    return (fill.catalogKind ?? "item") === "starshipTrait";
  });
}

function loadoutUsesLegacyIds(loadout: Record<string, unknown>): boolean {
  if (typeof loadout.createdAt === "string" && loadout.createdAt) return isBeforeCutoff(loadout.createdAt);
  if (typeof loadout.updatedAt === "string" && loadout.updatedAt) return isBeforeCutoff(loadout.updatedAt);
  return true;
}

function isBeforeCutoff(iso: unknown): boolean {
  if (typeof iso !== "string" || !iso) return false;
  const stamp = Date.parse(iso);
  if (!Number.isFinite(stamp)) return true;
  return stamp < CUTOFF_MS;
}

function hasCatalogKey(value: unknown): boolean {
  return isRecord(value);
}

function isCollectionDocument(value: unknown): value is Record<string, unknown> {
  if (!isRecord(value)) return false;
  const version = value.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4 && version !== 5) return false;
  if (!Array.isArray(value.characters) || !Array.isArray(value.entries)) return false;
  if (value.accounts !== undefined && !Array.isArray(value.accounts)) return false;
  if (value.loadouts !== undefined && !Array.isArray(value.loadouts)) return false;
  return true;
}

function isFormatVersion(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_COLLECTION_FORMAT_VERSION &&
    value <= MAX_COLLECTION_FORMAT_VERSION
  );
}

function isExpectedVersion(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 1_000_000_000;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
