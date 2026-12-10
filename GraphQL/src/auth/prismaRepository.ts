import type { PrismaClient } from "@sto-aegis/database";
import { IdentityConflictError, toSiteUserView } from "./identity.js";
import type {
  NewIdentity,
  SessionRecord,
  SiteAuthRepository,
  StoredIdentity,
} from "./types.js";

type IdentityRow = {
  id: string;
  userId: string;
  provider: string;
  providerUserId: string;
  displayName: string | null;
};

export function createPrismaSiteAuthRepository(prisma: PrismaClient): SiteAuthRepository {
  return {
    async findIdentity(provider, providerUserId) {
      const row = await prisma.siteIdentity.findUnique({
        where: { provider_providerUserId: { provider, providerUserId } },
      });
      return row ? toStoredIdentity(row) : null;
    },

    async listIdentities(userId) {
      const rows = await prisma.siteIdentity.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
      });
      return rows.map(toStoredIdentity);
    },

    async createUserWithIdentity(input: NewIdentity) {
      try {
        const user = await prisma.siteUser.create({
          data: {
            identities: {
              create: {
                provider: input.provider,
                providerUserId: input.providerUserId,
                displayName: input.displayName,
              },
            },
          },
          include: { identities: true },
        });
        const identity = user.identities[0];
        if (!identity) throw new Error("identity_missing");
        return toStoredIdentity(identity);
      } catch (err) {
        if (isUniqueConstraintError(err)) throw new IdentityConflictError();
        throw err;
      }
    },

    async createIdentityForUser(userId, input) {
      try {
        const row = await prisma.siteIdentity.create({
          data: {
            userId,
            provider: input.provider,
            providerUserId: input.providerUserId,
            displayName: input.displayName,
          },
        });
        return toStoredIdentity(row);
      } catch (err) {
        if (isUniqueConstraintError(err)) throw new IdentityConflictError();
        throw err;
      }
    },

    async updateIdentityDisplayName(id, displayName) {
      await prisma.siteIdentity.update({ where: { id }, data: { displayName } });
    },

    async deleteIdentityPreservingLast({ userId, identityId }) {
      return prisma.$transaction(async (tx) => {
        const identities = await tx.siteIdentity.findMany({
          where: { userId },
          select: { id: true },
        });
        if (!identities.some((row) => row.id === identityId)) return "missing" as const;
        if (identities.length < 2) return "last_identity" as const;
        await tx.siteIdentity.delete({ where: { id: identityId } });
        return "deleted" as const;
      });
    },

    async createSession(input) {
      await prisma.siteSession.create({ data: input });
    },

    async findSession(id): Promise<SessionRecord | null> {
      const row = await prisma.siteSession.findUnique({
        where: { id },
        include: {
          user: { include: { identities: { orderBy: { createdAt: "asc" } } } },
        },
      });
      if (!row) return null;
      return {
        id: row.id,
        userId: row.userId,
        expiresAt: row.expiresAt,
        siteUser: toSiteUserView(row.user.identities),
      };
    },

    async updateSessionExpiry(id, expiresAt) {
      await prisma.siteSession.update({ where: { id }, data: { expiresAt } });
    },

    async deleteSession(id) {
      await prisma.siteSession.deleteMany({ where: { id } });
    },

    async deleteUser(userId) {
      try {
        await prisma.siteUser.delete({ where: { id: userId } });
      } catch (err) {
        if (isNotFoundError(err)) return;
        throw err;
      }
    },
  };
}

export function isUniqueConstraintError(err: unknown): boolean {
  return isRecord(err) && err.code === "P2002";
}

function isNotFoundError(err: unknown): boolean {
  return isRecord(err) && err.code === "P2025";
}

function toStoredIdentity(row: IdentityRow): StoredIdentity {
  return {
    id: row.id,
    userId: row.userId,
    provider: row.provider,
    providerUserId: row.providerUserId,
    displayName: row.displayName,
  };
}

function isRecord(value: unknown): value is { code?: unknown } {
  return typeof value === "object" && value !== null;
}
