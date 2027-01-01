import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemorySiteCollectionRepository } from "../auth/collectionRepository.js";
import { createMemoryCollectionShareRepository } from "../auth/collectionShareRepository.js";
import {
  createMemoryMcpCatalog,
  sampleRadiationConsole,
  sampleScienceShip,
} from "./memoryCatalog.js";
import { parseShareRef } from "./shareRef.js";
import {
  checkBuildTool,
  getCollectionTool,
  getItemTool,
  getShipTool,
  searchCatalogTool,
} from "./tools.js";

const CODE = "ep3dk8kuxr45";
const OTHER = "zzzzzzzzzzzz";

async function seeded() {
  const shares = createMemoryCollectionShareRepository({ mint: () => CODE });
  const collections = createMemorySiteCollectionRepository();
  const userId = "user-1";
  await collections.save({
    userId,
    formatVersion: 2,
    expectedVersion: 0,
    now: new Date("2026-12-31T00:00:00.000Z"),
    payload: {
      version: 5,
      userId: "should-not-leak",
      displayName: "Hidden",
      activeCharacterId: "c1",
      activeAccountId: "a1",
      accounts: [{ id: "a1", name: "PC", platform: "pc" }],
      characters: [
        { id: "c1", name: "Sla'yor", accountId: "a1", career: "engineering", faction: "klingon" },
      ],
      entries: [
        {
          characterId: "c1",
          kind: "ship",
          catalogId: 10,
          catalogKey: { name: "Batlh Intel Science Vessel" },
        },
        {
          characterId: "c1",
          kind: "item",
          catalogId: 22,
          catalogKey: { name: "Console - Science - Exotic Particle Field Exciter", type: "Ship Science Console" },
        },
      ],
      loadouts: [],
    },
  });
  await shares.enable(userId, new Date("2026-12-31T00:00:00.000Z"));
  const catalog = createMemoryMcpCatalog({
    ships: [sampleScienceShip()],
    items: [
      sampleRadiationConsole(),
      {
        id: 24,
        name: "Antiproton Dual Heavy Cannons",
        type: "Ship Fore Weapon",
        rarity: "Common",
        bind: null,
        who: null,
        equipLimit: null,
        stats: [],
        modifiers: [],
        sets: [],
      },
      {
        id: 22,
        name: "Console - Science - Exotic Particle Field Exciter",
        type: "Ship Science Console",
        rarity: "Very Rare",
        bind: "Account",
        who: null,
        equipLimit: null,
        stats: [{ heading: null, text: "Exotic damage" }],
        modifiers: [],
        sets: [],
        searchText: "Exotic Particle Field Exciter",
      },
      {
        id: 23,
        name: "Console - Universal - Theta Radiation Vents",
        type: "Universal Console",
        rarity: "Very Rare",
        bind: null,
        who: null,
        equipLimit: 1,
        stats: [{ heading: null, text: "Radiation Damage" }],
        modifiers: [],
        sets: [],
        searchText: "Theta Radiation Vents radiation",
      },
    ],
    starshipTraits: [
      { kind: "starshipTrait", id: 31, name: "Improved Tachyon Beam", shipIds: [10] },
    ],
  });
  return { deps: { catalog, shares, collections }, shares };
}

describe("share ref parsing", () => {
  it("accepts a code or a full share URL", () => {
    assert.equal(parseShareRef(CODE), CODE);
    assert.equal(parseShareRef(`https://aegisarray.com/c/${CODE}`), CODE);
    assert.equal(parseShareRef(`/c/${CODE}`), CODE);
    assert.equal(parseShareRef("nope"), null);
  });
});

describe("MCP catalog tools", () => {
  it("searches radiation items and returns ship seating", async () => {
    const { deps } = await seeded();
    const search = await searchCatalogTool(deps, { kind: "item", damageType: "Radiation" });
    assert.equal(search.ok, true);
    if (!search.ok) return;
    const data = search.data as { items: Array<{ name: string }> };
    assert.ok(data.items.some((item) => item.name.includes("Radiation")));

    const ship = await getShipTool(deps, { name: "Batlh Intel Science Vessel" });
    assert.equal(ship.ok, true);
    if (!ship.ok) return;
    const shipDetails = ship.data as { consoles: { science: number }; secondaryDeflector: boolean };
    assert.equal(shipDetails.consoles.science, 5);
    assert.equal(shipDetails.secondaryDeflector, true);

    const item = await getItemTool(deps, { name: "Console - Universal - Radiation Bombardment Matrix" });
    assert.equal(item.ok, true);
    if (!item.ok) return;
    const itemDetails = item.data as {
      shipGranted: boolean;
      obtain: string;
      grantedByShips: string[];
    };
    assert.equal(itemDetails.shipGranted, true);
    assert.deepEqual(itemDetails.grantedByShips, ["Batlh Intel Science Vessel"]);
    assert.match(itemDetails.obtain, /Batlh Intel Science Vessel/);

    const unownedSearch = await searchCatalogTool(deps, {
      kind: "item",
      text: "Theta Radiation Vents",
    });
    assert.equal(unownedSearch.ok, true);
    if (!unownedSearch.ok) return;
    const hits = unownedSearch.data as {
      items: Array<{ name: string; shipGranted?: boolean; obtain?: string }>;
    };
    const theta = hits.items.find((row) => row.name.includes("Theta Radiation"));
    assert.equal(theta?.shipGranted, false);
    assert.equal(theta?.obtain, "check in-game");
  });

  it("reads a live share, labels hull grants, and hides identity", async () => {
    const { deps } = await seeded();
    const collection = await getCollectionTool(deps, {
      share: `https://aegisarray.com/c/${CODE}`,
      tab: "starships",
    });
    assert.equal(collection.ok, true);
    if (!collection.ok) return;
    const data = collection.data as {
      captain: { name: string };
      items: Array<{ name: string }>;
    };
    assert.equal(data.captain.name, "Sla'yor");
    assert.equal(data.items[0]?.name, "Batlh Intel Science Vessel");
    assert.equal(JSON.stringify(data).includes("Hidden"), false);
    assert.equal(JSON.stringify(data).includes("should-not-leak"), false);

    const consoles = await getCollectionTool(deps, { share: CODE, tab: "consoles", pageSize: 25 });
    assert.equal(consoles.ok, true);
    if (!consoles.ok) return;
    const consoleData = consoles.data as { items: Array<{ name: string; grant: string | null }> };
    const granted = consoleData.items.find((row) => row.name.includes("Radiation Bombardment"));
    assert.equal(granted?.grant, "from Batlh Intel Science Vessel");
  });

  it("returns not-found for unknown or revoked codes", async () => {
    const { deps, shares } = await seeded();
    const unknown = await getCollectionTool(deps, { share: OTHER });
    assert.equal(unknown.ok, false);
    await shares.revokeActive("user-1", new Date("2026-12-31T01:00:00.000Z"));
    const revoked = await getCollectionTool(deps, { share: CODE });
    assert.equal(revoked.ok, false);
    if (revoked.ok) return;
    assert.equal(revoked.error, "Share code was not found.");
  });

  it("filters owned radiation gear and checks a proposed build", async () => {
    const { deps } = await seeded();
    const owned = await searchCatalogTool(deps, {
      kind: "item",
      damageType: "Radiation",
      ownedOnly: true,
      share: CODE,
    });
    assert.equal(owned.ok, true);
    if (!owned.ok) return;
    const ownedData = owned.data as { items: Array<{ name: string }> };
    assert.ok(ownedData.items.some((item) => item.name.includes("Radiation Bombardment")));
    assert.equal(
      ownedData.items.some((item) => item.name.includes("Theta Radiation")),
      false,
    );

    const check = await checkBuildTool(deps, {
      ship: "Batlh Intel Science Vessel",
      share: CODE,
      slots: [
        { slot: "universalConsole-0", name: "Console - Universal - Radiation Bombardment Matrix" },
        { slot: "scienceConsole-0", name: "Console - Universal - Theta Radiation Vents" },
        { slot: "foreWeapon-0", name: "Console - Science - Exotic Particle Field Exciter" },
        { slot: "foreWeapon-1", name: "Antiproton Dual Heavy Cannons" },
      ],
    });
    assert.equal(check.ok, true);
    if (!check.ok) return;
    const fills = (check.data as { fills: Array<{ issues: string[] }> }).fills;
    assert.deepEqual(fills[0]?.issues, []);
    assert.ok(fills[1]?.issues.includes("unowned"));
    assert.ok(fills[2]?.issues.includes("does-not-fit"));
    assert.ok(fills[3]?.issues.includes("does-not-fit"));
    assert.deepEqual((check.data as { warnings: string[] }).warnings, ["survivability-unchecked"]);

    const noHeals = await checkBuildTool(deps, {
      ship: "Batlh Intel Science Vessel",
      slots: [
        { slot: "boff-0-ensign", name: "Gravity Well" },
        { slot: "boff-0-lieutenant", name: "Tyken's Rift" },
      ],
    });
    assert.equal(noHeals.ok, true);
    if (!noHeals.ok) return;
    assert.deepEqual((noHeals.data as { warnings: string[] }).warnings, ["no-self-heals"]);

    const baseline = await checkBuildTool(deps, {
      ship: "Batlh Intel Science Vessel",
      slots: [
        { slot: "boff-0-ensign", name: "Hazard Emitters" },
        { slot: "boff-0-lieutenant", name: "Science Team" },
      ],
    });
    assert.equal(baseline.ok, true);
    if (!baseline.ok) return;
    assert.deepEqual((baseline.data as { warnings: string[] }).warnings, []);
  });
});
