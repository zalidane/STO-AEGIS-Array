import type { Prisma, PrismaClient } from "@sto-aegis/database";
import {
  applyVersionedWrite,
  type CollectionWriteResult,
  type VersionedCollection,
} from "./collectionPolicy.js";
import { isUniqueConstraintError } from "./prismaRepository.js";

export type StoredSiteCollection = VersionedCollection;

export interface SiteCollectionRepository {
  findByUserId(userId: string): Promise<StoredSiteCollection | null>;
  /**
   * Writes only the row for `userId`. expectedVersion 0 inserts version 1.
   * A version mismatch returns the current row and does not write.
   */
  save(input: {
    userId: string;
    payload: unknown;
    formatVersion: number;
    expectedVersion: number;
    now: Date;
  }): Promise<CollectionWriteResult>;
  deleteForUser(userId: string): Promise<void>;
}

type CollectionRow = {
  userId: string;
  payload: Prisma.JsonValue;
  formatVersion: number;
  version: number;
  updatedAt: Date;
};

export function createPrismaSiteCollectionRepository(prisma: PrismaClient): SiteCollectionRepository {
  return {
    async findByUserId(userId) {
      const row = await prisma.siteCollection.findUnique({ where: { userId } });
      return row ? toStored(row) : null;
    },

    async save(input) {
      if (input.expectedVersion === 0) {
        try {
          const row = await prisma.siteCollection.create({
            data: {
              userId: input.userId,
              payload: asJson(input.payload),
              formatVersion: input.formatVersion,
              version: 1,
            },
          });
          return { status: "saved", collection: toStored(row) };
        } catch (err) {
          if (!isUniqueConstraintError(err)) throw err;
          const current = await prisma.siteCollection.findUnique({ where: { userId: input.userId } });
          return { status: "conflict", collection: current ? toStored(current) : null };
        }
      }

      const updated = await prisma.siteCollection.updateMany({
        where: { userId: input.userId, version: input.expectedVersion },
        data: {
          payload: asJson(input.payload),
          formatVersion: input.formatVersion,
          version: { increment: 1 },
        },
      });
      const current = await prisma.siteCollection.findUnique({ where: { userId: input.userId } });
      if (updated.count === 1 && current) return { status: "saved", collection: toStored(current) };
      return { status: "conflict", collection: current ? toStored(current) : null };
    },

    async deleteForUser(userId) {
      await prisma.siteCollection.deleteMany({ where: { userId } });
    },
  };
}

/**
 * In-memory twin of the Prisma rules, for HTTP tests. The version check is
 * `applyVersionedWrite`, which the Prisma `updateMany` / create path mirrors.
 */
export function createMemorySiteCollectionRepository(): SiteCollectionRepository & {
  rows: Map<string, StoredSiteCollection>;
} {
  const rows = new Map<string, StoredSiteCollection>();
  return {
    rows,
    async findByUserId(userId) {
      return rows.get(userId) ?? null;
    },
    async save(input) {
      const result = applyVersionedWrite(rows.get(input.userId) ?? null, input);
      if (result.status === "saved") rows.set(input.userId, result.collection);
      return result;
    },
    async deleteForUser(userId) {
      rows.delete(userId);
    },
  };
}

function toStored(row: CollectionRow): StoredSiteCollection {
  return {
    userId: row.userId,
    payload: row.payload,
    formatVersion: row.formatVersion,
    version: row.version,
    updatedAt: row.updatedAt,
  };
}

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}
