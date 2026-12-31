/** Page size defaults keep tool JSON small enough for an LLM context window. */
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 25;
export const MAX_TEXT_CHARS = 280;
export const MAX_INFOBOX_BLOCKS = 9;
export const MCP_RATE_WINDOW_MS = 60_000;
export const MCP_RATE_MAX = 400;

export function clampPageSize(value: number | undefined): number {
  if (value == null || !Number.isFinite(value)) return DEFAULT_PAGE_SIZE;
  return Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(value)));
}

export function clampPage(value: number | undefined): number {
  if (value == null || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.floor(value));
}

export function paginate<T>(
  rows: readonly T[],
  page: number,
  pageSize: number,
): {
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
  items: T[];
} {
  const total = rows.length;
  const pageCount = total === 0 ? 0 : Math.ceil(total / pageSize);
  const start = (page - 1) * pageSize;
  return {
    page,
    pageSize,
    total,
    pageCount,
    items: rows.slice(start, start + pageSize),
  };
}

export function clipText(value: string | null | undefined, max = MAX_TEXT_CHARS): string | null {
  if (value == null) return null;
  const trimmed = value.replace(/\s+/g, " ").trim();
  if (!trimmed) return null;
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}
