import { hydrateCollectionState } from "@/logic/collection/state";
import {
  COLLECTION_KIND_LABEL,
  COLLECTION_KIND_ORDER,
} from "@/logic/collection/kindTabs";
import type {
  BindScope,
  CatalogKind,
  CollectionAccount,
  CollectionCharacter,
  CollectionEntry,
  CollectionState,
} from "@/logic/collection/types";
import {
  grantSourceLabel,
  hullGrantsVisibleToCaptain,
  type HullGrantCatalog,
} from "@/logic/collection/hullGrantOwnership";

export type SharedCollectionSnapshot = {
  publicCode: string;
  formatVersion: number;
  updatedAt: string;
  state: CollectionState;
};

const IDENTITY_KEYS = [
  "userId",
  "siteUserId",
  "siteUser",
  "provider",
  "providerId",
  "providerUserId",
  "displayName",
  "email",
] as const;

export function parseSharedCollection(raw: unknown): SharedCollectionSnapshot | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.publicCode !== "string" || raw.publicCode.length === 0) return null;
  if (typeof raw.formatVersion !== "number") return null;
  if (containsIdentity(raw)) return null;
  const state = hydrateCollectionState(raw.payload);
  return {
    publicCode: raw.publicCode,
    formatVersion: raw.formatVersion,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : "",
    state,
  };
}

export function captainsForAccount(
  state: CollectionState,
  accountId: string | null,
): CollectionCharacter[] {
  if (!accountId) return state.characters;
  return state.characters.filter((character) => character.accountId === accountId);
}

export function defaultSharedAccountId(state: CollectionState): string | null {
  if (state.activeAccountId && state.accounts.some((row) => row.id === state.activeAccountId)) {
    return state.activeAccountId;
  }
  return state.accounts[0]?.id ?? null;
}

export function defaultSharedCharacterId(
  state: CollectionState,
  accountId: string | null,
): string | null {
  const captains = captainsForAccount(state, accountId);
  if (
    state.activeCharacterId &&
    captains.some((character) => character.id === state.activeCharacterId)
  ) {
    return state.activeCharacterId;
  }
  return captains[0]?.id ?? null;
}

export type SharedOwnedRow = {
  entry: CollectionEntry;
  ownerName: string;
  bind: BindScope;
  grantLabel: string;
};

export function ownedRowsForCaptain(
  state: CollectionState,
  characterId: string | null,
  catalog?: HullGrantCatalog,
): Record<CatalogKind, SharedOwnedRow[]> {
  const grouped = emptyKindMap();
  if (!characterId) return grouped;
  const captain = state.characters.find((row) => row.id === characterId);
  if (!captain) return grouped;
  const names = new Map(state.characters.map((row) => [row.id, row.name]));
  for (const entry of state.entries) {
    const owner = state.characters.find((row) => row.id === entry.characterId);
    if (!owner) continue;
    const bind = entry.bind ?? "unknown";
    const sameCaptain = owner.id === captain.id;
    const sameAccount = owner.accountId === captain.accountId;
    const accountVisible = bind === "account" && sameAccount;
    if (!sameCaptain && !accountVisible) continue;
    grouped[entry.kind].push({
      entry,
      ownerName: names.get(entry.characterId) ?? "Captain",
      bind,
      grantLabel: "",
    });
  }
  if (catalog) {
    const seen = new Set(
      COLLECTION_KIND_ORDER.flatMap((kind) =>
        grouped[kind].map((row) => `${row.entry.kind}:${row.entry.catalogId}`),
      ),
    );
    for (const grant of hullGrantsVisibleToCaptain(state, catalog, characterId)) {
      const key = `${grant.kind}:${grant.catalogId}`;
      const label = grantSourceLabel(grant.sourceShipNames);
      if (seen.has(key)) {
        for (const row of grouped[grant.kind]) {
          if (row.entry.catalogId === grant.catalogId) row.grantLabel = label;
        }
        continue;
      }
      seen.add(key);
      grouped[grant.kind].push({
        entry: {
          id: `grant:${grant.kind}:${grant.catalogId}:${grant.characterId}`,
          characterId: grant.characterId,
          kind: grant.kind,
          catalogId: grant.catalogId,
          collectedAt: "",
          bind: grant.bind,
        },
        ownerName: names.get(grant.characterId) ?? "Captain",
        bind: grant.bind,
        grantLabel: label,
      });
    }
  }
  return grouped;
}

export function kindLabel(kind: CatalogKind): string {
  return COLLECTION_KIND_LABEL[kind];
}

export function kindOrder(): readonly CatalogKind[] {
  return COLLECTION_KIND_ORDER;
}

export function accountLabel(account: CollectionAccount): string {
  return account.name;
}

export function bindLabel(bind: BindScope): string {
  if (bind === "account") return "Account";
  if (bind === "character") return "Character";
  return "Unknown bind";
}

function emptyKindMap(): Record<CatalogKind, SharedOwnedRow[]> {
  return { ship: [], trait: [], starshipTrait: [], item: [] };
}

function containsIdentity(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(containsIdentity);
  if (!isRecord(value)) return false;
  for (const key of IDENTITY_KEYS) {
    if (key in value) return true;
  }
  return Object.values(value).some(containsIdentity);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
