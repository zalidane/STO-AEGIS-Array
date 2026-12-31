import { decodeHtmlEntities } from "../logic/decodeHtmlEntities.js";
import { clipText } from "./limits.js";

const TAG = /<[^>]+>/g;

export function plainText(value: string | null | undefined): string | null {
  if (value == null) return null;
  const decoded = decodeHtmlEntities(value).replace(TAG, " ").replace(/\s+/g, " ").trim();
  return decoded || null;
}

export function clippedPlain(value: string | null | undefined, max?: number): string | null {
  return clipText(plainText(value), max);
}

export function containsInsensitive(haystack: string | null | undefined, needle: string): boolean {
  if (!haystack) return false;
  return haystack.toLowerCase().includes(needle.toLowerCase());
}
