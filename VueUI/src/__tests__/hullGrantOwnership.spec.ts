import { describe, expect, it } from "vitest";
import {
  derivedHullGrants,
  grantSourceLabel,
  hullGrantsVisibleToActive,
  hullGrantsVisibleToCaptain,
  type HullGrantCatalog,
} from "@/logic/collection/hullGrantOwnership";
import {
  createEmptyCollectionState,
  type CollectionState,
} from "@/logic/collection/types";

function stateWithShip(input: {
  shipId: number;
  bind?: "account" | "character";
  secondCaptain?: boolean;
}): CollectionState {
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
  if (input.secondCaptain) {
    state.characters.push({
      id: "c2",
      name: "Ryn",
      accountId: "a1",
      createdAt: "2026-12-31T00:00:00.000Z",
    });
  }
  state.activeAccountId = "a1";
  state.activeCharacterId = input.secondCaptain ? "c2" : "c1";
  state.entries = [
    {
      id: "ship-1",
      characterId: "c1",
      kind: "ship",
      catalogId: input.shipId,
      collectedAt: "2026-12-31T00:00:00.000Z",
      bind: input.bind ?? "account",
    },
  ];
  return state;
}

const achilles: HullGrantCatalog = {
  ships: [
    {
      id: 1,
      name: "Achilles Miracle Worker Heavy Destroyer",
      cost: "3000;Zen",
      uniconsole: "Console - Universal - Micro-Quantum Torpedoes Phalanx Array",
      uniconsoleId: 1051,
      experimentalWeapon: "Prototype Phaser Hexa Cannons",
      experimentalWeaponId: 3213,
    },
  ],
  starshipTraits: [{ id: 16, ships: [{ id: 1 }] }],
  items: [
    {
      id: 1051,
      name: "Console - Universal - Micro-Quantum Torpedoes Phalanx Array",
      type: "Universal Console",
    },
    { id: 3213, name: "Prototype Phaser Hexa Cannons", type: "Experimental Weapon" },
  ],
};

const terranNx: HullGrantCatalog = {
  ships: [
    {
      id: 900,
      name: "Terran NX Escort",
      cost: "3000;Zen",
      uniconsole: "Console - Universal - Terran Conquest Barrage",
      uniconsoleId: 901,
      experimentalWeapon: "Experimental Terran Battery Coil",
      experimentalWeaponId: 902,
    },
  ],
  starshipTraits: [{ id: 903, ships: [{ id: 900 }] }],
  items: [
    { id: 901, name: "Console - Universal - Terran Conquest Barrage", type: "Universal Console" },
    { id: 902, name: "Experimental Terran Battery Coil", type: "Experimental Weapon" },
  ],
};

const carrier: HullGrantCatalog = {
  ships: [
    {
      id: 573,
      name: "Obelisk Carrier",
      wikiName: "Obelisk Carrier",
      cost: "3000;Zen",
      abilities: "Launch Obelisk Swarmers,Carrier Commands",
      hangars: 2,
    } as HullGrantCatalog["ships"][number],
  ],
  starshipTraits: [],
  items: [
    { id: 2287, name: "Hangar - Obelisk Swarmers", type: "Hangar Bay", who: "" },
    {
      id: 2097,
      name: "Hangar - Advanced Obelisk Swarmers",
      type: "Hangar Bay",
      who: "Obelisk Carrier",
    },
  ],
};

const bundledWeapon: HullGrantCatalog = {
  ships: [
    {
      id: 44,
      name: "Andorian Light Escort",
      wikiName: "Andorian Light Escort",
      cost: "3000;Zen",
    },
  ],
  starshipTraits: [],
  items: [
    {
      id: 2687,
      name: "Light Kumari Phaser Wing Cannons [Dmg]x4",
      type: "Ship Fore Weapon",
      who: "Andorian Light Escort",
    },
    {
      id: 82,
      name: "Advanced Diffusive Tetryon Dual Heavy Cannons",
      type: "Ship Fore Weapon",
      who: "Battle Cruiser, Carrier, Destroyer",
    },
  ],
};

function names(catalog: HullGrantCatalog, state: CollectionState): string[] {
  const itemName = new Map(catalog.items.map((item) => [item.id, item.name]));
  const traitName = new Map([
    [16, "Angle On The Bow"],
    [903, "Agonizing Discipline"],
  ]);
  return hullGrantsVisibleToActive(state, catalog)
    .map((grant) =>
      grant.kind === "item"
        ? (itemName.get(grant.catalogId) ?? "")
        : (traitName.get(grant.catalogId) ?? ""),
    )
    .sort();
}

describe("hull grant ownership", () => {
  it("treats Achilles trait, console, and experimental weapon as owned", () => {
    const state = stateWithShip({ shipId: 1 });
    expect(names(achilles, state)).toEqual([
      "Angle On The Bow",
      "Console - Universal - Micro-Quantum Torpedoes Phalanx Array",
      "Prototype Phaser Hexa Cannons",
    ]);
    expect(grantSourceLabel(["Achilles Miracle Worker Heavy Destroyer"])).toBe(
      "from Achilles Miracle Worker Heavy Destroyer",
    );
  });

  it("treats Terran NX console, battery coil, and trait as owned", () => {
    expect(names(terranNx, stateWithShip({ shipId: 900 }))).toEqual([
      "Agonizing Discipline",
      "Console - Universal - Terran Conquest Barrage",
      "Experimental Terran Battery Coil",
    ]);
  });

  it("grants the carrier hangar pet from the Launch ability, not the Advanced upgrade", () => {
    expect(names(carrier, stateWithShip({ shipId: 573 }))).toEqual([
      "Hangar - Obelisk Swarmers",
    ]);
  });

  it("grants a ship-specific bundled weapon named by Infobox.who", () => {
    expect(names(bundledWeapon, stateWithShip({ shipId: 44 }))).toEqual([
      "Light Kumari Phaser Wing Cannons [Dmg]x4",
    ]);
  });

  it("shows an account-bound hull grant to the other captain and drops it with the ship", () => {
    const shared = stateWithShip({ shipId: 1, bind: "account", secondCaptain: true });
    expect(hullGrantsVisibleToCaptain(shared, achilles, "c2").length).toBe(3);
    const characterBound = stateWithShip({
      shipId: 1,
      bind: "character",
      secondCaptain: true,
    });
    expect(hullGrantsVisibleToCaptain(characterBound, achilles, "c2")).toEqual([]);
    shared.entries = [];
    expect(derivedHullGrants(shared, achilles)).toEqual([]);
  });

  it("keeps an independently collected grant after the ship is removed", () => {
    const state = stateWithShip({ shipId: 1 });
    state.entries.push({
      id: "console",
      characterId: "c1",
      kind: "item",
      catalogId: 1051,
      collectedAt: "2026-12-31T00:00:00.000Z",
      bind: "account",
    });
    state.entries = state.entries.filter((entry) => entry.kind !== "ship");
    expect(state.entries.some((entry) => entry.catalogId === 1051)).toBe(true);
    expect(derivedHullGrants(state, achilles)).toEqual([]);
  });
});
