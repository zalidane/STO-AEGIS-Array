export const BUILD_GUIDES_TITLE = "Build guides";

export type PublicBuildGuide = {
  id: string;
  title: string;
  status: "draft" | "reviewed";
  aliases: string[];
  summary: string;
};

export function buildGuidesTitle(): string {
  return BUILD_GUIDES_TITLE;
}

export const BUILD_GUIDES_LEDE =
  "These notes help an agent turn a request such as a radiation science vessel into catalog searches. They are draft until reviewed. Agents read the same guides through MCP.";

export const PUBLIC_BUILD_GUIDES: PublicBuildGuide[] = [
  {
    id: "radiation",
    title: "Radiation damage",
    status: "draft",
    aliases: ["radiation", "rad", "exotic radiation"],
    summary:
      "Radiation is usually exotic or science damage, radiation consoles, secondary deflectors, and a few torpedo procs. Prefer a science hull with a secondary deflector. Search owned gear, then read item stats, because a Radiation text match is not a damage-type tag.",
  },
];
