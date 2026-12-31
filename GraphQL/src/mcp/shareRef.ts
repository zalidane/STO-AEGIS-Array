import { isCollectionShareCode } from "../logic/collectionShareTokens.js";

/**
 * Accept a 12-character share code or a full share URL such as
 * `https://aegisarray.com/c/ep3dk8kuxr45`. Returns null when neither form matches.
 */
export function parseShareRef(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (isCollectionShareCode(trimmed)) return trimmed;

  const fromPath = codeFromPath(trimmed);
  if (fromPath) return fromPath;

  try {
    const url = new URL(trimmed);
    return codeFromPath(url.pathname);
  } catch {
    return null;
  }
}

function codeFromPath(path: string): string | null {
  const match = /(?:^|\/)c\/([23456789abcdefghjkmnpqrstuvwxyz]{12})(?:\/|$|\?|#)/i.exec(
    path.endsWith("/") ? path : `${path}/`,
  );
  const code = match?.[1]?.toLowerCase() ?? null;
  return code && isCollectionShareCode(code) ? code : null;
}
