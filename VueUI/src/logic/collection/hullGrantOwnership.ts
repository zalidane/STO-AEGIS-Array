import {
  resolvedBindForEntry,
  visibleEntriesForActiveCharacter,
} from "@/logic/collection/state";
import { bindScopeFromShipCost } from "@/logic/collection/bind";
import type {
  BindScope,
  CatalogKind,
  CollectionEntry,
  CollectionState,
} from "@/logic/collection/types";
import { sameStoAccount } from "@/logic/collection/accounts";

export type HullGrantShip = {
  id: number;
  name?: string | null;
  wikiName?: string | null;
  cost?: string | null;
  abilities?: string | null;
  uniconsole?: string | null;
  uniconsoleId?: number | null;
  experimentalWeapon?: string | null;
  experimentalWeaponId?: number | null;
};

export type HullGrantTrait = {
  id: number;
  ships?: ReadonlyArray<{ id?: number }>;
};

export type HullGrantItem = {
  id: number;
  name?: string | null;
  type?: string | null;
  who?: string | null;
};

export type HullGrantCatalog = {
  ships: ReadonlyArray<HullGrantShip>;
  starshipTraits: ReadonlyArray<HullGrantTrait>;
  items: ReadonlyArray<HullGrantItem>;
};

export type DerivedHullGrant = {
  kind: "item" | "starshipTrait";
  catalogId: number;
  characterId: string;
  bind: BindScope;
  sourceShipIds: number[];
  sourceShipNames: string[];
};

type GrantRef = { kind: "item" | "starshipTrait"; catalogId: number };

type HullGrantIndex = {
  grantsByShipId: Map<number, GrantRef[]>;
  shipsByGrant: Map<string, HullGrantShip[]>;
};

const indexByShips = new WeakMap<
  object,
  WeakMap<object, WeakMap<object, HullGrantIndex>>
>();


export function grantSourceLabel(names: readonly string[]): string {
  const unique = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  if (unique.length === 0) return "";
  return `from ${unique.join(", ")}`;
}

/**
 * Items and starship traits unlocked by owned hulls. Derived at read time
 * from catalog grant fields; nothing is written into the stored collection.
 */
export function derivedHullGrants(
  state: CollectionState,
  catalog: HullGrantCatalog,
): DerivedHullGrant[] {
  const index = hullGrantIndex(catalog);
  const shipsById = new Map(catalog.ships.map((ship) => [ship.id, ship]));
  const grants = new Map<string, DerivedHullGrant>();

  for (const entry of state.entries) {
    if (entry.kind !== "ship") continue;
    const ship = shipsById.get(entry.catalogId);
    if (!ship) continue;
    const bind = resolvedBindForEntry(entry, bindScopeFromShipCost(ship.cost));
    for (const granted of index.grantsByShipId.get(ship.id) ?? []) {
      const key = `${granted.kind}:${granted.catalogId}:${entry.characterId}`;
      const existing = grants.get(key);
      const shipName = ship.name?.trim() || `Ship #${ship.id}`;
      if (existing) {
        if (!existing.sourceShipIds.includes(ship.id)) {
          existing.sourceShipIds.push(ship.id);
          existing.sourceShipNames.push(shipName);
        }
        if (bind === "account") existing.bind = "account";
        continue;
      }
      grants.set(key, {
        kind: granted.kind,
        catalogId: granted.catalogId,
        characterId: entry.characterId,
        bind,
        sourceShipIds: [ship.id],
        sourceShipNames: [shipName],
      });
    }
  }

  return [...grants.values()];
}

export function hullGrantsVisibleToCaptain(
  state: CollectionState,
  catalog: HullGrantCatalog,
  characterId: string | null,
): DerivedHullGrant[] {
  if (!characterId) return [];
  const captain = state.characters.find((row) => row.id === characterId);
  if (!captain) return [];
  return derivedHullGrants(state, catalog).filter((grant) => {
    if (grant.characterId === characterId) return true;
    if (grant.bind !== "account") return false;
    return sameStoAccount(state, grant.characterId, characterId);
  });
}

export function hullGrantsVisibleToActive(
  state: CollectionState,
  catalog: HullGrantCatalog,
): DerivedHullGrant[] {
  return hullGrantsVisibleToCaptain(state, catalog, state.activeCharacterId);
}

const grantLookupCache = new WeakMap<
  readonly DerivedHullGrant[],
  Map<string, DerivedHullGrant>
>();

export function grantForCatalogId(
  grants: readonly DerivedHullGrant[],
  kind: CatalogKind,
  catalogId: number,
): DerivedHullGrant | null {
  if (kind !== "item" && kind !== "starshipTrait") return null;
  let lookup = grantLookupCache.get(grants);
  if (!lookup) {
    lookup = new Map();
    for (const grant of grants) {
      const key = `${grant.kind}:${grant.catalogId}`;
      if (!lookup.has(key)) lookup.set(key, grant);
    }
    grantLookupCache.set(grants, lookup);
  }
  return lookup.get(`${kind}:${catalogId}`) ?? null;
}

export function shipsGrantingCatalogItem(
  catalog: HullGrantCatalog,
  kind: CatalogKind,
  catalogId: number,
): HullGrantShip[] {
  if (kind !== "item" && kind !== "starshipTrait") return [];
  return hullGrantIndex(catalog).shipsByGrant.get(`${kind}:${catalogId}`) ?? [];
}

/** Catalog grant fields this derivation reads. */
export const HULL_GRANT_CATALOG_FIELDS = [
  "Ship.uniconsole / uniconsoleId",
  "Ship.experimentalWeapon / experimentalWeaponId",
  "StarshipTrait.ships",
  "Ship.abilities Launch … matched to Hangar Bay or console items",
  "Infobox.who naming exactly one hull, excluding Advanced/Elite hangar upgrades",
] as const;

export const HULL_GRANT_CATALOG_GAPS = [
  "Advanced and Elite hangar pets are upgrades, not ownership grants, even when Infobox.who names the hull.",
  "Launch abilities that do not resolve to a catalog item are omitted.",
  "Infobox.who class lists (Any Full Carrier, hull families) are equip restrictions, not ownership grants.",
  "Ship.t5uConsole is a slot career, not an item.",
  "Reward packs, bundled set pieces, and devices are omitted unless a grant field above names them.",
  "SwObtain.ships records where a weapon family drops, not what a hull unlocks.",
] as const;

function hullGrantIndex(catalog: HullGrantCatalog): HullGrantIndex {
  let byTraits = indexByShips.get(catalog.ships);
  if (!byTraits) {
    byTraits = new WeakMap();
    indexByShips.set(catalog.ships, byTraits);
  }
  let byItems = byTraits.get(catalog.starshipTraits);
  if (!byItems) {
    byItems = new WeakMap();
    byTraits.set(catalog.starshipTraits, byItems);
  }
  const cached = byItems.get(catalog.items);
  if (cached) return cached;
  const index = buildHullGrantIndex(catalog);
  byItems.set(catalog.items, index);
  return index;
}

function buildHullGrantIndex(catalog: HullGrantCatalog): HullGrantIndex {
  const itemIdByName = new Map<string, number>();
  const itemsByName = new Map<string, HullGrantItem[]>();
  const itemsByWho = new Map<string, HullGrantItem[]>();
  for (const item of catalog.items) {
    const name = normalize(item.name);
    if (name && !itemIdByName.has(name)) itemIdByName.set(name, item.id);
    if (name) pushMap(itemsByName, name, item);
    if (isUpgradeHangar(item.name ?? "")) continue;
    const who = normalize(item.who);
    if (!who || who.includes(",") || who.startsWith("any ")) continue;
    pushMap(itemsByWho, who, item);
  }

  const traitsByShipId = new Map<number, number[]>();
  for (const trait of catalog.starshipTraits) {
    for (const ship of trait.ships ?? []) {
      if (typeof ship.id !== "number") continue;
      const list = traitsByShipId.get(ship.id) ?? [];
      list.push(trait.id);
      traitsByShipId.set(ship.id, list);
    }
  }

  const grantsByShipId = new Map<number, GrantRef[]>();
  const shipsByGrant = new Map<string, HullGrantShip[]>();
  for (const ship of catalog.ships) {
    const grants = grantsFromShip(ship, {
      itemIdByName,
      itemsByName,
      itemsByWho,
      traitIds: traitsByShipId.get(ship.id) ?? [],
    });
    grantsByShipId.set(ship.id, grants);
    for (const grant of grants) {
      pushMap(shipsByGrant, `${grant.kind}:${grant.catalogId}`, ship);
    }
  }
  return { grantsByShipId, shipsByGrant };
}

function grantsFromShip(
  ship: HullGrantShip,
  index: {
    itemIdByName: Map<string, number>;
    itemsByName: Map<string, HullGrantItem[]>;
    itemsByWho: Map<string, HullGrantItem[]>;
    traitIds: number[];
  },
): GrantRef[] {
  const grants: GrantRef[] = [];
  const consoleId = grantItemId(
    ship.uniconsoleId,
    ship.uniconsole,
    index.itemIdByName,
  );
  if (consoleId != null) grants.push({ kind: "item", catalogId: consoleId });
  const weaponId = grantItemId(
    ship.experimentalWeaponId,
    ship.experimentalWeapon,
    index.itemIdByName,
  );
  if (weaponId != null) grants.push({ kind: "item", catalogId: weaponId });
  for (const id of index.traitIds) {
    grants.push({ kind: "starshipTrait", catalogId: id });
  }
  for (const ability of splitAbilities(ship.abilities)) {
    const launched = launchTarget(ability);
    if (!launched) continue;
    for (const item of launchItems(launched, index.itemsByName)) {
      grants.push({ kind: "item", catalogId: item.id });
    }
  }
  for (const name of shipNames(ship)) {
    for (const item of index.itemsByWho.get(name) ?? []) {
      grants.push({ kind: "item", catalogId: item.id });
    }
  }
  return dedupeGrants(grants);
}

function grantItemId(
  linkedId: number | null | undefined,
  named: string | null | undefined,
  itemIdByName: Map<string, number>,
): number | null {
  if (linkedId != null) return linkedId;
  const key = normalize(named);
  if (!key) return null;
  return itemIdByName.get(key) ?? null;
}

function launchItems(
  launched: string,
  itemsByName: Map<string, HullGrantItem[]>,
): HullGrantItem[] {
  const target = normalize(launched);
  if (!target) return [];
  const names = new Set<string>([
    target,
    `hangar - ${target}`,
    `hangar - ${target}s`,
  ]);
  if (target.endsWith("s")) names.add(target.slice(0, -1));
  const hangar = `hangar - ${target}`;
  if (hangar.endsWith("s")) names.add(hangar.slice(0, -1));

  const found: HullGrantItem[] = [];
  const seen = new Set<number>();
  for (const name of names) {
    for (const item of itemsByName.get(name) ?? []) {
      if (seen.has(item.id) || !itemMatchesLaunch(item, launched)) continue;
      seen.add(item.id);
      found.push(item);
    }
  }
  // Plural hangar names such as "Hangar - Obelisk Swarmers" are covered by the
  // generated names above. Also accept a bare item whose name plus "s" matches.
  for (const item of itemsByName.get(`${target}s`) ?? []) {
    if (seen.has(item.id) || !itemMatchesLaunch(item, launched)) continue;
    seen.add(item.id);
    found.push(item);
  }
  return found;
}

function itemMatchesLaunch(item: HullGrantItem, launched: string): boolean {
  if (isUpgradeHangar(item.name ?? "")) return false;
  const itemName = normalize(item.name);
  const target = normalize(launched);
  if (!itemName || !target) return false;
  if (itemName === target || itemName === `hangar - ${target}`) return true;
  if (itemName === `hangar - ${target}s` || `${itemName}s` === `hangar - ${target}`) {
    return true;
  }
  const stripped = itemName.replace(/^hangar - /, "");
  return stripped === target || stripped === `${target}s` || `${stripped}s` === target;
}

function isUpgradeHangar(name: string): boolean {
  return /^hangar - (advanced|elite)\b/i.test(name.trim());
}

function launchTarget(ability: string): string | null {
  const match = /^launch\s+(.+)$/i.exec(ability.trim());
  return match?.[1]?.trim() || null;
}

function splitAbilities(abilities: string | null | undefined): string[] {
  if (!abilities) return [];
  return abilities
    .split(",")
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function shipNames(ship: HullGrantShip): Set<string> {
  const names = new Set<string>();
  const name = normalize(ship.name);
  const wiki = normalize(ship.wikiName);
  if (name) names.add(name);
  if (wiki) names.add(wiki);
  return names;
}

function normalize(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}

function dedupeGrants(grants: GrantRef[]): GrantRef[] {
  const seen = new Set<string>();
  const next: GrantRef[] = [];
  for (const grant of grants) {
    const key = `${grant.kind}:${grant.catalogId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(grant);
  }
  return next;
}

function pushMap<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** Stored entries plus grant rows the active captain can see. */
export function visibleEntriesIncludingHullGrants(
  state: CollectionState,
  catalog: HullGrantCatalog,
  bindForEntry: (entry: CollectionEntry) => BindScope,
): CollectionEntry[] {
  const stored = visibleEntriesForActiveCharacter(state, bindForEntry);
  const seen = new Set(stored.map((entry) => `${entry.kind}:${entry.catalogId}`));
  const extra: CollectionEntry[] = [];
  for (const grant of hullGrantsVisibleToActive(state, catalog)) {
    const key = `${grant.kind}:${grant.catalogId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    extra.push({
      id: `grant:${grant.kind}:${grant.catalogId}:${grant.characterId}`,
      characterId: grant.characterId,
      kind: grant.kind,
      catalogId: grant.catalogId,
      collectedAt: "",
      bind: grant.bind,
    });
  }
  return [...stored, ...extra];
}
