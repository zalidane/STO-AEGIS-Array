import { describe, expect, it } from "vitest";
import type { CurrentCatalog } from "@/logic/collection/catalogKey";
import { alignKnownCatalogKeys, unresolvedEntries } from "@/logic/collection/legacyCatalogRemap";
import { remapLegacyCatalog } from "@/logic/collection/legacyCatalogRemap";
import {
  CATALOG_RENUMBER_CUTOFF_ISO,
  committedLegacyNames,
  ENERGY_MONOPOLY_CURRENT_ID,
  ENTWINED_TACTICAL_MATRICES_OLD_ID,
  LEGACY_SHIP_BOUNDARY,
  type LegacyNameTables,
} from "@/logic/collection/legacyCatalogLookup";
import {
  createAccount,
  createCharacter,
  hydrateCollectionState,
} from "@/logic/collection/state";
import { createEmptyCollectionState, type CollectionClock, type CollectionState } from "@/logic/collection/types";
import { COLLECTION_BACKUP_FORMAT, parseCollectionBackup } from "@/logic/collection/backup";

const NOW = "2026-11-29T00:00:00.000Z";

const clock: CollectionClock = {
  now: () => "2026-09-01T00:00:00.000Z",
  id: () => "id-1",
};

function ownerState(): CollectionState {
  let state = createEmptyCollectionState();
  state = createAccount(state, { name: "PC", platform: "pc" }, clock);
  state = createCharacter(
    state,
    { name: "Alice", career: "tactical", faction: "federation", race: "human" },
    clock,
  );
  return state;
}

function tables(): LegacyNameTables {
  const ships: Record<number, string> = {
    127: "Denorios Bajoran Interceptor",
    590: "Paradox Temporal Dreadnought",
    200: "Removed From Wiki",
  };
  return {
    shipName: (id) => ships[id] ?? null,
    starshipTraitName: (id) =>
      id === 42 ? "Entwined Tactical Matrices" : null,
  };
}

const catalog: CurrentCatalog = {
  ships: [
    { id: 127, name: "Defiant Tactical Escort" },
    { id: 133, name: "Denorios Bajoran Interceptor" },
    { id: 599, name: "Paradox Temporal Dreadnought" },
  ],
  traits: [
    { id: 5, name: "Beam Training", type: "personal ground", environment: "ground" },
  ],
  starshipTraits: [
    { id: 42, name: "Energy Monopoly" },
    { id: 103, name: "Entwined Tactical Matrices" },
  ],
  items: [{ id: 90001, name: "Phaser Dual Cannons", type: "ship weapon" }],
};

describe("legacy catalog id tables", () => {
  it("matches the backup anchors reconstructed from git history", () => {
    expect(CATALOG_RENUMBER_CUTOFF_ISO).toBe("2026-11-22T06:00:00.000Z");
    expect(committedLegacyNames.shipName(127)).toBe("Denorios Bajoran Interceptor");
    expect(committedLegacyNames.shipName(590)).toBe("Paradox Temporal Dreadnought");
    expect(committedLegacyNames.shipName(974)).toBe("Fek'Ihri Kar'Fi Battle Carrier");
    expect(committedLegacyNames.shipName(1694)).toBe(
      "Constitution Pilot Multi-Mission Cruiser",
    );
    expect(committedLegacyNames.shipName(2502)).toBe(
      "Curry Temporal Multi-Mission Science Vessel",
    );
    expect(committedLegacyNames.shipName(2901)).toBe(
      "Midway Command Flight Deck Carrier",
    );
    expect(committedLegacyNames.shipName(3164)).toBe("Vidiian Science Warship");
    expect(committedLegacyNames.shipName(3196)).toBe("Yeager Miracle Worker Escort");
    expect(ENTWINED_TACTICAL_MATRICES_OLD_ID).toBe(ENERGY_MONOPOLY_CURRENT_ID);
    expect(committedLegacyNames.starshipTraitName(ENTWINED_TACTICAL_MATRICES_OLD_ID)).toBe(
      "Entwined Tactical Matrices",
    );
    expect(LEGACY_SHIP_BOUNDARY).toEqual([
      {
        id: 1593,
        overwritten: "Zahl Heavy Cruiser",
        kept: "Achilles Miracle Worker Heavy Destroyer",
      },
    ]);
  });
});

describe("remapLegacyCatalog", () => {
  it("remaps pre-rebuild ships and starship traits, leaves later collects, and surfaces orphans", () => {
    const state = hydrateCollectionState({
      ...ownerState(),
      entries: [
        {
          id: "denorios",
          characterId: "id-1",
          kind: "ship",
          catalogId: 127,
          collectedAt: "2026-09-01T00:00:00.000Z",
        },
        {
          id: "paradox",
          characterId: "id-1",
          kind: "ship",
          catalogId: 590,
          collectedAt: "2026-09-15T00:00:00.000Z",
        },
        {
          id: "recollected",
          characterId: "id-1",
          kind: "ship",
          catalogId: 127,
          collectedAt: "2026-11-28T18:00:00.000Z",
        },
        {
          id: "entwined",
          characterId: "id-1",
          kind: "starshipTrait",
          catalogId: 42,
          collectedAt: "2026-10-02T00:00:00.000Z",
        },
        {
          id: "trait",
          characterId: "id-1",
          kind: "trait",
          catalogId: 5,
          collectedAt: "2026-08-01T00:00:00.000Z",
        },
        {
          id: "item",
          characterId: "id-1",
          kind: "item",
          catalogId: 90001,
          collectedAt: "2026-08-01T00:00:00.000Z",
        },
        {
          id: "gone",
          characterId: "id-1",
          kind: "ship",
          catalogId: 200,
          collectedAt: "2026-09-01T00:00:00.000Z",
        },
        {
          id: "unknown",
          characterId: "id-1",
          kind: "ship",
          catalogId: 900000,
          collectedAt: "2026-09-01T00:00:00.000Z",
        },
      ],
      loadouts: [
        {
          id: "old-build",
          characterId: "id-1",
          shipId: 127,
          name: "Old",
          createdAt: "2026-09-01T00:00:00.000Z",
          updatedAt: "2026-11-28T00:00:00.000Z",
          slots: [
            { slotId: "starshipTrait-0", itemId: 42, catalogKind: "starshipTrait" },
            { slotId: "foreWeapon-0", itemId: 90001, catalogKind: "item" },
          ],
        },
        {
          id: "new-build",
          characterId: "id-1",
          shipId: 127,
          name: "New",
          createdAt: "2026-11-28T00:00:00.000Z",
          updatedAt: "2026-11-28T00:00:00.000Z",
          slots: [],
        },
        {
          id: "dateless",
          characterId: "id-1",
          shipId: 590,
          name: "No dates",
          createdAt: "",
          updatedAt: "",
          slots: [],
        },
      ],
    });

    const once = remapLegacyCatalog(state, catalog, { now: NOW, tables: tables() });
    const byId = Object.fromEntries(once.state.entries.map((entry) => [entry.id, entry]));

    expect(byId.denorios).toMatchObject({
      catalogId: 133,
      catalogKey: { name: "Denorios Bajoran Interceptor" },
    });
    expect(byId.paradox).toMatchObject({
      catalogId: 599,
      catalogKey: { name: "Paradox Temporal Dreadnought" },
    });
    expect(byId.recollected).toMatchObject({
      catalogId: 127,
      catalogKey: { name: "Defiant Tactical Escort" },
    });
    expect(byId.entwined).toMatchObject({
      catalogId: 103,
      catalogKey: { name: "Entwined Tactical Matrices" },
    });
    expect(byId.trait).toMatchObject({
      catalogId: 5,
      catalogKey: { name: "Beam Training", type: "personal ground", environment: "ground" },
    });
    expect(byId.item).toMatchObject({
      catalogId: 90001,
      catalogKey: { name: "Phaser Dual Cannons", type: "ship weapon" },
    });
    expect(byId.gone).toMatchObject({
      catalogId: 200,
      catalogKey: { name: "Removed From Wiki" },
    });
    expect(byId.unknown?.catalogKey).toEqual({ name: "", unmapped: true });

    const oldBuild = once.state.loadouts.find((loadout) => loadout.id === "old-build");
    expect(oldBuild).toMatchObject({ shipId: 133, shipKey: "Denorios Bajoran Interceptor" });
    expect(oldBuild?.slots.find((fill) => fill.slotId === "starshipTrait-0")).toMatchObject({
      itemId: 103,
      catalogKey: { name: "Entwined Tactical Matrices" },
    });
    expect(oldBuild?.slots.find((fill) => fill.slotId === "foreWeapon-0")).toMatchObject({
      itemId: 90001,
      catalogKey: { name: "Phaser Dual Cannons", type: "ship weapon" },
    });
    expect(once.state.loadouts.find((loadout) => loadout.id === "new-build")).toMatchObject({
      shipId: 127,
      shipKey: "Defiant Tactical Escort",
    });
    expect(once.state.loadouts.find((loadout) => loadout.id === "dateless")).toMatchObject({
      shipId: 599,
      shipKey: "Paradox Temporal Dreadnought",
    });

    const orphans = unresolvedEntries(once.state, catalog).map((entry) => entry.id).sort();
    expect(orphans).toEqual(["gone", "unknown"]);

    const twice = remapLegacyCatalog(once.state, catalog, {
      now: "2099-01-01T00:00:00.000Z",
      tables: tables(),
    });
    expect(twice.state).toEqual(once.state);

    const drifted = {
      ...once.state,
      entries: once.state.entries.map((entry) =>
        entry.id === "denorios" ? { ...entry, catalogId: 127 } : entry,
      ),
    };
    const repaired = alignKnownCatalogKeys(drifted, catalog);
    expect(repaired.entries.find((entry) => entry.id === "denorios")?.catalogId).toBe(133);
  });

  it("still reads a format 1 backup envelope", () => {
    expect(COLLECTION_BACKUP_FORMAT).toBe(2);
    const parsed = parseCollectionBackup({
      kind: "sto-aegis-collection",
      formatVersion: 1,
      exportedAt: "2026-09-01T00:00:00.000Z",
      collection: {
        version: 4,
        activeCharacterId: null,
        characters: [],
        entries: [],
      },
    });
    expect(parsed.state.version).toBe(5);
    expect(parsed.state.entries).toEqual([]);
  });
});
