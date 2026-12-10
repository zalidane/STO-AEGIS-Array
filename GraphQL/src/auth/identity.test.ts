import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  IdentityConflictError,
  linkSiteIdentity,
  toSiteUserView,
  unlinkSiteIdentity,
  upsertSiteIdentity,
} from "./identity.js";
import type { IdentityRemoval, NewIdentity, SiteAuthRepository, StoredIdentity } from "./types.js";

function memoryRepository() {
  const identities: StoredIdentity[] = [];
  let seq = 0;
  const repository = {
    async findIdentity(provider: string, providerUserId: string) {
      return (
        identities.find((row) => row.provider === provider && row.providerUserId === providerUserId) ??
        null
      );
    },
    async listIdentities(userId: string) {
      return identities.filter((row) => row.userId === userId);
    },
    async createUserWithIdentity(input: NewIdentity) {
      seq += 1;
      const row: StoredIdentity = {
        id: `identity-${seq}`,
        userId: `user-${seq}`,
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
      };
      identities.push(row);
      return row;
    },
    async createIdentityForUser(userId: string, input: NewIdentity) {
      if (identities.some((row) => row.provider === input.provider && row.providerUserId === input.providerUserId)) {
        throw new IdentityConflictError();
      }
      if (identities.some((row) => row.userId === userId && row.provider === input.provider)) {
        throw new IdentityConflictError();
      }
      seq += 1;
      const row: StoredIdentity = {
        id: `identity-${seq}`,
        userId,
        provider: input.provider,
        providerUserId: input.providerUserId,
        displayName: input.displayName,
      };
      identities.push(row);
      return row;
    },
    async updateIdentityDisplayName(id: string, displayName: string) {
      const row = identities.find((item) => item.id === id);
      if (row) row.displayName = displayName;
    },
    async deleteIdentityPreservingLast(input: { userId: string; identityId: string }): Promise<IdentityRemoval> {
      const mine = identities.filter((row) => row.userId === input.userId);
      if (!mine.some((row) => row.id === input.identityId)) return "missing";
      if (mine.length < 2) return "last_identity";
      const index = identities.findIndex((row) => row.id === input.identityId);
      if (index >= 0) identities.splice(index, 1);
      return "deleted";
    },
    async createSession() {},
    async findSession() {
      return null;
    },
    async updateSessionExpiry() {},
    async deleteSession() {},
    async deleteUser() {},
  } satisfies SiteAuthRepository;
  return { repository, identities };
}

describe("site identity upsert", () => {
  it("reuses the site user for the same provider id and never merges a second provider", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Zed",
    });
    const renamed = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Zed Prime",
    });
    const google = await upsertSiteIdentity(repository, {
      provider: "google",
      providerUserId: "111",
      displayName: "Zed",
    });

    assert.equal(renamed.userId, discord.userId);
    assert.equal(renamed.displayName, "Zed Prime");
    assert.notEqual(google.userId, discord.userId);
    assert.equal(identities.length, 2);
    for (const row of identities) {
      assert.equal("email" in row, false);
    }
  });

  it("drops an email field instead of storing or matching on it", async () => {
    const { repository, identities } = memoryRepository();
    const input = {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada",
      email: "ada@example.com",
    };
    await upsertSiteIdentity(repository, input);
    const stored = identities[0];
    assert.ok(stored);
    assert.equal(stored.providerUserId, "sub-1");
    assert.equal("email" in stored, false);
    assert.deepEqual(Object.keys(stored).sort(), [
      "displayName",
      "id",
      "provider",
      "providerUserId",
      "userId",
    ]);
  });

  it("returns the row created by a concurrent insert", async () => {
    const { repository } = memoryRepository();
    const raced: StoredIdentity = {
      id: "identity-raced",
      userId: "user-raced",
      provider: "discord",
      providerUserId: "999",
      displayName: "Raced",
    };
    let lookups = 0;
    repository.findIdentity = async () => {
      lookups += 1;
      return lookups === 1 ? null : raced;
    };
    repository.createUserWithIdentity = async () => {
      throw new IdentityConflictError();
    };

    const row = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "999",
      displayName: "Raced",
    });
    assert.equal(row.userId, "user-raced");
  });

  it("links a second provider onto the same site user", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    const linked = await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada Google",
    });
    assert.equal(linked.status, "linked");
    if (linked.status !== "linked") return;
    assert.equal(linked.identity.userId, discord.userId);
    assert.equal(identities.length, 2);
    assert.equal(identities.every((row) => row.userId === discord.userId), true);
  });

  it("does nothing when the identity is already on this site user", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    const again = await linkSiteIdentity(repository, discord.userId, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Someone Else",
    });
    assert.equal(again.status, "already_linked");
    assert.equal(identities.length, 1);
    assert.equal(identities[0]?.displayName, "Ada");
    assert.equal(identities[0]?.userId, discord.userId);
  });

  it("refuses an identity that already belongs to a different site user", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    const google = await upsertSiteIdentity(repository, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Bea",
    });
    const before = identities.map((row) => ({ ...row }));
    const refused = await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada",
    });
    assert.equal(refused.status, "owned_by_other");
    assert.deepEqual(identities, before);
    assert.notEqual(google.userId, discord.userId);
  });

  it("refuses a second identity for a provider this site user already has", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada",
    });
    const before = identities.map((row) => ({ ...row }));
    const refused = await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-2",
      displayName: "Other Google",
    });
    assert.equal(refused.status, "provider_already_linked");
    assert.deepEqual(identities, before);
  });

  it("drops an email field when linking instead of storing it", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    const input = {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada",
      email: "ada@example.com",
    };
    await linkSiteIdentity(repository, discord.userId, input);
    const stored = identities.find((row) => row.provider === "google");
    assert.ok(stored);
    assert.equal("email" in stored, false);
  });

  it("treats a raced insert of the same identity as already linked or owned elsewhere", async () => {
    const { repository } = memoryRepository();
    const owned: StoredIdentity = {
      id: "identity-owned",
      userId: "user-other",
      provider: "google",
      providerUserId: "sub-9",
      displayName: "Bea",
    };
    let lookups = 0;
    repository.findIdentity = async () => {
      lookups += 1;
      return lookups === 1 ? null : owned;
    };
    repository.listIdentities = async () => [];
    repository.createIdentityForUser = async () => {
      throw new IdentityConflictError();
    };
    const refused = await linkSiteIdentity(repository, "user-1", {
      provider: "google",
      providerUserId: "sub-9",
      displayName: "Ada",
    });
    assert.equal(refused.status, "owned_by_other");
  });

  it("unlinks one provider and refuses to remove the last identity", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    const only = await unlinkSiteIdentity(repository, discord.userId, "discord");
    assert.equal(only.status, "last_identity");
    assert.equal(identities.length, 1);

    await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada Google",
    });
    const missing = await unlinkSiteIdentity(repository, discord.userId, "steam");
    assert.equal(missing.status, "not_linked");
    assert.equal(identities.length, 2);

    const unlinked = await unlinkSiteIdentity(repository, discord.userId, "google");
    assert.equal(unlinked.status, "unlinked");
    if (unlinked.status !== "unlinked") return;
    assert.deepEqual(
      unlinked.siteUser.providers.map((provider) => provider.provider),
      ["discord"],
    );
    assert.equal(identities.length, 1);
    assert.equal(identities[0]?.provider, "discord");
    assert.equal(identities[0]?.userId, discord.userId);

    const last = await unlinkSiteIdentity(repository, discord.userId, "discord");
    assert.equal(last.status, "last_identity");
    assert.equal(identities.length, 1);
  });

  it("trusts the atomic delete when the last identity would otherwise be removed", async () => {
    const { repository, identities } = memoryRepository();
    const discord = await upsertSiteIdentity(repository, {
      provider: "discord",
      providerUserId: "111",
      displayName: "Ada",
    });
    await linkSiteIdentity(repository, discord.userId, {
      provider: "google",
      providerUserId: "sub-1",
      displayName: "Ada",
    });
    repository.deleteIdentityPreservingLast = async () => "last_identity";
    const refused = await unlinkSiteIdentity(repository, discord.userId, "google");
    assert.equal(refused.status, "last_identity");
    assert.equal(identities.length, 2);
  });

  it("picks the earliest display name for the site user view", () => {
    const view = toSiteUserView([
      { provider: "discord", displayName: null },
      { provider: "google", displayName: "Ada" },
    ]);
    assert.equal(view.displayName, "Ada");
    assert.deepEqual(
      view.providers.map((provider) => provider.provider),
      ["discord", "google"],
    );
  });
});
