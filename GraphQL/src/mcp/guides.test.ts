import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { unresolvedCatalogRefs } from "./guideCatalog.js";
import { getBuildGuide, listBuildGuides, loadBuildGuides } from "./guides.js";

describe("build guides", () => {
  it("loads the draft radiation guide and resolves aliases", () => {
    const listed = listBuildGuides();
    assert.equal(listed.some((guide) => guide.id === "radiation"), true);
    const radiation = getBuildGuide("radiation");
    assert.ok(radiation);
    assert.equal(radiation?.status, "draft");
    assert.equal(getBuildGuide("rad")?.id, "radiation");
    assert.equal(getBuildGuide("exotic radiation")?.id, "radiation");
    assert.match(radiation?.body ?? "", /search_catalog/);
    assert.match(radiation?.body ?? "", /verify/);
    assert.match(radiation?.body ?? "", /open question/);
    assert.match(radiation?.body ?? "", /https:\/\//);
    assert.match(radiation?.body ?? "", /in-game testing by the site owner, Dec 31 2026/);
    assert.match(radiation?.body ?? "", /Structural Integrity Collapse` is Physical/);
    assert.match(radiation?.body ?? "", /run high Aux for the Rift/);
    assert.match(radiation?.body ?? "", /compare builds in the same mode/);
    assert.match(radiation?.body ?? "", /## Gear tiers/);
    assert.match(radiation?.body ?? "", /## Reference builds/);
    assert.match(radiation?.body ?? "", /stobetter.com\/intro-builds\/jay\/exotic-annorax/);
    assert.match(radiation?.body ?? "", /Seasons 11.5-13/);
    assert.match(radiation?.body ?? "", /### New \/ free-to-play/);
    assert.match(radiation?.body ?? "", /### Mid/);
    assert.match(radiation?.body ?? "", /### Endgame/);
    assert.match(radiation?.body ?? "", /### Whale \(optional\)/);
    assert.match(radiation?.body ?? "", /Tiers are about substitutes, not a different build/);
    assert.match(radiation?.body ?? "", /Low-gear players should still run high Aux/);
    assert.match(radiation?.body ?? "", /check in-game/);
    assert.match(radiation?.body ?? "", /Destabilizing Resonance Beam` and `Structural Integrity Collapse` are Physical/);
    assert.match(radiation?.body ?? "", /## Shopping list/);
    assert.match(radiation?.body ?? "", /Console - Universal - Delphic Tear Generator/);
    assert.match(radiation?.body ?? "", /shipGranted: false/);
    assert.equal(radiation?.status, "draft");
    assert.equal(getBuildGuide("mechanics")?.id, "damage-mechanics");
    assert.equal(getBuildGuide("torpedo")?.id, "torpedoes");
    assert.equal(getBuildGuide("survivability")?.id, "survivability");
    assert.equal(getBuildGuide("cdr")?.id, "survivability");
    const survivability = getBuildGuide("survivability");
    assert.equal(survivability?.status, "draft");
    assert.match(survivability?.body ?? "", /three pillars/);
    assert.match(survivability?.body ?? "", /site owner's recommendation/);
    assert.match(survivability?.body ?? "", /Hazard Emitters/);
    assert.match(survivability?.body ?? "", /Auxiliary Power to the Structural Integrity Field/);
    assert.match(survivability?.body ?? "", /Photonic Officer/);
    assert.match(survivability?.body ?? "", /stowiki\.net/);
    assert.match(survivability?.body ?? "", /Rank III of Reverse Shield Polarity/);
    assert.match(survivability?.body ?? "", /needs a Commander seat/);
    assert.match(survivability?.body ?? "", /## Reference builds/);
    assert.match(radiation?.body ?? "", /survivability/);
    const mechanics = getBuildGuide("damage-mechanics");
    assert.match(mechanics?.body ?? "", /1 \+ CrtC/);
    assert.match(mechanics?.body ?? "", /## Sources/);
    assert.match(mechanics?.body ?? "", /same mode/);
    assert.match(mechanics?.body ?? "", /survivability/);
    assert.match(mechanics?.body ?? "", /## Reference builds/);
    assert.match(mechanics?.body ?? "", /intro-builds/);
    assert.equal(mechanics?.status, "draft");
  });

  it("resolves every referenced catalog name in the committed extractor JSON", () => {
    const missing = loadBuildGuides().flatMap((guide) =>
      unresolvedCatalogRefs(guide.catalogRefs).map((ref) => `${guide.id}:${ref.kind}:${ref.name}`),
    );
    assert.deepEqual(missing, []);
  });
});
