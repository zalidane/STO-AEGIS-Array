# Optional site sign-in

Phases 1, 2, and 4 of [issue #6](https://github.com/zalidane/STO-AEGIS-Array/issues/6), and linking from [issue #142](https://github.com/zalidane/STO-AEGIS-Array/issues/142): a visitor can sign in with Discord or Google, a signed-in site user can save their collection on the server, link the other provider to that same site user, and turn on a view-only collection link. Signing in is optional. Signed-out visitors keep using `localStorage` exactly as before.

"Account" in this app means an STO game account (PC, Steam, and the rest). The new concept is a **site user**. Code, routes, and the button say **sign in** / **sign out**.

## What you get

- Discord OAuth 2.0 and Google OIDC, both authorization-code with PKCE and a `state` check.
- Server-side sessions. The cookie is `httpOnly`, `SameSite=Lax`, and `Secure` when the public origin is `https`. It has no `Domain` attribute, so the browser binds it to the host that served it (`aegisarray.com` in production).
- CSRF protection on sign-in, link, unlink, sign-out, collection saves, collection share changes, and delete sign-in (`X-CSRF-Token` must match an `httpOnly` cookie). Nothing is stored in `localStorage`.
- `GET /auth/me` returns the display name and linked providers. Provider user ids and email are not returned. Email is not stored. Identities are never merged by email.
- While signed in, **Sign-in methods** can link another configured provider to this site user, so either sign-in opens the same saved collection. An identity that already belongs to a different site user is not attached, and neither collection is changed. Unlink removes one sign-in only when another remains. Delete sign-in is still the full removal.
- Signed out, the app bar has one **Sign in** button. It opens a dialog that lists every provider `GET /auth/providers` returns, so a later provider shows up without a layout change. A provider is listed only when its client id and secret are set. If none are configured, or `AUTH_BASE_URL` is missing on a hosted deploy, that button is hidden and the API still starts. Privacy and Terms live in that dialog (they open in a new tab) and in the page footer.

Sessions last 30 days, slide forward after a day of use, and sign-out deletes that session row. Sign-out does not delete the saved collection. **Delete sign-in** does: it removes the site user, and the database cascade removes every linked identity, the sessions, the `SiteCollection` row, and every `CollectionShare` row. The copy in the browser stays. Unlink does not do that. It removes one provider identity when at least one other identity remains, and it leaves the site user, the session, the collection, and any share link in place. The last identity cannot be unlinked.

## Linking another sign-in

Signed out, the Sign in dialog is unchanged: a new provider id still creates its own site user. Signed in, **Sign-in methods** lists every provider `GET /auth/providers` returns, marks the ones already linked, and offers Link for the rest. A later provider shows up in that list without a layout change. The callback URL is still `/auth/callback/:provider`, so the redirect URIs already registered for Discord and Google stay valid. No new Railway variable.

Link uses the same authorization-code and PKCE flow as sign-in. The short-lived `aegis_oauth` cookie records that this hop is a link and stores the SHA-256 of the session cookie that started it. The callback attaches the identity only when that same session is still the one in the browser. It does not replace the session and it does not read a signed-out sign-in as a link. The cookie is httpOnly, so page script cannot rewrite the bound session.

| Result | What happens |
| --- | --- |
| New identity | Added to the current site user. Either sign-in then opens the same collection. The collection row is not rewritten. |
| Already on this site user | No change. |
| Already on a different site user | Not attached. Neither site user and neither collection changes. The page says so. |
| This site user already has that provider | The other identity is not attached. Nothing is merged. |

| Method | Path | Behavior |
| --- | --- | --- |
| POST | `/auth/link/:provider` | Session and `X-CSRF-Token`. Returns the provider authorization URL. `401` when signed out. |
| POST | `/auth/unlink/:provider` | Session and CSRF. `200` with the updated site user. `409` `{ "error": "last_identity" }` when it is the only one. `404` `{ "error": "not_linked" }` when that provider is not on this site user. |

`:provider` is the id from `GET /auth/providers` (`discord` or `google` today). Email is still not requested, stored, or used to merge site users.

There are no new environment variables for the saved collection. The phase 1 variables below are still the only sign-in settings.

## Cookie origin

The Vue app (`aegisarray.com`) and the GraphQL service (`*.up.railway.app`) are different hosts. A cookie set by the GraphQL host would not be sent back from the site.

The Vite dev server and `vite preview` (the VueUI start command on Railway) proxy `/auth` to the GraphQL origin taken from `VITE_GRAPHQL_URL`, with `changeOrigin` so Railway still routes the hop. The browser only talks to its own origin:

| Browser request | Proxied to |
| --- | --- |
| `https://aegisarray.com/auth/...` | `https://<GraphQL public domain>/auth/...` |
| `http://localhost:5173/auth/...` | `http://127.0.0.1:4000/auth/...` |

Catalog GraphQL stays on `VITE_GRAPHQL_URL`. It does not receive the session cookie. `me` is `GET /auth/me` on the site origin for that reason.

`/auth` responses send `Cache-Control: private, no-store` and `CDN-Cache-Control: no-store`. The Vue preview host applies the same headers, including on the proxied response. `https://aegisarray.com/auth/providers` should not be edge-cached (`cf-cache-status` is `DYNAMIC` or `BYPASS`). Checked Dec 10, 2026: that GET was `DYNAMIC` with `private, no-store`, and the provider list was `discord` and `google`.

`www.aegisarray.com` is a different host, so a host-only cookie set on the apex is not sent there. OAuth always redirects back to `AUTH_BASE_URL` (the apex). Cloudflare already redirects `www.aegisarray.com` to `https://aegisarray.com/` (301, checked Dec 10, 2026).

## Railway variables

Do not commit real secrets. Set these on the **GraphQL** service (Settings → Variables). A change is picked up on the next GraphQL deploy. No Railway settings are changed from the repo.

| Variable | Example | Required |
| --- | --- | --- |
| `AUTH_BASE_URL` | `https://aegisarray.com` | Yes, or sign-in stays hidden. Origin only, no path. |
| `DISCORD_CLIENT_ID` | from the Discord application | Lists Discord in the Sign in dialog |
| `DISCORD_CLIENT_SECRET` | from the Discord application | Lists Discord in the Sign in dialog |
| `GOOGLE_CLIENT_ID` | from the Google OAuth client | Lists Google in the Sign in dialog |
| `GOOGLE_CLIENT_SECRET` | from the Google OAuth client | Lists Google in the Sign in dialog |

There is no session secret. The cookie value is a random token; Postgres stores only its SHA-256 hex as `SiteSession.id`.

The **VueUI** service does not get client secrets. It already has `VITE_GRAPHQL_URL`. The proxy reads that at **process** start (`vite preview`), not only at build time. Change that variable and restart VueUI so the hop follows the new origin. Sign-in and linking add no VueUI secret.

Locally, put the same names in the repo-root `.env` (gitignored). Leave them unset to hide sign-in. The GraphQL process loads that file without overriding variables already in the environment.

## Redirect URIs

Register both the production and local URI on each provider. They must match exactly, including `http` vs `https` and the path. No trailing slash.

| | Discord | Google |
| --- | --- | --- |
| Production | `https://aegisarray.com/auth/callback/discord` | `https://aegisarray.com/auth/callback/google` |
| Local dev (`npm run dev:vue`, port 5173) | `http://localhost:5173/auth/callback/discord` | `http://localhost:5173/auth/callback/google` |

Local sign-in uses the Vite dev server, not `vite preview` on port 4173. For local Google, also add authorized JavaScript origin `http://localhost:5173`. Production origin: `https://aegisarray.com`.

Scopes requested at runtime: Discord `identify` only; Google `openid` and `profile` only. Email is not requested.

## Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) → **New Application**. Name it something like `STO AEGIS Array`.
2. Open **OAuth2**.
3. Under **Redirects**, add both Discord URIs from the table above. Save.
4. Copy the **Client ID**. Reset / copy the **Client Secret**. Put them in `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` on the GraphQL service (and in local `.env` if you want to try it on localhost).
5. Leave the default install settings alone. This flow does not use a bot token and does not request the `email` scope.

## Google OAuth client

1. Open [Google Cloud Console](https://console.cloud.google.com/) and pick or create a project.
2. **APIs & Services → OAuth consent screen**. User type **External**. App name `STO AEGIS Array`, a support email, and authorized domain `aegisarray.com`.
3. Add the non-sensitive scopes `openid` and `profile` (`.../auth/userinfo.profile`, shown as "See your personal info"). Do **not** add the email scope.
4. While the app is in **Testing**, only Google accounts you list as test users can sign in. Publish the app when you want any visitor to use Google. `openid` and `profile` are non-sensitive; email is the scope that triggers a heavier review, and this app does not ask for it.
5. **APIs & Services → Credentials → Create credentials → OAuth client ID → Web application**.
6. Authorized JavaScript origins: `https://aegisarray.com` and `http://localhost:5173`.
7. Authorized redirect URIs: both Google URIs from the table above.
8. Copy the client id and secret into `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

## Database

The migration `20261129180000_add_site_sign_in` creates `SiteUser`, `SiteIdentity`, and `SiteSession` only. `20261129200000_add_site_collection` adds `SiteCollection` only (`userId` primary key, `payload` JSON, `formatVersion`, `version`, `updatedAt`), with `ON DELETE CASCADE` from `SiteUser`. `20261209120000_site_identity_one_provider` adds a unique index on `SiteIdentity (userId, provider)` so one site user can link Discord and Google, and cannot hold two identities for the same provider. `20261231180000_add_collection_share` adds `CollectionShare` only (`id`, `userId`, unique `publicCode`, `createdAt`, `revokedAt`), with `ON DELETE CASCADE` from `SiteUser`. It does not rewrite existing rows. None of these migrations alter catalog or build tables. `SiteIdentity` is also unique on `(provider, providerUserId)`.

GraphQL's existing pre-deploy command already applies it:

```text
npm run railway:predeploy
  = npm run db:wait && npm run db:migrate && npm run import:deploy
```

`db:migrate` is `prisma migrate deploy`. No new Railway command is required. Locally, `npm run db:migrate` from the repo root applies the same file.

## After both services deploy

1. Set the GraphQL variables, then let GraphQL redeploy (pre-deploy migrates) and VueUI redeploy (proxy).
2. Signed out, in a private window: catalog, collection, and shared builds still work and still use `localStorage`.
3. On `https://aegisarray.com`, the app bar shows one **Sign in** button. Open it and confirm the dialog lists only the providers you configured. Privacy and Terms in the dialog open in a new tab. Finish Discord or Google and confirm the display name appears. Signed in, the app bar shows the display name, Sign-in methods, Sign out, and Delete sign-in. Sign-in methods lists the linked provider and offers Link for the other configured one. Linking does not ask for a new redirect URI. If that other identity already belongs to a different site user, the page says it was not attached and neither collection changed. Unlink is available only when two sign-ins are linked. Delete sign-in still removes the site user and the saved collection.
4. In the browser devtools, the `aegis_session` cookie is on `aegisarray.com`, `HttpOnly`, `Secure`, `SameSite=Lax`, and has no Domain. It is not in `localStorage`.
5. Sign out and confirm `GET /auth/me` returns `{ "siteUser": null }`.

## Saved collection

The browser still talks only to its own origin. These routes are under `/auth`, so the existing Vue proxy forwards them and the session cookie stays first-party. No new proxy path and no new variable.

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/auth/collection` | Session required. `{ "collection": null }` or `{ "collection": { "payload", "formatVersion", "version", "updatedAt" } }`. Only the signed-in site user's row. |
| PUT | `/auth/collection` | Session and `X-CSRF-Token`. Body `{ "payload", "formatVersion", "expectedVersion" }`. `expectedVersion: 0` creates version 1 when no row exists. A mismatch returns `409` `{ "error": "conflict", "collection" }` and does not write. A collection that still needs the pre-2026-11-22 catalog repair returns `422` `{ "error": "remap_pending" }` and does not write. |
| POST | `/auth/delete` | Session and CSRF. Body `{ "confirm": "delete-site-user" }`. Deletes that site user (identities, sessions, collection, and shares cascade) and clears the session cookie. |
| GET | `/auth/collection-share` | Session required. `{ "share": null }` when sharing is off, or `{ "share": { "publicCode", "createdAt" } }`. |
| POST | `/auth/collection-share` | Session and CSRF. Turns sharing on. Idempotent if a live code already exists. `409` `{ "error": "no_collection" }` when this site user has no saved collection. |
| POST | `/auth/collection-share/revoke` | Session and CSRF. Turns sharing off. The old code stops opening the collection. |
| POST | `/auth/collection-share/regenerate` | Session and CSRF. Revokes the current code and mints a new one. |

`payload` is the collection document (`CollectionState`), the same object that sits in the `collection` field of a backup file. `formatVersion` is that backup's format version (currently 2). `version` is only the concurrency counter. Entries store a wiki-name `catalogKey` (ships and starship traits by name; traits also type and environment; items also type). Loadout hulls store `shipKey`. Those keys win over the numeric catalog id. A save from before the November 22, 2026 id rebuild that has not been repaired still has ids and no key, which is the `remap_pending` case above.

On sign-in the site compares this browser with the server copy and does not overwrite either one silently:

- Browser has a collection and the server does not: ask before uploading. A backup download is offered.
- Both exist and differ: keep the saved copy, keep this browser, or download a backup of each first.
- Browser is empty and the server has a collection: load the server copy (there is nothing local to replace).
- After that, edits save after a short pause with the version check. A conflict shows the same choice.
- If this browser still needs the catalog repair, nothing is uploaded and the server copy is not replaced. Finish the repair dialog first.

Unmapped rows (Unknown / removed on the Collection page) are part of the collection file and are stored as they are. They are not rewritten into other catalog items.

Run the collection repair in **each browser** that still has a pre-November 22, 2026 collection before you rely on sync. A browser that has not been repaired will refuse to upload.

## Privacy policy and terms URLs

These pages are on the site (`/privacy` and `/terms` both returned 200 on Dec 10, 2026). Paste the URLs into the provider consoles if they are not set there. Google requires a privacy policy URL before the consent screen can be published past Testing.

| | URL |
| --- | --- |
| Privacy Policy | `https://aegisarray.com/privacy` |
| Terms of Service | `https://aegisarray.com/terms` |

- Google Cloud Console → OAuth consent screen → App domain: Privacy policy, and Terms of service if you fill that field.
- Discord Developer Portal → the application → Privacy Policy URL and Terms of Service URL.

The pages are a plain-language draft. Discord and the GitHub repo are the contact paths on the privacy page. No new Railway variable is required for either page. Linking is described there: a signed-in site user can link the other provider, unlink one when another remains, and is not merged with a different site user that already holds that identity. Collection share links are described there too.

## View-only collection link

Sharing is off until the signed-in site user turns it on from the Collection page. Signed-out visitors keep the current `localStorage` collection and cannot create a link, because the collection has to be on the server. No new Railway variable and no new Vue proxy path: owner actions stay under `/auth`, and the public page is `/c/:code`.

The public code is 12 characters from the same alphabet as `Build.publicCode` (no `0/O/1/l/I`). Anyone with a live code can open `/c/:code` without signing in. The page reads GraphQL `sharedCollection(code:)`. That query returns CollectionState needed for build advice (game accounts, captain names, owned ships/items/traits, bind). It does not return the site user id, provider, provider user id, display name, or email. Unknown or revoked codes return `null`, and the page shows a not-found state. Opening the link does not write the viewer's local or server collection.

`sharedCollection` responses send `Cache-Control: private, no-store` and `CDN-Cache-Control: no-store`. `/auth` responses already send those headers. The Vue shell for `/c/:code` is the same SPA document as `/`, which is not edge-cached. Lookups are capped per client address on each GraphQL instance.

There is no "compare with my collection" control. The public page is a separate read-only view.

## Not built

- Microsoft, Steam, and Epic sign-in are not registered. There are no env vars for them. [Issue #141](https://github.com/zalidane/STO-AEGIS-Array/issues/141) tracks that work ([issue #6](https://github.com/zalidane/STO-AEGIS-Array/issues/6) phases 3 and 5). The Sign in dialog and Sign-in methods list only providers `GET /auth/providers` returns, so a later provider does not need a new layout.
- Shared `/b/:code` links are loadout snapshots, not a collection. A published build still does not record `ownerUserId`.
