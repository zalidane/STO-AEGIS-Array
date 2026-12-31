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
import {
  experimentalWeaponIdsFromOwnedShips,
  starshipTraitIdsFromOwnedShips,
  uniqueConsoleIdsFromOwnedShips,
} from "@/logic/loadout/hullGrants";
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
  ships?: ReadonlyArray<{ id: number }>;
};

export type HullGrantItem = {
  id: number;
  name: string;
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
  const shipsById = new Map(catalog.ships.map((ship) => [ship.id, ship]));
  const grants = new Map<string, DerivedHullGrant>();

  for (const entry of state.entries) {
    if (entry.kind !== "ship") continue;
    const ship = shipsById.get(entry.catalogId);
    if (!ship) continue;
    const bind = resolvedBindForEntry(entry, bindScopeFromShipCost(ship.cost));
    for (const granted of grantsFromShip(ship, catalog)) {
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

export function grantForCatalogId(
  grants: readonly DerivedHullGrant[],
  kind: CatalogKind,
  catalogId: number,
): DerivedHullGrant | null {
  if (kind !== "item" && kind !== "starshipTrait") return null;
  return (
    grants.find((grant) => grant.kind === kind && grant.catalogId === catalogId) ??
    null
  );
}

export function shipsGrantingCatalogItem(
  catalog: HullGrantCatalog,
  kind: CatalogKind,
  catalogId: number,
): HullGrantShip[] {
  if (kind !== "item" && kind !== "starshipTrait") return [];
  return catalog.ships.filter((ship) =>
    grantsFromShip(ship, catalog).some(
      (grant) => grant.kind === kind && grant.catalogId === catalogId,
    ),
  );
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

function grantsFromShip(
  ship: HullGrantShip,
  catalog: HullGrantCatalog,
): Array<{ kind: "item" | "starshipTrait"; catalogId: number }> {
  const owned = new Set([ship.id]);
  const items: Array<{ kind: "item" | "starshipTrait"; catalogId: number }> = [];
  for (const id of uniqueConsoleIdsFromOwnedShips(catalog.ships, owned, catalog.items)) {
    items.push({ kind: "item", catalogId: id });
  }
  for (const id of experimentalWeaponIdsFromOwnedShips(
    catalog.ships,
    owned,
    catalog.items,
  )) {
    items.push({ kind: "item", catalogId: id });
  }
  for (const id of starshipTraitIdsFromOwnedShips(catalog.starshipTraits, owned)) {
    items.push({ kind: "starshipTrait", catalogId: id });
  }
  for (const id of launchAbilityItemIds(ship, catalog.items)) {
    items.push({ kind: "item", catalogId: id });
  }
  for (const id of exactWhoItemIds(ship, catalog.items)) {
    items.push({ kind: "item", catalogId: id });
  }
  return dedupeGrants(items);
}

function launchAbilityItemIds(
  ship: HullGrantShip,
  items: ReadonlyArray<HullGrantItem>,
): number[] {
  const ids: number[] = [];
  for (const ability of splitAbilities(ship.abilities)) {
    const launched = launchTarget(ability);
    if (!launched) continue;
    for (const item of items) {
      if (itemMatchesLaunch(item, launched)) ids.push(item.id);
    }
  }
  return ids;
}

function exactWhoItemIds(
  ship: HullGrantShip,
  items: ReadonlyArray<HullGrantItem>,
): number[] {
  const names = shipNames(ship);
  if (names.size === 0) return [];
  const ids: number[] = [];
  for (const item of items) {
    if (isUpgradeHangar(item.name)) continue;
    const who = normalize(item.who);
    if (!who || who.includes(",") || who.startsWith("any ")) continue;
    if (names.has(who)) ids.push(item.id);
  }
  return ids;
}

function itemMatchesLaunch(item: HullGrantItem, launched: string): boolean {
  if (isUpgradeHangar(item.name)) return false;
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

function dedupeGrants(
  grants: Array<{ kind: "item" | "starshipTrait"; catalogId: number }>,
): Array<{ kind: "item" | "starshipTrait"; catalogId: number }> {
  const seen = new Set<string>();
  const next: Array<{ kind: "item" | "starshipTrait"; catalogId: number }> = [];
  for (const grant of grants) {
    const key = `${grant.kind}:${grant.catalogId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(grant);
  }
  return next;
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
