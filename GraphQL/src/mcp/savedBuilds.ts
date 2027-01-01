import type { McpCatalog } from "./types.js";

export type SavedBuildSummary = {
  id: string;
  name: string;
  ship: string | null;
  captain: string | null;
  updatedAt: string | null;
};

export type SavedBuildSlot = {
  slot: string;
  name: string | null;
  mark: string | null;
  rarity: string | null;
  modifiers: string[];
  catalogKind: string;
  abilityRank: number | null;
  type: string | null;
};

export type SavedBuildDetail = SavedBuildSummary & {
  shipId: number | null;
  slots: SavedBuildSlot[];
  boffs: Array<{
    station: number;
    career: string | null;
    abilities: Array<{ slot: string; rank: string; name: string | null; abilityRank: number | null }>;
  }>;
  traits: SavedBuildSlot[];
  starshipTraits: SavedBuildSlot[];
  dutyOfficers: [];
  notes: string | null;
  captainSpecializations: {
    primary: string | null;
    secondary: string | null;
  };
  missing: string[];
};

type LoadoutRecord = {
  id: string;
  name: string;
  characterId: string;
  shipId: number | null;
  shipKey: string | null;
  updatedAt: string | null;
  slots: unknown[];
  boffSeatCareers: Record<string, string>;
};

export function listSavedBuilds(
  payload: unknown,
  captainName?: string,
): SavedBuildSummary[] {
  const parsed = parsePayload(payload);
  if (!parsed) return [];
  const captains = captainName
    ? parsed.characters.filter((row) => row.name.toLowerCase() === captainName.trim().toLowerCase())
    : parsed.characters;
  const captainIds = new Set(captains.map((row) => row.id));
  return parsed.loadouts
    .filter((loadout) => captainIds.size === 0 || captainIds.has(loadout.characterId))
    .map((loadout) => summarize(loadout, parsed.characters))
    .sort((left, right) => (right.updatedAt ?? "").localeCompare(left.updatedAt ?? ""));
}

export function findSavedBuild(
  payload: unknown,
  query: { id?: string | undefined; name?: string | undefined; captain?: string | undefined },
): LoadoutRecord | null {
  const parsed = parsePayload(payload);
  if (!parsed) return null;
  const listed = listSavedBuilds(payload, query.captain);
  const ids = new Set(listed.map((row) => row.id));
  const matches = parsed.loadouts.filter((loadout) => ids.has(loadout.id));
  if (query.id?.trim()) {
    return matches.find((loadout) => loadout.id === query.id?.trim()) ?? null;
  }
  const name = query.name?.trim().toLowerCase();
  if (!name) return null;
  const named = matches.filter((loadout) => loadout.name.toLowerCase() === name);
  return named.length === 1 ? named[0] ?? null : named[0] ?? null;
}

export async function describeSavedBuild(
  catalog: McpCatalog,
  payload: unknown,
  loadout: LoadoutRecord,
): Promise<SavedBuildDetail> {
  const parsed = parsePayload(payload);
  const captain = parsed?.characters.find((row) => row.id === loadout.characterId) ?? null;
  const slots: SavedBuildSlot[] = [];
  for (const raw of loadout.slots) {
    const slot = await resolveSlot(catalog, raw);
    if (slot) slots.push(slot);
  }
  const shipName =
    loadout.shipKey ??
    (loadout.shipId != null ? (await catalog.resolveShip({ id: loadout.shipId }))?.name ?? null : null);
  return {
    ...summarize(loadout, parsed?.characters ?? []),
    ship: shipName,
    shipId: loadout.shipId,
    slots,
    boffs: groupBoffs(slots, loadout.boffSeatCareers),
    traits: slots.filter((slot) => slot.catalogKind === "trait"),
    starshipTraits: slots.filter((slot) => slot.catalogKind === "starshipTrait"),
    dutyOfficers: [],
    notes: null,
    captainSpecializations: {
      primary: captain?.primarySpecialization ?? null,
      secondary: captain?.secondarySpecialization ?? null,
    },
    missing: [
      "Duty officers are not stored on saved builds.",
      "Build notes are not stored on saved builds.",
    ],
  };
}

export function hullFillsFromBuild(detail: SavedBuildDetail): Array<{
  slot: string;
  name: string;
  type?: string;
  kind?: "item" | "starshipTrait";
}> {
  return detail.slots.flatMap((slot) => {
    if (!slot.name) return [];
    if (slot.catalogKind === "traySkill" || slot.catalogKind === "trait") return [];
    return [
      {
        slot: slot.slot,
        name: slot.name,
        ...(slot.type ? { type: slot.type } : {}),
        kind: slot.catalogKind === "starshipTrait" ? ("starshipTrait" as const) : ("item" as const),
      },
    ];
  });
}

function summarize(
  loadout: LoadoutRecord,
  characters: Array<{ id: string; name: string }>,
): SavedBuildSummary {
  return {
    id: loadout.id,
    name: loadout.name,
    ship: loadout.shipKey,
    captain: characters.find((row) => row.id === loadout.characterId)?.name ?? null,
    updatedAt: loadout.updatedAt,
  };
}

async function resolveSlot(catalog: McpCatalog, raw: unknown): Promise<SavedBuildSlot | null> {
  if (!isRecord(raw) || typeof raw.slotId !== "string") return null;
  const catalogKind = typeof raw.catalogKind === "string" ? raw.catalogKind : "item";
  const key = isRecord(raw.catalogKey) ? raw.catalogKey : null;
  const keyName = typeof key?.name === "string" ? key.name : null;
  const keyType = typeof key?.type === "string" ? key.type : null;
  const itemId = typeof raw.itemId === "number" ? raw.itemId : null;
  let name = keyName;
  let type = keyType;
  let rarity = typeof raw.quality === "string" ? raw.quality : null;
  if (catalogKind === "item") {
    const item =
      (keyName ? await catalog.getItem({ name: keyName, ...(keyType ? { type: keyType } : {}) }) : null) ??
      (itemId != null ? await catalog.getItem({ id: itemId }) : null);
    if (item) {
      name = item.name;
      type = item.type;
      rarity = rarity ?? item.rarity;
    }
  } else if (catalogKind === "starshipTrait") {
    const trait =
      (keyName ? await catalog.resolveStarshipTrait({ name: keyName }) : null) ??
      (itemId != null ? await catalog.resolveStarshipTrait({ id: itemId }) : null);
    if (trait) name = trait.name;
  } else if (catalogKind === "trait") {
    const trait =
      (keyName ? await catalog.resolveTrait({ name: keyName, ...(keyType ? { type: keyType } : {}) }) : null) ??
      (itemId != null ? await catalog.resolveTrait({ id: itemId }) : null);
    if (trait) {
      name = trait.name;
      type = trait.type ?? null;
    }
  } else if (catalogKind === "traySkill") {
    const skill =
      (keyName ? await catalog.resolveTraySkill({ name: keyName }) : null) ??
      (itemId != null ? await catalog.resolveTraySkill({ id: itemId }) : null);
    if (skill) name = skill.name;
  }
  return {
    slot: raw.slotId,
    name,
    mark: typeof raw.mark === "string" ? raw.mark : null,
    rarity,
    modifiers: Array.isArray(raw.modifiers)
      ? raw.modifiers.filter((entry): entry is string => typeof entry === "string")
      : [],
    catalogKind,
    abilityRank: typeof raw.abilityRank === "number" ? raw.abilityRank : null,
    type,
  };
}

function groupBoffs(
  slots: SavedBuildSlot[],
  careers: Record<string, string>,
): SavedBuildDetail["boffs"] {
  const stations = new Map<number, SavedBuildDetail["boffs"][number]>();
  for (const slot of slots) {
    const match = /^boff-(\d+)-(ensign|lieutenant|ltcmdr|commander)$/.exec(slot.slot);
    if (!match) continue;
    const station = Number(match[1]);
    const current = stations.get(station) ?? {
      station,
      career: careers[String(station)] ?? null,
      abilities: [],
    };
    current.abilities.push({
      slot: slot.slot,
      rank: match[2] ?? "",
      name: slot.name,
      abilityRank: slot.abilityRank,
    });
    stations.set(station, current);
  }
  return [...stations.values()].sort((left, right) => left.station - right.station);
}

function parsePayload(payload: unknown): {
  characters: Array<{
    id: string;
    name: string;
    primarySpecialization?: string;
    secondarySpecialization?: string;
  }>;
  loadouts: LoadoutRecord[];
} | null {
  if (!isRecord(payload) || !Array.isArray(payload.characters) || !Array.isArray(payload.loadouts)) {
    return null;
  }
  const characters = payload.characters.flatMap((row) => {
    if (!isRecord(row) || typeof row.id !== "string" || typeof row.name !== "string") return [];
    return [
      {
        id: row.id,
        name: row.name,
        ...(typeof row.primarySpecialization === "string" && row.primarySpecialization
          ? { primarySpecialization: row.primarySpecialization }
          : {}),
        ...(typeof row.secondarySpecialization === "string" && row.secondarySpecialization
          ? { secondarySpecialization: row.secondarySpecialization }
          : {}),
      },
    ];
  });
  const loadouts = payload.loadouts.flatMap((row) => {
    if (!isRecord(row) || typeof row.id !== "string" || typeof row.name !== "string") return [];
    if (typeof row.characterId !== "string") return [];
    return [
      {
        id: row.id,
        name: row.name,
        characterId: row.characterId,
        shipId: typeof row.shipId === "number" ? row.shipId : null,
        shipKey: typeof row.shipKey === "string" ? row.shipKey : null,
        updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
        slots: Array.isArray(row.slots) ? row.slots : [],
        boffSeatCareers: isRecord(row.boffSeatCareers)
          ? Object.fromEntries(
              Object.entries(row.boffSeatCareers).filter(
                (entry): entry is [string, string] => typeof entry[1] === "string",
              ),
            )
          : {},
      },
    ];
  });
  return { characters, loadouts };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
