import { normalizeCatalogSearchText } from "@/utils/normalizeCatalogSearch";
import { TIER_BY_ID, shipRewards } from "./data";
import type { RewardDefinition } from "./types";

/** Filter pack ship rewards for the Configuration target picker. */
export function filterPackTargetShips(
  query: unknown,
  ships: readonly RewardDefinition[] = shipRewards(),
): RewardDefinition[] {
  const q = normalizeCatalogSearchText(query);
  if (!q) return [...ships];

  return ships.filter((ship) => {
    const name = normalizeCatalogSearchText(ship.name);
    const tier = normalizeCatalogSearchText(
      TIER_BY_ID.get(ship.tierId)?.label ?? "",
    );
    return name.includes(q) || tier.includes(q);
  });
}
