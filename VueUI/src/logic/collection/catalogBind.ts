import {
  allowsAccountUnlockFromCost,
  allowsAccountUnlockFromGrantingShips,
  bindScopeForKind,
} from "./bind";
import {
  bindChoiceFromHull,
  bindChoiceFromGrantingShips,
} from "./bindChoice";
import type { BindScope, CatalogKind } from "./types";
import {
  shipsGrantingCatalogItem,
  type HullGrantCatalog,
} from "./hullGrantOwnership";

export type CatalogBindShip = {
  id: number;
  cost?: string | null;
  name?: string | null;
  wikiName?: string | null;
  displayPrefix?: string | null;
  abilities?: string | null;
  uniconsole?: string | null;
  uniconsoleId?: number | null;
  experimentalWeapon?: string | null;
  experimentalWeaponId?: number | null;
};

export type CatalogBindStarshipTrait = {
  id: number;
  obtained?: string | null;
  ships?: Array<{
    id?: number;
    cost?: string | null;
    name?: string | null;
    displayPrefix?: string | null;
  }>;
};

export type CatalogBindItem = {
  id: number;
  name?: string | null;
  type?: string | null;
  who?: string | null;
  boundto?: string | null;
};

export type CatalogBindSources = {
  ships: CatalogBindShip[];
  starshipTraits: CatalogBindStarshipTrait[];
  items: CatalogBindItem[];
};

function grantingShipHulls(
  sources: CatalogBindSources,
  kind: CatalogKind,
  catalogId: number,
) {
  if (kind === "ship") {
    const ship = sources.ships.find((row) => row.id === catalogId);
    return ship ? [ship] : [];
  }
  if (kind === "starshipTrait") {
    const trait = sources.starshipTraits.find((row) => row.id === catalogId);
    return trait?.ships ?? [];
  }
  if (kind === "item") {
    const catalog: HullGrantCatalog = {
      ships: sources.ships,
      starshipTraits: sources.starshipTraits.map((trait) => ({
        id: trait.id,
        ships: (trait.ships ?? [])
          .filter((ship): ship is { id: number } => typeof ship.id === "number")
          .map((ship) => ({ id: ship.id })),
      })),
      items: sources.items.map((item) => ({
        id: item.id,
        name: item.name ?? "",
        type: item.type,
        who: item.who,
      })),
    };
    const granted = shipsGrantingCatalogItem(catalog, "item", catalogId);
    if (granted.length > 0) return granted;
    return sources.ships.filter(
      (ship) =>
        ship.uniconsoleId === catalogId ||
        ship.experimentalWeaponId === catalogId,
    );
  }
  return [];
}

function grantingShipCosts(
  sources: CatalogBindSources,
  kind: CatalogKind,
  catalogId: number,
): Array<string | null | undefined> {
  return grantingShipHulls(sources, kind, catalogId).map((ship) => ship.cost);
}

export function bindScopeFromCatalog(
  sources: CatalogBindSources,
  kind: CatalogKind,
  catalogId: number,
): BindScope {
  if (kind === "trait") return "character";

  if (kind === "ship") {
    const ship = sources.ships.find((row) => row.id === catalogId);
    return bindScopeForKind({ kind: "ship", shipCost: ship?.cost });
  }

  if (kind === "starshipTrait") {
    const trait = sources.starshipTraits.find((row) => row.id === catalogId);
    return bindScopeForKind({
      kind: "starshipTrait",
      grantingShipCosts: grantingShipCosts(sources, kind, catalogId),
      obtained: trait?.obtained,
    });
  }

  const item = sources.items.find((row) => row.id === catalogId);
  return bindScopeForKind({
    kind: "item",
    grantingShipCosts: grantingShipCosts(sources, kind, catalogId),
    boundto: item?.boundto,
  });
}

export function allowsAccountUnlockFromCatalog(
  sources: CatalogBindSources,
  kind: CatalogKind,
  catalogId: number,
): boolean {
  if (kind === "trait") return false;
  if (kind === "ship") {
    const ship = sources.ships.find((row) => row.id === catalogId);
    return allowsAccountUnlockFromCost(ship?.cost, ship);
  }
  return allowsAccountUnlockFromGrantingShips(
    grantingShipHulls(sources, kind, catalogId),
  );
}

export function bindChoicePromptFromCatalog(
  sources: CatalogBindSources,
  kind: CatalogKind,
  catalogId: number,
): string {
  if (kind === "trait") return "";
  if (kind === "ship") {
    const ship = sources.ships.find((row) => row.id === catalogId);
    return bindChoiceFromHull(ship ?? {}).prompt;
  }
  return bindChoiceFromGrantingShips(
    grantingShipHulls(sources, kind, catalogId),
  ).prompt;
}
