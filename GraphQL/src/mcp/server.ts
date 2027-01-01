import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { getBuildGuide, listBuildGuides, loadBuildGuides } from "./guides.js";
import {
  listReferenceBuildPayload,
  referenceBuildsForGuide,
  referenceBuildsUri,
} from "./referenceBuilds.js";
import {
  checkBuildTool,
  getCollectionTool,
  getItemTool,
  getSetBonusTool,
  getShipTool,
  getBuildTool,
  listBuildsTool,
  searchCatalogTool,
  type McpToolDeps,
  type ToolResult,
} from "./tools.js";

export const MCP_SERVER_INSTRUCTIONS = [
  "AEGIS Array MCP supplies catalog lookups and, with a share code, a site user's saved collection. The agent does the build reasoning.",
  "Get the collection first with get_collection.",
  "When the site user asks to review or improve an existing build, call list_builds and get_build first.",
  "If the request names a damage type or playstyle, call get_build_guide before picking gear. 'radiation' resolves to the radiation guide. 'dew', 'beams', or 'cannons' resolve to the energy-weapons guide. 'dew-sci' or 'dew sci' resolve to the dew-sci guide. 'torpedo' or 'kinetic' resolve to the torpedoes guide.",
  "Use the STOBetter intro-build references from list_build_guides or get_build_guide as high-damage and budget baselines. Point the player to a matching baseline for their damage type and budget, then adapt it to the collection with the three-pillar balance and the shopping list. Do not copy a STOBetter loadout wholesale. Older r/stobuilds posts from Seasons 11.5-13 are historical; prefer STOBetter when they disagree.",
  "Call get_build_guide with 'survivability' before finishing a tray. Default to a balance of survivability, damage, and cooldown reduction.",
  "Ask or infer play context: solo or group, and Normal, Advanced, or Elite. Solo and higher difficulty need more survival tools.",
  "Always include at least two heal or resist tools, more for solo or Advanced and Elite. Do not give up every heal for damage.",
  "State the damage-versus-survivability trade-off and which pillar balance the suggestion uses: balanced, solo-safe, or high-end / max performance.",
  "Offer a max-damage versus solo-safe variant when relevant. A high-end skew toward damage plus cooldown reduction is for when the player asks or the collection and play context suggest it. Never ignore cooldown reduction.",
  "For general build comparisons, categories, crit, accuracy, or choosing between two items, call get_build_guide with 'damage-mechanics' or 'mechanics'.",
  "Infer the player's gear tier from get_collection. If there is no share, ask. Suggest from the matching guide tier, using owned items first.",
  "Use the guide's search hints with search_catalog and ownedOnly true for the seated build.",
  "Also search worthwhile unowned items with ownedOnly false. Read obtain, source, shipGranted, and grantedByShips from search_catalog or get_item.",
  "Check the ship's seating and slots with get_ship.",
  "Finish with check_build.",
  "Return three parts: a build from owned items, a shopping list of non-owned obtainable upgrades ranked by impact, and 1-3 next-tier upgrade targets.",
  "Shopping-list entries are items that do not come from a ship, such as lockbox, exchange, event, reputation, fleet, or mission gear. Each entry needs the item, slot or role, why it helps, obtain, and tier.",
  "Keep owned items in the main build. Do not drop a good non-ship item just because it is not ship-granted.",
  "Keep promo or very-hard-to-obtain items off the shopping list unless the player asks, or mark them optional.",
  "If obtain is check in-game, say check in-game. Do not invent a store.",
  "Do not seat unowned gear in the main build. Label shopping-list items unowned.",
].join(" ");

const kindSchema = z.enum(["ship", "item", "trait", "starshipTrait", "setBonus"]);

export function createAegisMcpServer(deps: McpToolDeps): McpServer {
  const server = new McpServer(
    {
      name: "aegis-array",
      version: "1.0.0",
    },
    { instructions: MCP_SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    "search_catalog",
    {
      title: "Search catalog",
      description:
        "Search ships, items, traits, starship traits, or set bonuses. Filter by kind, faction, item or console type, damage type such as Radiation, and free text. Item hits include who, source, obtain, shipGranted, and grantedByShips. Ship hits include catalog cost. Trait hits include source or obtained when the catalog has them. obtain is check in-game when the catalog does not name a source. Set ownedOnly with a collection share code or share URL to keep only rows that captain owns, including hull grants labeled from a ship. Results are paginated.",
      inputSchema: z.object({
        kind: kindSchema.optional().describe("Catalog kind. Defaults to item."),
        text: z.string().optional().describe("Name or body text to match."),
        faction: z.string().optional().describe("Ship faction, or item who-text."),
        type: z
          .string()
          .optional()
          .describe("Ship type such as Science Vessel, or item/console type such as science console."),
        damageType: z
          .string()
          .optional()
          .describe("Damage word to match in names and infobox text, for example Radiation or Phaser."),
        ownedOnly: z.boolean().optional().describe("When true, keep only rows owned on the share."),
        share: z
          .string()
          .optional()
          .describe("Share code or https://aegisarray.com/c/<code> URL. Required when ownedOnly is true."),
        captain: z.string().optional().describe("Captain name on the share. Defaults to the active captain."),
        page: z.number().int().positive().optional(),
        pageSize: z.number().int().positive().max(25).optional(),
      }),
    },
    async (input) => toolResult(await searchCatalogTool(deps, input)),
  );

  server.registerTool(
    "get_item",
    {
      title: "Get item",
      description:
        "Full item details: type, rarity, bind, boundWhen, who, equip limit, infobox stats, linked modifiers, and set-bonus membership. Also returns grantedByShips, source, obtain, and shipGranted. obtain is check in-game when the catalog does not name a ship grant or other source. Look up by id or by name plus optional type.",
      inputSchema: z.object({
        id: z.number().int().optional(),
        name: z.string().optional(),
        type: z.string().optional(),
      }),
    },
    async (input) => toolResult(await getItemTool(deps, input)),
  );

  server.registerTool(
    "get_ship",
    {
      title: "Get ship",
      description:
        "Ship seating, specialization seats, weapon slots, console counts, hangars, secondary deflector, unique console, experimental weapon, starship traits, catalog cost, and upgrade slot notes.",
      inputSchema: z.object({
        id: z.number().int().optional(),
        name: z.string().optional().describe("Wiki or display ship name."),
      }),
    },
    async (input) => toolResult(await getShipTool(deps, input)),
  );

  server.registerTool(
    "get_set_bonus",
    {
      title: "Get set bonus",
      description: "Set bonus members, required piece count, passives, procs, and abilities.",
      inputSchema: z.object({
        id: z.number().int().optional(),
        name: z.string().optional(),
      }),
    },
    async (input) => toolResult(await getSetBonusTool(deps, input)),
  );

  server.registerTool(
    "get_collection",
    {
      title: "Get shared collection",
      description:
        "Read a view-only collection share. Pass a share code or full /c/<code> URL. Returns captains and one tab of owned ships, traits, starship traits, or items, grouped like the share page. Hull-grant items and starship traits are labeled from <ship>. Results reflect the live saved collection and should be re-fetched after the user says they changed it. Unknown or revoked codes return not-found. No site-user identity is included.",
      inputSchema: z.object({
        share: z.string().describe("Share code or full share URL."),
        captain: z.string().optional().describe("Captain name. Defaults to the active captain."),
        tab: z
          .enum([
            "starships",
            "starship-traits",
            "traits",
            "consoles",
            "weapons",
            "hangar-pets",
            "ship-gear",
            "ground",
            "other-items",
          ])
          .optional(),
        page: z.number().int().positive().optional(),
        pageSize: z.number().int().positive().max(25).optional(),
      }),
    },
    async (input) => toolResult(await getCollectionTool(deps, input), true),
  );

  server.registerTool(
    "check_build",
    {
      title: "Check build",
      description:
        "Validate a proposed loadout against a ship's slots. Each fill names a slot id such as scienceConsole-0 or a slot label, plus an item or starship trait name. Pass buildId or buildName with a share to validate a saved build. When a share is given, unowned rows are reported. Also returns survivability warnings: no-self-heals, thin-survival-kit, or survivability-unchecked. Does not invent missing pieces.",
      inputSchema: z.object({
        ship: z.string().optional().describe("Ship name. Optional when buildId or buildName is given."),
        share: z.string().optional().describe("Share code or URL used to check ownership."),
        captain: z.string().optional(),
        buildId: z.string().optional().describe("Saved build id from list_builds."),
        buildName: z.string().optional().describe("Saved build name, such as Science Tester."),
        slots: z
          .array(
            z.object({
              slot: z.string().describe("Slot id such as foreWeapon-0, or a label such as Science 1."),
              name: z.string(),
              type: z.string().optional(),
              kind: z.enum(["item", "starshipTrait"]).optional(),
            }),
          )
          .max(80)
          .optional(),
      }),
    },
    async (input) => toolResult(await checkBuildTool(deps, input), Boolean(input.share)),
  );

  server.registerTool(
    "list_builds",
    {
      title: "List saved builds",
      description:
        "List saved builds on a collection share. Optional captain filter. Returns id, name, ship, captain, and last updated. Read-only. Results reflect the live saved collection.",
      inputSchema: z.object({
        share: z.string().describe("Share code or https://aegisarray.com/c/<code> URL."),
        captain: z.string().optional().describe("Captain name on the share."),
      }),
    },
    async (input) => toolResult(await listBuildsTool(deps, input), true),
  );

  server.registerTool(
    "get_build",
    {
      title: "Get saved build",
      description:
        "Read one saved build from a share by id or name. Returns ship, every filled slot with item name, mark, rarity, and modifiers, bridge officer seating and abilities, traits, and starship traits. Slot ids match check_build. Duty officers and notes are reported missing when the builder does not store them. Captain primary and secondary specializations come from the captain record, or null if none was chosen.",
      inputSchema: z.object({
        share: z.string().describe("Share code or https://aegisarray.com/c/<code> URL."),
        id: z.string().optional().describe("Saved build id."),
        name: z.string().optional().describe("Saved build name."),
        captain: z.string().optional(),
      }),
    },
    async (input) => toolResult(await getBuildTool(deps, input), true),
  );

  server.registerTool(
    "list_build_guides",
    {
      title: "List build guides",
      description:
        "List STO build guides: id, title, aliases, damage types, ship roles, career fit, and draft or reviewed status. Also returns STOBetter intro-build references with damage type, budget, gear tier, URL, and a short summary. Use this when a request names a damage type or playstyle.",
      inputSchema: z.object({}),
    },
    async () =>
      toolResult({
        ok: true,
        data: { guides: listBuildGuides(), referenceBuilds: listReferenceBuildPayload() },
      }),
  );

  server.registerTool(
    "get_build_guide",
    {
      title: "Get build guide",
      description:
        "Read one build guide by id or by free-text match on aliases and keywords. 'radiation' resolves to the radiation guide. 'dew' resolves to energy-weapons. 'dew-sci' resolves to dew-sci. 'torpedo' resolves to torpedoes. Returns the guide body, search_catalog hints, catalog names, and matching STOBetter intro-build references.",
      inputSchema: z.object({
        query: z.string().describe("Guide id or free text such as radiation, rad, or exotic radiation."),
      }),
    },
    async ({ query }) => {
      const guide = getBuildGuide(query);
      if (!guide) {
        return toolResult({ ok: false, error: "Build guide was not found." });
      }
      return toolResult({
        ok: true,
        data: { ...guide, referenceBuilds: referenceBuildsForGuide(guide.id) },
      });
    },
  );

  for (const guide of loadBuildGuides()) {
    server.registerResource(
      guide.id,
      guide.uri,
      {
        title: guide.title,
        description: `${guide.title} build guide (${guide.status}).`,
        mimeType: "text/markdown",
      },
      async (uri) => ({
        contents: [{ uri: uri.href, mimeType: "text/markdown", text: guide.body }],
      }),
    );
  }

  server.registerResource(
    "reference-builds",
    referenceBuildsUri(),
    {
      title: "STOBetter intro-build references",
      description:
        "Machine-readable STOBetter intro builds by damage type and budget. Summaries only; adapt to the collection.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(listReferenceBuildPayload()),
        },
      ],
    }),
  );

  server.registerPrompt(
    "build_ship",
    {
      title: "Build a ship from a collection",
      description:
        "Guide an agent through a ship build that uses only catalog lookups and one collection share.",
      argsSchema: z.object({
        share: z.string().describe("Collection share code or https://aegisarray.com/c/<code> URL."),
        goal: z
          .string()
          .describe("What to build, for example a radiation-focused science vessel."),
        captain: z.string().optional().describe("Captain name on the share."),
      }),
    },
    ({ share, goal, captain }) => ({
      messages: [
        {
          role: "user" as const,
          content: {
            type: "text" as const,
            text: [
              "You are helping a Star Trek Online player using AEGIS Array catalog tools.",
              `Goal: ${goal}`,
              `Collection share: ${share}`,
              captain ? `Captain: ${captain}` : "Captain: use the active captain unless the share has a better fit.",
              "Use only MCP tool results. Do not invent gear, slots, or ownership.",
              "Seat only owned gear in the main build. Put unowned obtainable upgrades on a shopping list and label them unowned.",
              "Steps:",
              "1. Call get_collection with the share. List captains, then page the starships tab.",
              "2. If the goal is to review or improve an existing build, call list_builds and get_build first.",
              "3. If the goal names a damage type or playstyle, call get_build_guide with that text before picking gear. 'radiation' should resolve. Energy weapons, beams, or cannons should resolve to energy-weapons. DEWSci or energy-science hybrids should resolve to dew-sci. Torpedoes or kinetic should resolve to torpedoes.",
              "4. Call get_build_guide with 'damage-mechanics' before comparing two items or explaining categories, crit, or accuracy.",
              "5. Call get_build_guide with 'survivability'. Ask or infer solo versus group and Normal, Advanced, or Elite. Default to a balance of survivability, damage, and cooldown reduction.",
              "6. Infer the player's gear tier from get_collection. If there is no share, ask. Suggest from the matching guide tier, using owned items first.",
              "6b. From the guide's referenceBuilds, pick a STOBetter intro build that matches the damage type and budget. Link it as a baseline, summarize its approach in one or two sentences, then adapt it to owned gear, the three-pillar balance, and the shopping list. Do not copy the loadout wholesale. Prefer STOBetter over older r/stobuilds Season 11.5-13 posts.",
              "7. Pick a hull that matches the guide, the inferred tier, and the goal. Call get_ship. Note seating, console counts, weapons, hangars, secondary deflector, unique console, abilities, starship traits, and cost.",
              "8. Follow the guide search hints with search_catalog, ownedOnly true, and the same share.",
              "9. Call get_item on the strongest owned candidates. Prefer pieces whose stats mention the goal damage type. Check get_set_bonus when an item lists a set.",
              "10. Search again with ownedOnly false for worthwhile upgrades the player does not own. Read obtain, source, shipGranted, and grantedByShips. Keep ship-granted consoles off the shopping list; name the granting ship in next-tier targets if useful.",
              "11. Seat at least two heal or resist bridge officer tools, more for solo or Advanced and Elite. Keep some cooldown reduction. Propose a loadout that fits the ship's slots. Call check_build with the share, or with buildId for a saved build, so unowned, illegal, or unsurvivable fills are reported.",
              "12. Return three parts: (1) the owned-item build with ship, captain, inferred gear tier, play context, pillar balance, seated gear by slot, bridge officer abilities, and starship traits; (2) a shopping list of non-owned, obtainable, non-ship upgrades ranked by impact, each with item, slot or role, why it helps, obtain, and tier; (3) 1-3 next-tier upgrade targets. State the damage-versus-survivability trade-off. Offer a max-damage versus solo-safe variant when relevant. Keep promo or very-hard-to-obtain items off the list unless asked, or mark them optional. If obtain is check in-game, say check in-game. Note catalog gaps such as missing damage-type tags or missing modifiers.",
            ].join("\n"),
          },
        },
      ],
    }),
  );

  return server;
}

function toolResult(result: ToolResult<unknown>, collection = false) {
  if (!result.ok) {
    return {
      content: [{ type: "text" as const, text: JSON.stringify({ error: result.error }) }],
      isError: true,
    };
  }
  const payload = collection ? { cache: "no-store", ...asRecord(result.data) } : result.data;
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return { value };
}
