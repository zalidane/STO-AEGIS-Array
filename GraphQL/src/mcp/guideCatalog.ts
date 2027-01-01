import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeCatalogName, type CatalogRef, type CatalogRefKind } from "./guides.js";

const OUTPUT_DIR = resolveOutputDir();

type NameRow = { name?: unknown; Name?: unknown };

export function loadExtractorCatalogNames(): Record<CatalogRefKind, Set<string>> {
  return {
    item: namesFrom(join(OUTPUT_DIR, "Infobox.json")),
    trait: namesFrom(join(OUTPUT_DIR, "Traits.json")),
    starshipTrait: namesFrom(join(OUTPUT_DIR, "StarshipTraits.json")),
    traySkill: namesFrom(join(OUTPUT_DIR, "TraySkill.json")),
    setBonus: namesFrom(join(OUTPUT_DIR, "SetBonus.json")),
    ship: namesFrom(join(OUTPUT_DIR, "Ships.json")),
  };
}

export function unresolvedCatalogRefs(
  refs: readonly CatalogRef[],
  catalog = loadExtractorCatalogNames(),
): CatalogRef[] {
  return refs.filter((ref) => !catalog[ref.kind].has(normalizeCatalogName(ref.name)));
}

function resolveOutputDir(): string {
  const candidates = [
    join(process.cwd(), "../Extractor/output"),
    join(process.cwd(), "Extractor/output"),
  ];
  const found = candidates.find((dir) => existsSync(join(dir, "Infobox.json")));
  if (!found) throw new Error("Extractor catalog JSON was not found.");
  return found;
}

function namesFrom(path: string): Set<string> {
  const rows = JSON.parse(readFileSync(path, "utf8")) as NameRow[];
  const names = new Set<string>();
  for (const row of rows) {
    const raw = typeof row.name === "string" ? row.name : typeof row.Name === "string" ? row.Name : "";
    if (raw.trim()) names.add(normalizeCatalogName(raw));
  }
  return names;
}
