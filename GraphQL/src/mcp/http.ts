import type { IncomingMessage, ServerResponse } from "node:http";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler, type NodeIncomingMessageLike } from "@modelcontextprotocol/node";
import { createShareLookupLimit } from "../logic/shareLookupLimit.js";
import { logger } from "../logic/logger.js";
import { MCP_RATE_MAX, MCP_RATE_WINDOW_MS } from "./limits.js";
import { createAegisMcpServer } from "./server.js";
import type { McpToolDeps } from "./tools.js";

export const MCP_CACHE_CONTROL = "private, no-store";
export const MCP_CDN_CACHE_CONTROL = "no-store";

const ALLOW_HEADERS = [
  "Content-Type",
  "Accept",
  "Authorization",
  "MCP-Protocol-Version",
  "MCP-Session-Id",
  "Last-Event-ID",
  "Mcp-Method",
  "Mcp-Name",
].join(", ");

export function isMcpPath(pathname: string): boolean {
  return pathname === "/mcp" || pathname === "/mcp/";
}

export function createMcpHttpHandler(deps: McpToolDeps): {
  handle: (req: IncomingMessage, res: ServerResponse) => Promise<boolean>;
  close: () => Promise<void>;
} {
  const limiter = createShareLookupLimit({
    windowMs: MCP_RATE_WINDOW_MS,
    max: MCP_RATE_MAX,
  });
  const handler = createMcpHandler(() => createAegisMcpServer(deps), {
    responseMode: "json",
  });
  const nodeHandler = toNodeHandler(handler, {
    onerror(error) {
      logger.error({ msg: "mcp_handler_error", error: error.message });
    },
  });

  return {
    async handle(req, res) {
      const url = requestUrl(req);
      if (!isMcpPath(url.pathname)) return false;

      applyCors(req, res);
      applyNoStore(res);

      if (req.method === "OPTIONS") {
        res.statusCode = 204;
        res.end();
        return true;
      }

      if (!originAllowed(req.headers.origin)) {
        res.statusCode = 403;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "origin_not_allowed" }));
        return true;
      }

      if (!limiter.allow(clientKey(req))) {
        res.statusCode = 429;
        res.setHeader("Content-Type", "application/json");
        res.setHeader("Retry-After", "60");
        res.end(JSON.stringify({ error: "rate_limited" }));
        return true;
      }

      await nodeHandler(req as unknown as NodeIncomingMessageLike, res);
      return true;
    },
    close: () => handler.close(),
  };
}

export function originAllowed(origin: string | undefined): boolean {
  if (!origin) return true;
  try {
    const url = new URL(origin);
    if (url.protocol === "https:") return true;
    if (url.protocol !== "http:") return false;
    return url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]";
  } catch {
    return false;
  }
}

function applyCors(req: IncomingMessage, res: ServerResponse): void {
  const origin = typeof req.headers.origin === "string" ? req.headers.origin : "";
  if (origin && originAllowed(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", ALLOW_HEADERS);
  res.setHeader(
    "Access-Control-Expose-Headers",
    "MCP-Session-Id, MCP-Protocol-Version, Mcp-Method, Mcp-Name",
  );
  res.setHeader("Access-Control-Max-Age", "86400");
}

function applyNoStore(res: ServerResponse): void {
  res.setHeader("Cache-Control", MCP_CACHE_CONTROL);
  res.setHeader("CDN-Cache-Control", MCP_CDN_CACHE_CONTROL);
}

function clientKey(req: IncomingMessage): string {
  const forwarded = headerValue(req.headers["x-forwarded-for"]);
  const first = forwarded?.split(",")[0]?.trim();
  if (first) return first;
  const realIp = headerValue(req.headers["x-real-ip"]);
  if (realIp) return realIp;
  return req.socket.remoteAddress ?? "unknown";
}

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

function requestUrl(req: IncomingMessage): URL {
  return new URL(req.url ?? "/", "http://localhost");
}
