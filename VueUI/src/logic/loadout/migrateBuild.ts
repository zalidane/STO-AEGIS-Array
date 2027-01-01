import {
  applyBoardPrefsToHullSlots,
  type LoadoutBoardPrefs,
} from "@/logic/loadout/boardPrefs";
import {
  buildBoffStations,
  isPlayableCareer,
  parseBoffStationSlotId,
  powerFitsBoffSlot,
  type BoffPlayableCareer,
  type BoffPowerSource,
  type BoffSeatCareerMap,
  type BoffStation,
} from "@/logic/loadout/boffPowers";
import {
  buildCaptainTraitSlots,
  type CaptainTraitSlot,
} from "@/logic/loadout/captainTraits";
import { itemWhoFitsShip, type HangarShip } from "@/logic/loadout/hangarWho";
import {
  buildHullSlots,
  type HullSlot,
  type HullSlotSource,
} from "@/logic/loadout/hullSlots";
import {
  copiesAllowed,
  fillCatalogKind,
  itemFitsHullSlot,
  loadoutOwnershipKey,
} from "@/logic/loadout/setBonus";
import { itemSlotClassesFromType } from "@/logic/loadout/slotClass";
import type {
  CollectionLoadout,
  LoadoutItem,
  LoadoutSlotFill,
} from "@/logic/loadout/types";
import { boffRankIndex } from "@/utils/parsers/boffSeat";

export type MigrateShip = HullSlotSource &
  HangarShip & {
    id: number;
    name: string;
    faction?: string | null;
    uniconsoleId?: number | null;
    experimentalWeaponId?: number | null;
  };

export type MigratePreviewRow = {
  section: string;
  name: string;
  detail: string;
};

export type MigrateBuildPreview = {
  moved: MigratePreviewRow[];
  flagged: MigratePreviewRow[];
  didntFit: MigratePreviewRow[];
};

export type MigrateBuildResult = {
  name: string;
  shipId: number;
  shipKey: string;
  slots: LoadoutSlotFill[];
  boffSeatCareers?: BoffSeatCareerMap;
  boardPrefs?: LoadoutBoardPrefs;
  preview: MigrateBuildPreview;
};

export type MigrateBuildInput = {
  source: CollectionLoadout;
  sourceShip: MigrateShip;
  targetShip: MigrateShip;
  items: ReadonlyArray<LoadoutItem>;
  traySkills: ReadonlyArray<BoffPowerSource>;
  captain?: { faction?: string | null; race?: string | null };
  /** Collected copies, excluding hull grants. Used to flag source-ship uniques. */
  ownedOtherwiseKeys?: ReadonlySet<string>;
  sourceGrantKeys?: ReadonlySet<string>;
  name?: string;
};

const CAPTAIN_TRAIT_PREFIXES = [
  "personalSpace-",
  "captainStarship-",
  "spaceReputation-",
  "activeSpaceReputation-",
] as const;

export function defaultMigratedBuildName(
  sourceName: string,
  targetShipName: string,
): string {
  return `${sourceName.trim() || "Build"} → ${targetShipName.trim() || "Ship"}`;
}

export function migrateBuild(input: MigrateBuildInput): MigrateBuildResult {
  const itemsByKey = indexItems(input.items);
  const preview: MigrateBuildPreview = { moved: [], flagged: [], didntFit: [] };
  const targetSlots = targetHullSlots(input.targetShip);
  const sourceSlots = sourceHullSlots(input.sourceShip, input.source.boardPrefs);
  const nextFills: LoadoutSlotFill[] = [];

  mapWeapons({
    source: input.source,
    sourceSlots,
    targetSlots,
    itemsByKey,
    targetShip: input.targetShip,
    nextFills,
    preview,
  });
  mapSingleSlots({
    source: input.source,
    targetSlots,
    itemsByKey,
    targetShip: input.targetShip,
    nextFills,
    preview,
  });
  mapOrderedSlots({
    source: input.source,
    sourceSlots,
    targetSlots,
    kinds: ["device"],
    section: "Devices",
    itemsByKey,
    targetShip: input.targetShip,
    nextFills,
    preview,
  });
  mapOrderedSlots({
    source: input.source,
    sourceSlots,
    targetSlots,
    kinds: ["hangar"],
    section: "Hangars",
    itemsByKey,
    targetShip: input.targetShip,
    nextFills,
    preview,
  });
  mapConsoles({
    source: input.source,
    sourceSlots,
    targetSlots,
    itemsByKey,
    targetShip: input.targetShip,
    nextFills,
    preview,
  });
  mapShipTraits({
    source: input.source,
    sourceSlots,
    targetSlots,
    itemsByKey,
    nextFills,
    preview,
  });
  mapCaptainTraits({
    source: input.source,
    captain: input.captain,
    targetSlots,
    itemsByKey,
    nextFills,
    preview,
  });
  const boffSeatCareers = mapBoffAbilities({
    source: input.source,
    sourceShip: input.sourceShip,
    targetShip: input.targetShip,
    traySkills: input.traySkills,
    nextFills,
    preview,
  });
  flagSourceGrants({
    source: input.source,
    itemsByKey,
    ownedOtherwiseKeys: input.ownedOtherwiseKeys,
    sourceGrantKeys: input.sourceGrantKeys,
    preview,
  });

  return {
    name:
      input.name?.trim() ||
      defaultMigratedBuildName(input.source.name, input.targetShip.name),
    shipId: input.targetShip.id,
    shipKey: input.targetShip.name,
    slots: nextFills,
    ...(boffSeatCareers ? { boffSeatCareers } : {}),
    preview,
  };
}

function targetHullSlots(ship: MigrateShip): HullSlot[] {
  return applyBoardPrefsToHullSlots(buildHullSlots(ship), undefined, ship).filter(
    (slot) => slot.locked !== true,
  );
}

function sourceHullSlots(
  ship: MigrateShip,
  prefs: LoadoutBoardPrefs | undefined,
): HullSlot[] {
  return applyBoardPrefsToHullSlots(buildHullSlots(ship), prefs, ship);
}

function mapWeapons(input: {
  source: CollectionLoadout;
  sourceSlots: HullSlot[];
  targetSlots: HullSlot[];
  itemsByKey: Map<string, LoadoutItem>;
  targetShip: MigrateShip;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const fore = fillsForKinds(input.source, input.sourceSlots, ["foreWeapon"]);
  const aft = fillsForKinds(input.source, input.sourceSlots, ["aftWeapon"]);
  const leftover: LoadoutSlotFill[] = [];
  leftover.push(
    ...placeInOrder(fore, slotsOfKind(input.targetSlots, "foreWeapon"), {
      ...input,
      section: "Weapons",
    }),
  );
  leftover.push(
    ...placeInOrder(aft, slotsOfKind(input.targetSlots, "aftWeapon"), {
      ...input,
      section: "Weapons",
    }),
  );
  const stillLeft: LoadoutSlotFill[] = [];
  for (const fill of leftover) {
    const item = itemForFill(fill, input.itemsByKey);
    const openFore = firstOpenSlot(
      slotsOfKind(input.targetSlots, "foreWeapon"),
      input.nextFills,
    );
    const openAft = firstOpenSlot(
      slotsOfKind(input.targetSlots, "aftWeapon"),
      input.nextFills,
    );
    if (item && openFore && canSeat(item, openFore, input.targetShip, input.nextFills)) {
      seatFill(fill, openFore, input.nextFills, input.preview, "Weapons", item);
      continue;
    }
    if (item && openAft && canSeat(item, openAft, input.targetShip, input.nextFills)) {
      seatFill(fill, openAft, input.nextFills, input.preview, "Weapons", item);
      continue;
    }
    stillLeft.push(fill);
  }
  for (const fill of stillLeft) {
    markDidntFit(fill, input.itemsByKey, input.preview, "Weapons");
  }
}

function mapSingleSlots(input: {
  source: CollectionLoadout;
  targetSlots: HullSlot[];
  itemsByKey: Map<string, LoadoutItem>;
  targetShip: MigrateShip;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const singles: Array<{ slotId: string; section: string }> = [
    { slotId: "deflector", section: "Deflector" },
    { slotId: "secondaryDeflector", section: "Secondary deflector" },
    { slotId: "impulse", section: "Impulse" },
    { slotId: "core", section: "Core" },
    { slotId: "shields", section: "Shields" },
    { slotId: "experimental", section: "Experimental weapon" },
  ];
  for (const row of singles) {
    const fill = input.source.slots.find((slot) => slot.slotId === row.slotId);
    if (!fill) continue;
    const item = itemForFill(fill, input.itemsByKey);
    const target = input.targetSlots.find((slot) => slot.id === row.slotId);
    if (
      item &&
      target &&
      canSeat(item, target, input.targetShip, input.nextFills) &&
      coreFitsTarget(item, target, input.targetShip)
    ) {
      seatFill(fill, target, input.nextFills, input.preview, row.section, item);
      continue;
    }
    markDidntFit(fill, input.itemsByKey, input.preview, row.section);
  }
}

function mapOrderedSlots(input: {
  source: CollectionLoadout;
  sourceSlots: HullSlot[];
  targetSlots: HullSlot[];
  kinds: HullSlot["kind"][];
  section: string;
  itemsByKey: Map<string, LoadoutItem>;
  targetShip: MigrateShip;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const fills = fillsForKinds(input.source, input.sourceSlots, input.kinds);
  const leftover = placeInOrder(
    fills,
    input.targetSlots.filter((slot) => input.kinds.includes(slot.kind)),
    input,
  );
  for (const fill of leftover) {
    markDidntFit(fill, input.itemsByKey, input.preview, input.section);
  }
}

function mapConsoles(input: {
  source: CollectionLoadout;
  sourceSlots: HullSlot[];
  targetSlots: HullSlot[];
  itemsByKey: Map<string, LoadoutItem>;
  targetShip: MigrateShip;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const fills = fillsForKinds(input.source, input.sourceSlots, [
    "tacticalConsole",
    "engineeringConsole",
    "scienceConsole",
    "universalConsole",
  ]);
  const typed: LoadoutSlotFill[] = [];
  const universal: LoadoutSlotFill[] = [];
  for (const fill of fills) {
    const item = itemForFill(fill, input.itemsByKey);
    if (item && isUniversalConsole(item)) universal.push(fill);
    else typed.push(fill);
  }
  const leftoverTyped = placeConsoles(typed, input, false);
  const leftoverUniversal = placeConsoles(universal, input, true);
  for (const fill of [...leftoverTyped, ...leftoverUniversal]) {
    markDidntFit(fill, input.itemsByKey, input.preview, "Consoles");
  }
}

function placeConsoles(
  fills: LoadoutSlotFill[],
  input: {
    targetSlots: HullSlot[];
    itemsByKey: Map<string, LoadoutItem>;
    targetShip: MigrateShip;
    nextFills: LoadoutSlotFill[];
    preview: MigrateBuildPreview;
  },
  universalFirst: boolean,
): LoadoutSlotFill[] {
  const leftover: LoadoutSlotFill[] = [];
  for (const fill of fills) {
    const item = itemForFill(fill, input.itemsByKey);
    if (!item) {
      leftover.push(fill);
      continue;
    }
    const slot = nextConsoleSlot(
      item,
      input.targetSlots,
      input.nextFills,
      input.targetShip,
      universalFirst,
    );
    if (!slot) {
      leftover.push(fill);
      continue;
    }
    seatFill(fill, slot, input.nextFills, input.preview, "Consoles", item);
  }
  return leftover;
}

function nextConsoleSlot(
  item: LoadoutItem,
  targetSlots: HullSlot[],
  nextFills: LoadoutSlotFill[],
  targetShip: MigrateShip,
  universalFirst: boolean,
): HullSlot | null {
  const universals = slotsOfKind(targetSlots, "universalConsole");
  const typed = targetSlots.filter(
    (slot) =>
      slot.kind === "tacticalConsole" ||
      slot.kind === "engineeringConsole" ||
      slot.kind === "scienceConsole",
  );
  // Type-specific consoles fill matching career slots first. Universal
  // consoles fill leftover universal sockets first, then any career slot.
  const order = universalFirst ? [...universals, ...typed] : [...typed, ...universals];
  for (const slot of order) {
    if (!isOpen(slot, nextFills)) continue;
    if (canSeat(item, slot, targetShip, nextFills)) return slot;
  }
  return null;
}

function mapShipTraits(input: {
  source: CollectionLoadout;
  sourceSlots: HullSlot[];
  targetSlots: HullSlot[];
  itemsByKey: Map<string, LoadoutItem>;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const fills = fillsForKinds(input.source, input.sourceSlots, ["starshipTrait"]);
  const targets = slotsOfKind(input.targetSlots, "starshipTrait");
  const leftover = placeInOrder(fills, targets, {
    itemsByKey: input.itemsByKey,
    targetShip: { id: 0, name: "" },
    nextFills: input.nextFills,
    preview: input.preview,
    section: "Ship traits",
  });
  for (const fill of leftover) {
    markDidntFit(fill, input.itemsByKey, input.preview, "Ship traits");
  }
}

function mapCaptainTraits(input: {
  source: CollectionLoadout;
  captain?: { faction?: string | null; race?: string | null };
  targetSlots: HullSlot[];
  itemsByKey: Map<string, LoadoutItem>;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}) {
  const slots = buildCaptainTraitSlots({
    faction: input.captain?.faction,
    race: input.captain?.race,
    hullTraitSlots: slotsOfKind(input.targetSlots, "starshipTrait"),
  }).filter((slot) =>
    CAPTAIN_TRAIT_PREFIXES.some((prefix) => slot.id.startsWith(prefix)),
  );
  for (const fill of input.source.slots) {
    if (!CAPTAIN_TRAIT_PREFIXES.some((prefix) => fill.slotId.startsWith(prefix))) {
      continue;
    }
    const target = slots.find((slot) => slot.id === fill.slotId);
    const item = itemForFill(fill, input.itemsByKey);
    if (target && item) {
      input.nextFills.push({ ...fill });
      input.preview.moved.push({
        section: captainTraitSection(target),
        name: item.name,
        detail: `Copied to ${target.label}`,
      });
      continue;
    }
    markDidntFit(fill, input.itemsByKey, input.preview, "Captain traits");
  }
}

function mapBoffAbilities(input: {
  source: CollectionLoadout;
  sourceShip: MigrateShip;
  targetShip: MigrateShip;
  traySkills: ReadonlyArray<BoffPowerSource>;
  nextFills: LoadoutSlotFill[];
  preview: MigrateBuildPreview;
}): BoffSeatCareerMap | undefined {
  const sourceStations = buildBoffStations(
    input.sourceShip.boffs,
    input.source.boffSeatCareers,
  );
  const targetStations = buildBoffStations(input.targetShip.boffs, undefined);
  const careers: BoffSeatCareerMap = {};
  const used = new Set<number>();
  const powers = new Map(input.traySkills.map((power) => [power.id, power]));
  const sourceSeats = [...sourceStations].sort(
    (left, right) =>
      boffRankIndex(left.seat.rank) - boffRankIndex(right.seat.rank),
  );

  for (const source of sourceSeats) {
    const career = stationCareer(source, input.source, powers);
    const target = bestTargetStation(source, career, targetStations, used);
    const fills = input.source.slots.filter((fill) => {
      const parsed = parseBoffStationSlotId(fill.slotId);
      return parsed?.stationIndex === source.index;
    });
    if (!target) {
      for (const fill of fills) {
        markDidntFit(fill, itemMapFromPowers(powers), input.preview, "Bridge officers");
      }
      continue;
    }
    used.add(target.index);
    if (target.needsCareerChoice && career) {
      careers[String(target.index)] = career;
      target.careerChoice = career;
    }
    for (const fill of fills) {
      const parsed = parseBoffStationSlotId(fill.slotId);
      const power = powers.get(fill.itemId);
      const targetSlot = parsed
        ? target.slots.find((slot) => slot.rank === parsed.rank)
        : undefined;
      if (
        power &&
        targetSlot &&
        powerFitsBoffSlot(power, targetSlot, target, fill.abilityRank)
      ) {
        input.nextFills.push({ ...fill, slotId: targetSlot.id });
        input.preview.moved.push({
          section: "Bridge officers",
          name: power.name,
          detail: `${target.raw} · ${targetSlot.rankLabel}`,
        });
        continue;
      }
      const reason = !targetSlot
        ? "Target seat rank is too low"
        : "No compatible target seat";
      input.preview.flagged.push({
        section: "Bridge officers",
        name: power?.name ?? fill.catalogKey?.name ?? `Ability ${fill.itemId}`,
        detail: reason,
      });
    }
  }

  return Object.keys(careers).length > 0 ? careers : undefined;
}

function bestTargetStation(
  source: BoffStation,
  career: BoffPlayableCareer | null,
  targets: BoffStation[],
  used: Set<number>,
): BoffStation | null {
  const candidates = targets.filter((target) => {
    if (used.has(target.index)) return false;
    return stationAccepts(target, career, source.seat.specialization);
  });
  candidates.sort((left, right) => {
    const leftScore = stationScore(source, left);
    const rightScore = stationScore(source, right);
    return leftScore - rightScore;
  });
  return candidates[0] ?? null;
}

function stationAccepts(
  target: BoffStation,
  career: BoffPlayableCareer | null,
  sourceSpec: string | undefined,
): boolean {
  if (target.seat.career === "Universal") return true;
  if (career && target.careerChoice === career) return true;
  if (
    sourceSpec &&
    target.seat.specialization &&
    normalizeSpec(target.seat.specialization) === normalizeSpec(sourceSpec)
  ) {
    return true;
  }
  return false;
}

function stationScore(source: BoffStation, target: BoffStation): number {
  const rankDelta = Math.abs(
    boffRankIndex(source.seat.rank) - boffRankIndex(target.seat.rank),
  );
  const specPenalty =
    source.seat.specialization &&
    target.seat.specialization &&
    normalizeSpec(source.seat.specialization) ===
      normalizeSpec(target.seat.specialization)
      ? 0
      : 1;
  const universalPenalty = target.seat.career === "Universal" ? 1 : 0;
  return rankDelta * 10 + specPenalty * 3 + universalPenalty;
}

function stationCareer(
  station: BoffStation,
  source: CollectionLoadout,
  powers: Map<number, BoffPowerSource>,
): BoffPlayableCareer | null {
  if (station.careerChoice) return station.careerChoice;
  for (const fill of source.slots) {
    const parsed = parseBoffStationSlotId(fill.slotId);
    if (parsed?.stationIndex !== station.index) continue;
    const power = powers.get(fill.itemId);
    if (power && isPlayableCareer(power.type)) return power.type;
  }
  return null;
}

function flagSourceGrants(input: {
  source: CollectionLoadout;
  itemsByKey: Map<string, LoadoutItem>;
  ownedOtherwiseKeys?: ReadonlySet<string>;
  sourceGrantKeys?: ReadonlySet<string>;
  preview: MigrateBuildPreview;
}) {
  if (!input.sourceGrantKeys?.size) return;
  for (const fill of input.source.slots) {
    const key = loadoutOwnershipKey(fill.catalogKind, fill.itemId);
    if (!input.sourceGrantKeys.has(key)) continue;
    if (input.ownedOtherwiseKeys?.has(key)) continue;
    const item = itemForFill(fill, input.itemsByKey);
    input.preview.flagged.push({
      section: fillCatalogKind(fill) === "starshipTrait" ? "Ship traits" : "Consoles",
      name: item?.name ?? fill.catalogKey?.name ?? `Item ${fill.itemId}`,
      detail: "Granted by the source ship and not owned otherwise",
    });
  }
}

function placeInOrder(
  fills: LoadoutSlotFill[],
  targets: HullSlot[],
  input: {
    itemsByKey: Map<string, LoadoutItem>;
    targetShip: MigrateShip;
    nextFills: LoadoutSlotFill[];
    preview: MigrateBuildPreview;
    section?: string;
  },
): LoadoutSlotFill[] {
  const leftover: LoadoutSlotFill[] = [];
  for (const fill of fills) {
    const item = itemForFill(fill, input.itemsByKey);
    const slot = targets.find(
      (candidate) =>
        isOpen(candidate, input.nextFills) &&
        item &&
        canSeat(item, candidate, input.targetShip, input.nextFills),
    );
    if (!item || !slot) {
      leftover.push(fill);
      continue;
    }
    seatFill(
      fill,
      slot,
      input.nextFills,
      input.preview,
      input.section ?? "Equipment",
      item,
    );
  }
  return leftover;
}

function fillsForKinds(
  loadout: CollectionLoadout,
  slots: HullSlot[],
  kinds: HullSlot["kind"][],
): LoadoutSlotFill[] {
  const ids = slots
    .filter((slot) => kinds.includes(slot.kind))
    .sort((left, right) => left.index - right.index)
    .map((slot) => slot.id);
  const byId = new Map(loadout.slots.map((fill) => [fill.slotId, fill]));
  return ids.flatMap((id) => {
    const fill = byId.get(id);
    return fill ? [fill] : [];
  });
}

function slotsOfKind(slots: HullSlot[], kind: HullSlot["kind"]): HullSlot[] {
  return slots
    .filter((slot) => slot.kind === kind)
    .sort((left, right) => left.index - right.index);
}

function firstOpenSlot(
  slots: HullSlot[],
  fills: LoadoutSlotFill[],
): HullSlot | undefined {
  return slots.find((slot) => isOpen(slot, fills));
}

function isOpen(slot: HullSlot, fills: LoadoutSlotFill[]): boolean {
  return !fills.some((fill) => fill.slotId === slot.id);
}

function canSeat(
  item: LoadoutItem,
  slot: HullSlot,
  ship: MigrateShip,
  fills: LoadoutSlotFill[],
): boolean {
  if (!itemFitsHullSlot(item, slot.kind)) return false;
  if (!itemWhoFitsShip(item, ship)) return false;
  const allowed = copiesAllowed(item);
  if (!Number.isFinite(allowed)) return true;
  const seated = fills.filter(
    (fill) =>
      fill.itemId === item.id && fillCatalogKind(fill) === (item.catalogKind ?? "item"),
  ).length;
  return seated < allowed;
}

function coreFitsTarget(
  item: LoadoutItem,
  slot: HullSlot,
  ship: MigrateShip,
): boolean {
  if (slot.kind !== "core") return true;
  const classes = itemSlotClassesFromType(item.type);
  if (classes.includes("warpCore") && classes.includes("singularityCore")) {
    return true;
  }
  const faction = (ship.faction ?? "").toLowerCase();
  const romulanOnly =
    faction.includes("romulan") &&
    !faction.includes("federation") &&
    !faction.includes("klingon");
  if (romulanOnly) return classes.includes("singularityCore");
  return classes.includes("warpCore") || classes.length === 0;
}

function seatFill(
  fill: LoadoutSlotFill,
  slot: HullSlot,
  nextFills: LoadoutSlotFill[],
  preview: MigrateBuildPreview,
  section: string,
  item: LoadoutItem,
) {
  nextFills.push({ ...fill, slotId: slot.id });
  preview.moved.push({
    section,
    name: item.name,
    detail: slot.label,
  });
}

function markDidntFit(
  fill: LoadoutSlotFill,
  itemsByKey: Map<string, LoadoutItem>,
  preview: MigrateBuildPreview,
  section: string,
) {
  const item = itemForFill(fill, itemsByKey);
  preview.didntFit.push({
    section,
    name: item?.name ?? fill.catalogKey?.name ?? `Item ${fill.itemId}`,
    detail: "No legal slot on the target ship",
  });
}

function itemForFill(
  fill: LoadoutSlotFill,
  itemsByKey: Map<string, LoadoutItem>,
): LoadoutItem | undefined {
  return itemsByKey.get(loadoutOwnershipKey(fill.catalogKind, fill.itemId));
}

function indexItems(items: ReadonlyArray<LoadoutItem>): Map<string, LoadoutItem> {
  return new Map(
    items.map((item) => [loadoutOwnershipKey(item.catalogKind, item.id), item]),
  );
}

function itemMapFromPowers(
  powers: Map<number, BoffPowerSource>,
): Map<string, LoadoutItem> {
  return new Map(
    [...powers.values()].map((power) => [
      loadoutOwnershipKey("traySkill", power.id),
      {
        id: power.id,
        name: power.name,
        type: power.type,
        catalogKind: "traySkill",
      },
    ]),
  );
}

function isUniversalConsole(item: LoadoutItem): boolean {
  return itemSlotClassesFromType(item.type).includes("universalConsole");
}

function captainTraitSection(slot: CaptainTraitSlot): string {
  if (slot.group === "personalSpace") return "Personal space traits";
  if (slot.group === "starship") return "Starship traits";
  if (slot.group === "spaceReputation") return "Reputation traits";
  if (slot.group === "activeSpaceReputation") return "Active reputation traits";
  return "Captain traits";
}

function normalizeSpec(value: string): string {
  const text = value.trim().toLowerCase();
  if (text === "intel") return "intelligence";
  if (text === "temporal") return "temporal operative";
  return text;
}

export function migrateHullSlots(ship: MigrateShip): HullSlot[] {
  return targetHullSlots(ship);
}
