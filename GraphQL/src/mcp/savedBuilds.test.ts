import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { createPrismaClient } from "@sto-aegis/database";
import { createPrismaMcpCatalog } from "./prismaCatalog.js";
import { describeSavedBuild, findSavedBuild, listSavedBuilds } from "./savedBuilds.js";

const fixture = JSON.parse(
  readFileSync(join(process.cwd(), "src/mcp/fixtures/science-tester-loadout.json"), "utf8"),
) as Record<string, unknown>;

const payload = {
  version: 5,
  characters: [
    {
      id: "cba48ebc-dd57-4a04-9a7d-d258b4708ae1",
      name: "Antonel Darksky",
      accountId: "a1",
      career: "engineering",
    },
  ],
  loadouts: [fixture],
};

describe("saved builds", () => {
  it("returns stored captain specializations and null when none were chosen", async () => {
    const { prisma } = createPrismaClient();
    const catalog = createPrismaMcpCatalog(prisma);
    const withSpecs = {
      ...payload,
      characters: [
        {
          id: "cba48ebc-dd57-4a04-9a7d-d258b4708ae1",
          name: "Antonel Darksky",
          primarySpecialization: "temporal",
          secondarySpecialization: "strategist",
        },
      ],
    };
    const loadout = findSavedBuild(withSpecs, { name: "Science Tester" });
    assert.ok(loadout);
    if (!loadout) return;
    const detail = await describeSavedBuild(catalog, withSpecs, loadout);
    assert.equal(detail.captainSpecializations.primary, "temporal");
    assert.equal(detail.captainSpecializations.secondary, "strategist");
    await prisma.$disconnect();
  });

  it("lists Science Tester for Antonel Darksky", () => {
    const listed = listSavedBuilds(payload, "Antonel Darksky");
    assert.equal(listed.length, 1);
    assert.equal(listed[0]?.name, "Science Tester");
    assert.equal(listed[0]?.ship, "Rallus Temporal Dyson Science Destroyer");
    assert.equal(listed[0]?.id, "06c9747b-7c23-411e-b353-eee2f2601851");
  });

  it("resolves the Science Tester loadout names from the catalog", async () => {
    const { prisma } = createPrismaClient();
    const catalog = createPrismaMcpCatalog(prisma);
    const loadout = findSavedBuild(payload, { name: "Science Tester", captain: "Antonel Darksky" });
    assert.ok(loadout);
    if (!loadout) return;
    const detail = await describeSavedBuild(catalog, payload, loadout);
    assert.equal(detail.ship, "Rallus Temporal Dyson Science Destroyer");
    assert.equal(detail.captain, "Antonel Darksky");
    const names = detail.slots.map((slot) => slot.name);
    assert.ok(names.includes("Dark Matter Quantum Torpedo Launcher Mk XII [CrtH]x2 [Dmg]"));
    assert.ok(names.includes("Focused Particle Cannon"));
    assert.ok(names.includes("Gravity Well"));
    assert.ok(names.includes("Temporal Anchor"));
    assert.ok(names.includes("Radiant Detonation Matrix"));
    assert.equal(detail.dutyOfficers.length, 0);
    assert.ok(detail.missing.some((note) => /Duty officers/.test(note)));
    assert.equal(detail.captainSpecializations.primary, null);
    assert.equal(detail.captainSpecializations.secondary, null);
    assert.equal(detail.missing.some((note) => /specialization/i.test(note)), false);
    const fore = detail.slots.find((slot) => slot.slot === "foreWeapon-0");
    assert.equal(fore?.mark, "XV");
    assert.equal(fore?.rarity, "Epic");
    await prisma.$disconnect();
  });
});
