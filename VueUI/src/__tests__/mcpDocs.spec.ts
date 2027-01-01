import { describe, expect, it } from "vitest";
import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";
import {
  MCP_DOCS_LEDE,
  MCP_DOCS_SECTIONS,
  MCP_ENDPOINT,
  mcpDocsTitle,
} from "@/logic/mcpDocs";

describe("MCP docs copy", () => {
  it("explains the endpoint, share links, and client setup without account wording", () => {
    expect(mcpDocsTitle()).toBe("Connect an AI agent");
    expect(MCP_ENDPOINT).toBe("https://aegisarray.com/mcp");
    expect(MCP_DOCS_LEDE).toMatch(/site user/i);
    expect(MCP_DOCS_LEDE).not.toMatch(/\baccount\b/i);

    const text = MCP_DOCS_SECTIONS.map((section) =>
      [section.title, ...section.paragraphs, section.code ?? ""].join(" "),
    ).join(" ");
    expect(text).toContain("https://aegisarray.com/mcp");
    expect(text).toMatch(/Sign in/);
    expect(text).toMatch(/share link/);
    expect(text).toMatch(/Radiation/);
    expect(text).toMatch(/Is the shared collection live/);
    expect(text).toMatch(/points at the site user/);
    expect(text).toMatch(/MCP responses are not cached/);
    expect(text).toMatch(/Signed-in edits save automatically/);
    expect(text).toMatch(/refresh my collection and rebuild/);
    expect(text).toContain(COLLECTION_SHARE_VISIBILITY_NOTE);
    expect(text.replace(/STO game accounts?/gi, "")).not.toMatch(/\baccount\b/i);
    expect(text).not.toMatch(/price/i);
    expect(MCP_DOCS_SECTIONS.map((section) => section.id)).toEqual([
      "endpoint",
      "share",
      "live",
      "claude",
      "chatgpt",
      "cursor",
      "prompts",
      "tools",
    ]);
    expect(text).toMatch(/get_build_guide/);
    expect(text).toMatch(/list_builds/);
    expect(text).toMatch(/saved builds/);
    expect(text).toMatch(/damage-mechanics/);
    expect(text).toMatch(/gear tier/);
    expect(text).toMatch(/shopping list/);
    expect(text).toMatch(/check in-game/);
    expect(text).toMatch(/survivability/);
    expect(text).toMatch(/cooldown reduction/);
    expect(text).toMatch(/Build guides/);
    expect(text).toMatch(/STOBetter/);
  });
});
