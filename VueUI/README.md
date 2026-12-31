# Vue UI

Vue 3 catalog, collection tracker, ship loadout builder, and pack simulator for STO AEGIS Array. Talks to the GraphQL API via Apollo.

**Live site:** [https://aegisarray.com](https://aegisarray.com)

Signed out, the collection (STO game accounts, captains, owned ships, items, and traits, and loadouts) stays in `localStorage`. Signed in with Discord or Google, that same document can be saved for the site user. The site asks before it replaces either copy. A signed-in site user can turn on a view-only `/c/:code` link to that saved collection. Published (shared) builds are a separate API snapshot, keyed by ship name.


## Run

From the **monorepo root**, with GraphQL already running (`npm run dev:graphql`):

```bash
npm run dev:vue           # http://localhost:5173 (Vite HMR)
```

`npm run start:vue` / `preview:vue` serve the **built** app with `vite preview` (default port **4173**). Run `npm run build:vue` first. Use `dev:vue` while coding.

The API URL defaults to `http://localhost:4000/graphql`. Override with `VITE_GRAPHQL_URL` (required at **build** time on Railway).

Site sign-in calls same-origin `/auth/...`. The dev server and `vite preview` proxy that prefix, and `/mcp`, to the GraphQL origin (`VITE_GRAPHQL_URL`, or `http://127.0.0.1:4000` locally) so the session cookie is first-party and the MCP endpoint is `https://aegisarray.com/mcp`. The **Sign in** button hides itself when `/auth/providers` lists no providers. Signed in, **Sign-in methods** links or unlinks another configured provider on that same site user (either sign-in then opens the same saved collection). Microsoft, Steam, and Epic are not offered. See [docs/site-sign-in.md](../docs/site-sign-in.md).

Wiki image URLs default to `/images/...`. Set `VITE_IMAGE_BASE_URL` (production: `https://img.aegisarray.com`, no trailing slash) to load them from object storage. It is inlined at **build** time. Leave it unset for local dev: the image host's hotlink rule blocks `localhost` referers. See [`docs/image-hosting.md`](../docs/image-hosting.md).

The Discord invite defaults to `https://discord.gg/2jTgb9HnY`. Set `VITE_DISCORD_URL` to replace it. `VITE_RAILWAY_REFERRAL_CODE` is the affiliate code only. When it is set, the footer shows "Hosted on Railway" linking to `https://railway.com?referralCode=<code>`. When it is unset or blank, that line is not rendered. Both are inlined at **build** time on the **VueUI** service.

## Stack

- Vue 3 + Vue Router + Pinia
- Vuetify 4
- Apollo Client (`@vue/apollo-composable`)
- Vite 8

## What it does

- **Catalog** — ships (binder + details), items, traits, starship traits, tray skills. Reputations and specializations share `/reputations` (sidebar title "Reputations and Specializations"). Masteries (`/masteries`), modifiers (`/modifiers`), and ship types (`/ship-types`) stay routed and are not in the sidebar.
- **Search** — `/search` tabs over GraphQL `search(text:)` (name vs item body-text hits)
- **Collection** — `/collection`. Entries keep a wiki-name `catalogKey` (ships and starship traits by name; traits also type and environment; items also type) that wins over the numeric catalog id. Loadout hulls use `shipKey` the same way. Signed out, the document is `localStorage`. Signed in, it syncs with `GET`/`PUT /auth/collection` (`409` on a version conflict, `422` if the pre-2026-11-22 catalog repair is still pending). Sharing is off until the signed-in site user turns on a view-only link. `/c/:code` shows that collection without signing in and does not change the viewer's own collection.
- **Builds** — `/builds` has **My Builds** (loadouts in the collection for the active captain) and **Published**. `/loadouts` redirects to `/builds?tab=mine`. The editor is still `/ships/:id/loadout` (hull slots, captain traits, quality/mark, set bonuses, granted unique console / experimental weapon).
- **Share** — publish a loadout to get a `/b/:code` link (unlisted or listed). The edit token stays in this browser. Build of the day is on the home page (`buildOfTheDay`), not a tab of `/builds`.
- **Sign in** — optional Discord and Google. The header **Sign in** button opens a dialog of whatever `GET /auth/providers` returns. Signed in, the app bar shows the display name, **Sign-in methods**, Sign out, and Delete sign-in. **Sign-in methods** links the other configured provider onto this site user, or unlinks one when another remains. An identity that already belongs to a different site user is not attached, and neither collection is changed. Delete sign-in removes the site user, the linked identities, the sessions, and the saved collection. The browser copy stays. `/privacy` and `/terms` open from the sign-in dialog and the footer.
- **Also** — ship advanced search and compare (`/ships/advanced`, `/ships/compare`), pack simulator (`/pack-simulator`, a local simulator for the 60th Anniversary Starship Icons Prize Pack; it does not write the collection), official STO news (`/news`), About and attributions

Microsoft, Steam, and Epic sign-in are not implemented ([issue #141](https://github.com/zalidane/STO-AEGIS-Array/issues/141)).

Hull slots use wiki Tac/Eng/Sci counts plus optional extras (T5-U career console, T5-X/X2 or T6-X/X2, Commander Miracle Worker universal). Each loadout can hide or lock unused extras and hide quality/mark/suffix pickers. Universal consoles never take suffix mods; career consoles do when listed in Modifiers `available`.

## Layout

Keep UI, logic, and persistence separate (`UI → logic → model`):

```text
VueUI/src/
├── views/                # Routes
├── components/           # Presentation
├── logic/                # Collection, wiki-name keys, server sync, sign-in, loadout, binders
├── models/               # Collection repository (localStorage for the signed-out copy)
├── stores/               # Pinia (calls logic + repository)
├── graphql/queries/      # Operations (hand-written)
└── graphql/generated/    # Codegen output — do not edit

VueUI/server/             # vite dev/preview plugin: static-host policy (404 for dotfiles, cache headers)
```

## GraphQL client types

After changing `GraphQL/src/schema/**/*.graphql` or `src/graphql/queries/*.graphql`:

```bash
npm run codegen           # from repo root
```

Codegen reads the GraphQL package’s SDL files (no running server required).

## Tests

```bash
npm run test:unit         # from repo root (Vitest)
```

## Images

Wiki icons and ship renders are served at runtime from object storage when `VITE_IMAGE_BASE_URL` is set, and from `public/images/{items,ships,traits,starship-traits,tray-skills}/` when it is not. The Extractor still downloads into that folder; `npm run images:sync` publishes it. Placeholders live in `public/placeholders/`. See [Extractor/README.md](../Extractor/README.md), [`docs/image-hosting.md`](../docs/image-hosting.md), and [`ATTRIBUTION.md`](../ATTRIBUTION.md).

They are © Cryptic Studios / Arc Games / DECA / Paramount; sourced from STOWiki; not covered by this repo's licenses; unofficial non-commercial fan site; removed on rights-holder request.

## Deploy

Railway service `VueUI` (settings in the dashboard, no `railway.toml`): build `npm install && npm run build-only -w @sto-aegis/vue-ui`, start `npm run start -w @sto-aegis/vue-ui` (`vite preview`), watch paths `/VueUI/**`, `/package.json`, `/package-lock.json`. Domains: `aegisarray.com`, `www.aegisarray.com`, `vueui-production.up.railway.app`. Build-time variables: `VITE_GRAPHQL_URL` (`https://${{GraphQL.RAILWAY_PUBLIC_DOMAIN}}/graphql`) and `VITE_IMAGE_BASE_URL` (`https://img.aegisarray.com`). Optionally set `VITE_DISCORD_URL` (unset keeps `https://discord.gg/2jTgb9HnY`) and `VITE_RAILWAY_REFERRAL_CODE` (unset hides the footer credit; the link format is `https://railway.com?referralCode=<code>`). See the [monorepo README](../README.md#railway-shared-monorepo).
