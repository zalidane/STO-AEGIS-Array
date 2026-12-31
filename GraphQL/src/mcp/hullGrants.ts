export type HullGrantShip = {
  id: number;
  name: string;
  wikiName?: string | null;
  type?: string | null;
  cost?: string | null;
  abilities?: string | null;
  uniconsole?: string | null;
  uniconsoleId?: number | null;
  experimentalWeapon?: string | null;
  experimentalWeaponId?: number | null;
};

export type HullGrantTrait = {
  id: number;
  name: string;
  shipIds: number[];
};

export type HullGrantItem = {
  id: number;
  name: string;
  type?: string | null;
  who?: string | null;
};

export type HullGrantCatalog = {
  ships: readonly HullGrantShip[];
  starshipTraits: readonly HullGrantTrait[];
  items: readonly HullGrantItem[];
};

export type DerivedHullGrant = {
  kind: "item" | "starshipTrait";
  catalogId: number;
  sourceShipIds: number[];
  sourceShipNames: string[];
};

export function grantSourceLabel(names: readonly string[]): string {
  const unique = [...new Set(names.map((name) => name.trim()).filter(Boolean))];
  if (unique.length === 0) return "";
  return `from ${unique.join(", ")}`;
}

export function derivedHullGrantsForShips(
  ownedShips: ReadonlyArray<{ shipId: number; shipName: string }>,
  catalog: HullGrantCatalog,
): DerivedHullGrant[] {
  const shipsById = new Map(catalog.ships.map((ship) => [ship.id, ship]));
  const index = buildIndex(catalog);
  const grants = new Map<string, DerivedHullGrant>();

  for (const owned of ownedShips) {
    const ship = shipsById.get(owned.shipId);
    if (!ship) continue;
    const shipName = owned.shipName.trim() || ship.name;
    for (const granted of index.get(ship.id) ?? []) {
      const key = `${granted.kind}:${granted.catalogId}`;
      const existing = grants.get(key);
      if (existing) {
        if (!existing.sourceShipIds.includes(ship.id)) {
          existing.sourceShipIds.push(ship.id);
          existing.sourceShipNames.push(shipName);
        }
        continue;
      }
      grants.set(key, {
        kind: granted.kind,
        catalogId: granted.catalogId,
        sourceShipIds: [ship.id],
        sourceShipNames: [shipName],
      });
    }
  }

  return [...grants.values()];
}

function buildIndex(catalog: HullGrantCatalog): Map<number, Array<{ kind: "item" | "starshipTrait"; catalogId: number }>> {
  const itemIdByName = new Map<string, number>();
  const itemsByName = new Map<string, HullGrantItem[]>();
  const itemsByWho = new Map<string, HullGrantItem[]>();
  for (const item of catalog.items) {
    const name = normalize(item.name);
    if (name && !itemIdByName.has(name)) itemIdByName.set(name, item.id);
    if (name) pushMap(itemsByName, name, item);
    if (isUpgradeHangar(item.name)) continue;
    const who = normalize(item.who);
    if (!who || who.includes(",") || who.startsWith("any ")) continue;
    pushMap(itemsByWho, who, item);
  }

  const traitsByShipId = new Map<number, number[]>();
  for (const trait of catalog.starshipTraits) {
    for (const shipId of trait.shipIds) {
      const list = traitsByShipId.get(shipId) ?? [];
      list.push(trait.id);
      traitsByShipId.set(shipId, list);
    }
  }

  const grantsByShipId = new Map<number, Array<{ kind: "item" | "starshipTrait"; catalogId: number }>>();
  for (const ship of catalog.ships) {
    const grants: Array<{ kind: "item" | "starshipTrait"; catalogId: number }> = [];
    const consoleId = grantItemId(ship.uniconsoleId, ship.uniconsole, itemIdByName);
    if (consoleId != null) grants.push({ kind: "item", catalogId: consoleId });
    const weaponId = grantItemId(ship.experimentalWeaponId, ship.experimentalWeapon, itemIdByName);
    if (weaponId != null) grants.push({ kind: "item", catalogId: weaponId });
    for (const id of traitsByShipId.get(ship.id) ?? []) {
      grants.push({ kind: "starshipTrait", catalogId: id });
    }
    for (const ability of splitAbilities(ship.abilities)) {
      const launched = launchTarget(ability);
      if (!launched) continue;
      for (const item of launchItems(launched, itemsByName)) {
        grants.push({ kind: "item", catalogId: item.id });
      }
    }
    for (const name of shipNames(ship)) {
      for (const item of itemsByWho.get(name) ?? []) {
        grants.push({ kind: "item", catalogId: item.id });
      }
    }
    grantsByShipId.set(ship.id, dedupe(grants));
  }
  return grantsByShipId;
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

function launchItems(launched: string, itemsByName: Map<string, HullGrantItem[]>): HullGrantItem[] {
  const target = normalize(launched);
  if (!target) return [];
  const names = new Set<string>([target, `hangar - ${target}`, `hangar - ${target}s`]);
  if (target.endsWith("s")) names.add(target.slice(0, -1));
  const found: HullGrantItem[] = [];
  const seen = new Set<number>();
  for (const name of names) {
    for (const item of itemsByName.get(name) ?? []) {
      if (seen.has(item.id) || !itemMatchesLaunch(item, launched)) continue;
      seen.add(item.id);
      found.push(item);
    }
  }
  for (const item of itemsByName.get(`${target}s`) ?? []) {
    if (seen.has(item.id) || !itemMatchesLaunch(item, launched)) continue;
    seen.add(item.id);
    found.push(item);
  }
  return found;
}

function itemMatchesLaunch(item: HullGrantItem, launched: string): boolean {
  if (isUpgradeHangar(item.name)) return false;
  const itemName = normalize(item.name);
  const target = normalize(launched);
  if (!itemName || !target) return false;
  if (itemName === target || itemName === `hangar - ${target}`) return true;
  if (itemName === `hangar - ${target}s` || `${itemName}s` === `hangar - ${target}`) return true;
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

function dedupe(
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

function pushMap<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}
