import { hydrateCollectionState } from "@/logic/collection/state";
import type {
  CollectionAccount,
  CollectionCharacter,
  CollectionEntry,
  CollectionState,
} from "@/logic/collection/types";
import { isDefaultBoardPrefs } from "@/logic/loadout/boardPrefs";
import type {
  CollectionLoadout,
  LoadoutSlotFill,
} from "@/logic/loadout/types";
import type { CatalogStableKey } from "@/logic/catalogStableKey";
import type { CaptainTraitFill } from "@/logic/loadout/captainTraits";

const DIFF_LINE_LIMIT = 12;

type CanonicalValue =
  | null
  | string
  | number
  | boolean
  | CanonicalValue[]
  | { [key: string]: CanonicalValue };

/**
 * Browser localStorage keeps insertion key order. The signed-in copy is stored
 * as Postgres JSONB, which reorders object keys. Hydration does not rebuild
 * every nested object, so JSON.stringify of the two hydrated copies can differ
 * even when the collections are the same.
 */
export function canonicalizeCollectionState(
  state: CollectionState,
): CanonicalValue {
  const hydrated = hydrateCollectionState(state);
  return sortKeys({
    version: hydrated.version,
    activeCharacterId: hydrated.activeCharacterId,
    activeAccountId: hydrated.activeAccountId,
    accounts: [...hydrated.accounts].sort(byId).map(canonicalAccount),
    characters: [...hydrated.characters].sort(byId).map(canonicalCharacter),
    entries: [...hydrated.entries].sort(byId).map(canonicalEntry),
    loadouts: [...hydrated.loadouts].sort(byId).map(canonicalLoadout),
    ...(hydrated.legacyCatalogRemappedAt
      ? { legacyCatalogRemappedAt: hydrated.legacyCatalogRemappedAt }
      : {}),
  });
}

export function collectionFingerprint(state: CollectionState): string {
  return JSON.stringify(canonicalizeCollectionState(state));
}

export function collectionsEquivalent(
  left: CollectionState,
  right: CollectionState,
): boolean {
  return collectionFingerprint(left) === collectionFingerprint(right);
}

export function describeCollectionDifferences(
  local: CollectionState,
  server: CollectionState,
): string[] {
  const browser = hydrateCollectionState(local);
  const saved = hydrateCollectionState(server);
  const lines: string[] = [];

  pushAccountDiffs(lines, browser, saved);
  pushCaptainDiffs(lines, browser, saved);
  pushCollectedDiffs(lines, browser, saved);
  pushBuildDiffs(lines, browser, saved);
  pushActiveDiffs(lines, browser, saved);

  if (
    (browser.legacyCatalogRemappedAt ?? "") !==
    (saved.legacyCatalogRemappedAt ?? "")
  ) {
    lines.push("The catalog-repair stamp differs between the two copies.");
  }

  if (lines.length === 0 && !collectionsEquivalent(browser, saved)) {
    lines.push(
      "The copies differ in saved details that the totals do not show.",
    );
  }

  return lines.slice(0, DIFF_LINE_LIMIT);
}

function canonicalAccount(account: CollectionAccount): CanonicalValue {
  return {
    id: account.id,
    name: account.name,
    platform: account.platform,
    createdAt: account.createdAt,
  };
}

function canonicalCharacter(character: CollectionCharacter): CanonicalValue {
  const traitSlots = [...(character.traitSlots ?? [])]
    .sort(bySlotId)
    .map(canonicalTraitFill);
  return omitEmpty({
    id: character.id,
    name: character.name,
    createdAt: character.createdAt,
    accountId: character.accountId,
    career: character.career,
    faction: character.faction,
    race: character.race,
    primarySpecialization: character.primarySpecialization,
    secondarySpecialization: character.secondarySpecialization,
    traitSlots: traitSlots.length > 0 ? traitSlots : undefined,
  });
}

function canonicalTraitFill(fill: CaptainTraitFill): CanonicalValue {
  return {
    slotId: fill.slotId,
    itemId: fill.itemId,
    catalogKind: fill.catalogKind,
  };
}

function canonicalEntry(entry: CollectionEntry): CanonicalValue {
  return omitEmpty({
    id: entry.id,
    characterId: entry.characterId,
    kind: entry.kind,
    catalogId: entry.catalogId,
    collectedAt: entry.collectedAt,
    bind: entry.bind ?? undefined,
    catalogKey: canonicalUnmappedKey(entry.catalogKey),
  });
}

/**
 * Mapped wiki keys are stamped from the current catalog id after load. They
 * are repair metadata, not a collected-item or bind-choice change. An unmapped
 * key still changes how the row is resolved, so it stays in the comparison.
 */
function canonicalUnmappedKey(
  key: CatalogStableKey | undefined,
): CanonicalValue | undefined {
  if (!key || key.unmapped !== true) return undefined;
  return { name: key.name, unmapped: true };
}

function canonicalLoadout(loadout: CollectionLoadout): CanonicalValue {
  const boardPrefs =
    loadout.boardPrefs && !isDefaultBoardPrefs(loadout.boardPrefs)
      ? loadout.boardPrefs
      : undefined;
  return omitEmpty({
    id: loadout.id,
    characterId: loadout.characterId,
    shipId: loadout.shipId,
    shipUnmapped: loadout.shipUnmapped === true ? true : undefined,
    name: loadout.name,
    createdAt: loadout.createdAt,
    slots: [...loadout.slots].sort(bySlotId).map(canonicalSlot),
    boffSeatCareers: canonicalCareerMap(loadout.boffSeatCareers),
    combatParse: loadout.combatParse
      ? (sortKeys(loadout.combatParse) as CanonicalValue)
      : undefined,
    boardPrefs: boardPrefs
      ? (sortKeys(boardPrefs) as CanonicalValue)
      : undefined,
  });
}

function canonicalSlot(fill: LoadoutSlotFill): CanonicalValue {
  const catalogKind =
    fill.catalogKind && fill.catalogKind !== "item" ? fill.catalogKind : undefined;
  const modifiers =
    fill.modifiers && fill.modifiers.length > 0 ? fill.modifiers : undefined;
  return omitEmpty({
    slotId: fill.slotId,
    itemId: fill.itemId,
    catalogKind,
    catalogKey: canonicalUnmappedKey(fill.catalogKey),
    quality: emptyToUndefined(fill.quality),
    mark: emptyToUndefined(fill.mark),
    modifiers,
    abilityRank: fill.abilityRank,
  });
}

function canonicalCareerMap(
  careers: CollectionLoadout["boffSeatCareers"],
): CanonicalValue | undefined {
  if (!careers) return undefined;
  const keys = Object.keys(careers).sort();
  if (keys.length === 0) return undefined;
  const next: { [key: string]: CanonicalValue } = {};
  for (const key of keys) {
    const career = careers[key];
    if (career) next[key] = career;
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

function pushAccountDiffs(
  lines: string[],
  local: CollectionState,
  server: CollectionState,
) {
  const localById = mapById(local.accounts);
  const serverById = mapById(server.accounts);
  for (const account of local.accounts) {
    const other = serverById.get(account.id);
    if (!other) {
      lines.push(`This browser has STO game account "${account.name}", which the saved copy does not.`);
      continue;
    }
    if (other.name !== account.name || other.platform !== account.platform) {
      lines.push(
        `STO game account "${account.name}" is "${other.name}" on the saved copy.`,
      );
    }
  }
  for (const account of server.accounts) {
    if (!localById.has(account.id)) {
      lines.push(`The saved copy has STO game account "${account.name}", which this browser does not.`);
    }
  }
}

function pushCaptainDiffs(
  lines: string[],
  local: CollectionState,
  server: CollectionState,
) {
  const localById = mapById(local.characters);
  const serverById = mapById(server.characters);
  for (const captain of local.characters) {
    const other = serverById.get(captain.id);
    if (!other) {
      lines.push(`This browser has captain "${captain.name}", which the saved copy does not.`);
      continue;
    }
    if (captainLabel(captain) !== captainLabel(other)) {
      lines.push(
        `Captain "${captain.name}" is saved as "${captainLabel(other)}" on the signed-in copy.`,
      );
    }
  }
  for (const captain of server.characters) {
    if (!localById.has(captain.id)) {
      lines.push(`The saved copy has captain "${captain.name}", which this browser does not.`);
    }
  }
}

function pushCollectedDiffs(
  lines: string[],
  local: CollectionState,
  server: CollectionState,
) {
  const names = captainNames(local, server);
  const ids = new Set([
    ...local.characters.map((character) => character.id),
    ...server.characters.map((character) => character.id),
  ]);
  for (const characterId of ids) {
    const localEntries = local.entries.filter(
      (entry) => entry.characterId === characterId,
    );
    const serverEntries = server.entries.filter(
      (entry) => entry.characterId === characterId,
    );
    const name = names.get(characterId) ?? "Unknown captain";
    if (localEntries.length !== serverEntries.length) {
      lines.push(
        `${name}: this browser has ${countLabel(localEntries.length, "collected item", "collected items")}; saved copy has ${serverEntries.length}.`,
      );
      continue;
    }
    if (collectedSignature(localEntries) !== collectedSignature(serverEntries)) {
      lines.push(collectedDiffLine(name, localEntries, serverEntries));
    }
  }
}

function pushBuildDiffs(
  lines: string[],
  local: CollectionState,
  server: CollectionState,
) {
  const names = captainNames(local, server);
  const localById = mapById(local.loadouts);
  const serverById = mapById(server.loadouts);
  for (const loadout of local.loadouts) {
    const other = serverById.get(loadout.id);
    const captain = names.get(loadout.characterId) ?? "Unknown captain";
    if (!other) {
      lines.push(
        `This browser has build "${loadout.name}" on ${captain}, which the saved copy does not.`,
      );
      continue;
    }
    if (
      JSON.stringify(sortKeys(canonicalLoadout(loadout))) !==
      JSON.stringify(sortKeys(canonicalLoadout(other)))
    ) {
      lines.push(`Build "${loadout.name}" on ${captain} differs between the two copies.`);
    }
  }
  for (const loadout of server.loadouts) {
    if (!localById.has(loadout.id)) {
      const captain = names.get(loadout.characterId) ?? "Unknown captain";
      lines.push(
        `The saved copy has build "${loadout.name}" on ${captain}, which this browser does not.`,
      );
    }
  }
}

function pushActiveDiffs(
  lines: string[],
  local: CollectionState,
  server: CollectionState,
) {
  if (local.activeAccountId !== server.activeAccountId) {
    lines.push("The selected STO game account differs between the two copies.");
  }
  if (local.activeCharacterId !== server.activeCharacterId) {
    const names = captainNames(local, server);
    const localName = local.activeCharacterId
      ? (names.get(local.activeCharacterId) ?? "Unknown captain")
      : "none";
    const serverName = server.activeCharacterId
      ? (names.get(server.activeCharacterId) ?? "Unknown captain")
      : "none";
    lines.push(
      `The selected captain differs: this browser has ${localName}; saved copy has ${serverName}.`,
    );
  }
}

function collectedSignature(entries: CollectionEntry[]): string {
  return JSON.stringify(sortKeys([...entries].sort(byId).map(canonicalEntry)));
}

function collectedDiffLine(
  name: string,
  localEntries: CollectionEntry[],
  serverEntries: CollectionEntry[],
): string {
  const localById = mapById(localEntries);
  const serverById = mapById(serverEntries);
  let bindDiffers = false;
  let itemsDiffer = false;
  for (const entry of localEntries) {
    const other = serverById.get(entry.id);
    if (!other) {
      itemsDiffer = true;
      continue;
    }
    if (
      other.kind !== entry.kind ||
      other.catalogId !== entry.catalogId ||
      (other.catalogKey?.unmapped === true) !== (entry.catalogKey?.unmapped === true)
    ) {
      itemsDiffer = true;
    }
    if ((other.bind ?? "") !== (entry.bind ?? "")) bindDiffers = true;
  }
  for (const entry of serverEntries) {
    if (!localById.has(entry.id)) itemsDiffer = true;
  }
  if (bindDiffers && !itemsDiffer) {
    return `${name}: the bind choices differ.`;
  }
  if (itemsDiffer && !bindDiffers) {
    return `${name}: the collected items differ.`;
  }
  return `${name}: the collected items or bind choices differ.`;
}

export type CollectionEntrySyncDiff = {
  id: string;
  characterId: string;
  localCatalogId: number | null;
  serverCatalogId: number | null;
  localBind: string | null;
  serverBind: string | null;
  localUnmapped: boolean;
  serverUnmapped: boolean;
};

/** First collected-row mismatches, for development logs only. */
export function collectedEntrySyncDiffs(
  local: CollectionState,
  server: CollectionState,
  limit = 8,
): CollectionEntrySyncDiff[] {
  const browser = hydrateCollectionState(local);
  const saved = hydrateCollectionState(server);
  const savedById = mapById(saved.entries);
  const diffs: CollectionEntrySyncDiff[] = [];
  for (const entry of browser.entries) {
    const other = savedById.get(entry.id);
    if (
      other &&
      other.kind === entry.kind &&
      other.catalogId === entry.catalogId &&
      (other.bind ?? "") === (entry.bind ?? "") &&
      (other.catalogKey?.unmapped === true) === (entry.catalogKey?.unmapped === true) &&
      other.collectedAt === entry.collectedAt &&
      other.characterId === entry.characterId
    ) {
      continue;
    }
    diffs.push({
      id: entry.id,
      characterId: entry.characterId,
      localCatalogId: entry.catalogId,
      serverCatalogId: other?.catalogId ?? null,
      localBind: entry.bind ?? null,
      serverBind: other?.bind ?? null,
      localUnmapped: entry.catalogKey?.unmapped === true,
      serverUnmapped: other?.catalogKey?.unmapped === true,
    });
    if (diffs.length >= limit) return diffs;
  }
  const localIds = new Set(browser.entries.map((entry) => entry.id));
  for (const entry of saved.entries) {
    if (localIds.has(entry.id)) continue;
    diffs.push({
      id: entry.id,
      characterId: entry.characterId,
      localCatalogId: null,
      serverCatalogId: entry.catalogId,
      localBind: null,
      serverBind: entry.bind ?? null,
      localUnmapped: false,
      serverUnmapped: entry.catalogKey?.unmapped === true,
    });
    if (diffs.length >= limit) return diffs;
  }
  return diffs;
}

function captainLabel(character: CollectionCharacter): string {
  return [
    character.name,
    character.career ?? "",
    character.faction ?? "",
    character.race ?? "",
    character.primarySpecialization ?? "",
    character.secondarySpecialization ?? "",
    character.accountId,
  ].join("|");
}

function captainNames(
  local: CollectionState,
  server: CollectionState,
): Map<string, string> {
  const names = new Map<string, string>();
  for (const character of [...server.characters, ...local.characters]) {
    names.set(character.id, character.name);
  }
  return names;
}

function mapById<T extends { id: string }>(rows: readonly T[]): Map<string, T> {
  return new Map(rows.map((row) => [row.id, row]));
}

function byId<T extends { id: string }>(left: T, right: T): number {
  return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
}

function bySlotId<T extends { slotId: string }>(left: T, right: T): number {
  return left.slotId < right.slotId ? -1 : left.slotId > right.slotId ? 1 : 0;
}

function omitEmpty(
  value: Record<string, CanonicalValue | undefined>,
): CanonicalValue {
  const next: { [key: string]: CanonicalValue } = {};
  for (const [key, entry] of Object.entries(value)) {
    if (entry === undefined || entry === null) continue;
    next[key] = entry;
  }
  return next;
}

function sortKeys(value: unknown): CanonicalValue {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (!value || typeof value !== "object") {
    if (
      value === null ||
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean"
    ) {
      return value;
    }
    return null;
  }
  const record = value as Record<string, unknown>;
  const next: { [key: string]: CanonicalValue } = {};
  for (const key of Object.keys(record).sort()) {
    const entry = record[key];
    if (entry === undefined) continue;
    next[key] = sortKeys(entry);
  }
  return next;
}

function emptyToUndefined(value: string | undefined): string | undefined {
  return value && value.trim() ? value : undefined;
}

function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

