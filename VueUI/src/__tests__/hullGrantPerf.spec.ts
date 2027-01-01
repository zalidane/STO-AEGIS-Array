import { describe, expect, it } from "vitest";
import {
  derivedHullGrants,
  shipsGrantingCatalogItem,
  type HullGrantCatalog,
} from "@/logic/collection/hullGrantOwnership";
import { bindScopeFromCatalog } from "@/logic/collection/catalogBind";
import {
  createEmptyCollectionState,
  type CollectionState,
} from "@/logic/collection/types";

function syntheticCatalog(): HullGrantCatalog {
  const ships = Array.from({ length: 800 }, (_, index) => {
    const id = index + 1;
    return {
      id,
      name: `Hull ${id}`,
      wikiName: `Hull ${id}`,
      cost: id % 2 === 0 ? "3000;Zen" : "1;LB",
      abilities: id % 4 === 0 ? `Launch Pet ${id}, Carrier Commands` : "Sensor Analysis",
      uniconsole: `Console - Universal - Hull ${id}`,
      uniconsoleId: 10_000 + id,
      experimentalWeapon: id % 3 === 0 ? `Experimental Weapon ${id}` : null,
      experimentalWeaponId: id % 3 === 0 ? 20_000 + id : null,
    };
  });
  const items = [
    ...ships.map((ship) => ({
      id: ship.uniconsoleId!,
      name: ship.uniconsole!,
      type: "Universal Console",
      who: "",
    })),
    ...ships
      .filter((ship) => ship.experimentalWeaponId != null)
      .map((ship) => ({
        id: ship.experimentalWeaponId!,
        name: ship.experimentalWeapon!,
        type: "Experimental Weapon",
        who: "",
      })),
    ...ships
      .filter((ship) => ship.id % 4 === 0)
      .map((ship) => ({
        id: 30_000 + ship.id,
        name: `Hangar - Pet ${ship.id}`,
        type: "Hangar Bay",
        who: "",
      })),
    ...ships.map((ship) => ({
      id: 40_000 + ship.id,
      name: `Bundled Weapon ${ship.id}`,
      type: "Ship Fore Weapon",
      who: ship.name,
    })),
    ...Array.from({ length: 2000 }, (_, index) => ({
      id: 50_000 + index,
      name: `Filler Item ${index}`,
      type: "Ship Fore Weapon",
      who: "Battle Cruiser, Carrier, Destroyer",
    })),
  ];
  const starshipTraits = ships.map((ship) => ({
    id: ship.id,
    ships: [{ id: ship.id }],
  }));
  return { ships, items, starshipTraits };
}

function collectionOwning(shipIds: number[]): CollectionState {
  const state = createEmptyCollectionState();
  state.accounts = [
    { id: "a1", name: "PC", platform: "pc", createdAt: "2026-12-31T00:00:00.000Z" },
  ];
  state.characters = [
    {
      id: "c1",
      name: "T'Vrell",
      accountId: "a1",
      createdAt: "2026-12-31T00:00:00.000Z",
    },
  ];
  state.activeAccountId = "a1";
  state.activeCharacterId = "c1";
  state.entries = shipIds.map((catalogId, index) => ({
    id: `ship-${index}`,
    characterId: "c1",
    kind: "ship" as const,
    catalogId,
    collectedAt: "2026-12-31T00:00:00.000Z",
    bind: "account" as const,
  }));
  return state;
}

describe("hull grant performance", () => {
  it("derives a large collection and resolves item binds without rescanning the catalog", () => {
    const catalog = syntheticCatalog();
    const state = collectionOwning(catalog.ships.slice(0, 200).map((ship) => ship.id));
    const sources = {
      ships: [...catalog.ships],
      starshipTraits: catalog.starshipTraits.map((trait) => ({
        id: trait.id,
        ships: [...(trait.ships ?? [])],
      })),
      items: catalog.items.map((item) => ({
        id: item.id,
        name: item.name,
        type: item.type,
        who: item.who,
      })),
    };

    const start = performance.now();
    const grants = derivedHullGrants(state, catalog);
    for (let i = 0; i < 8; i++) derivedHullGrants(state, catalog);
    const hangarShip = catalog.ships.find((ship) => ship.id === 4)!;
    expect(
      shipsGrantingCatalogItem(catalog, "item", 30_000 + hangarShip.id).map(
        (ship) => ship.id,
      ),
    ).toEqual([4]);
    for (const item of catalog.items) {
      bindScopeFromCatalog(sources, "item", item.id);
    }
    const elapsed = performance.now() - start;

    expect(grants.length).toBeGreaterThan(200);
    // Shared CI runners are slower than a local machine; keep a budget that
    // still fails if grant lookup rescans the catalog for every item.
    const budgetMs = process.env.CI ? 1000 : 250;
    expect(elapsed).toBeLessThan(budgetMs);

    const cachedStart = performance.now();
    for (let i = 0; i < 50; i++) derivedHullGrants(state, catalog);
    for (const item of catalog.items) {
      bindScopeFromCatalog(sources, "item", item.id);
    }
    expect(performance.now() - cachedStart).toBeLessThan(budgetMs);
  });
});
