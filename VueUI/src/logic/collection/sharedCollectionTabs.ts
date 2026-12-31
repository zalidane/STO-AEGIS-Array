import { displayInfoboxType } from "@/logic/collection/itemBrowser";
import type { CatalogKind } from "@/logic/collection/types";
import { resolvePrimaryFaction } from "@/logic/resolvePrimaryFaction";

export const SHARED_TAB_ORDER = [
  "starships",
  "starship-traits",
  "traits",
  "consoles",
  "weapons",
  "hangar-pets",
  "ship-gear",
  "ground",
  "other-items",
] as const;

export type SharedTabId = (typeof SHARED_TAB_ORDER)[number];

export const SHARED_TAB_LABEL: Record<SharedTabId, string> = {
  starships: "Starships",
  "starship-traits": "Starship Traits",
  traits: "Traits",
  consoles: "Consoles",
  weapons: "Weapons",
  "hangar-pets": "Hangar Pets",
  "ship-gear": "Ship Gear",
  ground: "Ground",
  "other-items": "Other Items",
};

export const SHARED_ALL_SUBTAB = "all";

const SHIP_FACTION_ORDER = [
  "Federation",
  "Klingon Empire",
  "Romulan Republic",
  "Dominion",
  "Terran",
  "Cross-Faction",
];

const STARSHIP_TRAIT_TYPE_LABEL: Record<string, string> = {
  crossfaction: "Cross-Faction",
  "faction-specific": "Faction-specific",
  reward: "Reward",
  pack: "Pack",
};

export type SharedTabSourceRow = {
  key: string;
  kind: CatalogKind;
  itemType?: string | null;
  traitEnvironment?: string | null;
  starshipTraitType?: string | null;
  faction?: string | null;
  factionLede?: string | null;
  facSort?: string | null;
};

export type SharedSubtab<T> = {
  id: string;
  label: string;
  rows: T[];
};

export type SharedTab<T> = {
  id: SharedTabId;
  label: string;
  count: number;
  subtabs: Array<SharedSubtab<T>>;
};

export function sharedTabForRow(row: SharedTabSourceRow): SharedTabId {
  if (row.kind === "ship") return "starships";
  if (row.kind === "starshipTrait") return "starship-traits";
  if (row.kind === "trait") return "traits";
  return itemTabForType(row.itemType);
}

export function itemTabForType(type: string | null | undefined): SharedTabId {
  const normalized = (type ?? "").trim().toLowerCase();
  if (!normalized) return "other-items";
  if (normalized.includes("console")) return "consoles";
  if (
    normalized === "experimental weapon" ||
    normalized.includes("weapon")
  ) {
    return "weapons";
  }
  if (normalized === "hangar bay" || normalized.includes("hangar")) {
    return "hangar-pets";
  }
  if (
    normalized.includes("ground") ||
    normalized === "body armor" ||
    normalized === "personal shield" ||
    normalized === "kit" ||
    normalized === "kit module" ||
    normalized === "kit modules" ||
    normalized === "ev suit"
  ) {
    return "ground";
  }
  if (
    normalized.includes("device") ||
    normalized.includes("shield") ||
    normalized.includes("deflector") ||
    normalized.includes("engine") ||
    normalized.includes("warp") ||
    normalized.includes("singularity")
  ) {
    return "ship-gear";
  }
  return "other-items";
}

export function sharedSubtabForRow(row: SharedTabSourceRow): {
  id: string;
  label: string;
} {
  const tab = sharedTabForRow(row);
  if (tab === "starships") {
    const label = shipFactionLabel(row);
    return { id: slug(label), label };
  }
  if (tab === "traits") {
    const label = traitEnvironmentLabel(row.traitEnvironment);
    return { id: slug(label), label };
  }
  if (tab === "starship-traits") {
    const label = starshipTraitTypeLabel(row.starshipTraitType);
    return { id: slug(label), label };
  }
  const label = displayInfoboxType(row.itemType)?.trim() || "Unknown type";
  return { id: slug(label), label };
}

export function buildSharedTabs<T extends SharedTabSourceRow>(
  rows: readonly T[],
): Array<SharedTab<T>> {
  const grouped = new Map<SharedTabId, T[]>();
  for (const id of SHARED_TAB_ORDER) grouped.set(id, []);
  for (const row of rows) {
    grouped.get(sharedTabForRow(row))!.push(row);
  }

  return SHARED_TAB_ORDER.flatMap((id) => {
    const tabRows = grouped.get(id) ?? [];
    if (tabRows.length === 0) return [];
    return [
      {
        id,
        label: SHARED_TAB_LABEL[id],
        count: tabRows.length,
        subtabs: buildSubtabs(id, tabRows),
      },
    ];
  });
}

export function resolveSharedTab(
  requested: string | null | undefined,
  available: readonly SharedTabId[],
): SharedTabId | null {
  if (available.length === 0) return null;
  if (requested && available.includes(requested as SharedTabId)) {
    return requested as SharedTabId;
  }
  return available[0] ?? null;
}

export function resolveSharedSubtab(
  requested: string | null | undefined,
  available: readonly string[],
): string | null {
  if (available.length === 0) return null;
  if (requested && available.includes(requested)) return requested;
  if (available.includes(SHARED_ALL_SUBTAB)) return SHARED_ALL_SUBTAB;
  return available[0] ?? null;
}

export function rowsForSharedSubtab<T>(
  tab: SharedTab<T> | undefined,
  subtabId: string | null,
): T[] {
  if (!tab) return [];
  const subtab = tab.subtabs.find((entry) => entry.id === subtabId);
  return subtab?.rows ?? tab.subtabs[0]?.rows ?? [];
}

function buildSubtabs<T extends SharedTabSourceRow>(
  tabId: SharedTabId,
  rows: readonly T[],
): Array<SharedSubtab<T>> {
  const buckets = new Map<string, SharedSubtab<T>>();
  for (const row of rows) {
    const sub = sharedSubtabForRow(row);
    const existing = buckets.get(sub.id);
    if (existing) existing.rows.push(row);
    else buckets.set(sub.id, { id: sub.id, label: sub.label, rows: [row] });
  }
  const ordered = [...buckets.values()].sort((left, right) =>
    compareSubtabs(tabId, left.label, right.label),
  );
  if (ordered.length <= 1 && tabId !== "starships") return ordered;
  return [{ id: SHARED_ALL_SUBTAB, label: "All", rows: [...rows] }, ...ordered];
}

function compareSubtabs(tabId: SharedTabId, left: string, right: string): number {
  if (tabId === "starships") {
    return factionRank(left) - factionRank(right) || left.localeCompare(right);
  }
  if (tabId === "traits") {
    return traitRank(left) - traitRank(right) || left.localeCompare(right);
  }
  if (left === "Unknown type" || left === "Unknown faction") return 1;
  if (right === "Unknown type" || right === "Unknown faction") return -1;
  return left.localeCompare(right);
}

function factionRank(label: string): number {
  const index = SHIP_FACTION_ORDER.indexOf(label);
  if (index >= 0) return index;
  if (label === "Unknown faction") return SHIP_FACTION_ORDER.length + 1;
  return SHIP_FACTION_ORDER.length;
}

function traitRank(label: string): number {
  if (label === "Space") return 0;
  if (label === "Ground") return 1;
  return 2;
}

function shipFactionLabel(row: SharedTabSourceRow): string {
  const label = resolvePrimaryFaction(row).trim();
  return label || "Unknown faction";
}

function traitEnvironmentLabel(environment: string | null | undefined): string {
  const value = (environment ?? "").trim().toLowerCase();
  if (value === "space") return "Space";
  if (value === "ground") return "Ground";
  return "Unknown";
}

function starshipTraitTypeLabel(type: string | null | undefined): string {
  const value = (type ?? "").trim();
  if (!value) return "Unknown type";
  return STARSHIP_TRAIT_TYPE_LABEL[value.toLowerCase()] ?? value;
}

function slug(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
