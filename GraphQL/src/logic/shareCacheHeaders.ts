import type { ServerResponse } from "node:http";

export const SHARE_CACHE_CONTROL = "private, no-store";
export const SHARE_CDN_CACHE_CONTROL = "no-store";

const SHARE_OPERATIONS = new Set(["SharedCollection"]);

export function isShareGraphqlOperation(operationName: string | null | undefined): boolean {
  return typeof operationName === "string" && SHARE_OPERATIONS.has(operationName);
}

export function applyShareCacheHeaders(res: ServerResponse): void {
  res.setHeader("Cache-Control", SHARE_CACHE_CONTROL);
  res.setHeader("CDN-Cache-Control", SHARE_CDN_CACHE_CONTROL);
}

/**
 * Yoga plugin: a SharedCollection response must not sit in a CDN after the
 * owner revokes the code. Catalog queries are unchanged.
 */
export function createShareCachePlugin() {
  return {
    onParams({
      params,
      serverContext,
    }: {
      params: { operationName?: string | null };
      serverContext?: { res?: ServerResponse };
    }) {
      if (!isShareGraphqlOperation(params.operationName)) return;
      const res = serverContext?.res;
      if (res) applyShareCacheHeaders(res);
    },
    onResponse({
      request,
      response,
      serverContext,
    }: {
      request: Request;
      response: Response;
      serverContext?: { res?: ServerResponse; params?: { operationName?: string | null } };
    }) {
      const named = serverContext?.params?.operationName;
      const fromUrl = operationNameFromRequest(request);
      if (!isShareGraphqlOperation(named) && !isShareGraphqlOperation(fromUrl)) return;
      response.headers.set("Cache-Control", SHARE_CACHE_CONTROL);
      response.headers.set("CDN-Cache-Control", SHARE_CDN_CACHE_CONTROL);
      const res = serverContext?.res;
      if (res && !res.headersSent) applyShareCacheHeaders(res);
    },
  };
}

function operationNameFromRequest(request: Request): string | null {
  try {
    const url = new URL(request.url);
    return url.searchParams.get("operationName");
  } catch {
    return null;
  }
}
