import { describe, expect, it } from "vitest";
import {
  defaultMigratedBuildName,
  migrateBuild,
  migrateHullSlots,
  type MigrateShip,
} from "@/logic/loadout/migrateBuild";
import type { BoffPowerSource } from "@/logic/loadout/boffPowers";
import { hydrateCollectionState } from "@/logic/collection/state";
import { createEmptyCollectionState } from "@/logic/collection/types";
import { saveMigratedLoadout } from "@/logic/loadout/state";
import type { CollectionLoadout, LoadoutItem } from "@/logic/loadout/types";

const STAMP = "2026-12-31T00:00:00.000Z";

const rallus: MigrateShip = {
  id: 634,
  name: "Rallus Temporal Dyson Science Destroyer",
  faction: "Romulan Republic,United Federation of Planets,Klingon Empire,Dominion",
  tier: 6,
  foreWeapons: 4,
  aftWeapons: 3,
  tacticalSlots: 3,
  engineeringSlots: 3,
  scienceSlots: 5,
  devices: 3,
  experimental: true,
  secondaryDeflector: true,
  hangars: 0,
  boffs:
    "Lieutenant Commander Tactical,Lieutenant Engineering,Commander Science-Temporal Operative,Lieutenant Commander Universal-Intelligence,Ensign Universal",
};

const tarellian: MigrateShip = {
  id: 9001,
  name: "Tarellian Miracle Worker Heavy Cruiser",
  faction: "United Federation of Planets",
  tier: 6,
  foreWeapons: 4,
  aftWeapons: 4,
  tacticalSlots: 2,
  engineeringSlots: 5,
  scienceSlots: 4,
  devices: 4,
  experimental: false,
  secondaryDeflector: false,
  hangars: 0,
  boffs:
    "Commander Engineering-Miracle Worker,Lieutenant Commander Tactical-Intelligence,Lieutenant Commander Universal,Lieutenant Universal,Ensign Universal",
};

const smallShip: MigrateShip = {
  id: 12,
  name: "Small Escort",
  faction: "United Federation of Planets",
  tier: 6,
  foreWeapons: 3,
  aftWeapons: 1,
  tacticalSlots: 2,
  engineeringSlots: 1,
  scienceSlots: 1,
  devices: 2,
  experimental: false,
  secondaryDeflector: false,
  hangars: 0,
  boffs: "Lieutenant Tactical,Ensign Engineering",
};

function item(
  id: number,
  name: string,
  type: string,
  extra: Partial<LoadoutItem> = {},
): LoadoutItem {
  return { id, name, type, catalogKind: "item", ...extra };
}

function trait(id: number, name: string): LoadoutItem {
  return { id, name, type: "Starship Trait", catalogKind: "starshipTrait" };
}

function personal(id: number, name: string): LoadoutItem {
  return { id, name, type: "Personal Space Trait", catalogKind: "trait" };
}

function power(
  id: number,
  name: string,
  type: string,
  ranks: Array<string | null>,
): BoffPowerSource {
  return { id, name, type, region: "Space", ranks };
}

const catalog: LoadoutItem[] = [
  item(1, "Dual Beam Bank", "Ship Fore Weapon"),
  item(2, "Beam Array", "Ship Weapon"),
  item(3, "Omni Beam", "Ship Aft Weapon"),
  item(4, "Deflector", "Ship Deflector Dish"),
  item(5, "Secondary Deflector", "Ship Secondary Deflector"),
  item(6, "Impulse", "Impulse Engine"),
  item(7, "Warp Core", "Warp Engine"),
  item(8, "Shields", "Ship Shields"),
  item(9, "Experimental", "Experimental Weapon"),
  item(10, "Device", "Ship Device"),
  item(11, "Tac Console", "Ship Tactical Console"),
  item(12, "Eng Console", "Ship Engineering Console"),
  item(13, "Sci Console", "Ship Science Console"),
  item(14, "Universal Console", "Universal Console"),
  item(15, "Rallus Unique", "Universal Console", {
    who: "Rallus Temporal Dyson Science Destroyer",
    equiplimit: 1,
  }),
  trait(21, "Rallus Trait"),
  trait(22, "Shared Trait"),
  personal(31, "Beam Training"),
  personal(32, "Precision"),
];

const traySkills: BoffPowerSource[] = [
  power(101, "Tactical Team", "Tactical", ["Lieutenant", null, null, null, null]),
  power(102, "Attack Pattern Beta", "Tactical", [null, "Lieutenant Commander", null, null, null]),
  power(103, "Emergency Power to Shields", "Engineering", ["Ensign", null, null, null, null]),
  power(104, "Directed Energy Modulation", "Engineering", [null, null, "Commander", null, null]),
  power(105, "Hazard Emitters", "Science", ["Lieutenant", null, null, null, null]),
  power(106, "Gravity Well", "Science", [null, null, "Commander", null, null, null]),
  power(107, "Override Subsystem Safeties", "Intelligence", ["Ensign", null, null, null, null]),
  power(108, " Heisenberg Amplifier", "Intelligence", [null, "Lieutenant Commander", null, null, null]),
];

function loadout(slots: CollectionLoadout["slots"], extra: Partial<CollectionLoadout> = {}): CollectionLoadout {
  return {
    id: "src",
    characterId: "c1",
    shipId: rallus.id,
    shipKey: rallus.name,
    name: "Rallus Tank",
    createdAt: STAMP,
    updatedAt: STAMP,
    slots,
    ...extra,
  };
}

function fill(slotId: string, itemId: number, catalogKind: CollectionLoadout["slots"][number]["catalogKind"] = "item") {
  return { slotId, itemId, catalogKind };
}

describe("migrateBuild", () => {
  it("names the new build from the source and target ship", () => {
    expect(defaultMigratedBuildName("Rallus Tank", tarellian.name)).toBe(
      "Rallus Tank → Tarellian Miracle Worker Heavy Cruiser",
    );
  });

  it("maps a Rallus build onto the Tarellian console and BOff layout", () => {
    const source = loadout(
      [
        fill("foreWeapon-0", 1),
        fill("foreWeapon-1", 2),
        fill("aftWeapon-0", 2),
        fill("aftWeapon-1", 3),
        fill("deflector", 4),
        fill("secondaryDeflector", 5),
        fill("impulse", 6),
        fill("core", 7),
        fill("shields", 8),
        fill("experimental", 9),
        fill("device-0", 10),
        fill("tacticalConsole-0", 11),
        fill("tacticalConsole-1", 11),
        fill("tacticalConsole-2", 11),
        fill("engineeringConsole-0", 12),
        fill("scienceConsole-0", 13),
        fill("universalConsole-0", 14),
        fill("universalConsole-1", 15),
        fill("starshipTrait-0", 21, "starshipTrait"),
        fill("captainStarship-0", 22, "starshipTrait"),
        fill("personalSpace-0", 31, "trait"),
        fill("boff-1-lieutenant", 101, "traySkill"),
        fill("boff-0-commander", 106, "traySkill"),
        fill("boff-2-ensign", 107, "traySkill"),
      ],
      { boffSeatCareers: { "3": "Science", "4": "Engineering" } },
    );
    const targetSlots = migrateHullSlots(tarellian);
    expect(targetSlots.filter((slot) => slot.kind === "tacticalConsole")).toHaveLength(2);
    expect(targetSlots.filter((slot) => slot.kind === "engineeringConsole")).toHaveLength(5);
    expect(targetSlots.filter((slot) => slot.kind === "scienceConsole")).toHaveLength(4);
    expect(targetSlots.filter((slot) => slot.kind === "universalConsole").length).toBeGreaterThan(0);

    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: tarellian,
      items: catalog,
      traySkills,
      sourceGrantKeys: new Set(["item:15", "starshipTrait:21"]),
      ownedOtherwiseKeys: new Set(),
    });

    expect(result.name).toBe("Rallus Tank → Tarellian Miracle Worker Heavy Cruiser");
    expect(result.slots.some((slot) => slot.itemId === 1 && slot.slotId.startsWith("foreWeapon"))).toBe(true);
    expect(result.slots.some((slot) => slot.itemId === 5)).toBe(false);
    expect(result.slots.some((slot) => slot.itemId === 9)).toBe(false);
    expect(result.preview.didntFit.some((row) => row.name === "Secondary Deflector")).toBe(true);
    expect(result.preview.didntFit.some((row) => row.name === "Experimental")).toBe(true);
    expect(result.preview.didntFit.some((row) => row.name === "Rallus Unique")).toBe(true);
    expect(result.preview.flagged.some((row) => row.name === "Rallus Unique")).toBe(true);
    expect(result.preview.flagged.some((row) => row.name === "Rallus Trait")).toBe(true);
    expect(result.slots.filter((slot) => slot.itemId === 11)).toHaveLength(3);
    expect(
      result.slots.filter(
        (slot) => slot.itemId === 11 && slot.slotId.startsWith("tacticalConsole"),
      ),
    ).toHaveLength(2);
    expect(result.slots.some((slot) => slot.itemId === 31)).toBe(true);
    expect(result.slots.some((slot) => slot.itemId === 22)).toBe(true);
    expect(result.boffSeatCareers?.["2"] === "Science" || result.preview.moved.some((row) => row.name === "Override Subsystem Safeties")).toBe(true);
    expect(source.slots).toHaveLength(24);
  });

  it("maps every seated piece when the target is the same ship", () => {
    const sourceSlots = migrateHullSlots(rallus);
    const slots = [
      fill("foreWeapon-0", 1),
      fill("aftWeapon-0", 3),
      fill("deflector", 4),
      fill("secondaryDeflector", 5),
      fill("core", 7),
      fill("device-0", 10),
      fill("scienceConsole-0", 13),
      fill("universalConsole-0", 14),
      fill("starshipTrait-0", 22, "starshipTrait"),
      fill("personalSpace-0", 31, "trait"),
      fill("boff-1-lieutenant", 101, "traySkill"),
    ];
    const result = migrateBuild({
      source: loadout(slots),
      sourceShip: rallus,
      targetShip: rallus,
      items: catalog,
      traySkills,
    });
    expect(result.preview.didntFit).toEqual([]);
    expect(result.slots.map((slot) => slot.itemId).sort((a, b) => a - b)).toEqual(
      slots.map((slot) => slot.itemId).sort((a, b) => a - b),
    );
    expect(sourceSlots.length).toBeGreaterThan(0);
  });

  it("flags Override Subsystem Safeties when the target Intelligence seat is below the source seat rank", () => {
    const sourceShip: MigrateShip = {
      ...rallus,
      boffs:
        "Commander Universal-Intelligence,Lieutenant Commander Tactical,Lieutenant Engineering,Ensign Science",
    };
    const source = loadout(
      [fill("boff-0-lieutenant", 107, "traySkill")],
      { shipId: sourceShip.id },
    );
    const result = migrateBuild({
      source,
      sourceShip,
      targetShip: tarellian,
      items: catalog,
      traySkills: [
        ...traySkills,
        power(107, "Override Subsystem Safeties", "Intelligence", [
          "Ensign",
          "Lieutenant",
          "Lt. Commander",
          null,
          null,
        ]),
      ],
    });
    expect(result.slots.some((slot) => slot.itemId === 107)).toBe(false);
    expect(result.preview.flagged).toContainEqual({
      section: "Bridge officers",
      name: "Override Subsystem Safeties",
      detail:
        "Intelligence ability needs a Commander Intelligence seat; target's Intelligence seat is Lieutenant Commander",
    });
  });

  it("places a Lieutenant Commander science ability on a free science seat before a lower-rank science ability", () => {
    const source = loadout([
      fill("boff-0-ltcmdr", 106, "traySkill"),
      fill("boff-0-lieutenant", 109, "traySkill"),
    ]);
    const result = migrateBuild({
      source,
      sourceShip: {
        ...rallus,
        boffs: "Commander Science,Lieutenant Commander Science,Ensign Science",
      },
      targetShip: {
        ...tarellian,
        boffs: "Lieutenant Commander Universal,Lieutenant Universal,Ensign Universal",
      },
      items: catalog,
      traySkills: [
        power(106, "Gravity Well", "Science", [
          "Lieutenant Commander",
          "Commander",
          "Commander",
          null,
          null,
        ]),
        power(109, "Destabilizing Resonance Beam", "Science", [
          "Lieutenant",
          "Lieutenant Commander",
          "Commander",
          null,
          null,
        ]),
      ],
    });
    const gravityWell = result.slots.find((slot) => slot.itemId === 106);
    expect(gravityWell?.slotId.endsWith("-ltcmdr")).toBe(true);
    expect(result.preview.moved.some((row) => row.name === "Gravity Well")).toBe(true);
  });

  it("downshifts Gravity Well III from the Rallus to Gravity Well I on the Tarellian", () => {
    const source = loadout(
      [
        {
          slotId: "boff-0-commander",
          itemId: 106,
          catalogKind: "traySkill",
          abilityRank: 2,
        },
        {
          slotId: "boff-0-ltcmdr",
          itemId: 109,
          catalogKind: "traySkill",
          abilityRank: 1,
        },
        {
          slotId: "boff-2-ltcmdr",
          itemId: 107,
          catalogKind: "traySkill",
          abilityRank: 2,
        },
      ],
      { boffSeatCareers: { "2": "Science" } },
    );
    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: tarellian,
      items: catalog,
      traySkills: [
        power(106, "Gravity Well", "Science", [
          "Lieutenant Commander",
          "Commander",
          "Commander",
          null,
          null,
        ]),
        power(109, "Destabilizing Resonance Beam", "Science", [
          "Lieutenant",
          "Lieutenant Commander",
          "Commander",
          null,
          null,
        ]),
        power(107, "Override Subsystem Safeties", "Intelligence", [
          "Ensign",
          "Lieutenant",
          "Lt. Commander",
          null,
          null,
        ]),
      ],
    });

    const gravityWell = result.slots.find((slot) => slot.itemId === 106);
    const resonanceBeam = result.slots.find((slot) => slot.itemId === 109);
    const overrideSafeties = result.slots.find((slot) => slot.itemId === 107);

    expect(gravityWell).toMatchObject({
      slotId: "boff-2-ltcmdr",
      abilityRank: 0,
    });
    expect(result.boffSeatCareers?.["2"]).toBe("Science");
    expect(result.preview.changed).toContainEqual({
      section: "Bridge officers",
      name: "Gravity Well",
      detail: "Gravity Well III → Gravity Well I (Lieutenant Commander Universal)",
    });
    expect(result.preview.flagged.some((row) => row.name === "Gravity Well")).toBe(false);

    expect(resonanceBeam?.slotId).toBe("boff-2-lieutenant");
    expect(resonanceBeam?.abilityRank).toBe(0);
    expect(result.preview.changed).toContainEqual({
      section: "Bridge officers",
      name: "Destabilizing Resonance Beam",
      detail:
        "Destabilizing Resonance Beam II → Destabilizing Resonance Beam I (Lieutenant Commander Universal)",
    });

    expect(overrideSafeties).toMatchObject({
      slotId: "boff-1-ltcmdr",
      abilityRank: 2,
    });
    expect(result.preview.moved).toContainEqual({
      section: "Bridge officers",
      name: "Override Subsystem Safeties",
      detail: "Lieutenant Commander Tactical-Intelligence · Lieutenant Commander",
    });
    expect(result.preview.changed.some((row) => row.name === "Override Subsystem Safeties")).toBe(
      false,
    );
    expect(result.preview.flagged.some((row) => row.name === "Override Subsystem Safeties")).toBe(
      false,
    );
  });

  it("uses full rank names when no Gravity Well rank fits the target seats", () => {
    const source = loadout([
      {
        slotId: "boff-0-commander",
        itemId: 106,
        catalogKind: "traySkill",
        abilityRank: 2,
      },
    ]);
    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: tarellian,
      items: catalog,
      traySkills: [
        power(106, "Gravity Well", "Science", [null, null, "Commander", null, null]),
      ],
    });
    expect(result.preview.flagged).toContainEqual({
      section: "Bridge officers",
      name: "Gravity Well",
      detail: "needs Commander rank; best compatible seat is Lieutenant Commander",
    });
  });

  it("lets Gravity Well take the Lieutenant Commander socket before a lower source-rank science ability", () => {
    const source = loadout([
      {
        slotId: "boff-0-commander",
        itemId: 106,
        catalogKind: "traySkill",
        abilityRank: 2,
      },
      {
        slotId: "boff-0-ltcmdr",
        itemId: 110,
        catalogKind: "traySkill",
        abilityRank: 0,
      },
    ]);
    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: {
        ...tarellian,
        boffs: "Lieutenant Commander Universal,Lieutenant Universal,Ensign Universal",
      },
      items: catalog,
      traySkills: [
        power(106, "Gravity Well", "Science", [
          "Lieutenant Commander",
          "Commander",
          "Commander",
          null,
          null,
        ]),
        power(110, "Tyken's Rift", "Science", [
          "Lieutenant Commander",
          null,
          null,
          null,
          null,
        ]),
      ],
    });
    expect(result.slots.find((slot) => slot.itemId === 106)?.slotId).toBe("boff-0-ltcmdr");
    expect(result.preview.flagged).toContainEqual({
      section: "Bridge officers",
      name: "Tyken's Rift",
      detail:
        "needs Lieutenant Commander rank; Lieutenant Commander Universal Lieutenant Commander slot used by Gravity Well",
    });
  });

  it("copies mark, quality, modifiers, and BOff ability ranks onto the migrated build", () => {
    const source = loadout([
      {
        slotId: "foreWeapon-0",
        itemId: 1,
        catalogKind: "item",
        quality: "Ultra Rare",
        mark: "XV",
        modifiers: ["CrtD", "Dmg"],
      },
      {
        slotId: "tacticalConsole-0",
        itemId: 11,
        catalogKind: "item",
        quality: "Epic",
        mark: "XIV",
        modifiers: ["CrtH"],
      },
      {
        slotId: "deflector",
        itemId: 4,
        catalogKind: "item",
        quality: "Very Rare",
        mark: "XII",
        modifiers: ["HullCap"],
      },
      {
        slotId: "shields",
        itemId: 8,
        catalogKind: "item",
        quality: "Rare",
        mark: "XIII",
      },
      {
        slotId: "impulse",
        itemId: 6,
        catalogKind: "item",
        quality: "Ultra Rare",
        mark: "XIV",
        modifiers: ["Full"],
      },
      {
        slotId: "core",
        itemId: 7,
        catalogKind: "item",
        quality: "Epic",
        mark: "XV",
      },
      {
        slotId: "device-0",
        itemId: 10,
        catalogKind: "item",
        quality: "Very Rare",
        mark: "XII",
      },
      {
        slotId: "boff-1-lieutenant",
        itemId: 101,
        catalogKind: "traySkill",
        abilityRank: 1,
      },
    ]);
    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: tarellian,
      items: catalog,
      traySkills: [
        ...traySkills,
        power(101, "Tactical Team", "Tactical", [
          "Ensign",
          "Lieutenant",
          "Lieutenant Commander",
          null,
          null,
        ]),
      ],
    });
    const weapon = result.slots.find((slot) => slot.itemId === 1);
    expect(weapon).toMatchObject({
      quality: "Ultra Rare",
      mark: "XV",
      modifiers: ["CrtD", "Dmg"],
    });
    expect(result.slots.find((slot) => slot.itemId === 11)).toMatchObject({
      quality: "Epic",
      mark: "XIV",
      modifiers: ["CrtH"],
    });
    expect(result.slots.find((slot) => slot.itemId === 4)).toMatchObject({
      quality: "Very Rare",
      mark: "XII",
      modifiers: ["HullCap"],
    });
    expect(result.slots.find((slot) => slot.itemId === 8)).toMatchObject({
      quality: "Rare",
      mark: "XIII",
    });
    expect(result.slots.find((slot) => slot.itemId === 6)).toMatchObject({
      quality: "Ultra Rare",
      mark: "XIV",
      modifiers: ["Full"],
    });
    expect(result.slots.find((slot) => slot.itemId === 7)).toMatchObject({
      quality: "Epic",
      mark: "XV",
    });
    expect(result.slots.find((slot) => slot.itemId === 10)).toMatchObject({
      quality: "Very Rare",
      mark: "XII",
    });
    expect(result.slots.find((slot) => slot.itemId === 101)?.abilityRank).toBe(1);

    const saved = saveMigratedLoadout(
      {
        ...createEmptyCollectionState(),
        activeCharacterId: "c1",
        characters: [
          {
            id: "c1",
            name: "Antonel",
            createdAt: STAMP,
            accountId: "a1",
          },
        ],
      },
      {
        characterId: "c1",
        shipId: result.shipId,
        shipKey: result.shipKey,
        name: result.name,
        slots: result.slots,
        boffSeatCareers: result.boffSeatCareers,
      },
    );
    const hydrated = hydrateCollectionState(JSON.parse(JSON.stringify(saved)));
    const stored = hydrated.loadouts[0];
    expect(stored?.slots.find((slot) => slot.itemId === 1)).toMatchObject({
      quality: "Ultra Rare",
      mark: "XV",
      modifiers: ["CrtD", "Dmg"],
    });
    expect(stored?.slots.find((slot) => slot.itemId === 101)?.abilityRank).toBe(1);
  });

  it("puts overflow gear on a smaller ship into Didn't fit", () => {
    const source = loadout([
      fill("foreWeapon-0", 1),
      fill("foreWeapon-1", 1),
      fill("foreWeapon-2", 2),
      fill("foreWeapon-3", 2),
      fill("aftWeapon-0", 3),
      fill("aftWeapon-1", 2),
      fill("aftWeapon-2", 2),
      fill("tacticalConsole-0", 11),
      fill("tacticalConsole-1", 11),
      fill("tacticalConsole-2", 11),
      fill("device-0", 10),
      fill("device-1", 10),
      fill("device-2", 10),
      fill("boff-0-commander", 106, "traySkill"),
    ]);
    const result = migrateBuild({
      source,
      sourceShip: rallus,
      targetShip: smallShip,
      items: catalog,
      traySkills,
    });
    expect(result.preview.didntFit.length).toBeGreaterThan(0);
    expect(result.slots.filter((slot) => slot.slotId.startsWith("foreWeapon")).length).toBeLessThanOrEqual(3);
    expect(result.preview.flagged.some((row) => row.name === "Gravity Well") || result.preview.didntFit.some((row) => row.name === "Gravity Well")).toBe(true);
  });
});
