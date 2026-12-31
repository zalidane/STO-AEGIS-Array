import type { CollectionShareRepository } from "../auth/collectionShareRepository.js";
import type { SiteCollectionRepository } from "../auth/collectionRepository.js";
import { isCollectionShareCode } from "./collectionShareTokens.js";
import { publicCollectionPayload } from "./collectionSharePayload.js";

export type SharedCollectionView = {
  publicCode: string;
  formatVersion: number;
  updatedAt: Date;
  payload: Record<string, unknown>;
};

/**
 * Read-only lookup by public code. Unknown, revoked, malformed, or missing
 * collection rows all return null so the page can show one not-found state.
 * The returned object never includes userId or identity fields.
 */
export async function loadSharedCollection(
  shares: CollectionShareRepository,
  collections: SiteCollectionRepository,
  code: string,
): Promise<SharedCollectionView | null> {
  const trimmed = code.trim();
  if (!isCollectionShareCode(trimmed)) return null;
  const share = await shares.findByPublicCode(trimmed);
  if (!share || share.revokedAt) return null;
  const collection = await collections.findByUserId(share.userId);
  if (!collection) return null;
  const payload = publicCollectionPayload(collection.payload);
  if (!payload) return null;
  return {
    publicCode: share.publicCode,
    formatVersion: collection.formatVersion,
    updatedAt: collection.updatedAt,
    payload,
  };
}
