import assert from "node:assert/strict";
import { createServer } from "node:http";
import { describe, it } from "node:test";
import { createMemorySiteCollectionRepository } from "../auth/collectionRepository.js";
import { createMemoryCollectionShareRepository } from "../auth/collectionShareRepository.js";
import { createMcpHttpHandler, originAllowed } from "./http.js";
import { createMemoryMcpCatalog, sampleScienceShip } from "./memoryCatalog.js";

async function withServer(
  run: (base: string) => Promise<void>,
): Promise<void> {
  const mcp = createMcpHttpHandler({
    catalog: createMemoryMcpCatalog({ ships: [sampleScienceShip()] }),
    shares: createMemoryCollectionShareRepository(),
    collections: createMemorySiteCollectionRepository(),
  });
  const server = createServer((req, res) => {
    void mcp.handle(req, res).then((handled) => {
      if (!handled) {
        res.statusCode = 404;
        res.end();
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("no port");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await mcp.close();
    await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

describe("MCP HTTP", () => {
  it("allows missing origins and https origins, and rejects opaque origins", () => {
    assert.equal(originAllowed(undefined), true);
    assert.equal(originAllowed("https://claude.ai"), true);
    assert.equal(originAllowed("http://localhost:6274"), true);
    assert.equal(originAllowed("null"), false);
    assert.equal(originAllowed("http://evil.example"), false);
  });

  it("answers CORS preflight and serves tools/list over Streamable HTTP", async () => {
    await withServer(async (base) => {
      const preflight = await fetch(`${base}/mcp`, {
        method: "OPTIONS",
        headers: {
          Origin: "https://claude.ai",
          "Access-Control-Request-Method": "POST",
        },
      });
      assert.equal(preflight.status, 204);
      assert.equal(preflight.headers.get("access-control-allow-origin"), "https://claude.ai");
      assert.equal(preflight.headers.get("cache-control"), "private, no-store");

      const listed = await mcpRpc(base, {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-03-26",
          capabilities: {},
          clientInfo: { name: "test", version: "0" },
        },
      });
      assert.equal(listed.status, 200);
      const initialized = await readRpc(listed);
      const serverInfo = initialized.result.serverInfo as { name: string };
      assert.equal(serverInfo.name, "aegis-array");
      assert.match(String(initialized.result.instructions ?? ""), /get_build_guide/);
      assert.match(String(initialized.result.instructions ?? ""), /damage-mechanics/);
      assert.match(String(initialized.result.instructions ?? ""), /list_builds/);
      assert.match(String(initialized.result.instructions ?? ""), /gear tier/);
      assert.match(String(initialized.result.instructions ?? ""), /1-3 next-tier upgrade targets/);
      assert.match(String(initialized.result.instructions ?? ""), /shopping list/);
      assert.match(String(initialized.result.instructions ?? ""), /survivability/);
      assert.match(String(initialized.result.instructions ?? ""), /cooldown reduction/);
      assert.match(String(initialized.result.instructions ?? ""), /STOBetter/);

      const tools = await mcpRpc(base, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
      const toolBody = await readRpc(tools);
      const names = (toolBody.result.tools as Array<{ name: string }>).map((tool) => tool.name);
      assert.deepEqual(names.sort(), [
        "check_build",
        "get_build",
        "get_build_guide",
        "get_collection",
        "get_item",
        "get_set_bonus",
        "get_ship",
        "list_build_guides",
        "list_builds",
        "search_catalog",
      ]);

      const ship = await mcpRpc(base, {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "get_ship", arguments: { name: "Batlh Intel Science Vessel" } },
      });
      const shipBody = await readRpc(ship);
      const content = shipBody.result.content as Array<{ text: string }>;
      const text = content[0]?.text ?? "";
      assert.match(text, /Batlh Intel Science Vessel/);
    });
  });

  it("rejects a disallowed Origin", async () => {
    await withServer(async (base) => {
      const response = await fetch(`${base}/mcp`, {
        method: "POST",
        headers: {
          Origin: "http://evil.example",
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
      });
      assert.equal(response.status, 403);
    });
  });
});

async function mcpRpc(base: string, body: unknown): Promise<Response> {
  return fetch(`${base}/mcp`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify(body),
  });
}

async function readRpc(response: Response): Promise<{ result: Record<string, unknown> }> {
  const text = await response.text();
  if (text.startsWith("event:") || text.includes("data:")) {
    const line = text.split("\n").find((entry) => entry.startsWith("data:"));
    return JSON.parse(line?.slice(5).trim() ?? "{}") as { result: Record<string, unknown> };
  }
  return JSON.parse(text) as { result: Record<string, unknown> };
}
