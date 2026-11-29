import {
  buildCatalogIndex,
  catalogStableKey,
  keyForCatalogRow,
  normalizeCatalogName,
  resolveCatalogRef,
  sameCatalogKey,
  type CatalogIndex,
  type CurrentCatalog,
} from "@/logic/collection/catalogKey";
import type { CollectionEntry, CollectionState } from "@/logic/collection/types";
import type { CollectionLoadout, LoadoutSlotFill } from "@/logic/loadout/types";
import { fillCatalogKind } from "@/logic/loadout/setBonus";
import {
  committedLegacyNames,
  isBeforeCatalogRenumber,
  loadoutUsesLegacyIds,
  type LegacyNameTables,
} from "@/logic/collection/legacyCatalogLookup";

export type LegacyRemapChange = {
  kind: string;
  fromId: number;
  name: string;
  toId: number | null;
};

export type LegacyRemapSummary = {
  shipsRemapped: number;
  starshipTraitsRemapped: number;
  hullsRemapped: number;
  fillsRemapped: number;
  keysStamped: number;
  orphans: number;
  unresolvedHulls: number;
  changes: LegacyRemapChange[];
};

export type LegacyRemapResult = {
  state: CollectionState;
  summary: LegacyRemapSummary;
};

const EMPTY_SUMMARY: LegacyRemapSummary = {
  shipsRemapped: 0,
  starshipTraitsRemapped: 0,
  hullsRemapped: 0,
  fillsRemapped: 0,
  keysStamped: 0,
  orphans: 0,
  unresolvedHulls: 0,
  changes: [],
};

function entryNeedsEraRemap(entry: CollectionEntry): boolean {
  if (entry.catalogKey) return false;
  if (entry.kind !== "ship" && entry.kind !== "starshipTrait") return false;
  return isBeforeCatalogRenumber(entry.collectedAt);
}

function fillNeedsEraRemap(
  loadout: CollectionLoadout,
  fill: LoadoutSlotFill,
): boolean {
  if (fill.catalogKey) return false;
  if (fillCatalogKind(fill) !== "starshipTrait") return false;
  return loadoutUsesLegacyIds(loadout);
}

function hullNeedsEraRemap(loadout: CollectionLoadout): boolean {
  if (loadout.shipKey || loadout.shipUnmapped) return false;
  return loadoutUsesLegacyIds(loadout);
}

export function needsLegacyCatalogRemap(state: CollectionState): boolean {
  if (state.entries.some(entryNeedsEraRemap)) return true;
  return state.loadouts.some(
    (loadout) =>
      hullNeedsEraRemap(loadout) ||
      loadout.slots.some((fill) => fillNeedsEraRemap(loadout, fill)),
  );
}

function legacyName(
  kind: "ship" | "starshipTrait",
  id: number,
  tables: LegacyNameTables,
): string | null {
  return kind === "ship" ? tables.shipName(id) : tables.starshipTraitName(id);
}

/**
 * One-time repair for saves written before the Nov 22 2026 id rebuild.
 * Rows that already have a key are not looked up in the era tables again.
 * Running this twice yields the same state.
 */
export function remapLegacyCatalog(
  state: CollectionState,
  catalog: CurrentCatalog,
  options?: { now?: string; tables?: LegacyNameTables },
): LegacyRemapResult {
  if (!needsLegacyCatalogRemap(state)) {
    const aligned = alignKnownCatalogKeys(state, catalog);
    return { state: aligned, summary: { ...EMPTY_SUMMARY } };
  }

  const tables = options?.tables ?? committedLegacyNames;
  const index = buildCatalogIndex(catalog);
  const summary: LegacyRemapSummary = { ...EMPTY_SUMMARY, changes: [] };
  const now = options?.now ?? new Date().toISOString();

  const entries = state.entries.map((entry) => {
    if (!entryNeedsEraRemap(entry)) return entry;
    const name = legacyName(entry.kind as "ship" | "starshipTrait", entry.catalogId, tables);
    if (!name) {
      summary.orphans += 1;
      return {
        ...entry,
        catalogKey: { name: "", unmapped: true as const },
      };
    }
    const key = catalogStableKey({ name });
    if (!key) return entry;
    const resolved = index.resolve(entry.kind, key);
    if (entry.kind === "ship") summary.shipsRemapped += 1;
    else summary.starshipTraitsRemapped += 1;
    if (resolved == null) summary.orphans += 1;
    pushChange(summary, {
      kind: entry.kind,
      fromId: entry.catalogId,
      name,
      toId: resolved,
    });
    return {
      ...entry,
      catalogKey: key,
      ...(resolved != null ? { catalogId: resolved } : {}),
    };
  });

  const loadouts = state.loadouts.map((loadout) =>
    remapLoadout(loadout, index, tables, summary),
  );

  const stamped = stampTrustedKeys(
    { ...state, entries, loadouts, legacyCatalogRemappedAt: state.legacyCatalogRemappedAt ?? now },
    index,
    summary,
  );

  return { state: stamped, summary };
}

function remapLoadout(
  loadout: CollectionLoadout,
  index: CatalogIndex,
  tables: LegacyNameTables,
  summary: LegacyRemapSummary,
): CollectionLoadout {
  let next = loadout;
  if (hullNeedsEraRemap(loadout)) {
    const name = tables.shipName(loadout.shipId);
    if (!name) {
      summary.unresolvedHulls += 1;
      summary.orphans += 1;
      next = { ...next, shipUnmapped: true };
    } else {
      const key = catalogStableKey({ name });
      const resolved = key ? index.resolve("ship", key) : null;
      summary.hullsRemapped += 1;
      if (resolved == null) {
        summary.unresolvedHulls += 1;
        summary.orphans += 1;
      }
      pushChange(summary, {
        kind: "loadout-hull",
        fromId: loadout.shipId,
        name,
        toId: resolved,
      });
      next = {
        ...next,
        ...(key ? { shipKey: key.name } : {}),
        ...(resolved != null ? { shipId: resolved } : {}),
      };
    }
  }

  let slotsChanged = false;
  const slots = next.slots.map((fill) => {
    if (!fillNeedsEraRemap(next, fill)) return fill;
    const name = tables.starshipTraitName(fill.itemId);
    if (!name) {
      summary.orphans += 1;
      slotsChanged = true;
      return { ...fill, catalogKey: { name: "", unmapped: true as const } };
    }
    const key = catalogStableKey({ name });
    if (!key) return fill;
    const resolved = index.resolve("starshipTrait", key);
    summary.fillsRemapped += 1;
    if (resolved == null) summary.orphans += 1;
    pushChange(summary, {
      kind: "starshipTrait-fill",
      fromId: fill.itemId,
      name,
      toId: resolved,
    });
    slotsChanged = true;
    return {
      ...fill,
      catalogKey: key,
      ...(resolved != null ? { itemId: resolved } : {}),
    };
  });
  return slotsChanged ? { ...next, slots } : next;
}

function pushChange(summary: LegacyRemapSummary, change: LegacyRemapChange) {
  if (summary.changes.length >= 8) return;
  summary.changes.push(change);
}

/**
 * Stamp keys on rows whose ids are already current, then let an existing key
 * replace a stale id. Does not consult the era tables.
 */
export function alignKnownCatalogKeys(
  state: CollectionState,
  catalog: CurrentCatalog,
): CollectionState {
  const summary: LegacyRemapSummary = { ...EMPTY_SUMMARY, changes: [] };
  return stampTrustedKeys(state, buildCatalogIndex(catalog), summary);
}

function stampTrustedKeys(
  state: CollectionState,
  index: CatalogIndex,
  summary: LegacyRemapSummary,
): CollectionState {
  let changed = false;
  const entries = state.entries.map((entry) => {
    const next = alignEntry(entry, index, summary);
    if (next !== entry) changed = true;
    return next;
  });
  const loadouts = state.loadouts.map((loadout) => {
    const next = alignLoadout(loadout, index, summary);
    if (next !== loadout) changed = true;
    return next;
  });
  if (!changed) return state;
  return { ...state, entries, loadouts };
}

function alignEntry(
  entry: CollectionEntry,
  index: CatalogIndex,
  summary: LegacyRemapSummary,
): CollectionEntry {
  if (entryNeedsEraRemap(entry)) return entry;
  if (!entry.catalogKey) {
    const row = index.rowById(entry.kind, entry.catalogId);
    const key = row ? keyForCatalogRow(entry.kind, row) : null;
    if (!key) return entry;
    summary.keysStamped += 1;
    return { ...entry, catalogKey: key };
  }
  if (entry.catalogKey.unmapped) return entry;
  const resolved = index.resolve(entry.kind, entry.catalogKey);
  if (resolved != null) {
    return resolved === entry.catalogId ? entry : { ...entry, catalogId: resolved };
  }
  const row = index.rowById(entry.kind, entry.catalogId);
  if (!row || normalizeCatalogName(row.name) !== normalizeCatalogName(entry.catalogKey.name)) {
    return entry;
  }
  const full = keyForCatalogRow(entry.kind, row);
  if (!full || sameCatalogKey(full, entry.catalogKey)) return entry;
  return { ...entry, catalogKey: full };
}

function alignLoadout(
  loadout: CollectionLoadout,
  index: CatalogIndex,
  summary: LegacyRemapSummary,
): CollectionLoadout {
  let next = loadout;
  if (!hullNeedsEraRemap(loadout) && !loadout.shipUnmapped) {
    if (!loadout.shipKey) {
      const row = index.rowById("ship", loadout.shipId);
      const key = row ? keyForCatalogRow("ship", row) : null;
      if (key) {
        summary.keysStamped += 1;
        next = { ...next, shipKey: key.name };
      }
    } else {
      const key = catalogStableKey({ name: loadout.shipKey });
      const resolved = key ? index.resolve("ship", key) : null;
      if (resolved != null && resolved !== loadout.shipId) {
        next = { ...next, shipId: resolved };
      }
    }
  }

  let slotsChanged = false;
  const slots = next.slots.map((fill) => {
    if (fillNeedsEraRemap(next, fill)) return fill;
    const kind = fillCatalogKind(fill);
    if (kind !== "item" && kind !== "trait" && kind !== "starshipTrait") {
      return fill;
    }
    if (!fill.catalogKey) {
      const row = index.rowById(kind, fill.itemId);
      const key = row ? keyForCatalogRow(kind, row) : null;
      if (!key) return fill;
      summary.keysStamped += 1;
      slotsChanged = true;
      return { ...fill, catalogKey: key };
    }
    if (fill.catalogKey.unmapped) return fill;
    const resolved = index.resolve(kind, fill.catalogKey);
    if (resolved != null && resolved !== fill.itemId) {
      slotsChanged = true;
      return { ...fill, itemId: resolved };
    }
    return fill;
  });
  return slotsChanged ? { ...next, slots } : next;
}

export function unresolvedEntries(
  state: CollectionState,
  catalog: CurrentCatalog,
): CollectionEntry[] {
  const index = buildCatalogIndex(catalog);
  return state.entries.filter((entry) => {
    const resolution = resolveCatalogRef(
      entry.kind,
      entry.catalogId,
      entry.catalogKey,
      index,
    );
    return resolution.status === "orphan";
  });
}

export function formatLegacyRemapSummary(summary: LegacyRemapSummary): string {
  const parts = [
    `${summary.shipsRemapped} ${summary.shipsRemapped === 1 ? "ship" : "ships"}`,
    `${summary.starshipTraitsRemapped} ${summary.starshipTraitsRemapped === 1 ? "starship trait" : "starship traits"}`,
    `${summary.hullsRemapped} ${summary.hullsRemapped === 1 ? "build hull" : "build hulls"}`,
    `${summary.fillsRemapped} ${summary.fillsRemapped === 1 ? "seated trait" : "seated traits"}`,
  ];
  const orphan =
    summary.orphans === 1
      ? "1 entry could not be matched"
      : `${summary.orphans} entries could not be matched`;
  return `Remapped ${parts.join(", ")}. ${orphan}. Personal traits and items kept their ids.`;
}
