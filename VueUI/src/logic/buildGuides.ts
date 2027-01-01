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
      "Radiation can be exotic or non-exotic depending on the source. Exotic radiation gains Category 1 damage from Exotic Particle Generator. Tyken's Rift and Gravity Well are kinetic exotic powers, not radiation. Prefer a science hull with a secondary deflector, then read item stats, because a Radiation text match is not a damage-type tag. Gear tiers keep the same Aux, EPG, and Control Expertise priorities and swap in substitutes the player can actually obtain. STOBetter intro builds are the newer exotic baselines by budget.",
  },
  {
    id: "damage-mechanics",
    title: "Damage mechanics",
    status: "draft",
    aliases: ["mechanics", "damage categories", "crit"],
    summary:
      "Bonuses add inside a category and multiply across categories. Use this when comparing two items, including crit chance and severity, accuracy overflow, armor penetration, and the one energy-type rule for type-specific consoles.",
  },
  {
    id: "torpedoes",
    title: "Torpedoes",
    status: "draft",
    aliases: ["torpedo", "projectile"],
    summary:
      "Torpedo secondary effects differ more than standard energy weapons. Radiation-proc torpedoes are thematic. Exotic science guidance prefers Gravimetric and Particle Emission Plasma launchers, whose secondary effects scale with Exotic Particle Generator.",
  },
  {
    id: "survivability",
    title: "Survivability and cooldown reduction",
    status: "draft",
    aliases: ["survivability", "survival", "cdr"],
    summary:
      "The site owner's default is a balance of survivability, damage, and cooldown reduction. Keep at least two heal or resist tools, more for solo or Advanced play, and do not ignore recharge.",
  },
];
