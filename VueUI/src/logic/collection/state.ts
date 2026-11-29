import type {
  CatalogKind,
  CollectionAccount,
  CollectionCharacter,
  CollectionClock,
  CollectionEntry,
  CollectionPlatform,
  CollectionState,
  CollectionStatus,
  CreateAccountInput,
  CreateCharacterInput,
} from "./types";
import {
  createEmptyCollectionState,
  defaultCollectionClock,
  MIGRATED_DEFAULT_ACCOUNT_ID,
  COLLECTION_STATE_VERSION,
} from "./types";
import {
  accountIdForCharacter,
  accountNameTaken,
  charactersOnAccount,
  ensureDefaultAccount,
  getAccount,
  isCollectionPlatform,
  PLATFORM_LABELS,
  sameStoAccount,
  unusedAccountName,
} from "./accounts";
import type { CatalogStableKey } from "@/logic/catalogStableKey";
import type { BindScope } from "./types";
import { bindScopeFromShipCost } from "./bind";
import { isCombatParseSummary } from "@/logic/combatlog/parseLog";
import type { CollectionLoadout } from "@/logic/loadout/types";
import { careerById, factionById, raceById, sanitizeCaptainSpecializations } from "@/logic/captain/identity";
import {
  buildCaptainTraitSlots,
  captainTraitBoardSlotIds,
  type CaptainTraitFill,
} from "@/logic/loadout/captainTraits";
import { stripTraitFromCharacterBoard } from "@/logic/loadout/captainTraitState";
import {
  stripItemFromCharacterLoadouts,
  stripLoadoutsForCharacter,
} from "@/logic/loadout/state";
import { sanitizeBoffSeatCareers } from "@/logic/loadout/boffPowers";
import { sanitizeBoardPrefs } from "@/logic/loadout/boardPrefs";

function characterName(
  state: CollectionState,
  characterId: string,
): string {
  return (
    state.characters.find((character) => character.id === characterId)?.name ??
    "Unknown captain"
  );
}

export function getActiveCharacter(
  state: CollectionState,
): CollectionCharacter | null {
  if (!state.activeCharacterId) return null;
  return (
    state.characters.find(
      (character) => character.id === state.activeCharacterId,
    ) ?? null
  );
}

function parseCreateInput(
  input: string | CreateCharacterInput,
): {
  name: string;
  identity?: {
    career: CreateCharacterInput["career"];
    faction: string;
    race: string;
    primarySpecialization?: CollectionCharacter["primarySpecialization"];
    secondarySpecialization?: CollectionCharacter["secondarySpecialization"];
  };
} {
  if (typeof input === "string") {
    return { name: input.trim() };
  }
  return {
    name: input.name.trim(),
    identity: {
      career: input.career,
      faction: input.faction,
      race: input.race,
      ...sanitizeCaptainSpecializations(
        input.primarySpecialization,
        input.secondarySpecialization,
      ),
    },
  };
}

export function createAccount(
  state: CollectionState,
  input: CreateAccountInput,
  clock: CollectionClock = defaultCollectionClock(),
): CollectionState {
  const name = input.name.trim() || unusedAccountName(state, input.platform);
  if (!name || accountNameTaken(state, { name })) return state;

  const account: CollectionAccount = {
    id: clock.id(),
    name,
    platform: input.platform,
    createdAt: clock.now(),
  };

  return {
    ...state,
    accounts: [...state.accounts, account],
    activeAccountId: account.id,
    activeCharacterId: null,
  };
}

export function updateAccount(
  state: CollectionState,
  accountId: string,
  patch: { name?: string; platform?: CollectionPlatform },
): CollectionState {
  if (!state.accounts.some((account) => account.id === accountId)) {
    return state;
  }
  const nextName = patch.name != null ? patch.name.trim() : undefined;
  if (patch.name != null && !nextName) return state;

  return {
    ...state,
    accounts: state.accounts.map((account) =>
      account.id === accountId
        ? {
            ...account,
            ...(nextName != null ? { name: nextName } : {}),
            ...(patch.platform != null ? { platform: patch.platform } : {}),
          }
        : account,
    ),
  };
}

export function deleteAccount(
  state: CollectionState,
  accountId: string,
): CollectionState {
  const removedCaptains = new Set(
    charactersOnAccount(state, accountId).map((character) => character.id),
  );
  const accounts = state.accounts.filter((account) => account.id !== accountId);
  const characters = state.characters.filter(
    (character) => character.accountId !== accountId,
  );
  const entries = state.entries.filter(
    (entry) => !removedCaptains.has(entry.characterId),
  );
  const loadouts = state.loadouts.filter(
    (loadout) => !removedCaptains.has(loadout.characterId),
  );
  const nextAccountId =
    state.activeAccountId === accountId
      ? (accounts[0]?.id ?? null)
      : state.activeAccountId;
  const activeCharacterId = removedCaptains.has(state.activeCharacterId ?? "")
    ? (characters.find((character) => character.accountId === nextAccountId)
        ?.id ??
      characters[0]?.id ??
      null)
    : state.activeCharacterId;

  return {
    ...state,
    accounts,
    characters,
    entries,
    loadouts,
    activeAccountId: nextAccountId,
    activeCharacterId,
  };
}

export function setActiveAccount(
  state: CollectionState,
  accountId: string | null,
): CollectionState {
  if (accountId != null && !getAccount(state, accountId)) return state;
  const onAccount =
    accountId != null
      ? charactersOnAccount(state, accountId)
      : [];
  const keepCharacter =
    state.activeCharacterId != null &&
    onAccount.some((character) => character.id === state.activeCharacterId);
  return {
    ...state,
    activeAccountId: accountId,
    activeCharacterId: keepCharacter
      ? state.activeCharacterId
      : (onAccount[0]?.id ?? null),
  };
}

export function createCharacter(
  state: CollectionState,
  input: string | CreateCharacterInput,
  clock: CollectionClock = defaultCollectionClock(),
): CollectionState {
  const parsed = parseCreateInput(input);
  if (!parsed.name) return state;

  const withAccount = ensureDefaultAccount(state, clock);
  const accountId =
    (typeof input === "object" ? input.accountId : undefined) ??
    withAccount.activeAccountId ??
    withAccount.accounts[0]?.id;
  if (!accountId || !getAccount(withAccount, accountId)) return state;

  const character: CollectionCharacter = {
    id: clock.id(),
    name: parsed.name,
    createdAt: clock.now(),
    accountId,
    ...(parsed.identity ?? {}),
    traitSlots: [],
  };

  return {
    ...withAccount,
    characters: [...withAccount.characters, character],
    activeCharacterId: character.id,
    activeAccountId: accountId,
  };
}

export function renameCharacter(
  state: CollectionState,
  characterId: string,
  name: string,
): CollectionState {
  return updateCharacter(state, characterId, { name });
}

export function updateCharacter(
  state: CollectionState,
  characterId: string,
  patch: {
    name?: string;
    career?: CollectionCharacter["career"];
    faction?: string;
    race?: string;
    accountId?: string;
    primarySpecialization?: CollectionCharacter["primarySpecialization"] | "";
    secondarySpecialization?: CollectionCharacter["secondarySpecialization"] | "";
  },
): CollectionState {
  if (!state.characters.some((character) => character.id === characterId)) {
    return state;
  }
  const nextName = patch.name != null ? patch.name.trim() : undefined;
  if (patch.name != null && !nextName) return state;
  if (patch.accountId != null && !getAccount(state, patch.accountId)) {
    return state;
  }

  return {
    ...state,
    characters: state.characters.map((character) => {
      if (character.id !== characterId) return character;
      const next: CollectionCharacter = {
        ...character,
        ...(nextName != null ? { name: nextName } : {}),
        ...(patch.career !== undefined ? { career: patch.career } : {}),
        ...(patch.faction !== undefined ? { faction: patch.faction } : {}),
        ...(patch.race !== undefined ? { race: patch.race } : {}),
        ...(patch.accountId != null ? { accountId: patch.accountId } : {}),
      };
      const specs = sanitizeCaptainSpecializations(
        patch.primarySpecialization !== undefined
          ? patch.primarySpecialization
          : next.primarySpecialization,
        patch.secondarySpecialization !== undefined
          ? patch.secondarySpecialization
          : next.secondarySpecialization,
      );
      const { primarySpecialization: _primary, secondarySpecialization: _secondary, ...rest } =
        next;
      return {
        ...rest,
        ...specs,
        traitSlots: [],
      };
    }),
    loadouts: state.loadouts.map((loadout) => {
      if (loadout.characterId !== characterId) return loadout;
      const character = state.characters.find((row) => row.id === characterId);
      const faction =
        patch.faction !== undefined ? patch.faction : character?.faction;
      const race = patch.race !== undefined ? patch.race : character?.race;
      const openIds = captainTraitBoardSlotIds(
        buildCaptainTraitSlots({ faction, race }),
      );
      const slots = loadout.slots.filter((fill) => {
        if (!isCaptainBoardSlotId(fill.slotId)) return true;
        return openIds.has(fill.slotId);
      });
      if (slots.length === loadout.slots.length) return loadout;
      return { ...loadout, slots };
    }),
    activeAccountId:
      characterId === state.activeCharacterId && patch.accountId
        ? patch.accountId
        : state.activeAccountId,
  };
}

function isCaptainBoardSlotId(slotId: string): boolean {
  return (
    slotId.startsWith("personalSpace-") ||
    slotId.startsWith("captainStarship-") ||
    slotId.startsWith("starshipTrait-") ||
    slotId.startsWith("spaceReputation-") ||
    slotId.startsWith("activeSpaceReputation-")
  );
}

export function deleteCharacter(
  state: CollectionState,
  characterId: string,
): CollectionState {
  const characters = state.characters.filter(
    (character) => character.id !== characterId,
  );
  const entries = state.entries.filter(
    (entry) => entry.characterId !== characterId,
  );
  const withoutLoadouts = stripLoadoutsForCharacter(
    { ...state, characters, entries },
    characterId,
  );
  const activeCharacterId =
    state.activeCharacterId === characterId
      ? (characters[0]?.id ?? null)
      : state.activeCharacterId;
  const remaining = characters.find(
    (character) => character.id === activeCharacterId,
  );

  return {
    ...withoutLoadouts,
    characters,
    entries,
    activeCharacterId,
    activeAccountId: remaining?.accountId ?? state.activeAccountId,
  };
}

export function setActiveCharacter(
  state: CollectionState,
  characterId: string | null,
): CollectionState {
  if (characterId != null) {
    const exists = state.characters.some(
      (character) => character.id === characterId,
    );
    if (!exists) return state;
  }
  const accountId =
    characterId != null
      ? accountIdForCharacter(state, characterId)
      : state.activeAccountId;
  return {
    ...state,
    activeCharacterId: characterId,
    activeAccountId: accountId,
  };
}

export function ownedCopyCount(
  state: CollectionState,
  input: { kind: CatalogKind; catalogId: number },
): number {
  const characterId = state.activeCharacterId;
  if (!characterId) return 0;
  return state.entries.filter(
    (entry) =>
      entry.characterId === characterId &&
      entry.kind === input.kind &&
      entry.catalogId === input.catalogId,
  ).length;
}

export function collectItem(
  state: CollectionState,
  input: {
    kind: CatalogKind;
    catalogId: number;
    bind?: BindScope;
    allowDuplicate?: boolean;
  },
  clock: CollectionClock = defaultCollectionClock(),
): CollectionState {
  const characterId = state.activeCharacterId;
  if (!characterId) return state;

  const already = ownedCopyCount(state, input) > 0;
  const canDuplicate = Boolean(input.allowDuplicate) && input.kind === "item";
  if (already && !canDuplicate) return state;

  const entry: CollectionEntry = {
    id: clock.id(),
    characterId,
    kind: input.kind,
    catalogId: input.catalogId,
    collectedAt: clock.now(),
    ...(input.bind ? { bind: input.bind } : {}),
  };

  return {
    ...state,
    entries: [...state.entries, entry],
  };
}

export function collectMany(
  state: CollectionState,
  items: ReadonlyArray<{
    kind: CatalogKind;
    catalogId: number;
    bind?: BindScope;
    allowDuplicate?: boolean;
  }>,
  clock: CollectionClock = defaultCollectionClock(),
): CollectionState {
  return items.reduce(
    (next, item) => collectItem(next, item, clock),
    state,
  );
}

export function setEntryBind(
  state: CollectionState,
  input: { kind: CatalogKind; catalogId: number; bind: BindScope },
): CollectionState {
  const characterId = state.activeCharacterId;
  if (!characterId) return state;

  return {
    ...state,
    entries: state.entries.map((entry) =>
      entry.characterId === characterId &&
      entry.kind === input.kind &&
      entry.catalogId === input.catalogId
        ? { ...entry, bind: input.bind }
        : entry,
    ),
  };
}

export function entryBindForActive(
  state: CollectionState,
  input: { kind: CatalogKind; catalogId: number },
): BindScope | undefined {
  const characterId = state.activeCharacterId;
  if (!characterId) return undefined;
  return state.entries.find(
    (entry) =>
      entry.characterId === characterId &&
      entry.kind === input.kind &&
      entry.catalogId === input.catalogId,
  )?.bind;
}

export function resolvedBindForEntry(
  entry: CollectionEntry,
  catalogBind: BindScope,
): BindScope {
  return entry.bind ?? catalogBind;
}

export function uncollectItem(
  state: CollectionState,
  input: { kind: CatalogKind; catalogId: number },
): CollectionState {
  const characterId = state.activeCharacterId;
  if (!characterId) return state;

  let lastIndex = -1;
  for (let i = state.entries.length - 1; i >= 0; i -= 1) {
    const entry = state.entries[i];
    if (!entry) continue;
    if (
      entry.characterId === characterId &&
      entry.kind === input.kind &&
      entry.catalogId === input.catalogId
    ) {
      lastIndex = i;
      break;
    }
  }
  if (lastIndex < 0) return state;

  const next = {
    ...state,
    entries: state.entries.filter((_, index) => index !== lastIndex),
  };
  if (ownedCopyCount(next, input) > 0) return next;

  if (input.kind === "trait") {
    return stripTraitFromCharacterBoard(
      next,
      characterId,
      input.catalogId,
      "trait",
    );
  }
  if (input.kind !== "item" && input.kind !== "starshipTrait") return next;
  const stripped = stripItemFromCharacterLoadouts(
    next,
    characterId,
    input.catalogId,
    input.kind === "starshipTrait" ? "starshipTrait" : "item",
  );
  if (input.kind !== "starshipTrait") return stripped;
  return stripTraitFromCharacterBoard(
    stripped,
    characterId,
    input.catalogId,
    "starshipTrait",
  );
}

/**
 * Drop specific collection rows. Does not strip seated copies by catalogId:
 * an orphan's stored id may now belong to a different wiki row.
 */
export function removeEntriesById(
  state: CollectionState,
  ids: readonly string[],
): CollectionState {
  if (ids.length === 0) return state;
  const drop = new Set(ids);
  const entries = state.entries.filter((entry) => !drop.has(entry.id));
  if (entries.length === state.entries.length) return state;
  return { ...state, entries };
}

export function uncollectMany(
  state: CollectionState,
  items: ReadonlyArray<{ kind: CatalogKind; catalogId: number }>,
): CollectionState {
  return items.reduce(
    (next, item) => uncollectItem(next, item),
    state,
  );
}

export function collectionStatus(
  state: CollectionState,
  input: { kind: CatalogKind; catalogId: number; bind: BindScope },
): CollectionStatus {
  const matches = state.entries.filter(
    (entry) =>
      entry.kind === input.kind && entry.catalogId === input.catalogId,
  );
  const activeId = state.activeCharacterId;
  const ownedByActive = matches.some(
    (entry) => entry.characterId === activeId,
  );

  const otherAccountCopies = matches
    .filter((entry) => entry.characterId !== activeId)
    .filter((entry) => (entry.bind ?? input.bind) === "account")
    .filter(
      (entry) =>
        activeId != null && sameStoAccount(state, entry.characterId, activeId),
    )
    .map((entry) => ({
      characterId: entry.characterId,
      characterName: characterName(state, entry.characterId),
      isActive: false,
    }));

  return { ownedByActive, otherAccountCopies };
}

/** Active captain's own entries plus BtA copies from other captains on the same STO account. */
export function visibleEntriesForActiveCharacter(
  state: CollectionState,
  bindForEntry: (entry: CollectionEntry) => BindScope,
): CollectionEntry[] {
  const activeId = state.activeCharacterId;
  if (!activeId) return [];

  return state.entries.filter((entry) => {
    if (entry.characterId === activeId) return true;
    if (bindForEntry(entry) !== "account") return false;
    return sameStoAccount(state, entry.characterId, activeId);
  });
}

export function visibleCatalogIds(
  state: CollectionState,
  kind: CatalogKind,
  bindForEntry: (entry: CollectionEntry) => BindScope,
): Set<number> {
  return new Set(
    visibleEntriesForActiveCharacter(state, bindForEntry)
      .filter((entry) => entry.kind === kind)
      .map((entry) => entry.catalogId),
  );
}

/** Catalog ids the active captain has marked collected (own copies only). */
export function catalogIdsOwnedByActive(
  state: CollectionState,
  kind: CatalogKind,
): Set<number> {
  const activeId = state.activeCharacterId;
  if (!activeId) return new Set();

  const ids = new Set<number>();
  for (const entry of state.entries) {
    if (entry.characterId === activeId && entry.kind === kind) {
      ids.add(entry.catalogId);
    }
  }
  return ids;
}

/**
 * True when Collection would list this catalog row for the active captain:
 * their own copy, or a bound-to-account copy on another captain of this STO account.
 */
export function listedForActiveCharacter(
  status: Pick<CollectionStatus, "ownedByActive" | "otherAccountCopies">,
): boolean {
  return status.ownedByActive || status.otherAccountCopies.length > 0;
}

/**
 * Ship catalog ids the active captain's Collection lists.
 * Own hulls, plus bound-to-account hulls from other captains on the same STO
 * account. Character-bound hulls stay with the captain who collected them.
 * A missing stored bind falls back to the catalog cost, matching Collection.
 */
export function shipIdsVisibleToActive(
  state: CollectionState,
  ships: ReadonlyArray<{ id: number; cost?: string | null }>,
): Set<number> {
  const costById = new Map(ships.map((ship) => [ship.id, ship.cost]));
  return visibleCatalogIds(state, "ship", (entry) =>
    resolvedBindForEntry(
      entry,
      bindScopeFromShipCost(costById.get(entry.catalogId)),
    ),
  );
}

export function hydrateCollectionState(
  raw: unknown,
): CollectionState {
  if (!raw || typeof raw !== "object") {
    return createEmptyCollectionState();
  }
  const value = raw as {
    version?: unknown;
    activeCharacterId?: unknown;
    activeAccountId?: unknown;
    accounts?: unknown;
    characters?: unknown;
    entries?: unknown;
    loadouts?: unknown;
    legacyCatalogRemappedAt?: unknown;
  };
  const version = value.version;
  if (
    (version !== 1 &&
      version !== 2 &&
      version !== 3 &&
      version !== 4 &&
      version !== 5) ||
    !Array.isArray(value.characters) ||
    !Array.isArray(value.entries)
  ) {
    return createEmptyCollectionState();
  }
  const characters = value.characters.filter(isCharacter).map(sanitizeCharacter);
  const accounts = migrateAccounts(
    Array.isArray(value.accounts) ? value.accounts.filter(isAccount) : [],
    characters,
  );
  const withAccounts = characters.map((character) => ({
    ...character,
    accountId:
      accounts.some((account) => account.id === character.accountId)
        ? character.accountId
        : (accounts[0]?.id ?? MIGRATED_DEFAULT_ACCOUNT_ID),
  }));
  const activeCharacterId =
    typeof value.activeCharacterId === "string" ||
    value.activeCharacterId === null
      ? value.activeCharacterId
      : null;
  const activeFromCharacter = withAccounts.find(
    (character) => character.id === activeCharacterId,
  )?.accountId;
  const activeAccountId =
    typeof value.activeAccountId === "string" &&
    accounts.some((account) => account.id === value.activeAccountId)
      ? value.activeAccountId
      : (activeFromCharacter ?? accounts[0]?.id ?? null);

  const legacyCatalogRemappedAt =
    typeof value.legacyCatalogRemappedAt === "string" &&
    value.legacyCatalogRemappedAt.trim()
      ? value.legacyCatalogRemappedAt
      : undefined;

  const base: CollectionState = {
    version: COLLECTION_STATE_VERSION,
    activeCharacterId,
    activeAccountId,
    accounts,
    characters: withAccounts,
    entries: value.entries.filter(isEntry).map(sanitizeEntry),
    loadouts:
      version !== 1 && Array.isArray(value.loadouts)
        ? value.loadouts.filter(isLoadout).map(sanitizeLoadoutParse)
        : [],
    ...(legacyCatalogRemappedAt ? { legacyCatalogRemappedAt } : {}),
  };

  if (version < 4) {
    return migrateCaptainTraitsOntoLoadouts(base);
  }
  return base;
}

/**
 * Copy legacy character.traitSlots onto each of that captain's loadouts, then
 * clear the character board (#16).
 */
export function migrateCaptainTraitsOntoLoadouts(
  state: CollectionState,
): CollectionState {
  const loadouts = state.loadouts.map((loadout) => {
    const character = state.characters.find(
      (row) => row.id === loadout.characterId,
    );
    const traitSlots = character?.traitSlots ?? [];
    if (!traitSlots.length) return loadout;
    const existing = new Set(loadout.slots.map((fill) => fill.slotId));
    const additions = traitSlots
      .filter((fill) => !existing.has(fill.slotId))
      .map((fill) => ({
        slotId: fill.slotId,
        itemId: fill.itemId,
        catalogKind: fill.catalogKind,
      }));
    if (!additions.length) return loadout;
    return { ...loadout, slots: [...loadout.slots, ...additions] };
  });
  const characters = state.characters.map((character) =>
    character.traitSlots?.length
      ? { ...character, traitSlots: [] }
      : character,
  );
  return { ...state, loadouts, characters };
}

function migrateAccounts(
  parsed: CollectionAccount[],
  characters: CollectionCharacter[],
): CollectionAccount[] {
  if (parsed.length > 0) return parsed;
  if (characters.length === 0) return [];
  return [
    {
      id: MIGRATED_DEFAULT_ACCOUNT_ID,
      name: PLATFORM_LABELS.pc,
      platform: "pc",
      createdAt: characters[0]?.createdAt ?? "2026-01-01T00:00:00.000Z",
    },
  ];
}

function sanitizeCharacter(character: CollectionCharacter): CollectionCharacter {
  const specs = sanitizeCaptainSpecializations(
    character.primarySpecialization,
    character.secondarySpecialization,
  );
  const {
    primarySpecialization: _primary,
    secondarySpecialization: _secondary,
    ...rest
  } = character;
  return { ...rest, ...specs };
}

function isTraitFill(value: unknown): value is CaptainTraitFill {
  if (!value || typeof value !== "object") return false;
  const fill = value as CaptainTraitFill;
  return (
    typeof fill.slotId === "string" &&
    typeof fill.itemId === "number" &&
    (fill.catalogKind === "trait" || fill.catalogKind === "starshipTrait")
  );
}

function isAccount(value: unknown): value is CollectionAccount {
  if (!value || typeof value !== "object") return false;
  const account = value as CollectionAccount;
  return (
    typeof account.id === "string" &&
    typeof account.name === "string" &&
    typeof account.createdAt === "string" &&
    isCollectionPlatform(account.platform)
  );
}

function isCharacter(value: unknown): value is CollectionCharacter {
  if (!value || typeof value !== "object") return false;
  const character = value as CollectionCharacter;
  if (
    typeof character.id !== "string" ||
    typeof character.name !== "string" ||
    typeof character.createdAt !== "string"
  ) {
    return false;
  }
  if (character.accountId != null && typeof character.accountId !== "string") {
    return false;
  }
  if (character.career != null && careerById(character.career) == null) {
    return false;
  }
  if (character.faction != null && factionById(character.faction) == null) {
    return false;
  }
  if (
    character.race != null &&
    raceById(character.faction, character.race) == null &&
    raceById(undefined, character.race) == null
  ) {
    return false;
  }
  if (
    character.primarySpecialization != null &&
    typeof character.primarySpecialization !== "string"
  ) {
    return false;
  }
  if (
    character.secondarySpecialization != null &&
    typeof character.secondarySpecialization !== "string"
  ) {
    return false;
  }
  if (character.traitSlots != null && !Array.isArray(character.traitSlots)) {
    return false;
  }
  if (character.traitSlots && !character.traitSlots.every(isTraitFill)) {
    return false;
  }
  return true;
}

function isLoadout(value: unknown): value is CollectionLoadout {
  if (!value || typeof value !== "object") return false;
  const loadout = value as CollectionLoadout;
  return (
    typeof loadout.id === "string" &&
    typeof loadout.characterId === "string" &&
    typeof loadout.shipId === "number" &&
    typeof loadout.name === "string" &&
    typeof loadout.createdAt === "string" &&
    typeof loadout.updatedAt === "string" &&
    Array.isArray(loadout.slots) &&
    loadout.slots.every(isSlotFill)
  );
}

function sanitizeEntry(entry: CollectionEntry): CollectionEntry {
  const key = readCatalogKey(
    (entry as CollectionEntry & { catalogKey?: unknown }).catalogKey,
  );
  if (!key) {
    if (entry.catalogKey == null) return entry;
    const { catalogKey: _dropped, ...rest } = entry;
    return rest;
  }
  return { ...entry, catalogKey: key };
}

function readCatalogKey(value: unknown): CatalogStableKey | undefined {
  if (!value || typeof value !== "object") return undefined;
  const key = value as CatalogStableKey;
  if (key.unmapped === true) {
    return {
      name: typeof key.name === "string" ? key.name.trim() : "",
      unmapped: true,
    };
  }
  if (typeof key.name !== "string" || !key.name.trim()) return undefined;
  const next: CatalogStableKey = { name: key.name.trim() };
  if (typeof key.type === "string" && key.type.trim()) next.type = key.type.trim();
  if (typeof key.environment === "string" && key.environment.trim()) {
    next.environment = key.environment.trim();
  }
  return next;
}

function sanitizeLoadoutParse(loadout: CollectionLoadout): CollectionLoadout {
  const careers = sanitizeBoffSeatCareers(loadout.boffSeatCareers);
  const boardPrefs = sanitizeBoardPrefs(loadout.boardPrefs);
  const withCareers: CollectionLoadout =
    careers === undefined && loadout.boffSeatCareers === undefined
      ? loadout
      : { ...loadout, boffSeatCareers: careers };
  const withPrefs: CollectionLoadout = boardPrefs
    ? { ...withCareers, boardPrefs }
    : (() => {
        if (withCareers.boardPrefs == null) return withCareers;
        const { boardPrefs: _dropped, ...rest } = withCareers;
        return rest;
      })();
  const parsed =
    withPrefs.combatParse == null
      ? withPrefs
      : isCombatParseSummary(withPrefs.combatParse)
        ? withPrefs
        : (() => {
            const { combatParse: _dropped, ...rest } = withPrefs;
            return rest;
          })();
  return sanitizeLoadoutIdentity(parsed);
}

function sanitizeLoadoutIdentity(loadout: CollectionLoadout): CollectionLoadout {
  const shipKey =
    typeof loadout.shipKey === "string" && loadout.shipKey.trim()
      ? loadout.shipKey.trim()
      : undefined;
  const shipUnmapped = loadout.shipUnmapped === true ? true : undefined;
  let slotsChanged = false;
  const slots = loadout.slots.map((fill) => {
    const key = readCatalogKey(fill.catalogKey);
    if (key) {
      if (fill.catalogKey !== key) slotsChanged = true;
      return key === fill.catalogKey ? fill : { ...fill, catalogKey: key };
    }
    if (fill.catalogKey == null) return fill;
    slotsChanged = true;
    const { catalogKey: _dropped, ...rest } = fill;
    return rest;
  });
  const identityChanged =
    shipKey !== loadout.shipKey ||
    shipUnmapped !== (loadout.shipUnmapped || undefined) ||
    slotsChanged;
  if (!identityChanged) return loadout;
  const next: CollectionLoadout = slotsChanged ? { ...loadout, slots } : { ...loadout };
  if (shipKey) next.shipKey = shipKey;
  else delete next.shipKey;
  if (shipUnmapped) next.shipUnmapped = true;
  else delete next.shipUnmapped;
  return next;
}

function isSlotFill(value: unknown): value is CollectionLoadout["slots"][number] {
  if (!value || typeof value !== "object") return false;
  const fill = value as CollectionLoadout["slots"][number];
  if (typeof fill.slotId !== "string" || typeof fill.itemId !== "number") {
    return false;
  }
  if (fill.quality != null && typeof fill.quality !== "string") return false;
  if (fill.mark != null && typeof fill.mark !== "string") return false;
  if (fill.modifiers != null) {
    if (
      !Array.isArray(fill.modifiers) ||
      !fill.modifiers.every((token) => typeof token === "string")
    ) {
      return false;
    }
  }
  if (fill.abilityRank != null && typeof fill.abilityRank !== "number") {
    return false;
  }
  return true;
}

function isEntry(value: unknown): value is CollectionEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as CollectionEntry;
  return (
    typeof entry.id === "string" &&
    typeof entry.characterId === "string" &&
    typeof entry.kind === "string" &&
    typeof entry.catalogId === "number" &&
    typeof entry.collectedAt === "string" &&
    (entry.bind == null ||
      entry.bind === "account" ||
      entry.bind === "character" ||
      entry.bind === "unknown")
  );
}
