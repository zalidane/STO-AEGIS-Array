import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { decodeHtmlEntities } from "../logic/decodeHtmlEntities.js";

export type GuideStatus = "draft" | "reviewed";

export type CatalogRefKind = "item" | "trait" | "starshipTrait" | "traySkill" | "setBonus" | "ship";

export type CatalogRef = {
  kind: CatalogRefKind;
  name: string;
};

export type BuildGuide = {
  id: string;
  title: string;
  status: GuideStatus;
  aliases: string[];
  keywords: string[];
  damageTypes: string[];
  shipRoles: string[];
  careerFit: string[];
  catalogRefs: CatalogRef[];
  body: string;
  uri: string;
};

const GUIDE_DIR = resolveGuideDir();

let cache: BuildGuide[] | null = null;

export function guideUri(id: string): string {
  return `aegis://guides/${id}`;
}

export function loadBuildGuides(dir = GUIDE_DIR): BuildGuide[] {
  if (cache && dir === GUIDE_DIR) return cache;
  const files = readdirSync(dir)
    .filter((name) => name.endsWith(".md"))
    .sort();
  const guides = files.map((name) => parseGuideMarkdown(readFileSync(join(dir, name), "utf8"), name));
  if (dir === GUIDE_DIR) cache = guides;
  return guides;
}

export function listBuildGuides(): Array<Omit<BuildGuide, "body" | "catalogRefs">> {
  return loadBuildGuides().map(({ body: _body, catalogRefs: _refs, ...summary }) => summary);
}

export function getBuildGuide(query: string): BuildGuide | null {
  const needle = query.trim().toLowerCase();
  if (!needle) return null;
  const guides = loadBuildGuides();
  const byId = guides.find((guide) => guide.id === needle);
  if (byId) return byId;
  const exact = guides.find((guide) => guideKeys(guide).includes(needle));
  if (exact) return exact;
  return (
    guides.find((guide) => guideKeys(guide).some((key) => key.includes(needle) || needle.includes(key))) ??
    null
  );
}

export function parseGuideMarkdown(raw: string, filename = "guide.md"): BuildGuide {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) throw new Error(`Guide ${filename} is missing front matter.`);
  const fields = parseFrontMatter(match[1] ?? "");
  const id = requiredString(fields, "id", filename);
  const title = requiredString(fields, "title", filename);
  const status = requiredString(fields, "status", filename);
  if (status !== "draft" && status !== "reviewed") {
    throw new Error(`Guide ${filename} status must be draft or reviewed.`);
  }
  return {
    id,
    title,
    status,
    aliases: stringList(fields.aliases),
    keywords: stringList(fields.keywords),
    damageTypes: stringList(fields.damageTypes),
    shipRoles: stringList(fields.shipRoles),
    careerFit: stringList(fields.careerFit),
    catalogRefs: catalogRefList(fields.catalogRefs, filename),
    body: (match[2] ?? "").trim(),
    uri: guideUri(id),
  };
}

function resolveGuideDir(): string {
  const candidates = [
    join(process.cwd(), "src/mcp/guides"),
    join(process.cwd(), "GraphQL/src/mcp/guides"),
  ];
  const found = candidates.find((dir) => existsSync(dir));
  if (!found) throw new Error("Build guide directory was not found.");
  return found;
}

function guideKeys(guide: BuildGuide): string[] {
  return [guide.id, guide.title, ...guide.aliases, ...guide.keywords, ...guide.damageTypes].map((value) =>
    value.toLowerCase(),
  );
}

function parseFrontMatter(raw: string): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  const lines = raw.split(/\r?\n/);
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (!line.trim()) {
      index += 1;
      continue;
    }
    const scalar = /^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/.exec(line);
    if (!scalar) throw new Error(`Invalid front matter line: ${line}`);
    const key = scalar[1] ?? "";
    const rest = (scalar[2] ?? "").trim();
    if (rest) {
      fields[key] = rest;
      index += 1;
      continue;
    }
    const items: unknown[] = [];
    index += 1;
    while (index < lines.length) {
      const itemLine = lines[index] ?? "";
      if (!itemLine.startsWith("  ")) break;
      const nested = /^  - kind:\s*(.+)$/.exec(itemLine);
      if (nested) {
        const kind = nested[1]?.trim() ?? "";
        index += 1;
        const nameLine = lines[index] ?? "";
        const nameMatch = /^    name:\s*(.+)$/.exec(nameLine);
        if (!nameMatch) throw new Error(`catalogRefs entry is missing name after ${kind}`);
        items.push({ kind, name: nameMatch[1]?.trim() ?? "" });
        index += 1;
        continue;
      }
      const listItem = /^  - (.+)$/.exec(itemLine);
      if (listItem) {
        items.push(listItem[1]?.trim() ?? "");
        index += 1;
        continue;
      }
      break;
    }
    fields[key] = items;
  }
  return fields;
}

function requiredString(fields: Record<string, unknown>, key: string, filename: string): string {
  const value = fields[key];
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`Guide ${filename} is missing ${key}.`);
  }
  return value.trim();
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0);
}

function catalogRefList(value: unknown, filename: string): CatalogRef[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`Guide ${filename} has an invalid catalogRefs entry.`);
    }
    const row = entry as { kind?: unknown; name?: unknown };
    if (typeof row.kind !== "string" || typeof row.name !== "string") {
      throw new Error(`Guide ${filename} has an invalid catalogRefs entry.`);
    }
    if (!isCatalogRefKind(row.kind)) {
      throw new Error(`Guide ${filename} has unknown catalog kind ${row.kind}.`);
    }
    return { kind: row.kind, name: row.name };
  });
}

function isCatalogRefKind(value: string): value is CatalogRefKind {
  return (
    value === "item" ||
    value === "trait" ||
    value === "starshipTrait" ||
    value === "traySkill" ||
    value === "setBonus" ||
    value === "ship"
  );
}

export function normalizeCatalogName(name: string): string {
  return decodeHtmlEntities(name).replace(/\s+/g, " ").trim().toLowerCase();
}
