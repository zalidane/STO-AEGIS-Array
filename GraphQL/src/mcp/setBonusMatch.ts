import { decodeHtmlEntities } from "../logic/decodeHtmlEntities.js";

const MIN_SET_NAME_LENGTH = 6;

export type SetBonusMatchSource = {
  name: string;
  setPage?: string | null;
  members?: string | null;
};

export function parseSetMembers(members: string | null | undefined): string[] {
  if (!members?.trim()) return [];
  return members
    .split(/\r?\n|;/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function itemMatchesMemberPattern(itemName: string, pattern: string): boolean {
  const item = stripMarkSuffix(itemName).toLowerCase();
  const glob = decodeHtmlEntities(pattern).replace(/\s+/g, " ").trim().toLowerCase();
  if (!glob) return false;
  if (!glob.includes("*")) {
    return item === glob || item.startsWith(`${glob} `);
  }
  const regex = new RegExp(`^${escapeRegex(glob).replace(/\\\*/g, ".*")}$`, "i");
  return regex.test(item);
}

export function itemBelongsToSet(itemName: string, set: SetBonusMatchSource): boolean {
  const patterns = parseSetMembers(set.members);
  if (patterns.length > 0) {
    return patterns.some((pattern) => itemMatchesMemberPattern(itemName, pattern));
  }
  return itemNameContainsSet(itemName, set.name) || itemNameContainsSet(itemName, set.setPage);
}

function itemNameContainsSet(itemName: string, setName: string | null | undefined): boolean {
  const item = itemName.trim().toLowerCase();
  const set = setName?.trim().toLowerCase() ?? "";
  if (!item || set.length < MIN_SET_NAME_LENGTH) return false;
  return item.includes(set);
}

function stripMarkSuffix(name: string): string {
  return decodeHtmlEntities(name)
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+Mk\s+[IVX∞0-9]+.*$/i, "");
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
