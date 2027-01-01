import { defineStore } from "pinia";
import { computed, ref } from "vue";
import {
  catalogIdsOwnedByActive,
  collectItem,
  collectMany as collectManyItems,
  collectionStatus,
  createAccount,
  createCharacter,
  deleteAccount,
  deleteCharacter,
  entryBindForActive,
  getActiveCharacter,
  hydrateCollectionState,
  removeEntriesById,
  renameCharacter,
  setActiveAccount,
  setActiveCharacter,
  setEntryBind,
  uncollectItem,
  uncollectMany as uncollectManyItems,
  updateAccount,
  updateCharacter,
} from "@/logic/collection/state";
import { alignCollectionToCatalog } from "@/logic/collection/serialCatalogIds";
import type { CurrentCatalog } from "@/logic/collection/catalogKey";
import {
  alignKnownCatalogKeys,
  needsLegacyCatalogRemap,
  remapLegacyCatalog,
  type LegacyRemapSummary,
} from "@/logic/collection/legacyCatalogRemap";
import {
  applyLoadout,
  attachCombatParse,
  clearCombatParse,
  createLoadout,
  deleteLoadout,
  saveMigratedLoadout,
  equipLoadoutSlot,
  loadoutsForCharacter,
  renameLoadout,
  unequipLoadoutSlot,
  updateLoadoutBoardPrefs,
  updateLoadoutSlotMods,
} from "@/logic/loadout/state";
import {
  equipBoffPowerSlot,
  setBoffSeatCareer as setBoffSeatCareerState,
  type BoffPowerEquipContext,
} from "@/logic/loadout/boffPowerState";
import type { BoffPlayableCareer } from "@/logic/loadout/boffPowers";
import type { CombatParseSummary } from "@/logic/combatlog/types";
import {
  copyShareToCaptain,
  type ShareShipRef,
} from "@/logic/share/copyToCaptain";
import type { ShareCatalogItem, SharePayload } from "@/logic/share/payload";
import type {
  CollectionLoadout,
  LoadoutEquipContext,
  LoadoutSlotFill,
} from "@/logic/loadout/types";
import type { LoadoutBoardPrefs } from "@/logic/loadout/boardPrefs";
import {
  applyCaptainTraitLoadout,
  equipCaptainTraitSlot,
  unequipCaptainTraitSlot,
  type CaptainTraitEquipContext,
} from "@/logic/loadout/captainTraitState";
import type { CaptainTraitFill } from "@/logic/loadout/captainTraits";
import {
  accountsWithCaptains,
  getActiveAccount,
} from "@/logic/collection/accounts";
import {
  createEmptyCollectionState,
  type CatalogKind,
  type CollectionPlatform,
  type CollectionState,
  type CreateAccountInput,
} from "@/logic/collection/types";
import type { BindScope, CreateCharacterInput } from "@/logic/collection/types";
import { stringifyCollectionBackup } from "@/logic/collection/backup";
import { getCollectionRepository } from "@/models/collection";

export const useCollectionStore = defineStore("collection", () => {
  const repository = getCollectionRepository();
  const state = ref<CollectionState>(createEmptyCollectionState());

  function persist() {
    try {
      repository.save(state.value);
    } catch (err) {
      if (isQuotaExceeded(err)) {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      throw err;
    }
  }

  function load() {
    state.value = repository.load();
  }

  function exportCollectionBackup(exportedAt = new Date().toISOString()): string {
    return stringifyCollectionBackup(state.value, exportedAt);
  }

  function replaceCollection(next: CollectionState) {
    const hydrated = hydrateCollectionState(next);
    try {
      repository.save(hydrated);
    } catch (err) {
      if (isQuotaExceeded(err)) {
        throw new DOMException("Storage quota exceeded", "QuotaExceededError");
      }
      throw err;
    }
    state.value = hydrated;
  }

  load();

  const characters = computed(() => state.value.characters);
  const accounts = computed(() => state.value.accounts);
  const accountGroups = computed(() => accountsWithCaptains(state.value));
  const activeCharacter = computed(() => getActiveCharacter(state.value));
  const activeCharacterId = computed(() => state.value.activeCharacterId);
  const activeAccount = computed(() => getActiveAccount(state.value));
  const activeAccountId = computed(() => state.value.activeAccountId);

  function addAccount(input: CreateAccountInput) {
    state.value = createAccount(state.value, input);
    persist();
    return getActiveAccount(state.value);
  }

  function editAccount(
    accountId: string,
    patch: { name?: string; platform?: CollectionPlatform },
  ) {
    state.value = updateAccount(state.value, accountId, patch);
    persist();
  }

  function removeAccount(accountId: string) {
    state.value = deleteAccount(state.value, accountId);
    persist();
  }

  function selectAccount(accountId: string | null) {
    state.value = setActiveAccount(state.value, accountId);
    persist();
  }

  function addCharacter(input: string | CreateCharacterInput) {
    state.value = createCharacter(state.value, input);
    persist();
    return getActiveCharacter(state.value);
  }

  function updateCharacterName(characterId: string, name: string) {
    state.value = renameCharacter(state.value, characterId, name);
    persist();
  }

  function updateCharacterIdentity(
    characterId: string,
    patch: {
      name?: string;
      career?: CreateCharacterInput["career"];
      faction?: string;
      race?: string;
      accountId?: string;
      primarySpecialization?: CreateCharacterInput["primarySpecialization"];
      secondarySpecialization?: CreateCharacterInput["secondarySpecialization"];
    },
  ) {
    state.value = updateCharacter(state.value, characterId, patch);
    persist();
  }

  function removeCharacter(characterId: string) {
    state.value = deleteCharacter(state.value, characterId);
    persist();
  }

  function selectCharacter(characterId: string | null) {
    state.value = setActiveCharacter(state.value, characterId);
    persist();
  }

  function collect(kind: CatalogKind, catalogId: number, bind?: BindScope) {
    state.value = collectItem(state.value, { kind, catalogId, bind });
    persist();
  }

  function uncollect(kind: CatalogKind, catalogId: number) {
    state.value = uncollectItem(state.value, { kind, catalogId });
    persist();
  }

  function collectMany(
    items: Array<{
      kind: CatalogKind;
      catalogId: number;
      bind?: BindScope;
      allowDuplicate?: boolean;
    }>,
  ) {
    state.value = collectManyItems(state.value, items);
    persist();
  }

  function uncollectMany(
    items: Array<{ kind: CatalogKind; catalogId: number }>,
  ) {
    state.value = uncollectManyItems(state.value, items);
    persist();
  }

  function setBind(kind: CatalogKind, catalogId: number, bind: BindScope) {
    state.value = setEntryBind(state.value, { kind, catalogId, bind });
    persist();
  }

  function bindForActive(kind: CatalogKind, catalogId: number) {
    return entryBindForActive(state.value, { kind, catalogId });
  }

  function statusFor(
    kind: CatalogKind,
    catalogId: number,
    bind: BindScope,
  ) {
    return collectionStatus(state.value, { kind, catalogId, bind });
  }

  function isOwnedByActive(kind: CatalogKind, catalogId: number) {
    const activeId = state.value.activeCharacterId;
    if (!activeId) return false;
    return state.value.entries.some(
      (entry) =>
        entry.characterId === activeId &&
        entry.kind === kind &&
        entry.catalogId === catalogId,
    );
  }

  function ownedCatalogIds(kind: CatalogKind) {
    return catalogIdsOwnedByActive(state.value, kind);
  }

  function alignCatalog(kind: CatalogKind, catalogIds: readonly number[]) {
    const next = alignCollectionToCatalog(state.value, kind, catalogIds);
    if (next === state.value) return;
    state.value = next;
    persist();
  }

  const loadouts = computed(() =>
    loadoutsForCharacter(state.value, state.value.activeCharacterId),
  );

  const legacyRemapSummary = ref<LegacyRemapSummary | null>(null);
  const legacyRemapNeeded = computed(() => needsLegacyCatalogRemap(state.value));

  function syncCatalogKeys(catalog: CurrentCatalog) {
    const next = alignKnownCatalogKeys(state.value, catalog);
    if (next === state.value) return;
    state.value = next;
    persist();
  }

  function applyLegacyRemap(catalog: CurrentCatalog, now = new Date().toISOString()) {
    const result = remapLegacyCatalog(state.value, catalog, { now });
    legacyRemapSummary.value = result.summary;
    if (result.state !== state.value) {
      state.value = result.state;
      persist();
    }
    return result.summary;
  }

  function removeEntries(ids: readonly string[]) {
    const next = removeEntriesById(state.value, ids);
    if (next === state.value) return;
    state.value = next;
    persist();
  }

  function addLoadout(shipId: number, name?: string, shipKey?: string) {
    state.value = createLoadout(state.value, { shipId, name, shipKey });
    persist();
    return state.value.loadouts[state.value.loadouts.length - 1] ?? null;
  }

  function addMigratedLoadout(input: {
    characterId: string;
    shipId: number;
    shipKey?: string;
    name: string;
    slots: LoadoutSlotFill[];
    boffSeatCareers?: CollectionLoadout["boffSeatCareers"];
    boardPrefs?: LoadoutBoardPrefs;
  }) {
    const before = state.value.loadouts.length;
    state.value = saveMigratedLoadout(state.value, input);
    if (state.value.loadouts.length === before) return null;
    persist();
    return state.value.loadouts[state.value.loadouts.length - 1] ?? null;
  }

  function updateLoadoutName(loadoutId: string, name: string) {
    state.value = renameLoadout(state.value, loadoutId, name);
    persist();
  }

  function removeLoadout(loadoutId: string) {
    state.value = deleteLoadout(state.value, loadoutId);
    persist();
  }

  function equipSlot(
    input: {
      loadoutId: string;
      slotId: string;
      itemId: number;
      catalogKind?: "item" | "starshipTrait";
    },
    context: LoadoutEquipContext,
  ) {
    const result = equipLoadoutSlot(state.value, input, context);
    if (!result.ok) return result;
    state.value = applyLoadout(state.value, result.loadout);
    persist();
    return result;
  }

  function unequipSlot(loadoutId: string, slotId: string) {
    state.value = unequipLoadoutSlot(state.value, { loadoutId, slotId });
    persist();
  }

  function updateSlotMods(
    loadoutId: string,
    slotId: string,
    mods: { quality?: string; mark?: string; modifiers?: string[] },
  ) {
    state.value = updateLoadoutSlotMods(state.value, {
      loadoutId,
      slotId,
      ...mods,
    });
    persist();
  }

  function updateBoardPrefs(loadoutId: string, patch: LoadoutBoardPrefs) {
    state.value = updateLoadoutBoardPrefs(state.value, loadoutId, patch);
    persist();
  }

  function saveCombatParse(loadoutId: string, parse: CombatParseSummary) {
    state.value = attachCombatParse(state.value, loadoutId, parse);
    persist();
  }

  function removeCombatParse(loadoutId: string) {
    state.value = clearCombatParse(state.value, loadoutId);
    persist();
  }

  function equipCaptainTrait(
    input: {
      loadoutId: string;
      slotId: string;
      itemId: number;
      catalogKind: CaptainTraitFill["catalogKind"];
    },
    context: CaptainTraitEquipContext,
  ) {
    const result = equipCaptainTraitSlot(state.value, input, context);
    if (!result.ok) return result;
    state.value = applyCaptainTraitLoadout(state.value, result.loadout);
    persist();
    return result;
  }

  function unequipCaptainTrait(loadoutId: string, slotId: string) {
    state.value = unequipCaptainTraitSlot(state.value, { loadoutId, slotId });
    persist();
  }

  function equipBoffPower(
    input: {
      loadoutId: string;
      slotId: string;
      itemId: number;
      abilityRank?: number;
    },
    context: BoffPowerEquipContext,
  ) {
    const result = equipBoffPowerSlot(state.value, input, context);
    if (!result.ok) return result;
    state.value = applyLoadout(state.value, result.loadout);
    persist();
    return result;
  }

  function setBoffSeatCareer(
    input: {
      loadoutId: string;
      stationIndex: number;
      career: BoffPlayableCareer | null;
    },
    context: BoffPowerEquipContext,
  ) {
    state.value = setBoffSeatCareerState(state.value, input, context);
    persist();
  }

  function copySharedLoadout(input: {
    payload: SharePayload;
    items: ReadonlyArray<ShareCatalogItem>;
    ships: ReadonlyArray<ShareShipRef>;
  }) {
    const result = copyShareToCaptain(state.value, input);
    if (result.ok) {
      state.value = result.state;
      persist();
    }
    return result;
  }

  return {
    state,
    characters,
    accounts,
    accountGroups,
    activeCharacter,
    activeCharacterId,
    activeAccount,
    activeAccountId,
    loadouts,
    load,
    exportCollectionBackup,
    replaceCollection,
    addAccount,
    editAccount,
    removeAccount,
    selectAccount,
    addCharacter,
    updateCharacterName,
    updateCharacterIdentity,
    removeCharacter,
    selectCharacter,
    collect,
    uncollect,
    collectMany,
    uncollectMany,
    setBind,
    bindForActive,
    statusFor,
    isOwnedByActive,
    ownedCatalogIds,
    alignCatalog,
    legacyRemapNeeded,
    legacyRemapSummary,
    syncCatalogKeys,
    applyLegacyRemap,
    removeEntries,
    addLoadout,
    addMigratedLoadout,
    updateLoadoutName,
    removeLoadout,
    equipSlot,
    unequipSlot,
    updateSlotMods,
    updateBoardPrefs,
    saveCombatParse,
    removeCombatParse,
    equipCaptainTrait,
    unequipCaptainTrait,
    equipBoffPower,
    setBoffSeatCareer,
    copySharedLoadout,
  };
});

function isQuotaExceeded(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = "name" in err ? String(err.name) : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") {
    return true;
  }
  return "code" in err && err.code === 22;
}
