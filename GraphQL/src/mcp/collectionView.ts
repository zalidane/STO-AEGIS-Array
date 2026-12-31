export type CatalogKind = "ship" | "trait" | "starshipTrait" | "item";

export type CollectionCaptain = {
  id: string;
  name: string;
  accountId: string;
  career?: string;
  faction?: string;
};

export type CollectionAccount = {
  id: string;
  name: string;
  platform?: string;
};

export type CollectionEntry = {
  characterId: string;
  kind: CatalogKind;
  catalogId: number;
  bind?: string;
  catalogKey?: {
    name: string;
    type?: string;
    environment?: string;
    unmapped?: true;
  };
};

export type ParsedCollection = {
  activeCharacterId: string | null;
  accounts: CollectionAccount[];
  characters: CollectionCaptain[];
  entries: CollectionEntry[];
};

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

export function parseCollectionPayload(payload: unknown): ParsedCollection | null {
  if (!isRecord(payload)) return null;
  if (!Array.isArray(payload.characters) || !Array.isArray(payload.entries)) return null;
  const accounts = Array.isArray(payload.accounts)
    ? payload.accounts.filter(isRecord).flatMap((row) => {
        if (typeof row.id !== "string" || typeof row.name !== "string") return [];
        return [
          {
            id: row.id,
            name: row.name,
            ...(typeof row.platform === "string" ? { platform: row.platform } : {}),
          },
        ];
      })
    : [];
  const characters = payload.characters.filter(isRecord).flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.name !== "string") return [];
    return [
      {
        id: row.id,
        name: row.name,
        accountId: typeof row.accountId === "string" ? row.accountId : (accounts[0]?.id ?? ""),
        ...(typeof row.career === "string" ? { career: row.career } : {}),
        ...(typeof row.faction === "string" ? { faction: row.faction } : {}),
      },
    ];
  });
  const entries: CollectionEntry[] = [];
  for (const row of payload.entries.filter(isRecord)) {
    if (typeof row.characterId !== "string") continue;
    if (row.kind !== "ship" && row.kind !== "trait" && row.kind !== "starshipTrait" && row.kind !== "item") {
      continue;
    }
    if (typeof row.catalogId !== "number") continue;
    const catalogKey = parseCatalogKey(row.catalogKey);
    entries.push({
      characterId: row.characterId,
      kind: row.kind,
      catalogId: row.catalogId,
      ...(typeof row.bind === "string" ? { bind: row.bind } : {}),
      ...(catalogKey ? { catalogKey } : {}),
    });
  }
  return {
    activeCharacterId: typeof payload.activeCharacterId === "string" ? payload.activeCharacterId : null,
    accounts,
    characters,
    entries,
  };
}

export function findCaptain(
  collection: ParsedCollection,
  captainName: string | undefined,
): CollectionCaptain | null {
  if (captainName?.trim()) {
    const needle = captainName.trim().toLowerCase();
    return collection.characters.find((row) => row.name.toLowerCase() === needle) ?? null;
  }
  if (collection.activeCharacterId) {
    const active = collection.characters.find((row) => row.id === collection.activeCharacterId);
    if (active) return active;
  }
  return collection.characters[0] ?? null;
}

export function entriesVisibleToCaptain(
  collection: ParsedCollection,
  captain: CollectionCaptain,
): CollectionEntry[] {
  return collection.entries.filter((entry) => {
    const owner = collection.characters.find((row) => row.id === entry.characterId);
    if (!owner) return false;
    if (owner.id === captain.id) return true;
    return entry.bind === "account" && owner.accountId === captain.accountId;
  });
}

export function itemTabForType(type: string | null | undefined): SharedTabId {
  const normalized = (type ?? "").trim().toLowerCase();
  if (!normalized) return "other-items";
  if (normalized.includes("console")) return "consoles";
  if (normalized === "experimental weapon" || normalized.includes("weapon")) return "weapons";
  if (normalized === "hangar bay" || normalized.includes("hangar")) return "hangar-pets";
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

export function tabForKind(kind: CatalogKind, itemType?: string | null): SharedTabId {
  if (kind === "ship") return "starships";
  if (kind === "starshipTrait") return "starship-traits";
  if (kind === "trait") return "traits";
  return itemTabForType(itemType);
}

function parseCatalogKey(value: unknown): CollectionEntry["catalogKey"] | undefined {
  if (!isRecord(value) || typeof value.name !== "string") return undefined;
  return {
    name: value.name,
    ...(typeof value.type === "string" ? { type: value.type } : {}),
    ...(typeof value.environment === "string" ? { environment: value.environment } : {}),
    ...(value.unmapped === true ? { unmapped: true as const } : {}),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
