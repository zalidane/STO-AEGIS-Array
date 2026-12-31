import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createPrismaClient } from "@sto-aegis/database";
import { createPrismaCollectionShareRepository } from "./collectionShareRepository.js";
import { createPrismaSiteCollectionRepository } from "./collectionRepository.js";
import { loadSharedCollection } from "../logic/sharedCollection.js";
import { payloadLeaksIdentity } from "../logic/collectionSharePayload.js";

describe("collection share cascade", () => {
  it("removes share rows when the site user is deleted, and the public view hides identity", async () => {
    const { prisma, pool } = createPrismaClient();
    const shares = createPrismaCollectionShareRepository(prisma);
    const collections = createPrismaSiteCollectionRepository(prisma);
    const user = await prisma.siteUser.create({
      data: {
        identities: {
          create: {
            provider: "discord",
            providerUserId: `share-cascade-${Date.now()}`,
            displayName: "Hidden Display",
          },
        },
      },
    });
    try {
      await collections.save({
        userId: user.id,
        payload: {
          version: 5,
          accounts: [{ id: "a1", name: "PC", platform: "pc", createdAt: "2026-12-31T00:00:00.000Z" }],
          characters: [
            { id: "c1", name: "Ada", accountId: "a1", createdAt: "2026-12-31T00:00:00.000Z" },
          ],
          entries: [],
          loadouts: [],
        },
        formatVersion: 2,
        expectedVersion: 0,
        now: new Date(),
      });
      const share = await shares.enable(user.id, new Date());
      const viewed = await loadSharedCollection(shares, collections, share.publicCode);
      assert.ok(viewed);
      assert.equal(payloadLeaksIdentity(viewed), false);
      const encoded = JSON.stringify(viewed);
      assert.equal(encoded.includes(user.id), false);
      assert.equal(encoded.includes("Hidden Display"), false);
      assert.equal(encoded.includes("discord"), false);

      await prisma.siteUser.delete({ where: { id: user.id } });
      const leftover = await prisma.collectionShare.findMany({ where: { userId: user.id } });
      assert.equal(leftover.length, 0);
      assert.equal(await loadSharedCollection(shares, collections, share.publicCode), null);
    } finally {
      await prisma.siteUser.deleteMany({ where: { id: user.id } });
      await prisma.$disconnect();
      await pool.end();
    }
  });
});
