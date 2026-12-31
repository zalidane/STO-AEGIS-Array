export type ItemSlotClass =
  | "foreWeapon"
  | "aftWeapon"
  | "experimental"
  | "tacticalConsole"
  | "engineeringConsole"
  | "scienceConsole"
  | "universalConsole"
  | "deflector"
  | "secondaryDeflector"
  | "impulse"
  | "warpCore"
  | "singularityCore"
  | "shields"
  | "vanityShield"
  | "device"
  | "hangar";

export type HullSlotKind =
  | "foreWeapon"
  | "aftWeapon"
  | "experimental"
  | "tacticalConsole"
  | "engineeringConsole"
  | "scienceConsole"
  | "universalConsole"
  | "deflector"
  | "secondaryDeflector"
  | "impulse"
  | "core"
  | "shields"
  | "device"
  | "hangar"
  | "starshipTrait";

export type HullSlot = {
  id: string;
  kind: HullSlotKind;
  label: string;
};

export type HullSlotSource = {
  foreWeapons?: number | null;
  aftWeapons?: number | null;
  experimental?: boolean | null;
  tacticalSlots?: number | null;
  engineeringSlots?: number | null;
  scienceSlots?: number | null;
  secondaryDeflector?: boolean | null;
  devices?: number | null;
  hangars?: number | null;
  tier?: number | null;
  boffs?: string | null;
  t5uConsole?: string | null;
};

const INFOBOX_TYPE_TO_CLASSES: Record<string, readonly ItemSlotClass[]> = {
  "ship fore weapon": ["foreWeapon"],
  "ship aft weapon": ["aftWeapon"],
  "ship weapon": ["foreWeapon", "aftWeapon"],
  "experimental weapon": ["experimental"],
  "ship tactical console": ["tacticalConsole"],
  "ship engineering console": ["engineeringConsole"],
  "ship science console": ["scienceConsole"],
  "universal console": ["universalConsole"],
  "ship deflector dish": ["deflector"],
  "ship secondary deflector": ["secondaryDeflector"],
  "impulse engine": ["impulse"],
  "warp engine": ["warpCore"],
  "singularity engine": ["singularityCore"],
  "ship shields": ["shields"],
  "ship vanity shield": ["vanityShield"],
  "ship vanity shields": ["vanityShield"],
  "ship device": ["device"],
  "hangar bay": ["hangar"],
};

const SLOT_ACCEPTS: Record<Exclude<HullSlotKind, "starshipTrait">, readonly ItemSlotClass[]> = {
  foreWeapon: ["foreWeapon"],
  aftWeapon: ["aftWeapon"],
  experimental: ["experimental"],
  tacticalConsole: ["tacticalConsole", "universalConsole"],
  engineeringConsole: ["engineeringConsole", "universalConsole"],
  scienceConsole: ["scienceConsole", "universalConsole"],
  universalConsole: [
    "tacticalConsole",
    "engineeringConsole",
    "scienceConsole",
    "universalConsole",
  ],
  deflector: ["deflector"],
  secondaryDeflector: ["secondaryDeflector"],
  impulse: ["impulse"],
  core: ["warpCore", "singularityCore"],
  shields: ["shields", "vanityShield"],
  device: ["device"],
  hangar: ["hangar"],
};

const TYPE_ALIASES: Record<string, string> = {
  "science console": "ship science console",
  "sci console": "ship science console",
  "tactical console": "ship tactical console",
  "tac console": "ship tactical console",
  "engineering console": "ship engineering console",
  "eng console": "ship engineering console",
  "universal console": "universal console",
  "fore weapon": "ship fore weapon",
  "aft weapon": "ship aft weapon",
  weapon: "ship weapon",
  deflector: "ship deflector dish",
  "secondary deflector": "ship secondary deflector",
  engine: "impulse engine",
  "warp core": "warp engine",
  "singularity core": "singularity engine",
  shield: "ship shields",
  shields: "ship shields",
  device: "ship device",
  hangar: "hangar bay",
  "hangar pet": "hangar bay",
};

export function normalizeItemType(value: string | null | undefined): string | null {
  const trimmed = value?.trim().toLowerCase();
  if (!trimmed) return null;
  return TYPE_ALIASES[trimmed] ?? trimmed;
}

export function itemSlotClassesFromType(type: string | null | undefined): ItemSlotClass[] {
  if (!type?.trim()) return [];
  const classes = new Set<ItemSlotClass>();
  for (const part of type.split(",")) {
    const mapped = INFOBOX_TYPE_TO_CLASSES[part.trim().toLowerCase()];
    if (!mapped) continue;
    for (const slotClass of mapped) classes.add(slotClass);
  }
  return [...classes];
}

export function itemFitsSlot(type: string | null | undefined, slotKind: HullSlotKind): boolean {
  if (slotKind === "starshipTrait") return false;
  const itemClasses = itemSlotClassesFromType(type);
  if (itemClasses.length === 0) return false;
  const accepted = SLOT_ACCEPTS[slotKind];
  return itemClasses.some((slotClass) => accepted.includes(slotClass));
}

export function buildHullSlots(ship: HullSlotSource): HullSlot[] {
  const extras = extraSlots(ship);
  return [
    ...numbered("foreWeapon", "Fore", count(ship.foreWeapons)),
    { id: "deflector", kind: "deflector", label: "Deflector" },
    ...(ship.secondaryDeflector
      ? [{ id: "secondaryDeflector", kind: "secondaryDeflector" as const, label: "Secondary Deflector" }]
      : []),
    { id: "impulse", kind: "impulse", label: "Impulse" },
    { id: "core", kind: "core", label: "Warp / Singularity Core" },
    { id: "shields", kind: "shields", label: "Shields" },
    ...numbered("aftWeapon", "Aft", count(ship.aftWeapons)),
    ...(ship.experimental ? [{ id: "experimental", kind: "experimental" as const, label: "Experimental" }] : []),
    ...numbered("device", "Device", count(ship.devices) + extras.devices),
    ...numbered("universalConsole", "Universal", extras.universalConsoles),
    ...numbered("engineeringConsole", "Engineering", count(ship.engineeringSlots) + extras.engineeringConsoles),
    ...numbered("scienceConsole", "Science", count(ship.scienceSlots) + extras.scienceConsoles),
    ...numbered("tacticalConsole", "Tactical", count(ship.tacticalSlots) + extras.tacticalConsoles),
    ...numbered("hangar", "Hangar", count(ship.hangars)),
    ...numbered("starshipTrait", "Starship Trait", 2 + extras.starshipTraits),
  ];
}

export function extraSlotSummary(ship: HullSlotSource): {
  universalConsoles: number;
  tacticalConsoles: number;
  engineeringConsoles: number;
  scienceConsoles: number;
  starshipTraits: number;
  devices: number;
  notes: string[];
} {
  const extras = extraSlots(ship);
  return extras;
}

function extraSlots(ship: HullSlotSource) {
  const notes: string[] = [];
  let universalConsoles = 0;
  let tacticalConsoles = 0;
  let engineeringConsoles = 0;
  let scienceConsoles = 0;
  let starshipTraits = 0;
  let devices = 0;

  if (ship.tier === 5) {
    const kind = parseT5u(ship.t5uConsole);
    if (kind === "tactical") {
      tacticalConsoles += 1;
      notes.push("T5-U adds a Tactical console");
    } else if (kind === "engineering") {
      engineeringConsoles += 1;
      notes.push("T5-U adds an Engineering console");
    } else if (kind === "science") {
      scienceConsoles += 1;
      notes.push("T5-U adds a Science console");
    }
    if (kind) {
      universalConsoles += 2;
      starshipTraits += 2;
      devices += 2;
      notes.push("T5-X and T5-X2 each add a universal console, device, and starship trait");
    }
  }

  if (ship.tier === 6) {
    universalConsoles += 2;
    starshipTraits += 2;
    devices += 2;
    notes.push("T6-X and T6-X2 each add a universal console, device, and starship trait");
  }

  if (hasCommanderMiracleWorkerSeat(ship.boffs)) {
    universalConsoles += 1;
    notes.push("Commander Miracle Worker seat adds a universal console");
  }

  return {
    universalConsoles,
    tacticalConsoles,
    engineeringConsoles,
    scienceConsoles,
    starshipTraits,
    devices,
    notes,
  };
}

function numbered(kind: HullSlotKind, label: string, total: number): HullSlot[] {
  return Array.from({ length: total }, (_, index) => ({
    id: `${kind}-${index}`,
    kind,
    label: total === 1 ? label : `${label} ${index + 1}`,
  }));
}

function count(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value) || value < 0) return 0;
  return Math.floor(value);
}

function parseT5u(value: string | null | undefined): "tactical" | "engineering" | "science" | null {
  const needle = value?.trim().toLowerCase();
  if (needle === "tac" || needle === "tactical") return "tactical";
  if (needle === "eng" || needle === "engineering") return "engineering";
  if (needle === "sci" || needle === "science") return "science";
  return null;
}

function hasCommanderMiracleWorkerSeat(boffs: string | null | undefined): boolean {
  if (!boffs?.trim()) return false;
  return boffs.split(",").some((part) => {
    const text = part.toLowerCase();
    return text.includes("commander") && text.includes("miracle worker");
  });
}

export function parseBoffSeats(boffs: string | null | undefined): Array<{
  seat: string;
  specialization: string | null;
}> {
  if (!boffs?.trim()) return [];
  return boffs
    .split(",")
    .map((part) => part.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .map((seat) => {
      const spec = /\b(Miracle Worker|Intelligence|Command|Pilot|Temporal Operative|Miracle-Worker)\b/i.exec(
        seat,
      );
      return { seat, specialization: spec?.[1] ?? null };
    });
}
