import { describe, expect, it } from "vitest";
import {
  buildSharedTabs,
  itemTabForType,
  resolveSharedSubtab,
  resolveSharedTab,
  rowsForSharedSubtab,
  sharedSubtabForRow,
  type SharedTabSourceRow,
} from "@/logic/collection/sharedCollectionTabs";

function row(
  partial: Partial<SharedTabSourceRow> & Pick<SharedTabSourceRow, "key" | "kind">,
): SharedTabSourceRow {
  return partial;
}

describe("shared collection tabs", () => {
  it("groups owned rows into catalog tabs and hides empty ones", () => {
    const tabs = buildSharedTabs([
      row({
        key: "ship",
        kind: "ship",
        factionLede: "Federation",
      }),
      row({
        key: "console",
        kind: "item",
        itemType: "Universal Console",
      }),
      row({
        key: "weapon",
        kind: "item",
        itemType: "Experimental Weapon",
      }),
      row({
        key: "hangar",
        kind: "item",
        itemType: "Hangar Bay",
      }),
    ]);

    expect(tabs.map((tab) => [tab.id, tab.count])).toEqual([
      ["starships", 1],
      ["consoles", 1],
      ["weapons", 1],
      ["hangar-pets", 1],
    ]);
  });

  it("builds ship faction subtabs, including All, and keeps unknown factions", () => {
    const tabs = buildSharedTabs([
      row({ key: "fed", kind: "ship", factionLede: "Federation" }),
      row({ key: "kdf", kind: "ship", factionLede: "Klingon Empire" }),
      row({ key: "unknown", kind: "ship" }),
    ]);
    const ships = tabs[0]!;
    expect(ships.subtabs.map((tab) => [tab.id, tab.rows.length])).toEqual([
      ["all", 3],
      ["federation", 1],
      ["klingon-empire", 1],
      ["unknown-faction", 1],
    ]);
  });

  it("uses Space and Ground for personal traits and catalog types elsewhere", () => {
    expect(
      sharedSubtabForRow(row({ key: "t", kind: "trait", traitEnvironment: "ground" })),
    ).toEqual({ id: "ground", label: "Ground" });
    expect(
      sharedSubtabForRow(
        row({
          key: "st",
          kind: "starshipTrait",
          starshipTraitType: "faction-specific",
        }),
      ),
    ).toEqual({ id: "faction-specific", label: "Faction-specific" });
    expect(itemTabForType("Ship Fore Weapon")).toBe("weapons");
    expect(itemTabForType("Warp Engine")).toBe("ship-gear");
    expect(itemTabForType("Hangar Bay")).toBe("hangar-pets");
    expect(itemTabForType("Kit Module")).toBe("ground");
    expect(itemTabForType("Inventory")).toBe("other-items");
    expect(itemTabForType(null)).toBe("other-items");
  });

  it("hides a lone item subtab and keeps ship All even for one faction", () => {
    const tabs = buildSharedTabs([
      row({ key: "fed", kind: "ship", factionLede: "Federation" }),
      row({ key: "console", kind: "item", itemType: "Universal Console" }),
    ]);
    expect(tabs[0]!.subtabs.map((tab) => tab.id)).toEqual(["all", "federation"]);
    expect(tabs[1]!.subtabs.map((tab) => tab.id)).toEqual(["universal-console"]);
  });

  it("falls back when a linked tab or subtab is missing", () => {
    const tabs = buildSharedTabs([
      row({ key: "fed", kind: "ship", factionLede: "Federation" }),
      row({ key: "trait", kind: "trait", traitEnvironment: "space" }),
    ]);
    expect(resolveSharedTab("weapons", tabs.map((tab) => tab.id))).toBe("starships");
    expect(resolveSharedTab("traits", tabs.map((tab) => tab.id))).toBe("traits");
    const ships = tabs[0]!;
    expect(resolveSharedSubtab("dominion", ships.subtabs.map((tab) => tab.id))).toBe(
      "all",
    );
    expect(rowsForSharedSubtab(ships, "federation").map((entry) => entry.key)).toEqual([
      "fed",
    ]);
  });
});
