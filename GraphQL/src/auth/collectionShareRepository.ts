import type { PrismaClient } from "@sto-aegis/database";
import { isUniqueConstraintError } from "./prismaRepository.js";
import { generateCollectionShareCode } from "../logic/collectionShareTokens.js";

export type StoredCollectionShare = {
  id: string;
  userId: string;
  publicCode: string;
  createdAt: Date;
  revokedAt: Date | null;
};

export type ActiveCollectionShare = {
  publicCode: string;
  createdAt: Date;
};

export interface CollectionShareRepository {
  findActiveByUserId(userId: string): Promise<StoredCollectionShare | null>;
  findByPublicCode(publicCode: string): Promise<StoredCollectionShare | null>;
  /**
   * Returns the current active share, or creates one. Off by default: this
   * is only called when the site user turns sharing on.
   */
  enable(userId: string, now: Date): Promise<StoredCollectionShare>;
  /** Marks every active share for this user revoked. Idempotent. */
  revokeActive(userId: string, now: Date): Promise<void>;
  /** Revokes the current code and mints a new one. */
  regenerate(userId: string, now: Date): Promise<StoredCollectionShare>;
  deleteForUser(userId: string): Promise<void>;
}

const MINT_ATTEMPTS = 8;

export function createPrismaCollectionShareRepository(
  prisma: PrismaClient,
): CollectionShareRepository {
  return {
    async findActiveByUserId(userId) {
      return prisma.collectionShare.findFirst({
        where: { userId, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
    },

    async findByPublicCode(publicCode) {
      return prisma.collectionShare.findUnique({ where: { publicCode } });
    },

    async enable(userId, now) {
      const current = await prisma.collectionShare.findFirst({
        where: { userId, revokedAt: null },
        orderBy: { createdAt: "desc" },
      });
      if (current) return current;
      return mintShare(prisma, userId, now);
    },

    async revokeActive(userId, now) {
      await prisma.collectionShare.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    },

    async regenerate(userId, now) {
      await prisma.collectionShare.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
      return mintShare(prisma, userId, now);
    },

    async deleteForUser(userId) {
      await prisma.collectionShare.deleteMany({ where: { userId } });
    },
  };
}

async function mintShare(
  prisma: PrismaClient,
  userId: string,
  now: Date,
): Promise<StoredCollectionShare> {
  for (let attempt = 0; attempt < MINT_ATTEMPTS; attempt += 1) {
    const publicCode = generateCollectionShareCode();
    try {
      return await prisma.collectionShare.create({
        data: { userId, publicCode, createdAt: now },
      });
    } catch (err) {
      if (!isUniqueConstraintError(err)) throw err;
    }
  }
  throw new Error("share_code_exhausted");
}

export function createMemoryCollectionShareRepository(options?: {
  mint?: () => string;
}): CollectionShareRepository & { rows: StoredCollectionShare[] } {
  const rows: StoredCollectionShare[] = [];
  const mint = options?.mint ?? generateCollectionShareCode;
  let nextId = 1;

  function activeFor(userId: string): StoredCollectionShare | undefined {
    return [...rows]
      .reverse()
      .find((row) => row.userId === userId && row.revokedAt === null);
  }

  function insert(userId: string, now: Date): StoredCollectionShare {
    for (let attempt = 0; attempt < MINT_ATTEMPTS; attempt += 1) {
      const publicCode = mint();
      if (rows.some((row) => row.publicCode === publicCode)) continue;
      const row: StoredCollectionShare = {
        id: `share-${nextId}`,
        userId,
        publicCode,
        createdAt: now,
        revokedAt: null,
      };
      nextId += 1;
      rows.push(row);
      return row;
    }
    throw new Error("share_code_exhausted");
  }

  return {
    rows,
    async findActiveByUserId(userId) {
      return activeFor(userId) ?? null;
    },
    async findByPublicCode(publicCode) {
      return rows.find((row) => row.publicCode === publicCode) ?? null;
    },
    async enable(userId, now) {
      return activeFor(userId) ?? insert(userId, now);
    },
    async revokeActive(userId, now) {
      for (const row of rows) {
        if (row.userId === userId && row.revokedAt === null) row.revokedAt = now;
      }
    },
    async regenerate(userId, now) {
      for (const row of rows) {
        if (row.userId === userId && row.revokedAt === null) row.revokedAt = now;
      }
      return insert(userId, now);
    },
    async deleteForUser(userId) {
      for (let index = rows.length - 1; index >= 0; index -= 1) {
        if (rows[index]?.userId === userId) rows.splice(index, 1);
      }
    },
  };
}

export function publicActiveShare(row: StoredCollectionShare | null): ActiveCollectionShare | null {
  if (!row || row.revokedAt) return null;
  return { publicCode: row.publicCode, createdAt: row.createdAt };
}
