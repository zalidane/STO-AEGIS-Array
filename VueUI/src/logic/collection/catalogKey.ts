import type { CatalogStableKey } from "@/logic/catalogStableKey";
import type { CatalogKind } from "@/logic/collection/types";
import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";

export type CatalogNameRow = {
  id: number;
  name: string;
  type?: string | null;
  environment?: string | null;
};

/** Live catalog rows used to turn a stable name key back into today's id. */
export type CurrentCatalog = {
  ships: ReadonlyArray<CatalogNameRow>;
  traits: ReadonlyArray<CatalogNameRow>;
  starshipTraits: ReadonlyArray<CatalogNameRow>;
  items: ReadonlyArray<CatalogNameRow>;
};

export function normalizeCatalogName(value: string | null | undefined): string {
  return decodeHtmlEntities(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

export function catalogStableKey(input: {
  name: string;
  type?: string | null;
  environment?: string | null;
  unmapped?: boolean;
}): CatalogStableKey | null {
  if (input.unmapped) {
    const name = normalizeCatalogName(input.name);
    return { name, unmapped: true };
  }
  const name = normalizeCatalogName(input.name);
  if (!name) return null;
  const key: CatalogStableKey = { name };
  const type = normalizeCatalogName(input.type);
  const environment = normalizeCatalogName(input.environment);
  if (type) key.type = type;
  if (environment) key.environment = environment;
  return key;
}

export function sameCatalogKey(
  left: CatalogStableKey | undefined,
  right: CatalogStableKey | undefined,
): boolean {
  if (!left || !right) return left === right;
  return (
    left.unmapped === right.unmapped &&
    normalizeCatalogName(left.name) === normalizeCatalogName(right.name) &&
    normalizeCatalogName(left.type) === normalizeCatalogName(right.type) &&
    normalizeCatalogName(left.environment) ===
      normalizeCatalogName(right.environment)
  );
}

/** BuildFill's unique key is kind + name + type. Personal traits also use environment. */
export function keyForLoadoutItem(item: {
  name: string;
  type?: string | null;
  environment?: string | null;
  catalogKind?: "item" | "starshipTrait" | "trait" | "traySkill";
}): CatalogStableKey | null {
  const kind = item.catalogKind ?? "item";
  if (kind === "traySkill") {
    return catalogStableKey({ name: item.name, type: item.type });
  }
  return keyForCatalogRow(kind, item);
}

export function keyForCatalogRow(
  kind: CatalogKind,
  row: {
    name: string;
    type?: string | null;
    environment?: string | null;
  },
): CatalogStableKey | null {
  if (kind === "trait") {
    return catalogStableKey({
      name: row.name,
      type: row.type,
      environment: row.environment,
    });
  }
  if (kind === "item") {
    return catalogStableKey({ name: row.name, type: row.type });
  }
  return catalogStableKey({ name: row.name });
}

function rowsFor(
  catalog: CurrentCatalog,
  kind: CatalogKind,
): ReadonlyArray<CatalogNameRow> {
  if (kind === "ship") return catalog.ships;
  if (kind === "trait") return catalog.traits;
  if (kind === "starshipTrait") return catalog.starshipTraits;
  return catalog.items;
}

function namesEqual(row: CatalogNameRow, key: CatalogStableKey): boolean {
  return normalizeCatalogName(row.name) === normalizeCatalogName(key.name);
}

function rowMatchesKey(
  kind: CatalogKind,
  row: CatalogNameRow,
  key: CatalogStableKey,
): boolean {
  if (key.unmapped || !namesEqual(row, key)) return false;
  if (kind === "trait") {
    return (
      normalizeCatalogName(row.type) === normalizeCatalogName(key.type) &&
      normalizeCatalogName(row.environment) ===
        normalizeCatalogName(key.environment)
    );
  }
  if (kind === "item") {
    return normalizeCatalogName(row.type) === normalizeCatalogName(key.type);
  }
  return true;
}

export type CatalogIndex = {
  resolve(kind: CatalogKind, key: CatalogStableKey): number | null;
  rowById(kind: CatalogKind, id: number): CatalogNameRow | null;
};

export function buildCatalogIndex(catalog: CurrentCatalog): CatalogIndex {
  const byKind = new Map<CatalogKind, CatalogNameRow[]>();
  const idMaps = new Map<CatalogKind, Map<number, CatalogNameRow>>();
  const kinds: CatalogKind[] = ["ship", "trait", "starshipTrait", "item"];
  for (const kind of kinds) {
    const rows = rowsFor(catalog, kind);
    byKind.set(kind, [...rows].sort((a, b) => a.id - b.id));
    idMaps.set(kind, new Map(rows.map((row) => [row.id, row])));
  }
  return {
    resolve(kind, key) {
      if (key.unmapped) return null;
      const match = byKind.get(kind)?.find((row) => rowMatchesKey(kind, row, key));
      return match?.id ?? null;
    },
    rowById(kind, id) {
      return idMaps.get(kind)?.get(id) ?? null;
    },
  };
}

export type CatalogResolution =
  | { status: "resolved"; id: number }
  | { status: "orphan"; label: string };

const KIND_LABEL: Record<CatalogKind, string> = {
  ship: "Ship",
  trait: "Trait",
  starshipTrait: "Starship trait",
  item: "Item",
};

/** Key wins. A key that names nothing is an orphan even when the stored id still exists. */
export function resolveCatalogRef(
  kind: CatalogKind,
  catalogId: number,
  key: CatalogStableKey | undefined,
  index: CatalogIndex,
): CatalogResolution {
  if (key?.unmapped) {
    return { status: "orphan", label: orphanLabel(kind, catalogId, key) };
  }
  if (key) {
    const id = index.resolve(kind, key);
    if (id != null) return { status: "resolved", id };
    const row = index.rowById(kind, catalogId);
    if (row && namesEqual(row, key)) return { status: "resolved", id: catalogId };
    return { status: "orphan", label: orphanLabel(kind, catalogId, key) };
  }
  if (index.rowById(kind, catalogId)) return { status: "resolved", id: catalogId };
  return { status: "orphan", label: orphanLabel(kind, catalogId, undefined) };
}

export function orphanLabel(
  kind: CatalogKind,
  catalogId: number,
  key: CatalogStableKey | undefined,
): string {
  const name = key && !key.unmapped ? normalizeCatalogName(key.name) : "";
  if (name) return name;
  return `${KIND_LABEL[kind]} #${catalogId}`;
}
