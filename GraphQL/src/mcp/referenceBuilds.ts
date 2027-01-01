import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ReferenceBudget = "starter" | "economy" | "midrange" | "premium" | "signature";
export type ReferenceGearTier = "new" | "mid" | "endgame" | "whale";
export type ReferenceBuildType =
  | "exotic"
  | "dewSci"
  | "torpSci"
  | "energy-beam"
  | "energy-cannon"
  | "energy-mode"
  | "kinetic"
  | "carrier"
  | "tank"
  | "support"
  | "support-tank";

export type ReferenceBuild = {
  id: string;
  title: string;
  author: string;
  ship: string;
  url: string;
  buildType: ReferenceBuildType;
  budget: ReferenceBudget;
  gearTier: ReferenceGearTier;
  summary: string;
  guideIds: string[];
};

export type ReferenceBuildCatalog = {
  source: string;
  accessed: string;
  note: string;
  unreachable: string[];
  budgetSources: Record<string, string>;
  builds: ReferenceBuild[];
};

const CATALOG_PATH = resolveCatalogPath();

let cache: ReferenceBuildCatalog | null = null;

export function referenceBuildsUri(): string {
  return "aegis://reference-builds";
}

export function loadReferenceBuildCatalog(path = CATALOG_PATH): ReferenceBuildCatalog {
  if (cache && path === CATALOG_PATH) return cache;
  const parsed = JSON.parse(readFileSync(path, "utf8")) as ReferenceBuildCatalog;
  const catalog = {
    source: parsed.source,
    accessed: parsed.accessed,
    note: parsed.note,
    unreachable: parsed.unreachable ?? [],
    budgetSources: parsed.budgetSources ?? {},
    builds: parsed.builds.map(normalizeBuild),
  };
  if (path === CATALOG_PATH) cache = catalog;
  return catalog;
}

export function listReferenceBuilds(): ReferenceBuild[] {
  return loadReferenceBuildCatalog().builds;
}

export function referenceBuildsForGuide(guideId: string): ReferenceBuild[] {
  const needle = guideId.trim().toLowerCase();
  return listReferenceBuilds().filter((build) => build.guideIds.includes(needle));
}

export function referenceBuildCounts(): {
  total: number;
  byType: Record<string, number>;
  byBudget: Record<string, number>;
  byGearTier: Record<string, number>;
} {
  const builds = listReferenceBuilds();
  return {
    total: builds.length,
    byType: countBy(builds, (build) => build.buildType),
    byBudget: countBy(builds, (build) => build.budget),
    byGearTier: countBy(builds, (build) => build.gearTier),
  };
}

export function listReferenceBuildPayload() {
  const catalog = loadReferenceBuildCatalog();
  return {
    source: catalog.source,
    accessed: catalog.accessed,
    note: catalog.note,
    uri: referenceBuildsUri(),
    counts: referenceBuildCounts(),
    builds: catalog.builds,
  };
}

function resolveCatalogPath(): string {
  const candidates = [
    join(process.cwd(), "src/mcp/referenceBuilds.json"),
    join(process.cwd(), "GraphQL/src/mcp/referenceBuilds.json"),
  ];
  const found = candidates.find((path) => existsSync(path));
  if (!found) throw new Error("Reference build catalog was not found.");
  return found;
}

function normalizeBuild(build: ReferenceBuild): ReferenceBuild {
  if (!build.id || !build.url || !build.buildType || !build.budget || !build.gearTier) {
    throw new Error("Reference build catalog has an incomplete entry.");
  }
  return {
    ...build,
    guideIds: Array.isArray(build.guideIds) ? build.guideIds : [],
  };
}

function countBy(builds: ReferenceBuild[], key: (build: ReferenceBuild) => string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const build of builds) {
    const name = key(build);
    counts[name] = (counts[name] ?? 0) + 1;
  }
  return counts;
}
