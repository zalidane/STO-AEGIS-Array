import type { HullGrantCatalog } from "./hullGrants.js";

export type CatalogKind = "ship" | "item" | "trait" | "starshipTrait" | "setBonus";

export type SearchCatalogInput = {
  kind?: CatalogKind | undefined;
  text?: string | undefined;
  faction?: string | undefined;
  type?: string | undefined;
  damageType?: string | undefined;
  ownedOnly?: boolean | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
};

export type CatalogHit = {
  kind: CatalogKind;
  id: number;
  name: string;
  type?: string | null;
  faction?: string | null;
  rarity?: string | null;
  environment?: string | null;
  summary?: string | null;
  who?: string | null;
  cost?: string | null;
  source?: string | null;
  obtain?: string | null;
  shipGranted?: boolean;
  grantedByShips?: string[];
};

export type ItemDetails = {
  id: number;
  name: string;
  type: string | null;
  rarity: string | null;
  bind: string | null;
  boundWhen: string | null;
  who: string | null;
  equipLimit: number | null;
  grantedByShips: string[];
  source: string | null;
  obtain: string;
  shipGranted: boolean;
  stats: Array<{ heading: string | null; text: string }>;
  modifiers: Array<{ modifier: string; stats: string | null; type: string }>;
  sets: Array<{ id: number; name: string; required: number | null }>;
};

export type ShipDetails = {
  id: number;
  name: string;
  wikiName: string;
  type: string | null;
  faction: string | null;
  tier: number | null;
  cost: string | null;
  seats: Array<{ seat: string; specialization: string | null }>;
  specializations: string[];
  weapons: { fore: number; aft: number; cannons: boolean | null; experimental: boolean };
  consoles: { tactical: number; engineering: number; science: number };
  devices: number;
  hangars: number;
  secondaryDeflector: boolean;
  extras: {
    universalConsoles: number;
    notes: string[];
  };
  uniqueConsole: { id: number; name: string; type: string | null } | null;
  experimentalWeapon: { id: number; name: string; type: string | null } | null;
  starshipTraits: Array<{ id: number; name: string; summary: string | null }>;
  abilities: string | null;
};

export type SetBonusDetails = {
  id: number;
  name: string;
  required: number | null;
  members: string[];
  passives: string | null;
  procs: string | null;
  abilities: string | null;
  traySkills: string | null;
};

export type ResolvedCatalogRow = {
  kind: "ship" | "item" | "trait" | "starshipTrait";
  id: number;
  name: string;
  type?: string | null;
  environment?: string | null;
  faction?: string | null;
};

export interface McpCatalog {
  search(input: SearchCatalogInput): Promise<{ total: number; items: CatalogHit[] }>;
  getItem(query: {
    id?: number | undefined;
    name?: string | undefined;
    type?: string | undefined;
  }): Promise<ItemDetails | null>;
  getShip(query: { id?: number | undefined; name?: string | undefined }): Promise<ShipDetails | null>;
  getSetBonus(query: {
    id?: number | undefined;
    name?: string | undefined;
  }): Promise<SetBonusDetails | null>;
  resolveShip(query: {
    id?: number | undefined;
    name?: string | undefined;
  }): Promise<ResolvedCatalogRow | null>;
  resolveItem(query: {
    id?: number | undefined;
    name?: string | undefined;
    type?: string | undefined;
  }): Promise<ResolvedCatalogRow | null>;
  resolveTrait(query: {
    id?: number | undefined;
    name?: string | undefined;
    type?: string | undefined;
    environment?: string | undefined;
  }): Promise<ResolvedCatalogRow | null>;
  resolveStarshipTrait(query: {
    id?: number | undefined;
    name?: string | undefined;
  }): Promise<ResolvedCatalogRow | null>;
  resolveTraySkill(query: {
    id?: number | undefined;
    name?: string | undefined;
  }): Promise<ResolvedCatalogRow | null>;
  grantCatalog(): Promise<HullGrantCatalog>;
  listTraits(): Promise<ResolvedCatalogRow[]>;
}
