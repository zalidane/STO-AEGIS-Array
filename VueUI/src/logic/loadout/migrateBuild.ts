import {
  applyBoardPrefsToHullSlots,
  type LoadoutBoardPrefs,
} from "@/logic/loadout/boardPrefs";
import {
  boffPowerDisplayName,
  buildBoffStations,
  isPlayableCareer,
  matchingPowerRankIndexes,
  parseBoffStationSlotId,
  powerFitsBoffSlot,
  powerProfessionAllowed,
  type BoffOfficerRank,
  type BoffPlayableCareer,
  type BoffPowerSource,
  type BoffSeatCareerMap,
  type BoffStation,
  type BoffStationSlot,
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
import { BOFF_RANK_ORDER, boffRankIndex } from "@/utils/parsers/boffSeat";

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
  changed: MigratePreviewRow[];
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
  const preview: MigrateBuildPreview = {
    moved: [],
    changed: [],
    flagged: [],
    didntFit: [],
  };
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
      input.nextFills.push(copySlotFill(fill, fill.slotId));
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
  const powers = new Map(input.traySkills.map((power) => [power.id, power]));
  const occupied = new Map<string, string>();
  const fills = input.source.slots
    .filter((fill) => parseBoffStationSlotId(fill.slotId))
    .sort((left, right) => compareAbilityPlacement(left, right, powers));

  for (const fill of fills) {
    const parsed = parseBoffStationSlotId(fill.slotId);
    const power = powers.get(fill.itemId);
    const rank = parsed?.rank ?? null;
    const sourceStation = parsed
      ? sourceStations.find((station) => station.index === parsed.stationIndex)
      : undefined;
    const name = power?.name ?? fill.catalogKey?.name ?? `Ability ${fill.itemId}`;
    if (!power || !rank) {
      input.preview.flagged.push({
        section: "Bridge officers",
        name,
        detail: "Ability rank or catalog row is missing",
      });
      continue;
    }
    const sourceAbilityRank = resolvedAbilityRank(power, rank, fill.abilityRank);
    const pick = bestAbilitySlot(
      power,
      rank,
      sourceAbilityRank,
      targetStations,
      occupied,
      sourceStation,
    );
    const placed =
      pick ??
      downshiftedAbilitySlot(
        power,
        rank,
        targetStations,
        occupied,
        sourceStation,
      );
    if (!placed) {
      input.preview.flagged.push({
        section: "Bridge officers",
        name,
        detail: abilityFlagReason(
          power,
          rank,
          targetStations,
          occupied,
          sourceStation,
        ),
      });
      continue;
    }
    if (placed.station.needsCareerChoice && isPlayableCareer(power.type)) {
      careers[String(placed.station.index)] = power.type;
      placed.station.careerChoice = power.type;
    }
    occupied.set(placed.slot.id, name);
    const nextFill = copySlotFill(fill, placed.slot.id);
    if (placed.abilityRank != null) nextFill.abilityRank = placed.abilityRank;
    input.nextFills.push(nextFill);
    const placedName = boffPowerDisplayName(
      power,
      placed.slot.rank,
      placed.abilityRank,
    );
    const sourceName = boffPowerDisplayName(power, rank, sourceAbilityRank);
    if (placed.slot.rank !== rank || placed.abilityRank !== sourceAbilityRank) {
      input.preview.changed.push({
        section: "Bridge officers",
        name,
        detail: `${sourceName} → ${placedName} (${placed.station.raw})`,
      });
      continue;
    }
    input.preview.moved.push({
      section: "Bridge officers",
      name,
      detail: `${placed.station.raw} · ${officerRankLabel(placed.slot.rank)}`,
    });
  }

  return Object.keys(careers).length > 0 ? careers : undefined;
}

/**
 * Place specialization abilities before career abilities, and higher ranks
 * first. A lower-rank ability may use the same rank socket on a higher seat.
 * Career abilities prefer a matching career seat, then an open universal seat.
 */
function compareAbilityPlacement(
  left: LoadoutSlotFill,
  right: LoadoutSlotFill,
  powers: Map<number, BoffPowerSource>,
): number {
  const leftPower = powers.get(left.itemId);
  const rightPower = powers.get(right.itemId);
  const leftSpec = leftPower && !isPlayableCareer(leftPower.type) ? 0 : 1;
  const rightSpec = rightPower && !isPlayableCareer(rightPower.type) ? 0 : 1;
  if (leftSpec !== rightSpec) return leftSpec - rightSpec;
  const leftRank = parseBoffStationSlotId(left.slotId)?.rank;
  const rightRank = parseBoffStationSlotId(right.slotId)?.rank;
  const rankDelta =
    boffRankIndex(leftRank ?? "") - boffRankIndex(rightRank ?? "");
  if (rankDelta !== 0) return rankDelta;
  return left.itemId - right.itemId;
}

function bestAbilitySlot(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
  abilityRank: number | null | undefined,
  stations: BoffStation[],
  occupied: Map<string, string>,
  sourceStation: BoffStation | undefined,
): { station: BoffStation; slot: BoffStationSlot; abilityRank: number | null } | null {
  const candidates: Array<{
    station: BoffStation;
    slot: BoffStationSlot;
    score: number;
  }> = [];
  for (const station of stations) {
    if (!stationAcceptsPower(station, power)) continue;
    if (!specializationSeatRankFits(power, station, sourceStation)) continue;
    const slot = station.slots.find((row) => row.rank === rank);
    if (!slot || occupied.has(slot.id)) continue;
    if (!slotFitsPower(power, slot, station, abilityRank)) continue;
    candidates.push({
      station,
      slot,
      score: abilitySlotScore(station, power),
    });
  }
  candidates.sort((left, right) => left.score - right.score || left.station.index - right.station.index);
  const chosen = candidates[0];
  if (!chosen) return null;
  return {
    station: chosen.station,
    slot: chosen.slot,
    abilityRank: abilityRank ?? highestAbilityRankIndex(power, rank),
  };
}

/**
 * When the source rank cannot be seated, place the highest lower rank of the
 * same ability that still has a free compatible socket.
 */
function downshiftedAbilitySlot(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
  stations: BoffStation[],
  occupied: Map<string, string>,
  sourceStation: BoffStation | undefined,
): { station: BoffStation; slot: BoffStationSlot; abilityRank: number | null } | null {
  for (const lower of lowerOfficerRanks(rank)) {
    const abilityRank = highestAbilityRankIndex(power, lower);
    if (abilityRank == null) continue;
    const pick = bestAbilitySlot(
      power,
      lower,
      abilityRank,
      stations,
      occupied,
      sourceStation,
    );
    if (pick) return pick;
  }
  return null;
}

function compatibleRankSockets(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
  stations: BoffStation[],
  sourceStation: BoffStation | undefined,
): Array<{ station: BoffStation; slot: BoffStationSlot }> {
  if (matchingPowerRankIndexes(power, rank).length === 0) return [];
  return stations.flatMap((station) => {
    if (!stationAcceptsPower(station, power)) return [];
    if (!specializationSeatRankFits(power, station, sourceStation)) return [];
    return station.slots
      .filter((slot) => slot.rank === rank && slotFitsPower(power, slot, station, undefined))
      .map((slot) => ({ station, slot }));
  });
}

function lowerOfficerRanks(rank: BoffOfficerRank): BoffOfficerRank[] {
  return BOFF_RANK_ORDER.filter(
    (candidate) => boffRankIndex(candidate) > boffRankIndex(rank),
  );
}

function highestAbilityRankIndex(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
): number | null {
  const indexes = matchingPowerRankIndexes(power, rank);
  return indexes.length > 0 ? indexes[indexes.length - 1]! : null;
}

function resolvedAbilityRank(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
  abilityRank: number | undefined,
): number | null {
  if (abilityRank != null && matchingPowerRankIndexes(power, rank).includes(abilityRank)) {
    return abilityRank;
  }
  return highestAbilityRankIndex(power, rank);
}

function officerRankLabel(rank: BoffOfficerRank): string {
  if (rank === "commander") return "Commander";
  if (rank === "lieutenant commander") return "Lieutenant Commander";
  if (rank === "lieutenant") return "Lieutenant";
  return "Ensign";
}

function stationAcceptsPower(station: BoffStation, power: BoffPowerSource): boolean {
  if (powerProfessionAllowed(power.type, station)) return true;
  return (
    station.seat.career === "Universal" &&
    station.careerChoice == null &&
    isPlayableCareer(power.type)
  );
}

function slotFitsPower(
  power: BoffPowerSource,
  slot: BoffStationSlot,
  station: BoffStation,
  abilityRank: number | null | undefined,
): boolean {
  if (powerFitsBoffSlot(power, slot, station, abilityRank)) return true;
  if (
    station.seat.career === "Universal" &&
    station.careerChoice == null &&
    isPlayableCareer(power.type)
  ) {
    const previous = station.careerChoice;
    station.careerChoice = power.type;
    const fits = powerFitsBoffSlot(power, slot, station, abilityRank);
    station.careerChoice = previous;
    return fits;
  }
  return false;
}

function abilitySlotScore(station: BoffStation, power: BoffPowerSource): number {
  const spec = station.seat.specialization ? 0 : 2;
  const career =
    isPlayableCareer(power.type) && station.careerChoice === power.type ? 0 : 1;
  const universal = station.seat.career === "Universal" ? 1 : 0;
  const seatRank = boffRankIndex(station.seat.rank);
  return spec * 10 + career * 4 + universal * 2 + seatRank;
}

function specializationSeatRankFits(
  power: BoffPowerSource,
  station: BoffStation,
  sourceStation: BoffStation | undefined,
): boolean {
  if (isPlayableCareer(power.type) || !sourceStation) return true;
  return boffRankIndex(station.seat.rank) <= boffRankIndex(sourceStation.seat.rank);
}

function abilityFlagReason(
  power: BoffPowerSource,
  rank: BoffOfficerRank,
  stations: BoffStation[],
  occupied: Map<string, string>,
  sourceStation: BoffStation | undefined,
): string {
  if (!isPlayableCareer(power.type)) {
    return specializationFlagReason(power, stations, sourceStation);
  }
  const compatible = stations.filter((station) => stationAcceptsPower(station, power));
  if (compatible.length === 0) {
    return `needs a ${power.type ?? "compatible"} seat; no target seat accepts that ability`;
  }
  const ranksToCheck = [rank, ...lowerOfficerRanks(rank)].filter(
    (candidate) => matchingPowerRankIndexes(power, candidate).length > 0,
  );
  for (const candidate of ranksToCheck) {
    const rankSlots = compatibleRankSockets(power, candidate, stations, sourceStation);
    if (rankSlots.length === 0) continue;
    const taken = rankSlots.find((row) => occupied.has(row.slot.id));
    const free = rankSlots.find((row) => !occupied.has(row.slot.id));
    if (!free && taken) {
      const rankLabel = officerRankLabel(candidate);
      return `needs ${rankLabel} rank; ${taken.station.raw} ${rankLabel} slot used by ${occupied.get(taken.slot.id)}`;
    }
  }
  const best = compatible
    .map((station) => station.seat.rank)
    .sort((left, right) => boffRankIndex(left) - boffRankIndex(right))[0];
  return `needs ${officerRankLabel(rank)} rank; best compatible seat is ${seatRankLabel(best)}`;
}

function specializationFlagReason(
  power: BoffPowerSource,
  stations: BoffStation[],
  sourceStation: BoffStation | undefined,
): string {
  const spec = specializationLabel(power.type);
  const neededRank = seatRankLabel(sourceStation?.seat.rank);
  const matching = stations.filter((station) => stationAcceptsPower(station, power));
  if (matching.length === 0) {
    return `${spec} ability needs a ${neededRank} ${spec} seat; target has no ${spec} seat`;
  }
  const best = [...matching].sort(
    (left, right) => boffRankIndex(left.seat.rank) - boffRankIndex(right.seat.rank),
  )[0];
  return `${spec} ability needs a ${neededRank} ${spec} seat; target's ${spec} seat is ${seatRankLabel(best?.seat.rank)}`;
}

function specializationLabel(type: string | null | undefined): string {
  const text = (type ?? "specialization").trim();
  if (/^intel/i.test(text)) return "Intelligence";
  if (/^temporal/i.test(text)) return "Temporal";
  if (/^pilot/i.test(text)) return "Pilot";
  if (/^command/i.test(text)) return "Command";
  if (/miracle/i.test(text)) return "Miracle Worker";
  return text;
}

function seatRankLabel(rank: string | undefined): string {
  const text = (rank ?? "").trim().toLowerCase();
  if (text === "commander") return "Commander";
  if (text === "lieutenant commander") return "Lieutenant Commander";
  if (text === "lieutenant") return "Lieutenant";
  if (text === "ensign") return "Ensign";
  return rank?.trim() || "matching";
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
  const ordered = ids.flatMap((id) => {
    const fill = byId.get(id);
    return fill ? [fill] : [];
  });
  const seen = new Set(ordered.map((fill) => fill.slotId));
  const extras = loadout.slots.filter(
    (fill) => !seen.has(fill.slotId) && slotIdMatchesKinds(fill.slotId, kinds),
  );
  return [...ordered, ...extras];
}

function slotIdMatchesKinds(slotId: string, kinds: HullSlot["kind"][]): boolean {
  return kinds.some(
    (kind) => slotId === kind || slotId.startsWith(`${kind}-`),
  );
}

/** Copy every stored per-slot field. Catalog lookup is only for placement. */
export function copySlotFill(
  fill: LoadoutSlotFill,
  slotId: string,
): LoadoutSlotFill {
  return {
    slotId,
    itemId: fill.itemId,
    ...(fill.catalogKind ? { catalogKind: fill.catalogKind } : {}),
    ...(fill.catalogKey ? { catalogKey: { ...fill.catalogKey } } : {}),
    ...(fill.quality ? { quality: fill.quality } : {}),
    ...(fill.mark ? { mark: fill.mark } : {}),
    ...(fill.modifiers?.length ? { modifiers: [...fill.modifiers] } : {}),
    ...(fill.abilityRank != null ? { abilityRank: fill.abilityRank } : {}),
  };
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
  nextFills.push(copySlotFill(fill, slot.id));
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

export function migrateHullSlots(ship: MigrateShip): HullSlot[] {
  return targetHullSlots(ship);
}
