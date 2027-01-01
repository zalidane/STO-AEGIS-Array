import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHECK_IN_GAME, itemObtainFromCatalog } from "./itemObtain.js";

const ships = [
  {
    id: 1,
    name: "Clarke Multi-Mission Command Cruiser",
    uniconsole: "Console - Universal - Genesis Seed",
    uniconsoleId: 10,
  },
  {
    id: 2,
    name: "Atlantis Temporal Destroyer",
    experimentalWeapon: "Focused Particle Cannon",
    experimentalWeaponId: 20,
  },
  {
    id: 3,
    name: "Batlh Intel Science Vessel",
    wikiName: "Batlh Intel Science Vessel",
  },
];

describe("item obtain fields", () => {
  it("marks a unique ship console as ship-granted", () => {
    const obtain = itemObtainFromCatalog({
      itemId: 10,
      itemName: "Console - Universal - Genesis Seed",
      who: null,
      ships,
    });
    assert.deepEqual(obtain.grantedByShips, ["Clarke Multi-Mission Command Cruiser"]);
    assert.equal(obtain.shipGranted, true);
    assert.match(obtain.obtain, /Clarke Multi-Mission Command Cruiser/);
  });

  it("lists a default experimental weapon ship without treating the weapon as ship-only", () => {
    const obtain = itemObtainFromCatalog({
      itemId: 20,
      itemName: "Focused Particle Cannon",
      who: null,
      ships,
    });
    assert.deepEqual(obtain.grantedByShips, ["Atlantis Temporal Destroyer"]);
    assert.equal(obtain.shipGranted, false);
    assert.match(obtain.source ?? "", /Atlantis Temporal Destroyer/);
  });

  it("returns check in-game when catalog source fields are empty", () => {
    const obtain = itemObtainFromCatalog({
      itemId: 30,
      itemName: "Console - Universal - Delphic Tear Generator",
      who: null,
      ships,
    });
    assert.deepEqual(obtain.grantedByShips, []);
    assert.equal(obtain.source, null);
    assert.equal(obtain.obtain, CHECK_IN_GAME);
    assert.equal(obtain.shipGranted, false);
  });

  it("treats a who value that names one ship as a ship grant", () => {
    const obtain = itemObtainFromCatalog({
      itemId: 40,
      itemName: "Console - Universal - Radiation Bombardment Matrix",
      who: "Batlh Intel Science Vessel",
      ships,
    });
    assert.equal(obtain.shipGranted, true);
    assert.deepEqual(obtain.grantedByShips, ["Batlh Intel Science Vessel"]);
  });
});
