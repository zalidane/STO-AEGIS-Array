export const CHECK_IN_GAME = "check in-game";

export type ItemObtainShip = {
  id: number;
  name: string;
  wikiName?: string | null;
  uniconsole?: string | null;
  uniconsoleId?: number | null;
  experimentalWeapon?: string | null;
  experimentalWeaponId?: number | null;
};

export type ItemObtain = {
  grantedByShips: string[];
  source: string | null;
  obtain: string;
  shipGranted: boolean;
};

export function itemObtainFromCatalog(input: {
  itemId: number;
  itemName: string;
  who: string | null;
  ships: readonly ItemObtainShip[];
}): ItemObtain {
  const grantedByShips = uniqueNames(
    input.ships.filter((ship) => shipGrantsItem(ship, input)).map((ship) => ship.name),
  );
  const shipGranted = input.ships.some((ship) => shipUniquelyGrantsItem(ship, input));
  if (grantedByShips.length > 0) {
    const source = `Granted by ${grantedByShips.join(", ")}`;
    return { grantedByShips, source, obtain: source, shipGranted };
  }
  return {
    grantedByShips: [],
    source: null,
    obtain: CHECK_IN_GAME,
    shipGranted: false,
  };
}

function shipGrantsItem(
  ship: ItemObtainShip,
  item: { itemId: number; itemName: string; who: string | null },
): boolean {
  return (
    shipUniquelyGrantsItem(ship, item) ||
    ship.experimentalWeaponId === item.itemId ||
    namesMatch(ship.experimentalWeapon, item.itemName)
  );
}

function shipUniquelyGrantsItem(
  ship: ItemObtainShip,
  item: { itemId: number; itemName: string; who: string | null },
): boolean {
  if (ship.uniconsoleId === item.itemId || namesMatch(ship.uniconsole, item.itemName)) return true;
  const who = normalize(item.who);
  if (!who || who.includes(",") || who.startsWith("any ")) return false;
  return namesMatch(ship.name, item.who) || namesMatch(ship.wikiName, item.who);
}

function namesMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  const a = normalize(left);
  const b = normalize(right);
  return Boolean(a && b && a === b);
}

function uniqueNames(names: readonly string[]): string[] {
  return [...new Set(names.map((name) => name.trim()).filter(Boolean))];
}

function normalize(value: string | null | undefined): string {
  return (value ?? "").replace(/\s+/g, " ").trim().toLowerCase();
}
