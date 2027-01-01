import { clampPage, clampPageSize, paginate } from "./limits.js";
import { itemBelongsToSet, parseSetMembers } from "./setBonusMatch.js";
import { extraSlotSummary, normalizeItemType, parseBoffSeats } from "./slots.js";
import type { HullGrantCatalog } from "./hullGrants.js";
import { itemObtainFromCatalog } from "./itemObtain.js";
import type {
  CatalogHit,
  ItemDetails,
  McpCatalog,
  ResolvedCatalogRow,
  SearchCatalogInput,
  SetBonusDetails,
  ShipDetails,
} from "./types.js";

export type MemoryShip = ShipDetails & { wikiName: string; boffs?: string | null; t5uConsole?: string | null };
export type MemoryItem = Omit<
  ItemDetails,
  "boundWhen" | "grantedByShips" | "source" | "obtain" | "shipGranted"
> & {
  searchText?: string;
  boundWhen?: string | null;
};
export type MemoryTrait = ResolvedCatalogRow & { summary?: string | null };
export type MemoryStarshipTrait = ResolvedCatalogRow & { summary?: string | null; shipIds?: number[] };

export function createMemoryMcpCatalog(seed: {
  ships?: MemoryShip[];
  items?: MemoryItem[];
  traits?: MemoryTrait[];
  starshipTraits?: MemoryStarshipTrait[];
  traySkills?: ResolvedCatalogRow[];
  sets?: SetBonusDetails[];
}): McpCatalog {
  const ships = seed.ships ?? [];
  const items = seed.items ?? [];
  const traits = seed.traits ?? [];
  const starshipTraits = seed.starshipTraits ?? [];
  const traySkills = seed.traySkills ?? [];
  const sets = seed.sets ?? [];

  return {
    async search(input) {
      const kind = input.kind ?? "item";
      const rows = hitsFor(kind, input, { ships, items, traits, starshipTraits, sets });
      const paged = paginate(rows, clampPage(input.page), clampPageSize(input.pageSize));
      return { total: rows.length, items: paged.items };
    },
    async getItem(query) {
      const item = findItem(items, query);
      return item ? withItemObtain(item, ships) : null;
    },
    async getShip(query) {
      return findShip(ships, query);
    },
    async getSetBonus(query) {
      if (query.id != null) return sets.find((set) => set.id === query.id) ?? null;
      if (!query.name) return null;
      return sets.find((set) => set.name.toLowerCase() === query.name!.toLowerCase()) ?? null;
    },
    async resolveShip(query) {
      const ship = findShip(ships, query);
      return ship ? { kind: "ship", id: ship.id, name: ship.name, type: ship.type, faction: ship.faction } : null;
    },
    async resolveItem(query) {
      const item = findItem(items, query);
      return item ? { kind: "item", id: item.id, name: item.name, type: item.type } : null;
    },
    async resolveTrait(query) {
      if (query.id != null) return traits.find((trait) => trait.id === query.id) ?? null;
      if (!query.name) return null;
      return (
        traits.find((trait) => {
          if (trait.name.toLowerCase() !== query.name!.toLowerCase()) return false;
          if (query.type && (trait.type ?? "").toLowerCase() !== query.type.toLowerCase()) return false;
          if (
            query.environment &&
            (trait.environment ?? "").toLowerCase() !== query.environment.toLowerCase()
          ) {
            return false;
          }
          return true;
        }) ?? null
      );
    },
    async resolveStarshipTrait(query) {
      if (query.id != null) return starshipTraits.find((trait) => trait.id === query.id) ?? null;
      if (!query.name) return null;
      return starshipTraits.find((trait) => trait.name.toLowerCase() === query.name!.toLowerCase()) ?? null;
    },
    async resolveTraySkill(query) {
      if (query.id != null) return traySkills.find((skill) => skill.id === query.id) ?? null;
      if (!query.name) return null;
      return traySkills.find((skill) => skill.name.toLowerCase() === query.name!.toLowerCase()) ?? null;
    },
    async grantCatalog() {
      return {
        ships: ships.map((ship) => ({
          id: ship.id,
          name: ship.name,
          wikiName: ship.wikiName,
          type: ship.type,
          abilities: ship.abilities,
          uniconsole: ship.uniqueConsole?.name ?? null,
          uniconsoleId: ship.uniqueConsole?.id ?? null,
          experimentalWeapon: ship.experimentalWeapon?.name ?? null,
          experimentalWeaponId: ship.experimentalWeapon?.id ?? null,
        })),
        starshipTraits: starshipTraits.map((trait) => ({
          id: trait.id,
          name: trait.name,
          shipIds: trait.shipIds ?? [],
        })),
        items: items.map((item) => ({
          id: item.id,
          name: item.name,
          type: item.type,
          who: item.who,
        })),
      } satisfies HullGrantCatalog;
    },
    async listTraits() {
      return traits;
    },
  };
}

export function sampleScienceShip(): MemoryShip {
  const seats = parseBoffSeats("Lieutenant Science, Commander Science");
  const extras = extraSlotSummary({
    tier: 6,
    scienceSlots: 5,
    boffs: "Lieutenant Science, Commander Science",
  });
  return {
    id: 10,
    name: "Batlh Intel Science Vessel",
    wikiName: "Batlh Intel Science Vessel",
    type: "Science Vessel",
    faction: "Klingon Empire",
    tier: 6,
    cost: "3000;Zen",
    seats,
    specializations: [],
    weapons: { fore: 3, aft: 3, cannons: false, experimental: false },
    consoles: { tactical: 2, engineering: 2, science: 5 },
    devices: 2,
    hangars: 0,
    secondaryDeflector: true,
    extras: { universalConsoles: extras.universalConsoles, notes: extras.notes },
    uniqueConsole: { id: 21, name: "Console - Universal - Radiation Bombardment Matrix", type: "Universal Console" },
    experimentalWeapon: null,
    starshipTraits: [{ id: 31, name: "Improved Tachyon Beam", summary: "Tachyon Beam lasts longer." }],
    abilities: "Sensor Analysis",
  };
}

export function sampleRadiationConsole(): MemoryItem {
  return {
    id: 21,
    name: "Console - Universal - Radiation Bombardment Matrix",
    type: "Universal Console",
    rarity: "Very Rare",
    bind: "Character",
    who: "Batlh Intel Science Vessel",
    equipLimit: 1,
    stats: [{ heading: "Passive", text: "+Radiation Damage" }],
    modifiers: [],
    sets: [],
    searchText: "Radiation Bombardment Matrix radiation",
  };
}

function hitsFor(
  kind: NonNullable<SearchCatalogInput["kind"]>,
  input: SearchCatalogInput,
  seed: {
    ships: MemoryShip[];
    items: MemoryItem[];
    traits: MemoryTrait[];
    starshipTraits: MemoryStarshipTrait[];
    sets: SetBonusDetails[];
  },
): CatalogHit[] {
  if (kind === "ship") {
    return seed.ships
      .filter((ship) => matchText([ship.name, ship.type, ship.faction, ship.abilities], input.text))
      .filter((ship) => matchText([ship.faction], input.faction))
      .filter((ship) => matchText([ship.type], input.type))
      .filter((ship) => matchText([ship.name, ship.abilities], input.damageType))
      .map((ship) => ({
        kind: "ship" as const,
        id: ship.id,
        name: ship.name,
        type: ship.type,
        faction: ship.faction,
        cost: ship.cost,
        obtain: ship.cost ?? "check in-game",
      }));
  }
  if (kind === "trait") {
    return seed.traits
      .filter((trait) => matchText([trait.name, trait.summary], input.text ?? input.damageType))
      .map((trait) => ({
        kind: "trait" as const,
        id: trait.id,
        name: trait.name,
        type: trait.type ?? null,
        environment: trait.environment ?? null,
        summary: trait.summary ?? null,
      }));
  }
  if (kind === "starshipTrait") {
    return seed.starshipTraits
      .filter((trait) => matchText([trait.name, trait.summary], input.text ?? input.damageType))
      .map((trait) => ({
        kind: "starshipTrait" as const,
        id: trait.id,
        name: trait.name,
        type: trait.type ?? null,
        summary: trait.summary ?? null,
      }));
  }
  if (kind === "setBonus") {
    return seed.sets
      .filter((set) => matchText([set.name, set.passives, set.members.join(" ")], input.text ?? input.damageType))
      .map((set) => ({ kind: "setBonus" as const, id: set.id, name: set.name, summary: set.passives }));
  }
  const type = normalizeItemType(input.type);
  return seed.items
    .filter((item) => matchText([item.name, item.type, item.searchText, item.stats.map((stat) => stat.text).join(" ")], input.text))
    .filter((item) => !type || (item.type ?? "").toLowerCase() === type)
    .filter((item) => matchText([item.who], input.faction))
    .filter((item) =>
      matchText([item.name, item.searchText, item.stats.map((stat) => stat.text).join(" ")], input.damageType),
    )
    .map((item) => {
      const obtain = itemObtainFromCatalog({
        itemId: item.id,
        itemName: item.name,
        who: item.who,
        ships: seed.ships.map(shipObtainRow),
      });
      return {
        kind: "item" as const,
        id: item.id,
        name: item.name,
        type: item.type,
        rarity: item.rarity,
        who: item.who,
        source: obtain.source,
        obtain: obtain.obtain,
        shipGranted: obtain.shipGranted,
        grantedByShips: obtain.grantedByShips,
      };
    });
}

function withItemObtain(item: MemoryItem, ships: MemoryShip[]): ItemDetails {
  const obtain = itemObtainFromCatalog({
    itemId: item.id,
    itemName: item.name,
    who: item.who,
    ships: ships.map(shipObtainRow),
  });
  return {
    ...item,
    boundWhen: item.boundWhen ?? null,
    grantedByShips: obtain.grantedByShips,
    source: obtain.source,
    obtain: obtain.obtain,
    shipGranted: obtain.shipGranted,
  };
}

function shipObtainRow(ship: MemoryShip) {
  return {
    id: ship.id,
    name: ship.name,
    wikiName: ship.wikiName,
    uniconsole: ship.uniqueConsole?.name ?? null,
    uniconsoleId: ship.uniqueConsole?.id ?? null,
    experimentalWeapon: ship.experimentalWeapon?.name ?? null,
    experimentalWeaponId: ship.experimentalWeapon?.id ?? null,
  };
}

function findShip(
  ships: MemoryShip[],
  query: { id?: number | undefined; name?: string | undefined },
) {
  if (query.id != null) return ships.find((ship) => ship.id === query.id) ?? null;
  if (!query.name) return null;
  const needle = query.name.toLowerCase();
  return (
    ships.find((ship) => ship.name.toLowerCase() === needle || ship.wikiName.toLowerCase() === needle) ??
    ships.find((ship) => ship.name.toLowerCase().includes(needle)) ??
    null
  );
}

function findItem(
  items: MemoryItem[],
  query: { id?: number | undefined; name?: string | undefined; type?: string | undefined },
) {
  if (query.id != null) return items.find((item) => item.id === query.id) ?? null;
  if (!query.name) return null;
  const type = normalizeItemType(query.type);
  return (
    items.find((item) => {
      if (item.name.toLowerCase() !== query.name!.toLowerCase()) return false;
      if (type && (item.type ?? "").toLowerCase() !== type) return false;
      return true;
    }) ?? null
  );
}

function matchText(values: Array<string | null | undefined>, needle: string | undefined): boolean {
  if (!needle?.trim()) return true;
  const lower = needle.toLowerCase();
  return values.some((value) => (value ?? "").toLowerCase().includes(lower));
}

export function setsForItem(itemName: string, sets: SetBonusDetails[]) {
  return sets
    .filter((set) => itemBelongsToSet(itemName, { name: set.name, members: set.members.join("\n") }))
    .map((set) => ({ id: set.id, name: set.name, required: set.required }));
}

export { parseSetMembers };
