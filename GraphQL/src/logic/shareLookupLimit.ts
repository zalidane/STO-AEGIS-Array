/**
 * In-process cap on public share-code lookups. Codes already have high
 * entropy; this slows a guesser on one GraphQL instance. A second instance
 * has its own counter, which is still enough to make scanning impractical.
 */

export const SHARE_LOOKUP_WINDOW_MS = 60_000;
export const SHARE_LOOKUP_MAX = 30;

type Bucket = { count: number; resetAt: number };

export function createShareLookupLimit(options?: {
  windowMs?: number;
  max?: number;
  now?: () => number;
}) {
  const windowMs = options?.windowMs ?? SHARE_LOOKUP_WINDOW_MS;
  const max = options?.max ?? SHARE_LOOKUP_MAX;
  const now = options?.now ?? Date.now;
  const buckets = new Map<string, Bucket>();

  return {
    allow(key: string): boolean {
      const stamp = now();
      const current = buckets.get(key);
      if (!current || stamp >= current.resetAt) {
        buckets.set(key, { count: 1, resetAt: stamp + windowMs });
        return true;
      }
      if (current.count >= max) return false;
      current.count += 1;
      return true;
    },
  };
}

export function shareLookupClientKey(request: Request | undefined): string {
  if (!request) return "unknown";
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
