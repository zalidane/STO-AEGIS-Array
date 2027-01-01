# MCP server (phase 1)

Site users can connect an AI agent to `https://aegisarray.com/mcp`. The GraphQL service hosts a read-only Streamable HTTP MCP server on that path. Vue `vite` and `vite preview` proxy `/mcp` to the GraphQL origin, the same way they proxy `/auth`.

Catalog tools need no sign-in. Collection tools take a view-only share code or the full `/c/<code>` URL. There is no new sign-in flow in this phase.

Anyone with the link can see captain names, STO game account nicknames, and saved builds. These are just labels the site user typed into AEGIS. They can be anything and don't have to match an STO handle.

Agents can call `list_builds` and `get_build` with the share. `check_build` can validate a saved build by id.

Connect instructions for site users: `/docs/mcp`. Build-guide notes: `/docs/guides`.

Agents should call `get_build_guide` when a request names a damage type or playstyle. `radiation` resolves to the draft radiation guide. `dew`, `beams`, or `cannons` resolve to the draft energy-weapons guide. `dew-sci` resolves to the draft DEWSci guide. `torpedo` or `kinetic` resolve to the draft torpedoes guide. For general comparisons, `damage-mechanics` or `mechanics` resolves to the draft mechanics guide. `survivability` resolves to the draft survivability guide. `list_build_guides` and `get_build_guide` also return STOBetter intro-build references by damage type and budget. Agents should point the player to a matching baseline, then adapt it to the collection, the three-pillar balance, and the shopping list. Older r/stobuilds posts from Seasons 11.5-13 are historical. Agents should infer the player's gear tier from `get_collection`, or ask if there is no share, and ask or infer solo versus group and difficulty. They should default to a balance of survivability, damage, and cooldown reduction, keep at least two heal or resist tools, and return a build from owned items, a shopping list of unowned obtainable non-ship upgrades ranked by impact, and 1-3 next-tier upgrade targets. `get_item` and `search_catalog` include `obtain`, `source`, `shipGranted`, and `grantedByShips`. `obtain` is `check in-game` when the catalog does not name a source. `check_build` warns when a tray has no known self-heals.

## Is the shared collection live?

The share link is live: it is only a code that points at the site user. Each time an agent calls a collection tool, the server reads the current saved collection, so changes show up on the next call. MCP responses are not cached.

Current means the last save. Signed-in edits save automatically.

An agent already in a conversation keeps what it read earlier, so after changing your collection, ask it to re-read your collection (for example, `refresh my collection and rebuild`).

## What you should see after deploy

- GraphQL and VueUI both redeploy. No new Railway service and no new environment variable.
- `POST https://aegisarray.com/mcp` reaches GraphQL through the Vue preview proxy.
- Responses send `Cache-Control: private, no-store` and `CDN-Cache-Control: no-store`.

## Cloudflare (do not change from this repo)

If a Cache Rule or WAF rule treats `/mcp` differently from `/auth`, allow the path and do not cache it. Check with GET/POST that `/mcp` is `DYNAMIC` or `BYPASS`. This change does not edit Cloudflare.

## Phase 2 (not built)

OAuth 2.1 sign-in per the MCP authorization spec, so an agent can read a site user's private collection without a share link. That work belongs with [issue #149](https://github.com/zalidane/STO-AEGIS-Array/issues/149): per-site-user collection tables, session-backed reads, and no identity fields on the MCP surface.
