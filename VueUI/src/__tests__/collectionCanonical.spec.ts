import { describe, expect, it } from "vitest";
import {
  collectionFingerprint,
  collectionsEquivalent,
  describeCollectionDifferences,
} from "@/logic/collection/canonical";
import { hydrateCollectionState } from "@/logic/collection/state";
import {
  createEmptyCollectionState,
  type CollectionState,
} from "@/logic/collection/types";
import { jsonbOrder } from "./mocks/jsonbOrder";

const STAMP = "2026-11-23T00:00:00.000Z";

function sampleCollection(): CollectionState {
  return hydrateCollectionState({
    version: 5,
    activeAccountId: "a1",
    activeCharacterId: "c1",
    accounts: [
      { id: "a1", name: "PC", platform: "pc", createdAt: STAMP },
      { id: "a2", name: "Steam", platform: "steam", createdAt: STAMP },
    ],
    characters: [
      {
        id: "c1",
        name: "Ada",
        createdAt: STAMP,
        accountId: "a1",
        career: "tactical",
        faction: "federation",
        race: "human",
        traitSlots: [],
      },
      {
        id: "c2",
        name: "Bea",
        createdAt: STAMP,
        accountId: "a2",
        career: "science",
        faction: "federation",
        race: "human",
      },
    ],
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "item",
        catalogId: 5,
        collectedAt: STAMP,
        bind: "character",
        catalogKey: { name: "Console - Universal - Example", type: "Universal Console" },
      },
      {
        id: "e2",
        characterId: "c2",
        kind: "ship",
        catalogId: 10,
        collectedAt: STAMP,
        bind: "account",
      },
    ],
    loadouts: [
      {
        id: "l1",
        characterId: "c1",
        shipId: 10,
        name: "Tank",
        createdAt: STAMP,
        updatedAt: STAMP,
        slots: [{ slotId: "fore-0", itemId: 5, catalogKind: "item" }],
      },
    ],
  });
}

describe("canonical collection comparison", () => {
  it("treats Postgres JSONB key order as the same collection", () => {
    const local = sampleCollection();
    const server = hydrateCollectionState(jsonbOrder(JSON.parse(JSON.stringify(local))));
    expect(Object.keys(local.entries[0] ?? {})).not.toEqual(
      Object.keys(server.entries[0] ?? {}),
    );
    expect(JSON.stringify(local)).not.toBe(JSON.stringify(server));
    expect(collectionsEquivalent(local, server)).toBe(true);
    expect(collectionFingerprint(local)).toBe(collectionFingerprint(server));
    expect(describeCollectionDifferences(local, server)).toEqual([]);
  });

  it("treats reordered accounts, captains, collected rows, and builds as the same collection", () => {
    const local = sampleCollection();
    const reordered = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      accounts: [...local.accounts].reverse(),
      characters: [...local.characters].reverse(),
      entries: [...local.entries].reverse(),
      loadouts: [...local.loadouts].reverse(),
    });
    expect(collectionsEquivalent(local, reordered)).toBe(true);
  });

  it("treats omitted defaults as the same as empty or item defaults", () => {
    const local = sampleCollection();
    const omitted = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      characters: local.characters.map((character) => {
        const { traitSlots: _traitSlots, ...rest } = character;
        return rest;
      }),
      loadouts: local.loadouts.map((loadout) => ({
        ...loadout,
        slots: loadout.slots.map((slot) => {
          const { catalogKind: _catalogKind, ...rest } = slot;
          return rest;
        }),
        boardPrefs: {
          hullUpgrade: "full",
          miracleWorkerConsole: true,
          extraSlotDisplay: "hide",
          hideModifiers: false,
        },
      })),
    });
    expect(collectionsEquivalent(local, omitted)).toBe(true);
  });

  it("ignores a loadout updatedAt stamp when the build itself is unchanged", () => {
    const local = sampleCollection();
    const restamped = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      loadouts: local.loadouts.map((loadout) => ({
        ...loadout,
        updatedAt: "2026-12-31T00:00:00.000Z",
      })),
    });
    expect(collectionsEquivalent(local, restamped)).toBe(true);
  });

  it("reports a real collected-item difference even when the totals match", () => {
    const local = sampleCollection();
    const server = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      entries: local.entries.map((entry) =>
        entry.id === "e2" ? { ...entry, catalogId: 99 } : entry,
      ),
    });
    expect(local.accounts.length).toBe(server.accounts.length);
    expect(local.characters.length).toBe(server.characters.length);
    expect(local.entries.length).toBe(server.entries.length);
    expect(local.loadouts.length).toBe(server.loadouts.length);
    expect(collectionsEquivalent(local, server)).toBe(false);
    expect(describeCollectionDifferences(local, server).join(" ")).toMatch(
      /Bea: the collected items differ/,
    );
  });

  it("treats a stamped wiki catalog key as the same collected item", () => {
    const local = sampleCollection();
    const unstamped = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      entries: local.entries.map((entry) => {
        const { catalogKey: _catalogKey, ...rest } = entry;
        return rest;
      }),
    });
    expect(local.entries.length).toBe(unstamped.entries.length);
    expect(collectionsEquivalent(local, unstamped)).toBe(true);
    expect(describeCollectionDifferences(local, unstamped)).toEqual([]);
  });

  it("still reports a bind-choice change when the collected totals match", () => {
    const local = sampleCollection();
    const server = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      entries: local.entries.map((entry) =>
        entry.id === "e1" ? { ...entry, bind: "account" } : entry,
      ),
    });
    expect(local.entries.length).toBe(server.entries.length);
    expect(collectionsEquivalent(local, server)).toBe(false);
    expect(describeCollectionDifferences(local, server)).toEqual([
      "Ada: the bind choices differ.",
    ]);
  });

  it("reports per-captain collected counts and changed builds", () => {
    const local = sampleCollection();
    const server = hydrateCollectionState({
      ...JSON.parse(JSON.stringify(local)),
      entries: [
        ...local.entries,
        {
          id: "e3",
          characterId: "c1",
          kind: "item",
          catalogId: 7,
          collectedAt: STAMP,
        },
      ],
      loadouts: local.loadouts.map((loadout) => ({
        ...loadout,
        name: "Tank refit",
        slots: [{ slotId: "fore-0", itemId: 8 }],
      })),
    });
    const lines = describeCollectionDifferences(local, server);
    expect(lines.some((line) => line.includes("Ada: this browser has 1 collected item"))).toBe(
      true,
    );
    expect(lines.some((line) => line.includes('Build "Tank" on Ada differs'))).toBe(true);
    expect(collectionsEquivalent(local, server)).toBe(false);
  });

  it("does not treat an empty collection as equal to a filled one", () => {
    expect(
      collectionsEquivalent(createEmptyCollectionState(), sampleCollection()),
    ).toBe(false);
  });
});
