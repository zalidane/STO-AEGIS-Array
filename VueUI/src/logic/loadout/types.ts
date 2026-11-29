import type { CombatParseSummary } from "@/logic/combatlog/types";
import type { CatalogStableKey } from "@/logic/catalogStableKey";
import type { LoadoutBoardPrefs } from "./boardPrefs";
import type { HangarShip } from "./hangarWho";

export type LoadoutCatalogKind = "item" | "starshipTrait" | "trait" | "traySkill";

export type LoadoutSlotFill = {
  slotId: string;
  itemId: number;
  /** Omitted on older saves; treated as an infobox item. */
  catalogKind?: LoadoutCatalogKind;
  /** Wiki name key. Wins over itemId when it resolves. */
  catalogKey?: CatalogStableKey;
  /** Seated copy quality; independent of catalog rarity. */
  quality?: string;
  /** Seated copy mark level, e.g. XII or ∞. */
  mark?: string;
  /** Suffix modifier tokens in socket order, e.g. [CrtH]. */
  modifiers?: string[];
  /** 0-based tray-skill rank (I=0). Used when II and III share an officer rank. */
  abilityRank?: number;
};

export type CollectionLoadout = {
  id: string;
  characterId: string;
  shipId: number;
  /** Wiki ship name. Wins over shipId when it resolves. */
  shipKey?: string;
  /** Pre-rebuild hull id had no era-table name. Do not stamp a key from shipId. */
  shipUnmapped?: boolean;
  name: string;
  createdAt: string;
  updatedAt: string;
  slots: LoadoutSlotFill[];
  /** Universal seat career picks, keyed by station index. */
  boffSeatCareers?: Record<string, "Tactical" | "Engineering" | "Science">;
  /** Measured parse summary. Raw combatlog.log is never stored. */
  combatParse?: CombatParseSummary;
  /** Hide/lock unused extras and hide modifier pickers (#17). */
  boardPrefs?: LoadoutBoardPrefs;
};

export type LoadoutItem = {
  id: number;
  name: string;
  type: string | null;
  rarity?: string | null;
  image?: string | null;
  equiplimit?: number | null;
  catalogKind?: LoadoutCatalogKind;
  /** Wiki obtained / who text; used when no granting-ship cost exists. */
  who?: string | null;
  /** Infobox body copy used by the slot picker search. */
  searchText?: string | null;
  environment?: string | null;
  career?: string | null;
  required?: string | null;
  /** Tray-skill rank labels (rank1…rank5) for BOff power fitting. */
  ranks?: Array<string | null | undefined>;
  /** Picker/seated roman rank index when a power has two versions at one officer rank. */
  abilityRank?: number;
  /**
   * Catalog ids collapsed into this picker row (faction or ship duplicates).
   * Includes this item's id. Absent when the row is a single catalog entry.
   */
  mergedIds?: number[];
  /**
   * Trait / starship-trait trigger text for #31/#33.
   * Personal traits map `shortDescription` → short and `description` → basic.
   */
  short?: string | null;
  basic?: string | null;
  detailed?: string | null;
};

export type LoadoutEquipContext = {
  hullSlots: ReadonlyArray<{
    id: string;
    kind: import("./slotClass").HullSlotKind;
    index: number;
    locked?: boolean;
  }>;
  items: ReadonlyArray<LoadoutItem>;
  ownedKeys: ReadonlySet<string>;
  /** Wiki suffix modifiers used to prune inherited tokens. */
  modifiers?: ReadonlyArray<import("./slotModifiers").LoadoutModifier>;
  /** When false, unowned catalog items may still be seated. Defaults to true. */
  requireOwned?: boolean;
  /** Hull for hangar-pet and ship-locked console `who` matching. */
  ship?: HangarShip | null;
};

export type EquipFailure =
  | "no-character"
  | "unknown-loadout"
  | "unknown-slot"
  | "unknown-item"
  | "not-owned"
  | "illegal-slot"
  | "locked-slot"
  | "equip-limit";

export type EquipResult =
  | { ok: true; loadout: CollectionLoadout }
  | { ok: false; reason: EquipFailure };
