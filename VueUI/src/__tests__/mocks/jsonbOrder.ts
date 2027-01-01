/** Postgres JSONB stores object keys by length, then lexicographically. */
export function jsonbOrder(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(jsonbOrder);
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort(
    (left, right) => left.length - right.length || (left < right ? -1 : left > right ? 1 : 0),
  );
  const next: Record<string, unknown> = {};
  for (const key of keys) next[key] = jsonbOrder(record[key]);
  return next;
}
