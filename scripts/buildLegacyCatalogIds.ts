/**
 * Build the static old-id → wiki-name tables used to repair collection saves
 * after the Nov 22 2026 production Postgres rebuild.
 *
 * Run from the repo root:
 *   npx tsx scripts/buildLegacyCatalogIds.ts
 *
 * Ships. Each committed Ships.json before the rebuild was loaded into a
 * database whose id sequence was NOT restarted, so every row in that file
 * received `id = offset + index` (1-based). Offsets are the ones that match
 * the owner's backup, not a blind sum of file lengths:
 *   Aug 4  5e0af473  offset 0     (796 ships; id 127 Denorios, id 590 Paradox)
 *   Aug 23 2ca56eb0  offset 796    (id 974 = index 178 Kar'Fi)
 *   Sep 23 924dc513  offset 1592   (id 1694 = index 102 Constitution Pilot)
 *   Nov 17 33814946  offset 2393   (Yeager 3196, Curry 2502, Midway 2901, Vidiian 3164)
 * Aug 4 + Aug 23 lengths sum to 1593, one higher than the Sep 23 offset.
 * Id 1593 is therefore claimed by both the last Aug 23 row and the first
 * Sep 23 row. Later era wins; the collision is recorded in the JSON.
 *
 * Starship traits. The importer upserts by name, so the first time a name
 * is inserted it keeps that id. Rank expansion (0b84c28, Oct 3) did not
 * exist for the Aug 4 import. Replaying "the first import, including rank
 * expansion" means: assign Aug 4 rows in file order, then append names that
 * expandStarshipTraitRanks adds, then let the Aug 23 and Nov 17 files append
 * only names not already stored. Entwined Tactical Matrices stays at its
 * raw first-import id, which is the current expanded index of Energy
 * Monopoly — the verified "wrong row" symptom. Personal traits are not
 * emitted; Traits.json is unchanged across this history.
 */
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { expandStarshipTraitRanks } from "../Extractor/src/importers/expandStarshipTraitRanks.ts";
import { decodeHtmlEntities } from "../Extractor/src/utils/decodeHtmlEntities.ts";

const ROOT = resolve(import.meta.dirname, "..");
const OUT = resolve(
  ROOT,
  "VueUI/src/logic/collection/legacyCatalogIds.json",
);

const SHIP_ERAS = [
  {
    id: "2026-08-04",
    commit: "5e0af473be37eeea81aba05343aad969bd1dffad",
    offset: 0,
    confidence:
      "High. File length 796. Backup ids 127 and 590 are Denorios and Paradox at index+1.",
  },
  {
    id: "2026-08-23",
    commit: "2ca56eb0992b1b8ad28d18d5c8acc4289f639855",
    offset: 796,
    confidence:
      "High for the verified anchor (974 = index 178, Fek'Ihri Kar'Fi Battle Carrier). The whole file was numbered from this offset, which only happens if that import inserted every row instead of upserting the Aug 4 ids in place.",
  },
  {
    id: "2026-09-23",
    commit: "924dc5135eaac4bc76834af2b67fcf968c8d9c20",
    offset: 1592,
    confidence:
      "High for the verified anchor (1694 = index 102, Constitution Pilot Multi-Mission Cruiser). Offset is 1 below 796+797. Id 1593 collides with the last Aug 23 row; the later era is kept.",
  },
  {
    id: "2026-11-17",
    commit: "3381494684e4a8ea1907afee31eb38670deea139",
    offset: 2393,
    confidence:
      "High. Four anchors from commit 25ad26c match index+2393: Yeager 3196, Curry 2502, Midway 2901, Vidiian 3164. 1592+801 = 2393, so this offset agrees with the Sep 23 file once the Aug 23 shortfall is accepted.",
  },
] as const;

const TRAIT_COMMITS = [
  ["2026-08-04", "5e0af473be37eeea81aba05343aad969bd1dffad"],
  ["2026-08-23", "2ca56eb0992b1b8ad28d18d5c8acc4289f639855"],
  ["2026-11-17", "3381494684e4a8ea1907afee31eb38670deea139"],
] as const;

const SHIP_ANCHORS: Record<string, string> = {
  "127": "Denorios Bajoran Interceptor",
  "590": "Paradox Temporal Dreadnought",
  "974": "Fek'Ihri Kar'Fi Battle Carrier",
  "1694": "Constitution Pilot Multi-Mission Cruiser",
  "2502": "Curry Temporal Multi-Mission Science Vessel",
  "2901": "Midway Command Flight Deck Carrier",
  "3164": "Vidiian Science Warship",
  "3196": "Yeager Miracle Worker Escort",
};

type CargoRow = Record<string, unknown> & { name: string };

function gitJson(rev: string, path: string): CargoRow[] {
  const raw = execSync(`git show ${rev}:${path}`, {
    cwd: ROOT,
    maxBuffer: 64 * 1024 * 1024,
  }).toString();
  return JSON.parse(raw) as CargoRow[];
}

function catalogName(value: unknown): string {
  return decodeHtmlEntities(String(value ?? ""))
    .replace(/\s+/g, " ")
    .trim();
}

function shipNamesAt(rev: string): string[] {
  return gitJson(rev, "Extractor/output/Ships.json").map((row) =>
    catalogName(row.name),
  );
}

function traitRowsAt(rev: string): CargoRow[] {
  return gitJson(rev, "Extractor/output/StarshipTraits.json").map((row) => ({
    ...row,
    name: String(row.name ?? ""),
  }));
}

const shipEras = SHIP_ERAS.map((era) => {
  const names = shipNamesAt(era.commit);
  return { ...era, count: names.length, names };
});

const shipById = new Map<number, string>();
const boundary: Array<{ id: number; kept: string; overwritten: string }> = [];
for (const era of shipEras) {
  era.names.forEach((name, index) => {
    const id = era.offset + index + 1;
    const previous = shipById.get(id);
    if (previous && previous !== name) {
      boundary.push({ id, overwritten: previous, kept: name });
    }
    shipById.set(id, name);
  });
}

for (const [id, name] of Object.entries(SHIP_ANCHORS)) {
  const actual = shipById.get(Number(id));
  if (actual !== name) {
    throw new Error(`Ship anchor ${id} is ${actual ?? "missing"}, expected ${name}`);
  }
}

const traitById = new Map<number, string>();
const traitIdByName = new Map<string, number>();
let nextTraitId = 1;
const traitPasses: Array<{ label: string; added: number }> = [];

function ingestTraits(label: string, rows: readonly CargoRow[], expand: boolean) {
  const list = expand ? expandStarshipTraitRanks(rows) : rows;
  let added = 0;
  for (const row of list) {
    const name = catalogName(row.name);
    if (!name || traitIdByName.has(name)) continue;
    traitIdByName.set(name, nextTraitId);
    traitById.set(nextTraitId, name);
    nextTraitId += 1;
    added += 1;
  }
  traitPasses.push({ label, added });
}

for (const [label, commit] of TRAIT_COMMITS) {
  const rows = traitRowsAt(commit);
  ingestTraits(`${label} file order`, rows, false);
  ingestTraits(`${label} rank expansion`, rows, true);
}

const currentExpanded = expandStarshipTraitRanks(
  traitRowsAt("HEAD"),
);
const currentIdByName = new Map<string, number>();
let currentNext = 1;
for (const row of currentExpanded) {
  const name = catalogName(row.name);
  if (!name || currentIdByName.has(name)) continue;
  currentIdByName.set(name, currentNext);
  currentNext += 1;
}

const entwinedId = traitIdByName.get("Entwined Tactical Matrices") ?? null;
const energyCurrentId = currentIdByName.get("Energy Monopoly") ?? null;
if (entwinedId == null || energyCurrentId == null) {
  throw new Error(
    `Missing trait anchor Entwined=${entwinedId} Energy Monopoly current=${energyCurrentId}`,
  );
}
if (entwinedId !== energyCurrentId) {
  throw new Error(
    `Entwined old id ${entwinedId} does not equal Energy Monopoly's current id ${energyCurrentId}`,
  );
}

const traitsRecord: Record<string, string> = {};
for (const [id, name] of traitById) traitsRecord[String(id)] = name;

const document = {
  generatedBy: "scripts/buildLegacyCatalogIds.ts",
  cutoff: "2026-11-22T06:00:00.000Z",
  cutoffNote:
    "2026-11-22 00:00 America/Chicago (CST, UTC-6). Entries collected at or after this instant keep their ids. The owner re-collected ships on Nov 28 under the rebuilt numbering.",
  ships: {
    note:
      "old id = offset + 1-based index in that era's Ships.json. Names are HTML-decoded, which is how Postgres stores them. A later era overwrites an id both eras claim.",
    eras: shipEras.map(({ names: _names, ...era }) => era),
    boundary,
    byId: Object.fromEntries(
      [...shipById.entries()].sort((a, b) => a[0] - b[0]).map(([id, name]) => [String(id), name]),
    ),
  },
  starshipTraits: {
    note:
      "First insert of each decoded name wins. Each committed file is ingested in order, then again through expandStarshipTraitRanks so Improved/Superior rows exist. Personal traits are intentionally absent.",
    passes: traitPasses,
    entwinedId,
    energyMonopolyCurrentId: energyCurrentId,
    byId: traitsRecord,
  },
};

writeFileSync(OUT, `${JSON.stringify(document, null, 2)}\n`);

console.log(`Wrote ${OUT}`);
console.log(
  `Ships ${shipById.size} across ${shipEras.length} eras; boundary ids ${boundary.map((row) => row.id).join(", ") || "none"}`,
);
console.log(
  `Starship traits ${traitById.size}; Entwined old id ${entwinedId} = Energy Monopoly current id ${energyCurrentId}`,
);
for (const pass of traitPasses) {
  console.log(`  ${pass.label}: +${pass.added}`);
}
