export type LoadoutPresenceAction = "create" | "select" | "hold";

export type LoadoutPresenceDecision = {
  action: LoadoutPresenceAction;
  selectedId: string | null;
};

/**
 * The builder mints a blank loadout when a captain opens a hull that has none.
 * After they delete the last loadout, that mint must not run again or Delete
 * looks like it did nothing.
 */
export function decideLoadoutPresence(input: {
  hasShip: boolean;
  hasCharacter: boolean;
  loadoutIds: readonly string[];
  selectedId: string | null;
  suppressCreate: boolean;
  /** Route query id. Wins when that build is on this hull. */
  preferredId?: string | null;
}): LoadoutPresenceDecision {
  if (!input.hasShip || !input.hasCharacter) {
    return { action: "hold", selectedId: input.selectedId };
  }
  if (input.loadoutIds.length === 0) {
    if (input.suppressCreate) return { action: "hold", selectedId: null };
    return { action: "create", selectedId: null };
  }
  if (input.preferredId && input.loadoutIds.includes(input.preferredId)) {
    return input.selectedId === input.preferredId
      ? { action: "hold", selectedId: input.preferredId }
      : { action: "select", selectedId: input.preferredId };
  }
  if (
    input.selectedId == null ||
    !input.loadoutIds.includes(input.selectedId)
  ) {
    return { action: "select", selectedId: input.loadoutIds[0] ?? null };
  }
  return { action: "hold", selectedId: input.selectedId };
}

export function migratedBuildLocation(shipId: number, loadoutId: string): {
  name: "ship-loadout";
  params: { id: string };
  query: { loadout: string };
} {
  return {
    name: "ship-loadout",
    params: { id: String(shipId) },
    query: { loadout: loadoutId },
  };
}

export function loadoutsAfterDeleteChoice(
  loadoutIds: readonly string[],
  deletedId: string,
): { selectedId: string | null; suppressCreate: boolean } {
  const remainingIds = loadoutIds.filter((id) => id !== deletedId);
  if (remainingIds.length === 0) {
    return { selectedId: null, suppressCreate: true };
  }
  return { selectedId: remainingIds[0] ?? null, suppressCreate: false };
}

export function deleteLoadoutConfirmText(name: string): string {
  return `Are you sure you want to delete the loadout ${name}?`;
}
