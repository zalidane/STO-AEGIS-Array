import { describe, expect, it } from "vitest";
import {
  enableCollectionShare,
  fetchCollectionShare,
  regenerateCollectionShare,
  revokeCollectionShare,
  sharedCollectionUrl,
} from "@/logic/collection/collectionShareClient";
import {
  ownedRowsForCaptain,
  parseSharedCollection,
} from "@/logic/collection/sharedCollectionView";
import { createEmptyCollectionState } from "@/logic/collection/types";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

describe("collection share client", () => {
  it("reads an off-by-default share and turns it on with CSRF", async () => {
    const calls: { url: string; method: string; csrf: string | null }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      calls.push({
        url,
        method: init?.method ?? "GET",
        csrf: headers.get("X-CSRF-Token"),
      });
      if (url === "/auth/collection-share" && (init?.method ?? "GET") === "GET") {
        return jsonResponse({ share: null });
      }
      return jsonResponse({
        share: { publicCode: "abcdefghjkmn", createdAt: "2026-12-31T00:00:00.000Z" },
      });
    };

    await expect(fetchCollectionShare(fetchImpl)).resolves.toEqual({
      ok: true,
      share: null,
    });
    await expect(enableCollectionShare(fetchImpl, "csrf-token")).resolves.toEqual({
      ok: true,
      share: { publicCode: "abcdefghjkmn", createdAt: "2026-12-31T00:00:00.000Z" },
    });
    expect(calls[1]?.csrf).toBe("csrf-token");
    expect(sharedCollectionUrl("abcdefghjkmn", "https://aegisarray.com")).toBe(
      "https://aegisarray.com/c/abcdefghjkmn",
    );
  });

  it("revokes and regenerates through the signed-in routes", async () => {
    const fetchImpl: typeof fetch = async (input) => {
      if (String(input).endsWith("/revoke")) return jsonResponse({ share: null });
      return jsonResponse({
        share: { publicCode: "npqrstuvwxyz", createdAt: "2026-12-31T00:00:00.000Z" },
      });
    };
    await expect(revokeCollectionShare(fetchImpl, "csrf")).resolves.toEqual({
      ok: true,
      share: null,
    });
    await expect(regenerateCollectionShare(fetchImpl, "csrf")).resolves.toMatchObject({
      ok: true,
      share: { publicCode: "npqrstuvwxyz" },
    });
  });
});

describe("shared collection view", () => {
  it("hydrates a public payload and ignores a response that carries identity fields", () => {
    const parsed = parseSharedCollection({
      publicCode: "abcdefghjkmn",
      formatVersion: 2,
      updatedAt: "2026-12-31T00:00:00.000Z",
      payload: {
        version: 5,
        activeAccountId: "a1",
        activeCharacterId: "c1",
        accounts: [{ id: "a1", name: "PC", platform: "pc", createdAt: "2026-12-31T00:00:00.000Z" }],
        characters: [
          {
            id: "c1",
            name: "Ada",
            accountId: "a1",
            createdAt: "2026-12-31T00:00:00.000Z",
          },
        ],
        entries: [
          {
            id: "e1",
            characterId: "c1",
            kind: "item",
            catalogId: 5,
            collectedAt: "2026-12-31T00:00:00.000Z",
            bind: "character",
          },
        ],
        loadouts: [],
      },
    });
    expect(parsed?.state.characters[0]?.name).toBe("Ada");
    const owned = ownedRowsForCaptain(parsed!.state, "c1");
    expect(owned.item).toHaveLength(1);
    expect(owned.item[0]?.bind).toBe("character");

    expect(
      parseSharedCollection({
        publicCode: "abcdefghjkmn",
        formatVersion: 2,
        updatedAt: "",
        payload: { version: 5, characters: [], entries: [] },
        userId: "site-user",
      }),
    ).toBeNull();
  });

  it("does not treat an empty local collection as the shared one", () => {
    const local = createEmptyCollectionState();
    expect(local.characters).toHaveLength(0);
    expect(ownedRowsForCaptain(local, null).item).toHaveLength(0);
  });
});
