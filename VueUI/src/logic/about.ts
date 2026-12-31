import { DISCLAIMER } from "@/logic/attribution";

export const KOFI_URL = "https://ko-fi.com/zalidane";
export const KOFI_LABEL = "ko-fi.com/zalidane";

/** Invite used when `VITE_DISCORD_URL` is unset or blank. */
export const DEFAULT_DISCORD_URL = "https://discord.gg/2jTgb9HnY";

/**
 * Discord invite. Vite inlines `VITE_DISCORD_URL` at VueUI build time.
 * Blank or unset keeps {@link DEFAULT_DISCORD_URL}.
 */
export function resolveDiscordUrl(raw: string | null | undefined): string {
  const trimmed = raw?.trim() ?? "";
  return trimmed || DEFAULT_DISCORD_URL;
}

export const DISCORD_URL = resolveDiscordUrl(import.meta.env.VITE_DISCORD_URL);
export const DISCORD_LABEL = "Join Discord";

export const RAILWAY_HOST_LABEL = "Hosted on Railway";

/**
 * Railway affiliate link. Vite inlines `VITE_RAILWAY_REFERRAL_CODE` at VueUI
 * build time. Unset or blank returns null so the footer credit is omitted.
 * Format: `https://railway.com?referralCode=<code>`.
 */
export function resolveRailwayReferralUrl(
  code: string | null | undefined,
): string | null {
  const trimmed = code?.trim() ?? "";
  if (!trimmed) return null;
  return `https://railway.com?referralCode=${encodeURIComponent(trimmed)}`;
}

export const RAILWAY_REFERRAL_URL = resolveRailwayReferralUrl(
  import.meta.env.VITE_RAILWAY_REFERRAL_CODE,
);
export const GITHUB_URL = "https://github.com/zalidane/STO-AEGIS-Array";
export const GITHUB_BUG_REPORT_URL = `${GITHUB_URL}/issues/new?template=bug.yml`;
export const GITHUB_BUG_REPORT_LABEL = "Report a bug";
export const SITE_URL = "https://vueui-production.up.railway.app";

export type AboutLink = {
  label: string;
  href: string;
};

export type AboutSection = {
  id: string;
  title: string;
  paragraphs: string[];
  links: AboutLink[];
};

export function aboutPageTitle(): string {
  return "About";
}

export const ABOUT_LEDE =
  "An unofficial Star Trek Online catalog, collection tracker, and loadout builder. Seat gear on hull-legal slots, share a build, or export it for r/stobuilds.";

export const ABOUT_SECTIONS: AboutSection[] = [
  {
    id: "what",
    title: "What this is",
    paragraphs: [
      "STO-AEGIS Array is a fan-made tool for browsing STOWiki catalog data and keeping a captain folder on this device: ships, items, traits, bridge-officer powers, and hull loadouts.",
      "The builder checks slot legality, career, rank, and specialization. It does not predict DPS or simulate combat — it is inventory on a ship, not a combat sim.",
      DISCLAIMER,
    ],
    links: [{ label: "STOWiki", href: "https://stowiki.net/" }],
  },
  {
    id: "data",
    title: "Where your collection is stored",
    paragraphs: [
      "Signing in is optional. Signed out, STO game accounts, captains, collected items, and loadouts stay in this browser. They are not uploaded.",
      "Signed in with Discord or Google, that collection is also saved for your site user on the server, so another browser can load it after you sign in. The first time this browser already has a collection, you are asked before anything is uploaded. If this browser and the server both have a collection and they differ, you choose which one to keep.",
      "Download a JSON backup from the Collection page either way. A backup is still the copy you control. Restoring one replaces what is stored in this browser.",
      "Clearing this site’s data or using a new browser starts from an empty collection until you sign in and load the server copy, or restore a backup. Shared build links store a snapshot of one loadout on the server so other people can open that link.",
      "Signed in, you can turn on a view-only link to the saved collection so someone else can see captains, owned ships, items, traits, and bind. Sharing is off until you turn it on. You can copy the link, turn it off, or make a new one. Signed out, sharing is not available, because the collection stays in this browser.",
    ],
    links: [
      { label: "Collection", href: "/collection" },
      { label: "Docs", href: "/docs" },
      { label: "Connect an AI agent", href: "/docs/mcp" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
  {
    id: "community",
    title: "Community",
    paragraphs: [
      "Join the STO AEGIS Array Discord for questions, feedback, and build talk about this tool.",
    ],
    links: [],
  },
  {
    id: "support",
    title: "Optional hosting support",
    paragraphs: [
      "The catalog API and this site cost money to keep online. Donations are optional and do not unlock features — they only help cover hosting.",
      "If you want to chip in, Ko-fi is the donation page.",
    ],
    links: [],
  },
  {
    id: "bugs",
    title: "Report a problem",
    paragraphs: [
      "If the catalog, collection, builder, or a share link is wrong, open a GitHub bug report. A page URL and what you expected is enough to start.",
      "You need a GitHub account. Do not paste a full collection backup unless we ask for it.",
    ],
    links: [],
  },
  {
    id: "credits",
    title: "Credits and licenses",
    paragraphs: [
      "Game text and cargo data come from STOWiki contributors (CC BY-NC-SA 3.0 where the wiki can license that material). Icons and ship renders are Cryptic / DECA / Paramount artwork via STOWiki and are not MIT project code.",
      "Source for this project is on GitHub. License details for wiki text and images are on the Attributions page.",
    ],
    links: [
      { label: "Attributions", href: "/attributions" },
      { label: "GitHub", href: GITHUB_URL },
    ],
  },
];

export function isInternalHref(href: string): boolean {
  return href.startsWith("/");
}
