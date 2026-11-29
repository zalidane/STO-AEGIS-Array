import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { IdentityConflictError, toSiteUserView, upsertSiteIdentity } from "./identity.js";
import type { NewIdentity, SiteAuthRepository, StoredIdentity } from "./types.js";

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
    async updateIdentityDisplayName(id: string, displayName: string) {
      const row = identities.find((item) => item.id === id);
      if (row) row.displayName = displayName;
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
