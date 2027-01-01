import type { CollectionShareRepository } from "../auth/collectionShareRepository.js";
import type { SiteCollectionRepository } from "../auth/collectionRepository.js";
import { payloadLeaksIdentity } from "../logic/collectionSharePayload.js";
import { loadSharedCollection } from "../logic/sharedCollection.js";
import {
  entriesVisibleToCaptain,
  findCaptain,
  parseCollectionPayload,
  SHARED_TAB_LABEL,
  SHARED_TAB_ORDER,
  tabForKind,
  type CollectionCaptain,
  type ParsedCollection,
  type SharedTabId,
} from "./collectionView.js";
import { derivedHullGrantsForShips, grantSourceLabel } from "./hullGrants.js";
import { clampPage, clampPageSize, paginate } from "./limits.js";
import { parseShareRef } from "./shareRef.js";
import {
  describeSavedBuild,
  findSavedBuild,
  hullFillsFromBuild,
  listSavedBuilds,
} from "./savedBuilds.js";
import { buildHullSlots, itemFitsSlot, type HullSlotKind } from "./slots.js";
import { survivalWarnings } from "./survivalCheck.js";
import type { CatalogKind, McpCatalog, SearchCatalogInput } from "./types.js";

export type McpToolDeps = {
  catalog: McpCatalog;
  shares: CollectionShareRepository;
  collections: SiteCollectionRepository;
};

export type ToolFailure = { ok: false; error: string };
export type ToolSuccess<T> = { ok: true; data: T };
export type ToolResult<T> = ToolSuccess<T> | ToolFailure;

const NOT_FOUND = "Share code was not found.";

export async function searchCatalogTool(
  deps: McpToolDeps,
  input: SearchCatalogInput & { share?: string | undefined; captain?: string | undefined },
): Promise<ToolResult<unknown>> {
  if (input.ownedOnly) {
    const owned = await loadOwnedIndex(deps, input.share, input.captain);
    if (!owned.ok) return owned;
    const kind = input.kind ?? "item";
    const page = clampPage(input.page);
    const pageSize = clampPageSize(input.pageSize);
    const ownedIds = owned.data.idsByKind[kind] ?? new Set<number>();
    const matched = [];
    let scanPage = 1;
    let totalCatalog = 0;
    while (scanPage <= 40) {
      const batch = await deps.catalog.search({ ...input, kind, page: scanPage, pageSize: 25 });
      totalCatalog = batch.total;
      for (const hit of batch.items) {
        if (ownedIds.has(hit.id)) matched.push(hit);
      }
      if (scanPage * 25 >= totalCatalog || batch.items.length === 0) break;
      scanPage += 1;
    }
    const paged = paginate(matched, page, pageSize);
    return {
      ok: true,
      data: {
        ...paged,
        ownedOnly: true,
        captain: owned.data.captain.name,
      },
    };
  }

  const result = await deps.catalog.search(input);
  const page = clampPage(input.page);
  const pageSize = clampPageSize(input.pageSize);
  return {
    ok: true,
    data: {
      page,
      pageSize,
      total: result.total,
      pageCount: result.total === 0 ? 0 : Math.ceil(result.total / pageSize),
      items: result.items,
    },
  };
}

export async function getItemTool(
  deps: McpToolDeps,
  input: { id?: number | undefined; name?: string | undefined; type?: string | undefined },
): Promise<ToolResult<unknown>> {
  if (input.id == null && !input.name?.trim()) {
    return { ok: false, error: "Provide an item id or name." };
  }
  const item = await deps.catalog.getItem(input);
  if (!item) return { ok: false, error: "Item was not found." };
  return { ok: true, data: item };
}

export async function getShipTool(
  deps: McpToolDeps,
  input: { id?: number | undefined; name?: string | undefined },
): Promise<ToolResult<unknown>> {
  if (input.id == null && !input.name?.trim()) {
    return { ok: false, error: "Provide a ship id or name." };
  }
  const ship = await deps.catalog.getShip(input);
  if (!ship) return { ok: false, error: "Ship was not found." };
  return { ok: true, data: ship };
}

export async function getSetBonusTool(
  deps: McpToolDeps,
  input: { id?: number | undefined; name?: string | undefined },
): Promise<ToolResult<unknown>> {
  if (input.id == null && !input.name?.trim()) {
    return { ok: false, error: "Provide a set bonus id or name." };
  }
  const set = await deps.catalog.getSetBonus(input);
  if (!set) return { ok: false, error: "Set bonus was not found." };
  return { ok: true, data: set };
}

export async function getCollectionTool(
  deps: McpToolDeps,
  input: {
    share: string;
    captain?: string | undefined;
    tab?: string | undefined;
    page?: number | undefined;
    pageSize?: number | undefined;
  },
): Promise<ToolResult<unknown>> {
  const loaded = await loadCollection(deps, input.share);
  if (!loaded.ok) return loaded;
  const captain = findCaptain(loaded.data.collection, input.captain);
  if (!captain) {
    return {
      ok: false,
      error: input.captain
        ? `Captain "${input.captain}" was not found on this share.`
        : "This share has no captains.",
    };
  }

  const rows = await ownedRowsForCaptain(deps, loaded.data.collection, captain);
  const tabs = SHARED_TAB_ORDER.flatMap((id) => {
    const items = rows.filter((row) => row.tab === id);
    if (items.length === 0) return [];
    return [{ id, label: SHARED_TAB_LABEL[id], count: items.length }];
  });
  const requested = normalizeTab(input.tab);
  const tab = requested && tabs.some((entry) => entry.id === requested) ? requested : tabs[0]?.id;
  const tabRows = tab ? rows.filter((row) => row.tab === tab) : [];
  const paged = paginate(tabRows, clampPage(input.page), clampPageSize(input.pageSize));

  return {
    ok: true,
    data: {
      captains: loaded.data.collection.characters.map((row) => ({
        name: row.name,
        career: row.career ?? null,
        faction: row.faction ?? null,
        gameAccount:
          loaded.data.collection.accounts.find((account) => account.id === row.accountId)?.name ?? null,
      })),
      captain: {
        name: captain.name,
        career: captain.career ?? null,
        faction: captain.faction ?? null,
      },
      tabs,
      tab: tab ?? null,
      ...paged,
    },
  };
}

export async function listBuildsTool(
  deps: McpToolDeps,
  input: { share: string; captain?: string | undefined },
): Promise<ToolResult<unknown>> {
  const loaded = await loadSharedPayload(deps, input.share);
  if (!loaded.ok) return loaded;
  return {
    ok: true,
    data: {
      builds: listSavedBuilds(loaded.data.payload, input.captain),
    },
  };
}

export async function getBuildTool(
  deps: McpToolDeps,
  input: {
    share: string;
    id?: string | undefined;
    name?: string | undefined;
    captain?: string | undefined;
  },
): Promise<ToolResult<unknown>> {
  const loaded = await loadSharedPayload(deps, input.share);
  if (!loaded.ok) return loaded;
  const loadout = findSavedBuild(loaded.data.payload, input);
  if (!loadout) return { ok: false, error: "Saved build was not found." };
  return { ok: true, data: await describeSavedBuild(deps.catalog, loaded.data.payload, loadout) };
}

export async function checkBuildTool(
  deps: McpToolDeps,
  input: {
    ship?: string | undefined;
    share?: string | undefined;
    captain?: string | undefined;
    buildId?: string | undefined;
    buildName?: string | undefined;
    slots?:
      | Array<{
          slot: string;
          name: string;
          type?: string | undefined;
          kind?: "item" | "starshipTrait" | undefined;
        }>
      | undefined;
  },
): Promise<ToolResult<unknown>> {
  let shipName = input.ship;
  let slots = input.slots ?? [];
  let captain = input.captain;
  let savedAbilityNames: string[] | null = null;
  if (input.buildId || input.buildName) {
    if (!input.share) return { ok: false, error: "Share code was not found." };
    const loaded = await loadSharedPayload(deps, input.share);
    if (!loaded.ok) return loaded;
    const loadout = findSavedBuild(loaded.data.payload, {
      id: input.buildId,
      name: input.buildName,
      captain: input.captain,
    });
    if (!loadout) return { ok: false, error: "Saved build was not found." };
    const detail = await describeSavedBuild(deps.catalog, loaded.data.payload, loadout);
    shipName = detail.ship ?? shipName;
    captain = detail.captain ?? captain;
    slots = hullFillsFromBuild(detail);
    savedAbilityNames = detail.boffs.flatMap((boff) =>
      boff.abilities.flatMap((ability) => (ability.name ? [ability.name] : [])),
    );
  }
  if (!shipName) return { ok: false, error: "Ship was not found." };
  const shipRow = await deps.catalog.resolveShip({ name: shipName });
  if (!shipRow) return { ok: false, error: "Ship was not found." };
  const ship = await deps.catalog.getShip({ id: shipRow.id });
  if (!ship) return { ok: false, error: "Ship was not found." };

  const hull = buildHullSlots({
    foreWeapons: ship.weapons.fore,
    aftWeapons: ship.weapons.aft,
    experimental: ship.weapons.experimental,
    tacticalSlots: ship.consoles.tactical,
    engineeringSlots: ship.consoles.engineering,
    scienceSlots: ship.consoles.science,
    secondaryDeflector: ship.secondaryDeflector,
    devices: ship.devices,
    hangars: ship.hangars,
    tier: ship.tier,
    boffs: ship.seats.map((seat) => seat.seat).join(", "),
  });
  const slotById = new Map(hull.map((slot) => [slot.id, slot]));
  const slotByLabel = new Map(hull.map((slot) => [slot.label.toLowerCase(), slot]));

  let owned: Awaited<ReturnType<typeof loadOwnedIndex>> | null = null;
  if (input.share) {
    owned = await loadOwnedIndex(deps, input.share, captain);
    if (!owned.ok) return owned;
  }

  const fills = [];
  for (const fill of slots) {
    const savedSlot = /^(captainStarship|personalSpace|spaceReputation|activeSpaceReputation|boff)-/.test(
      fill.slot,
    );
    const slot = savedSlot
      ? null
      : slotById.get(fill.slot) ??
        slotByLabel.get(fill.slot.trim().toLowerCase()) ??
        hull.find((entry) => entry.kind === fill.slot);
    const kind =
      fill.kind ??
      (slot?.kind === "starshipTrait" || fill.slot.startsWith("captainStarship")
        ? "starshipTrait"
        : "item");
    const resolved =
      kind === "starshipTrait"
        ? await deps.catalog.resolveStarshipTrait({ name: fill.name })
        : await deps.catalog.resolveItem({
            name: fill.name,
            ...(fill.type ? { type: fill.type } : {}),
          });

    const issues: string[] = [];
    if (!slot && !savedSlot) issues.push("unknown-slot");
    if (!resolved) issues.push("unknown-item");
    if (slot && resolved && kind === "item" && !itemFitsSlot(resolved.type, slot.kind as HullSlotKind)) {
      issues.push("does-not-fit");
    }
    if (
      slot &&
      resolved &&
      ship.weapons.cannons === false &&
      (slot.kind === "foreWeapon" || slot.kind === "aftWeapon") &&
      /cannon/i.test(resolved.name)
    ) {
      issues.push("does-not-fit");
    }
    if (owned?.ok && resolved) {
      const set = owned.data.idsByKind[resolved.kind] ?? new Set<number>();
      if (!set.has(resolved.id)) issues.push("unowned");
    }
    fills.push({
      slot: slot?.id ?? fill.slot,
      label: slot?.label ?? fill.slot,
      name: resolved?.name ?? fill.name,
      type: resolved?.type ?? fill.type ?? null,
      issues,
    });
  }

  const proposedAbilityNames = slots
    .filter((fill) => fill.slot.startsWith("boff-"))
    .map((fill) => fill.name);
  const abilityNames = savedAbilityNames ?? proposedAbilityNames;
  const abilitiesKnown = savedAbilityNames != null || proposedAbilityNames.length > 0;
  const warnings = survivalWarnings(abilityNames, abilitiesKnown);

  return {
    ok: true,
    data: {
      ship: ship.name,
      captain: owned?.ok ? owned.data.captain.name : null,
      checkedOwnership: Boolean(owned?.ok),
      fills,
      problemCount: fills.filter((fill) => fill.issues.length > 0).length,
      warnings,
    },
  };
}

async function loadSharedPayload(
  deps: McpToolDeps,
  share: string | undefined,
): Promise<ToolResult<{ payload: unknown }>> {
  const code = parseShareRef(share);
  if (!code) return { ok: false, error: NOT_FOUND };
  const view = await loadSharedCollection(deps.shares, deps.collections, code);
  if (!view) return { ok: false, error: NOT_FOUND };
  if (payloadLeaksIdentity(view.payload)) return { ok: false, error: NOT_FOUND };
  return { ok: true, data: { payload: view.payload } };
}

async function loadCollection(
  deps: McpToolDeps,
  share: string | undefined,
): Promise<ToolResult<{ collection: ParsedCollection }>> {
  const code = parseShareRef(share);
  if (!code) return { ok: false, error: NOT_FOUND };
  const view = await loadSharedCollection(deps.shares, deps.collections, code);
  if (!view) return { ok: false, error: NOT_FOUND };
  if (payloadLeaksIdentity(view.payload)) return { ok: false, error: NOT_FOUND };
  const collection = parseCollectionPayload(view.payload);
  if (!collection) return { ok: false, error: NOT_FOUND };
  return { ok: true, data: { collection } };
}

async function loadOwnedIndex(
  deps: McpToolDeps,
  share: string | undefined,
  captainName: string | undefined,
): Promise<
  ToolResult<{
    captain: CollectionCaptain;
    idsByKind: Record<string, Set<number>>;
  }>
> {
  const loaded = await loadCollection(deps, share);
  if (!loaded.ok) return loaded;
  const captain = findCaptain(loaded.data.collection, captainName);
  if (!captain) return { ok: false, error: "Captain was not found on this share." };
  const rows = await ownedRowsForCaptain(deps, loaded.data.collection, captain);
  const idsByKind: Record<string, Set<number>> = {
    ship: new Set(),
    item: new Set(),
    trait: new Set(),
    starshipTrait: new Set(),
    setBonus: new Set(),
  };
  for (const row of rows) {
    idsByKind[row.kind]?.add(row.id);
  }
  return { ok: true, data: { captain, idsByKind } };
}

async function ownedRowsForCaptain(
  deps: McpToolDeps,
  collection: ParsedCollection,
  captain: CollectionCaptain,
) {
  const visible = entriesVisibleToCaptain(collection, captain);
  const maps = await loadLookupMaps(deps.catalog);
  const resolved: Array<{
    kind: "ship" | "item" | "trait" | "starshipTrait";
    id: number;
    name: string;
    type: string | null;
    tab: SharedTabId;
    grant: string | null;
  }> = [];
  const seen = new Set<string>();

  for (const entry of visible) {
    const row = resolveEntryFromMaps(maps, entry);
    if (!row) continue;
    const key = `${row.kind}:${row.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    resolved.push({
      kind: row.kind,
      id: row.id,
      name: row.name,
      type: row.type ?? null,
      tab: tabForKind(row.kind, row.type),
      grant: null,
    });
  }

  const ownedShips = resolved
    .filter((row) => row.kind === "ship")
    .map((row) => ({ shipId: row.id, shipName: row.name }));
  const grants = derivedHullGrantsForShips(ownedShips, maps.grantCatalog);
  for (const grant of grants) {
    const key = `${grant.kind}:${grant.catalogId}`;
    const label = grantSourceLabel(grant.sourceShipNames);
    const existing = resolved.find((row) => row.kind === grant.kind && row.id === grant.catalogId);
    if (existing) {
      existing.grant = label;
      continue;
    }
    const row =
      grant.kind === "item" ? maps.itemsById.get(grant.catalogId) : maps.starshipTraitsById.get(grant.catalogId);
    if (!row) continue;
    seen.add(key);
    resolved.push({
      kind: row.kind,
      id: row.id,
      name: row.name,
      type: row.type ?? null,
      tab: tabForKind(row.kind, row.type),
      grant: label,
    });
  }

  return resolved.sort((left, right) => left.name.localeCompare(right.name));
}

type LookupMaps = {
  grantCatalog: Awaited<ReturnType<McpCatalog["grantCatalog"]>>;
  shipsById: Map<number, { kind: "ship"; id: number; name: string; type?: string | null }>;
  shipsByName: Map<string, { kind: "ship"; id: number; name: string; type?: string | null }>;
  itemsById: Map<number, { kind: "item"; id: number; name: string; type?: string | null }>;
  itemsByKey: Map<string, { kind: "item"; id: number; name: string; type?: string | null }>;
  traitsById: Map<number, { kind: "trait"; id: number; name: string; type?: string | null; environment?: string | null }>;
  traitsByKey: Map<string, { kind: "trait"; id: number; name: string; type?: string | null; environment?: string | null }>;
  starshipTraitsById: Map<number, { kind: "starshipTrait"; id: number; name: string; type?: string | null }>;
  starshipTraitsByName: Map<string, { kind: "starshipTrait"; id: number; name: string; type?: string | null }>;
};

async function loadLookupMaps(catalog: McpCatalog): Promise<LookupMaps> {
  const [grantCatalog, traits] = await Promise.all([catalog.grantCatalog(), catalog.listTraits()]);
  const shipsById = new Map<number, { kind: "ship"; id: number; name: string; type?: string | null }>();
  const shipsByName = new Map<string, { kind: "ship"; id: number; name: string; type?: string | null }>();
  for (const ship of grantCatalog.ships) {
    const row = { kind: "ship" as const, id: ship.id, name: ship.name, type: ship.type ?? null };
    shipsById.set(ship.id, row);
    shipsByName.set(ship.name.toLowerCase(), row);
    if (ship.wikiName) shipsByName.set(ship.wikiName.toLowerCase(), row);
  }
  const itemsById = new Map<number, { kind: "item"; id: number; name: string; type?: string | null }>();
  const itemsByKey = new Map<string, { kind: "item"; id: number; name: string; type?: string | null }>();
  for (const item of grantCatalog.items) {
    const row = { kind: "item" as const, id: item.id, name: item.name, type: item.type ?? null };
    itemsById.set(item.id, row);
    itemsByKey.set(itemKey(item.name, item.type), row);
    if (!itemsByKey.has(item.name.toLowerCase())) itemsByKey.set(item.name.toLowerCase(), row);
  }
  const traitsById = new Map<
    number,
    { kind: "trait"; id: number; name: string; type?: string | null; environment?: string | null }
  >();
  const traitsByKey = new Map<
    string,
    { kind: "trait"; id: number; name: string; type?: string | null; environment?: string | null }
  >();
  for (const trait of traits) {
    const row = {
      kind: "trait" as const,
      id: trait.id,
      name: trait.name,
      type: trait.type ?? null,
      environment: trait.environment ?? null,
    };
    traitsById.set(trait.id, row);
    traitsByKey.set(traitKey(trait.name, trait.type, trait.environment), row);
  }
  const starshipTraitsById = new Map<
    number,
    { kind: "starshipTrait"; id: number; name: string; type?: string | null }
  >();
  const starshipTraitsByName = new Map<
    string,
    { kind: "starshipTrait"; id: number; name: string; type?: string | null }
  >();
  for (const trait of grantCatalog.starshipTraits) {
    const resolved = { kind: "starshipTrait" as const, id: trait.id, name: trait.name };
    starshipTraitsById.set(trait.id, resolved);
    starshipTraitsByName.set(trait.name.toLowerCase(), resolved);
  }
  return {
    grantCatalog,
    shipsById,
    shipsByName,
    itemsById,
    itemsByKey,
    traitsById,
    traitsByKey,
    starshipTraitsById,
    starshipTraitsByName,
  };
}

function resolveEntryFromMaps(maps: LookupMaps, entry: ParsedCollection["entries"][number]) {
  if (entry.catalogKey?.unmapped) return null;
  if (entry.kind === "ship") {
    return (
      (entry.catalogKey?.name ? maps.shipsByName.get(entry.catalogKey.name.toLowerCase()) : undefined) ??
      maps.shipsById.get(entry.catalogId) ??
      null
    );
  }
  if (entry.kind === "starshipTrait") {
    return (
      (entry.catalogKey?.name
        ? maps.starshipTraitsByName.get(entry.catalogKey.name.toLowerCase())
        : undefined) ??
      maps.starshipTraitsById.get(entry.catalogId) ??
      null
    );
  }
  if (entry.kind === "trait") {
    return (
      (entry.catalogKey?.name
        ? maps.traitsByKey.get(
            traitKey(entry.catalogKey.name, entry.catalogKey.type, entry.catalogKey.environment),
          )
        : undefined) ??
      maps.traitsById.get(entry.catalogId) ??
      null
    );
  }
  return (
    (entry.catalogKey?.name
      ? (maps.itemsByKey.get(itemKey(entry.catalogKey.name, entry.catalogKey.type)) ??
        maps.itemsByKey.get(entry.catalogKey.name.toLowerCase()))
      : undefined) ??
    maps.itemsById.get(entry.catalogId) ??
    null
  );
}

function itemKey(name: string, type: string | null | undefined): string {
  return `${name.trim().toLowerCase()}::${(type ?? "").trim().toLowerCase()}`;
}

function traitKey(
  name: string,
  type: string | null | undefined,
  environment: string | null | undefined,
): string {
  return `${name.trim().toLowerCase()}::${(type ?? "").trim().toLowerCase()}::${(environment ?? "").trim().toLowerCase()}`;
}

function normalizeTab(value: string | undefined): SharedTabId | null {
  if (!value?.trim()) return null;
  const needle = value.trim().toLowerCase().replace(/\s+/g, "-");
  return (SHARED_TAB_ORDER as readonly string[]).includes(needle) ? (needle as SharedTabId) : null;
}

export type { CatalogKind };
