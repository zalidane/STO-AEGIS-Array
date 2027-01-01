import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";

export const MCP_DOCS_TITLE = "Connect an AI agent";
export const MCP_ENDPOINT = "https://aegisarray.com/mcp";

export type McpDocsSection = {
  id: string;
  title: string;
  paragraphs: string[];
  code?: string;
};

export function mcpDocsTitle(): string {
  return MCP_DOCS_TITLE;
}

export const MCP_DOCS_LEDE =
  "A site user can connect Claude, ChatGPT, Cursor, or another MCP client to AEGIS Array. The agent looks up catalog data and, when you give it a share link, your collection. The agent does the build reasoning.";

export const MCP_DOCS_SECTIONS: McpDocsSection[] = [
  {
    id: "endpoint",
    title: "Endpoint",
    paragraphs: [
      "Point the client at the Streamable HTTP endpoint below. Catalog tools work without signing in. Collection tools need a view-only share link, not a sign-in session.",
    ],
    code: MCP_ENDPOINT,
  },
  {
    id: "share",
    title: "Make a share link",
    paragraphs: [
      "Sign in, open Collection, and turn on the view-only share link. Copy the link, which looks like https://aegisarray.com/c/ followed by a short code. Sharing is off until you turn it on.",
      "Paste that link, or just the code, into the agent. Anyone with a live link can read the shared collection. Turn the link off or make a new one from Collection when you want the old code to stop working. A revoked or unknown code returns not-found.",
      "The share does not include site-user identity. Signed out, the collection stays in this browser and cannot be shared.",
      COLLECTION_SHARE_VISIBILITY_NOTE,
    ],
  },
  {
    id: "live",
    title: "Is the shared collection live?",
    paragraphs: [
      "The share link is live: it is only a code that points at the site user. Each time an agent calls a collection tool, the server reads the current saved collection, so changes show up on the next call. MCP responses are not cached.",
      "Current means the last save. Signed-in edits save automatically.",
      "An agent already in a conversation keeps what it read earlier, so after changing your collection, ask it to re-read your collection (for example, 'refresh my collection and rebuild').",
    ],
  },
  {
    id: "claude",
    title: "Claude",
    paragraphs: [
      "In Claude, add a custom connector or remote MCP server and use the endpoint URL. After it connects, paste a share link and ask for a build.",
    ],
    code: `{
  "mcpServers": {
    "aegis-array": {
      "url": "https://aegisarray.com/mcp"
    }
  }
}`,
  },
  {
    id: "chatgpt",
    title: "ChatGPT",
    paragraphs: [
      "In ChatGPT, add a remote MCP server or connector and set the server URL to the endpoint. Then ask it to use your share link.",
    ],
    code: "Server URL: https://aegisarray.com/mcp",
  },
  {
    id: "cursor",
    title: "Cursor",
    paragraphs: [
      "Add this to Cursor MCP settings. The same url field works for other Streamable HTTP clients.",
    ],
    code: `{
  "mcpServers": {
    "aegis-array": {
      "url": "https://aegisarray.com/mcp"
    }
  }
}`,
  },
  {
    id: "prompts",
    title: "Example prompts",
    paragraphs: [
      "Build me a radiation damage-focused science vessel using the equipment in my collection. Share link: https://aegisarray.com/c/<code>",
      "Which of my owned science consoles mention Radiation, and which science vessel in this share has the most science console slots?",
      "Check this loadout against the ship slots and my share: ...",
    ],
  },
  {
    id: "tools",
    title: "What the agent can look up",
    paragraphs: [
      "search_catalog finds ships, items, traits, starship traits, and set bonuses. Item hits include obtain, source, shipGranted, and grantedByShips. obtain is check in-game when the catalog does not name a source. get_item, get_ship, and get_set_bonus return details. get_collection reads one captain from a share, grouped like the share page, including hull grants labeled from a ship. list_builds and get_build read saved builds on that share. check_build reports gear that does not fit or is not owned, can validate a saved build by id, and warns when a tray has no known self-heals.",
      "The prompt build_ship walks an agent through those lookups. Responses are paginated so they stay small.",
      "If a request names a damage type or playstyle, the agent can call get_build_guide. Energy weapons resolve to the energy-weapons guide. DEWSci resolves to the dew-sci guide. Torpedoes resolve to the torpedoes guide. For general comparisons, it can ask for the damage-mechanics guide. For heals and recharge, it can ask for the survivability guide. Those guides include STOBetter intro-build references by damage type and budget. The agent should point to a matching baseline, then adapt it to the share, the three-pillar balance, and the shopping list. The agent should infer the player's gear tier from the share, or ask if there is no share, ask or infer solo versus group and difficulty, default to a balance of survivability, damage, and cooldown reduction, then return an owned-item build, a shopping list of unowned obtainable upgrades, and 1-3 next-tier targets. The public notes are on the Build guides page.",
    ],
  },
];
