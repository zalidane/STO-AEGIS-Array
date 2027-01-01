import { describe, expect, it } from "vitest";
import {
  BUILD_GUIDES_LEDE,
  PUBLIC_BUILD_GUIDES,
  buildGuidesTitle,
} from "@/logic/buildGuides";

describe("build guides page copy", () => {
  it("lists the draft radiation guide without account wording", () => {
    expect(buildGuidesTitle()).toBe("Build guides");
    expect(BUILD_GUIDES_LEDE).toMatch(/agent/i);
    expect(BUILD_GUIDES_LEDE).not.toMatch(/\baccount\b/i);
    expect(PUBLIC_BUILD_GUIDES.map((guide) => guide.id)).toEqual([
      "radiation",
      "damage-mechanics",
      "energy-weapons",
      "dew-sci",
      "torpedoes",
      "survivability",
    ]);
    expect(PUBLIC_BUILD_GUIDES[0]?.status).toBe("draft");
    expect(PUBLIC_BUILD_GUIDES[0]?.aliases).toContain("radiation");
    expect(PUBLIC_BUILD_GUIDES[0]?.summary).toMatch(/Radiation/);
    expect(PUBLIC_BUILD_GUIDES[0]?.summary).toMatch(/Gear tiers/);
    expect(PUBLIC_BUILD_GUIDES[0]?.summary).toMatch(/STOBetter/);
    expect(PUBLIC_BUILD_GUIDES[1]?.summary).toMatch(/category/i);
    expect(PUBLIC_BUILD_GUIDES[1]?.summary).toMatch(/\[Dmg\]/);
    expect(PUBLIC_BUILD_GUIDES[2]?.summary).toMatch(/firing mode/);
    expect(PUBLIC_BUILD_GUIDES[3]?.summary).toMatch(/same mode/);
    expect(PUBLIC_BUILD_GUIDES[4]?.summary).toMatch(/Concentrate Firepower/);
    expect(PUBLIC_BUILD_GUIDES[5]?.summary).toMatch(/cooldown reduction/);
  });
});
