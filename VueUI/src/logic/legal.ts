import { DISCORD_URL, GITHUB_URL } from "@/logic/about";
import { DISCLAIMER } from "@/logic/attribution";
import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";

/** Shown on the privacy and terms pages. Antonio can change this when he revises the draft. */
export const LEGAL_UPDATED_LABEL = "January 1, 2027";

export type LegalLink = {
  label: string;
  href: string;
};

export type LegalSection = {
  id: string;
  title: string;
  paragraphs: string[];
  links: LegalLink[];
};

export const PRIVACY_TITLE = "Privacy Policy";

export const PRIVACY_LEDE =
  "This page describes what the hosted STO AEGIS Array site stores and does as of the date below. It is a plain-language description, not a lawyer's document.";

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: "who",
    title: "Who runs this",
    paragraphs: [
      "STO AEGIS Array is an unofficial fan site for Star Trek Online, maintained as the GitHub project zalidane/STO-AEGIS-Array. The public site is https://aegisarray.com.",
      DISCLAIMER,
    ],
    links: [{ label: "GitHub", href: GITHUB_URL }],
  },
  {
    id: "optional",
    title: "Signing in is optional",
    paragraphs: [
      "You can browse the catalog, keep a collection, and build loadouts without signing in. Sign-in, when it is offered, is Discord or Google. It exists so a collection can be saved for that site user and opened in another browser.",
    ],
    links: [],
  },
  {
    id: "signed-out",
    title: "If you stay signed out",
    paragraphs: [
      "STO game accounts, captains, collected ships, items, and traits, bind choices, and loadouts stay in this browser's local storage. They are not uploaded as a collection.",
      "This browser also keeps a few UI preferences (whether the sidebar is open, advanced ship search filters, and collection list sort). If you create a share link here, the edit token for that link stays in this browser too. None of that is part of the signed-in collection.",
    ],
    links: [{ label: "Collection", href: "/collection" }],
  },
  {
    id: "sign-in",
    title: "If you sign in",
    paragraphs: [
      "Discord is asked only for the identify scope. The server stores the Discord user id and the display name Discord returns (the global name, or the username). Email is not requested and is not stored.",
      "Google is asked only for openid and profile. The server stores the Google user id (the sub claim) and the profile name. Email is not requested and is not stored.",
      "A Discord sign-in and a Google sign-in are not merged by email, because email is not a field on the site user. Signing in while signed out still creates a separate site user when that provider identity is not already linked.",
      "While you are signed in, you can link another sign-in method to this site user. Discord and Google are the methods offered today. The same link path is what a later provider would use. Either linked sign-in then opens the same saved collection. If that identity is already linked to a different site user, it is not attached and neither collection is changed. If it is already on this site user, nothing else happens.",
      "The page that shows you are signed in returns the display name and which providers are linked. It does not return the provider user id. You can unlink one sign-in when another is still linked. That removes only that provider identity. The site user, the other sign-ins, and the saved collection stay. The last sign-in cannot be unlinked that way.",
    ],
    links: [],
  },
  {
    id: "session",
    title: "Session cookie",
    paragraphs: [
      "After sign-in the site sets a cookie named aegis_session. It is httpOnly. On https it is Secure. SameSite is Lax. It has no Domain attribute, so the browser keeps it for the host that set it (aegisarray.com in production). The database stores the SHA-256 hash of the cookie value, not the raw token, plus when the session expires and which site user it belongs to.",
      "A session lasts 30 days and moves forward to a new 30 days after a day of use. Sign out deletes that session. Signing out does not delete the collection saved for the site user.",
      "A second httpOnly cookie, aegis_csrf, holds a CSRF token so the site can check sign-out, linking or unlinking a sign-in, collection saves, turning a collection share link on or off, and delete-sign-in. It is not used to follow you across other sites. During the hop to Discord or Google only, a short-lived httpOnly cookie holds the sign-in transaction, including whether the hop is a new sign-in or a link to the current site user, and is cleared when that hop finishes. A link is accepted only for the session that started it.",
    ],
    links: [],
  },
  {
    id: "collection",
    title: "Collection saved for a site user",
    paragraphs: [
      "When you are signed in, and only after you confirm the prompts, the collection JSON is stored in the database for that site user. It is the same shape as a collection backup: STO game accounts (name and platform), captains, which ships, items, and traits are collected, how each one is bound, and loadouts. A loadout can include a combat-parse summary you attached. The raw combat log file is not stored.",
      "The saved collection is not public unless you turn on a view-only share link. A signed-in request for your own collection returns only that site user's row. One device does not silently overwrite another: saves carry a version, and if the version does not match, the site asks you to choose. If this browser still needs the catalog-id repair from before November 22, 2026, the site will not upload the collection and will not replace the server copy.",
      "Entries the catalog repair could not match stay in the collection as unmapped rows (shown on the Collection page as Unknown / removed). They are stored that way. The site does not turn them into different catalog items.",
    ],
    links: [{ label: "About", href: "/about" }],
  },
  {
    id: "shares",
    title: "Shared build links",
    paragraphs: [
      "Creating a share link stores a snapshot of that loadout on the server: ship name, title, and the slotted gear, plus a hash of an edit token. Anyone with the link can open that snapshot. The shared page does not show your site user, provider, or provider user id.",
      "Listing a build on the public builds page stores a SHA-256 hash of the client IP, prefixed so it is only for that rate limit. The raw IP is not stored in that column. The limit is there to slow repeated public listings.",
      "This version of the site does not offer a way to delete a shared build. Delete sign-in does not remove share links, because those rows are not tied to the site user. The edit token remains in this browser until you clear site data.",
    ],
    links: [],
  },
  {
    id: "collection-shares",
    title: "View-only collection links",
    paragraphs: [
      "Sharing a collection is off until a signed-in site user turns it on. The site then stores a random public code for that site user. Anyone with the link can open a read-only view of the saved collection: STO game accounts, captains, owned ships, items, and traits, bind, and saved builds. Captain names are part of that view. The view does not include the site user id, the sign-in provider, the provider user id, the display name, or email.",
      COLLECTION_SHARE_VISIBILITY_NOTE,
      "Turning sharing off, or making a new link, stops the old code from opening the collection. Opening a collection link does not change the viewer's own collection in this browser or on the server. Delete sign-in removes the site user and, with it, every collection share row.",
    ],
    links: [{ label: "Collection", href: "/collection" }],
  },
  {
    id: "hosting",
    title: "Where it is hosted",
    paragraphs: [
      "The site and the API are hosted on Railway. The database is Postgres. Catalog images are loaded from Cloudflare R2 at img.aegisarray.com. The API access log records the HTTP method, path, status, duration, and a request id. It does not record the collection body, cookies, or GraphQL variables.",
    ],
    links: [],
  },
  {
    id: "not",
    title: "What this site does not do",
    paragraphs: [
      "The site code does not include advertising and does not include a third-party analytics product. This project does not sell personal data.",
    ],
    links: [],
  },
  {
    id: "delete",
    title: "Deleting data and how to reach the operator",
    paragraphs: [
      "Sign out ends the session in this browser and leaves the saved collection in place. While you are signed in, you can unlink one sign-in method when another is still linked. That does not delete the site user or the saved collection. Delete sign-in removes the site user. The database then removes every linked identity, the sessions, the saved collection, and any collection share links. The collection in this browser stays until you clear site data for this host.",
      `To ask about this data, or about something Delete sign-in does not remove (such as a shared build), use the Discord linked from the footer (${DISCORD_URL}) or open a GitHub issue on ${GITHUB_URL}.`,
      `Last updated ${LEGAL_UPDATED_LABEL}.`,
    ],
    links: [
      { label: "Discord", href: DISCORD_URL },
      { label: "GitHub", href: GITHUB_URL },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
];

export const TERMS_TITLE = "Terms of Service";

export const TERMS_LEDE =
  "This is a plain-language description of how this fan site is offered, not legal advice.";

export const TERMS_SECTIONS: LegalSection[] = [
  {
    id: "unofficial",
    title: "Unofficial fan project",
    paragraphs: [
      DISCLAIMER,
      "Star Trek and related marks belong to their owners. Game text and images used here are described on the Attributions page.",
    ],
    links: [{ label: "Attributions", href: "/attributions" }],
  },
  {
    id: "as-is",
    title: "Provided as-is",
    paragraphs: [
      "The catalog, collection tools, sign-in, and shared builds are provided as-is. They can be wrong, incomplete, or unavailable. There is no warranty.",
    ],
    links: [],
  },
  {
    id: "sign-in",
    title: "Sign-in is optional",
    paragraphs: [
      "You do not have to sign in. Every feature that works signed out keeps working signed out, with the collection stored in that browser.",
      "If you sign in, you are responsible for the collection you save and for keeping your own backups. The site asks before it replaces a collection, but a downloaded JSON backup is still the copy you control. Restoring a backup replaces what is stored in that browser.",
      "A view-only collection link is optional and off by default. If you turn it on, anyone who has the link can see that saved collection until you turn it off or make a new link. Do not share a link you do not want other people to open.",
      "Linking another sign-in method adds it to the site user you are already signed in as. It does not combine two site users or two saved collections. If that sign-in already belongs to a different site user, it stays there.",
    ],
    links: [
      { label: "Collection", href: "/collection" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
  {
    id: "use",
    title: "Acceptable use",
    paragraphs: [
      "Do not abuse the service. That includes trying to break the site, overload it, use someone else's session, or read or change someone else's saved collection. The operator may stop use that does that.",
    ],
    links: [],
  },
  {
    id: "changes",
    title: "Changes and stopping the service",
    paragraphs: [
      "The operator may change or discontinue the site, the sign-in providers, or these terms. The Privacy Policy describes what is stored.",
    ],
    links: [{ label: "Privacy Policy", href: "/privacy" }],
  },
  {
    id: "ip",
    title: "Intellectual property",
    paragraphs: [
      "Wiki text and game images are not the MIT-licensed code of this project. See the Attributions page for those credits.",
    ],
    links: [{ label: "Attributions", href: "/attributions" }],
  },
];
