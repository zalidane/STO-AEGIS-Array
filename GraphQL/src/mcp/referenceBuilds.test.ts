import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  listReferenceBuildPayload,
  listReferenceBuilds,
  referenceBuildCounts,
  referenceBuildsForGuide,
  referenceBuildsUri,
} from "./referenceBuilds.js";

describe("reference builds", () => {
  it("loads the STOBetter intro-build catalog with type and budget counts", () => {
    const builds = listReferenceBuilds();
    const counts = referenceBuildCounts();
    assert.equal(builds.length, 100);
    assert.equal(counts.total, 100);
    assert.equal(counts.byType.exotic, 10);
    assert.equal(counts.byType.dewSci, 7);
    assert.equal(counts.byType.torpSci, 1);
    assert.equal(counts.byType["energy-beam"], 13);
    assert.equal(counts.byType["energy-cannon"], 18);
    assert.equal(counts.byType["energy-mode"], 14);
    assert.equal(counts.byType.kinetic, 14);
    assert.equal(counts.byType.carrier, 6);
    assert.equal(counts.byType.tank, 7);
    assert.equal(counts.byType.support, 6);
    assert.equal(counts.byType["support-tank"], 4);
    assert.equal(counts.byBudget.starter, 7);
    assert.equal(counts.byBudget.economy, 11);
    assert.equal(counts.byBudget.midrange, 18);
    assert.equal(counts.byBudget.premium, 46);
    assert.equal(counts.byBudget.signature, 18);
    assert.equal(
      builds.every((build) => build.url.startsWith("https://www.stobetter.com/intro-builds/")),
      true,
    );
    assert.equal(new Set(builds.map((build) => build.id)).size, 100);
  });

  it("returns matching references for each public guide", () => {
    const radiation = referenceBuildsForGuide("radiation");
    const torpedoes = referenceBuildsForGuide("torpedoes");
    const survivability = referenceBuildsForGuide("survivability");
    const mechanics = referenceBuildsForGuide("damage-mechanics");
    const energy = referenceBuildsForGuide("energy-weapons");
    const dewSci = referenceBuildsForGuide("dew-sci");
    assert.equal(radiation.some((build) => build.id === "jay-exotic-annorax"), true);
    assert.equal(radiation.some((build) => build.id === "jay-exotic-t5-intrepid"), true);
    assert.equal(radiation.some((build) => build.id === "eph289-exotic-palatine"), true);
    assert.equal(torpedoes.some((build) => build.buildType === "kinetic"), true);
    assert.equal(energy.length, 45);
    assert.equal(energy.every((build) => build.buildType.startsWith("energy-")), true);
    assert.equal(dewSci.some((build) => build.id === "jay-dewsci-fleet-scryer"), true);
    assert.equal(dewSci.some((build) => build.buildType === "dewSci"), true);
    assert.equal(survivability.some((build) => build.buildType === "tank"), true);
    assert.equal(mechanics.length, 100);
    const payload = listReferenceBuildPayload();
    assert.equal(payload.uri, referenceBuildsUri());
    assert.match(payload.note, /r\/stobuilds/);
    assert.match(payload.note, /Seasons 11.5-13/);
  });
});
