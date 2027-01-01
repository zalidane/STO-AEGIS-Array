import type { PrismaClient } from "@sto-aegis/database";
import { formatShipResolvedName } from "../logic/formatShipResolvedName.js";
import { INFOBOX_BODY_FIELDS, INFOBOX_IDENTITY_FIELDS } from "../logic/infoboxSearch.js";
import { orTextFields, textContains } from "../logic/searchText.js";
import { clampPage, clampPageSize, paginate } from "./limits.js";
import { itemBelongsToSet, parseSetMembers } from "./setBonusMatch.js";
import { extraSlotSummary, normalizeItemType, parseBoffSeats } from "./slots.js";
import { CHECK_IN_GAME, itemObtainFromCatalog } from "./itemObtain.js";
import { clippedPlain, plainText } from "./text.js";
import type {
  CatalogHit,
  CatalogKind,
  ItemDetails,
  McpCatalog,
  ResolvedCatalogRow,
  SearchCatalogInput,
  SetBonusDetails,
  ShipDetails,
} from "./types.js";
import type { HullGrantCatalog } from "./hullGrants.js";

const SHIP_TEXT_FIELDS = ["name", "type", "faction", "displayClass", "abilities", "boffs"] as const;
const TRAIT_TEXT_FIELDS = ["name", "description", "shortDescription", "type", "environment"] as const;
const STARSHIP_TRAIT_TEXT_FIELDS = ["name", "short", "basic", "detailed", "type"] as const;
const SET_TEXT_FIELDS = ["name", "setPage", "passives", "members"] as const;

export function createPrismaMcpCatalog(prisma: PrismaClient): McpCatalog {
  let grantCache: { at: number; value: HullGrantCatalog } | null = null;
  let traitCache: { at: number; value: ResolvedCatalogRow[] } | null = null;
  const cacheMs = 60_000;

  return {
    async search(input) {
      const kind = input.kind ?? "item";
      const page = clampPage(input.page);
      const pageSize = clampPageSize(input.pageSize);
      if (kind === "ship") return searchShips(prisma, input, page, pageSize);
      if (kind === "trait") return searchTraits(prisma, input, page, pageSize);
      if (kind === "starshipTrait") return searchStarshipTraits(prisma, input, page, pageSize);
      if (kind === "setBonus") return searchSetBonuses(prisma, input, page, pageSize);
      return searchItems(prisma, input, page, pageSize);
    },

    async getItem(query) {
      const row = await findItem(prisma, query);
      if (!row) return null;
      const [modifiers, sets, ships] = await Promise.all([
        prisma.modifierItem.findMany({
          where: { infoboxId: row.id },
          include: { modifier: true },
        }),
        prisma.setBonus.findMany({ orderBy: { name: "asc" } }),
        prisma.ship.findMany({
          select: {
            id: true,
            name: true,
            uniconsole: true,
            uniconsoleId: true,
            experimentalWeapon: true,
            experimentalWeaponId: true,
          },
        }),
      ]);
      const obtain = itemObtainFromCatalog({
        itemId: row.id,
        itemName: row.name,
        who: row.who,
        ships,
      });
      return {
        id: row.id,
        name: row.name,
        type: row.type,
        rarity: row.rarity,
        bind: row.boundto,
        boundWhen: row.boundwhen,
        who: clippedPlain(row.who, 160),
        equipLimit: row.equiplimit,
        grantedByShips: obtain.grantedByShips,
        source: obtain.source,
        obtain: obtain.obtain,
        shipGranted: obtain.shipGranted,
        stats: infoboxStats(row),
        modifiers: modifiers.map((link) => ({
          modifier: link.modifier.modifier,
          stats: clippedPlain(link.modifier.stats, 160),
          type: link.modifier.type,
        })),
        sets: sets
          .filter((set) => itemBelongsToSet(row.name, set))
          .map((set) => ({ id: set.id, name: set.name, required: set.reqItems })),
      };
    },

    async getShip(query) {
      const ship = await findShip(prisma, query);
      if (!ship) return null;
      const [uniConsole, experimentalWeaponItem, traitLinks] = await Promise.all([
        ship.uniconsoleId == null
          ? Promise.resolve(null)
          : prisma.infobox.findUnique({ where: { id: ship.uniconsoleId } }),
        ship.experimentalWeaponId == null
          ? Promise.resolve(null)
          : prisma.infobox.findUnique({ where: { id: ship.experimentalWeaponId } }),
        prisma.starshipTraitShip.findMany({
          where: { shipId: ship.id },
          include: { starshipTrait: true },
        }),
      ]);
      const seats = parseBoffSeats(ship.boffs);
      const extras = extraSlotSummary(ship);
      return {
        id: ship.id,
        name: formatShipResolvedName(ship.name, ship.displayClass),
        wikiName: ship.name,
        type: ship.type,
        faction: ship.faction,
        tier: ship.tier,
        cost: ship.cost,
        seats,
        specializations: [
          ...new Set(seats.map((seat) => seat.specialization).filter((value): value is string => Boolean(value))),
        ],
        weapons: {
          fore: ship.foreWeapons ?? 0,
          aft: ship.aftWeapons ?? 0,
          cannons: ship.equipCannons,
          experimental: ship.experimental,
        },
        consoles: {
          tactical: ship.tacticalSlots ?? 0,
          engineering: ship.engineeringSlots ?? 0,
          science: ship.scienceSlots ?? 0,
        },
        devices: ship.devices ?? 0,
        hangars: ship.hangars ?? 0,
        secondaryDeflector: ship.secondaryDeflector,
        extras: {
          universalConsoles: extras.universalConsoles,
          notes: extras.notes,
        },
        uniqueConsole: uniConsole
          ? { id: uniConsole.id, name: uniConsole.name, type: uniConsole.type }
          : ship.uniconsole && ship.uniconsoleId
            ? { id: ship.uniconsoleId, name: ship.uniconsole, type: null }
            : ship.uniconsole
              ? { id: 0, name: ship.uniconsole, type: null }
              : null,
        experimentalWeapon: experimentalWeaponItem
          ? {
              id: experimentalWeaponItem.id,
              name: experimentalWeaponItem.name,
              type: experimentalWeaponItem.type,
            }
          : ship.experimentalWeapon
            ? { id: ship.experimentalWeaponId ?? 0, name: ship.experimentalWeapon, type: null }
            : null,
        starshipTraits: traitLinks.map((link) => ({
          id: link.starshipTrait.id,
          name: link.starshipTrait.name,
          summary: clippedPlain(link.starshipTrait.short ?? link.starshipTrait.basic),
        })),
        abilities: clippedPlain(ship.abilities, 240),
      } satisfies ShipDetails;
    },

    async getSetBonus(query) {
      const set =
        query.id != null
          ? await prisma.setBonus.findUnique({ where: { id: query.id } })
          : query.name
            ? await prisma.setBonus.findFirst({
                where: { name: { equals: query.name, mode: "insensitive" } },
              })
            : null;
      if (!set) return null;
      return {
        id: set.id,
        name: set.name,
        required: set.reqItems,
        members: parseSetMembers(set.members),
        passives: clippedPlain(set.passives, 400),
        procs: clippedPlain(set.procs, 240),
        abilities: clippedPlain(set.abilities, 240),
        traySkills: clippedPlain(set.traySkills, 160),
      } satisfies SetBonusDetails;
    },

    async resolveShip(query) {
      const ship = await findShip(prisma, query);
      if (!ship) return null;
      return {
        kind: "ship",
        id: ship.id,
        name: formatShipResolvedName(ship.name, ship.displayClass),
        type: ship.type,
        faction: ship.faction,
      };
    },

    async resolveItem(query) {
      const item = await findItem(prisma, query);
      if (!item) return null;
      return { kind: "item", id: item.id, name: item.name, type: item.type };
    },

    async resolveTrait(query) {
      if (query.id != null) {
        const trait = await prisma.trait.findUnique({ where: { Id: query.id } });
        return trait
          ? {
              kind: "trait",
              id: trait.Id,
              name: trait.name,
              type: trait.type,
              environment: trait.environment,
            }
          : null;
      }
      if (!query.name) return null;
      const trait = await prisma.trait.findFirst({
        where: {
          name: { equals: query.name, mode: "insensitive" },
          ...(query.type ? { type: { equals: query.type, mode: "insensitive" } } : {}),
          ...(query.environment
            ? { environment: { equals: query.environment, mode: "insensitive" } }
            : {}),
        },
      });
      return trait
        ? {
            kind: "trait",
            id: trait.Id,
            name: trait.name,
            type: trait.type,
            environment: trait.environment,
          }
        : null;
    },

    async resolveTraySkill(query) {
      const skill =
        query.id != null
          ? await prisma.traySkill.findUnique({ where: { id: query.id } })
          : query.name
            ? await prisma.traySkill.findFirst({
                where: { name: { equals: query.name, mode: "insensitive" } },
              })
            : null;
      return skill ? { kind: "item", id: skill.id, name: skill.name, type: skill.type } : null;
    },

    async resolveStarshipTrait(query) {
      const trait =
        query.id != null
          ? await prisma.starshipTrait.findUnique({ where: { id: query.id } })
          : query.name
            ? await prisma.starshipTrait.findFirst({
                where: { name: { equals: query.name, mode: "insensitive" } },
              })
            : null;
      return trait ? { kind: "starshipTrait", id: trait.id, name: trait.name, type: trait.type } : null;
    },

    async grantCatalog() {
      if (grantCache && Date.now() - grantCache.at < cacheMs) return grantCache.value;
      const [ships, traits, items] = await Promise.all([
        prisma.ship.findMany({
          select: {
            id: true,
            name: true,
            displayClass: true,
            type: true,
            cost: true,
            abilities: true,
            uniconsole: true,
            uniconsoleId: true,
            experimentalWeapon: true,
            experimentalWeaponId: true,
          },
        }),
        prisma.starshipTrait.findMany({
          select: { id: true, name: true, type: true, ships: { select: { shipId: true } } },
        }),
        prisma.infobox.findMany({
          select: { id: true, name: true, type: true, who: true },
        }),
      ]);
      const catalog = {
        ships: ships.map((ship) => ({
          id: ship.id,
          name: formatShipResolvedName(ship.name, ship.displayClass),
          wikiName: ship.name,
          type: ship.type,
          cost: ship.cost,
          abilities: ship.abilities,
          uniconsole: ship.uniconsole,
          uniconsoleId: ship.uniconsoleId,
          experimentalWeapon: ship.experimentalWeapon,
          experimentalWeaponId: ship.experimentalWeaponId,
        })),
        starshipTraits: traits.map((trait) => ({
          id: trait.id,
          name: trait.name,
          shipIds: trait.ships.map((link) => link.shipId),
        })),
        items,
      } satisfies HullGrantCatalog;
      grantCache = { at: Date.now(), value: catalog };
      return catalog;
    },

    async listTraits() {
      if (traitCache && Date.now() - traitCache.at < cacheMs) return traitCache.value;
      const rows = await prisma.trait.findMany({
        select: { Id: true, name: true, type: true, environment: true },
      });
      const value = rows.map((trait) => ({
        kind: "trait" as const,
        id: trait.Id,
        name: trait.name,
        type: trait.type,
        environment: trait.environment,
      }));
      traitCache = { at: Date.now(), value };
      return value;
    },
  };
}

async function searchShips(
  prisma: PrismaClient,
  input: SearchCatalogInput,
  page: number,
  pageSize: number,
) {
  const where = {
    AND: [
      input.text ? orTextFields(input.text, SHIP_TEXT_FIELDS) : {},
      input.faction ? { faction: textContains(input.faction) } : {},
      input.type ? { type: textContains(input.type) } : {},
      input.damageType
        ? {
            OR: [
              { abilities: textContains(input.damageType) },
              { name: textContains(input.damageType) },
            ],
          }
        : {},
    ],
  };
  const [total, rows] = await Promise.all([
    prisma.ship.count({ where }),
    prisma.ship.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    total,
    items: rows.map(
      (ship): CatalogHit => ({
        kind: "ship",
        id: ship.id,
        name: formatShipResolvedName(ship.name, ship.displayClass),
        type: ship.type,
        faction: ship.faction,
        cost: ship.cost,
        obtain: ship.cost ?? CHECK_IN_GAME,
        summary: clippedPlain(
          `${ship.tier ? `T${ship.tier} ` : ""}${ship.scienceSlots ?? 0} science consoles, ${ship.foreWeapons ?? 0}/${ship.aftWeapons ?? 0} weapons`,
        ),
      }),
    ),
  };
}

async function searchItems(
  prisma: PrismaClient,
  input: SearchCatalogInput,
  page: number,
  pageSize: number,
) {
  const type = normalizeItemType(input.type);
  const where = {
    AND: [
      input.text
        ? {
            OR: [
              orTextFields(input.text, INFOBOX_IDENTITY_FIELDS),
              orTextFields(input.text, INFOBOX_BODY_FIELDS),
            ],
          }
        : {},
      type ? { type: { equals: type, mode: "insensitive" as const } } : {},
      input.faction ? { who: textContains(input.faction) } : {},
      input.damageType
        ? {
            OR: [
              { name: textContains(input.damageType) },
              ...INFOBOX_BODY_FIELDS.map((field) => ({ [field]: textContains(input.damageType!) })),
            ],
          }
        : {},
    ],
  };
  const [total, rows, ships] = await Promise.all([
    prisma.infobox.count({ where }),
    prisma.infobox.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.ship.findMany({
      select: {
        id: true,
        name: true,
        uniconsole: true,
        uniconsoleId: true,
        experimentalWeapon: true,
        experimentalWeaponId: true,
      },
    }),
  ]);
  return {
    total,
    items: rows.map((item): CatalogHit => {
      const obtain = itemObtainFromCatalog({
        itemId: item.id,
        itemName: item.name,
        who: item.who,
        ships,
      });
      return {
        kind: "item",
        id: item.id,
        name: item.name,
        type: item.type,
        rarity: item.rarity,
        who: clippedPlain(item.who, 160),
        source: obtain.source,
        obtain: obtain.obtain,
        shipGranted: obtain.shipGranted,
        grantedByShips: obtain.grantedByShips,
        summary: clippedPlain(item.text1 ?? item.head1),
      };
    }),
  };
}

async function searchTraits(
  prisma: PrismaClient,
  input: SearchCatalogInput,
  page: number,
  pageSize: number,
) {
  const where = {
    AND: [
      input.text ? orTextFields(input.text, TRAIT_TEXT_FIELDS) : {},
      input.type ? { environment: { equals: input.type, mode: "insensitive" as const } } : {},
      input.damageType
        ? {
            OR: [
              { name: textContains(input.damageType) },
              { description: textContains(input.damageType) },
              { shortDescription: textContains(input.damageType) },
            ],
          }
        : {},
    ],
  };
  const [total, rows] = await Promise.all([
    prisma.trait.count({ where }),
    prisma.trait.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    total,
    items: rows.map(
      (trait): CatalogHit => ({
        kind: "trait",
        id: trait.Id,
        name: trait.name,
        type: trait.type,
        environment: trait.environment,
        source: clippedPlain(trait.source, 160),
        obtain: clippedPlain(trait.source, 160) ?? CHECK_IN_GAME,
        summary: clippedPlain(trait.shortDescription ?? trait.description),
      }),
    ),
  };
}

async function searchStarshipTraits(
  prisma: PrismaClient,
  input: SearchCatalogInput,
  page: number,
  pageSize: number,
) {
  const where = {
    AND: [
      input.text ? orTextFields(input.text, STARSHIP_TRAIT_TEXT_FIELDS) : {},
      input.type ? { type: textContains(input.type) } : {},
      input.damageType
        ? {
            OR: [
              { name: textContains(input.damageType) },
              { short: textContains(input.damageType) },
              { basic: textContains(input.damageType) },
              { detailed: textContains(input.damageType) },
            ],
          }
        : {},
    ],
  };
  const [total, rows] = await Promise.all([
    prisma.starshipTrait.count({ where }),
    prisma.starshipTrait.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  return {
    total,
    items: rows.map(
      (trait): CatalogHit => ({
        kind: "starshipTrait",
        id: trait.id,
        name: trait.name,
        type: trait.type,
        source: clippedPlain(trait.obtained, 160),
        obtain: clippedPlain(trait.obtained, 160) ?? CHECK_IN_GAME,
        summary: clippedPlain(trait.short ?? trait.basic),
      }),
    ),
  };
}

async function searchSetBonuses(
  prisma: PrismaClient,
  input: SearchCatalogInput,
  page: number,
  pageSize: number,
) {
  const where = {
    AND: [
      input.text ? orTextFields(input.text, SET_TEXT_FIELDS) : {},
      input.damageType
        ? {
            OR: [
              { name: textContains(input.damageType) },
              { passives: textContains(input.damageType) },
              { members: textContains(input.damageType) },
            ],
          }
        : {},
    ],
  };
  const rows = await prisma.setBonus.findMany({ where, orderBy: { name: "asc" } });
  const paged = paginate(rows, page, pageSize);
  return {
    total: rows.length,
    items: paged.items.map(
      (set): CatalogHit => ({
        kind: "setBonus",
        id: set.id,
        name: set.name,
        summary: clippedPlain(set.passives),
      }),
    ),
  };
}

async function findShip(
  prisma: PrismaClient,
  query: { id?: number | undefined; name?: string | undefined },
) {
  if (query.id != null) return prisma.ship.findUnique({ where: { id: query.id } });
  if (!query.name?.trim()) return null;
  const name = query.name.trim();
  const exact = await prisma.ship.findFirst({
    where: {
      OR: [
        { name: { equals: name, mode: "insensitive" } },
        { displayClass: { equals: name, mode: "insensitive" } },
      ],
    },
  });
  if (exact) return exact;
  return prisma.ship.findFirst({
    where: {
      OR: [{ name: textContains(name) }, { displayClass: textContains(name) }],
    },
    orderBy: { name: "asc" },
  });
}

async function findItem(
  prisma: PrismaClient,
  query: { id?: number | undefined; name?: string | undefined; type?: string | undefined },
) {
  if (query.id != null) return prisma.infobox.findUnique({ where: { id: query.id } });
  if (!query.name?.trim()) return null;
  const type = normalizeItemType(query.type);
  return prisma.infobox.findFirst({
    where: {
      name: { equals: query.name.trim(), mode: "insensitive" },
      ...(type ? { type: { equals: type, mode: "insensitive" } } : {}),
    },
    orderBy: { id: "asc" },
  });
}

function infoboxStats(row: {
  head1: string | null;
  head2: string | null;
  head3: string | null;
  head4: string | null;
  head5: string | null;
  head6: string | null;
  head7: string | null;
  head8: string | null;
  head9: string | null;
  subhead1: string | null;
  subhead2: string | null;
  subhead3: string | null;
  subhead4: string | null;
  subhead5: string | null;
  subhead6: string | null;
  subhead7: string | null;
  subhead8: string | null;
  subhead9: string | null;
  text1: string | null;
  text2: string | null;
  text3: string | null;
  text4: string | null;
  text5: string | null;
  text6: string | null;
  text7: string | null;
  text8: string | null;
  text9: string | null;
}): ItemDetails["stats"] {
  const stats: ItemDetails["stats"] = [];
  for (let index = 1; index <= 9; index += 1) {
    const heading = plainText(
      (row[`head${index}` as keyof typeof row] as string | null) ??
        (row[`subhead${index}` as keyof typeof row] as string | null),
    );
    const text = clippedPlain(row[`text${index}` as keyof typeof row] as string | null, 320);
    if (!heading && !text) continue;
    stats.push({ heading, text: text ?? "" });
  }
  return stats;
}

export type { CatalogKind, ResolvedCatalogRow };
