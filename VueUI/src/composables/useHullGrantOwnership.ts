import { computed } from "vue";
import { useQuery } from "@vue/apollo-composable";
import { storeToRefs } from "pinia";
import {
  InfoboxesDocument,
  ShipsDocument,
  StarshipTraitsDocument,
} from "@/graphql/generated/graphql";
import { useCollectionStore } from "@/stores/collection";
import {
  grantForCatalogId,
  grantSourceLabel,
  hullGrantsVisibleToActive,
  type HullGrantCatalog,
} from "@/logic/collection/hullGrantOwnership";
import type { CatalogKind } from "@/logic/collection/types";

export function useHullGrantOwnership() {
  const store = useCollectionStore();
  const { state } = storeToRefs(store);
  const { result: shipsResult } = useQuery(ShipsDocument);
  const { result: starshipResult } = useQuery(StarshipTraitsDocument);
  const { result: itemsResult } = useQuery(InfoboxesDocument);

  const catalog = computed<HullGrantCatalog>(() => ({
    ships: shipsResult.value?.ships ?? [],
    starshipTraits: starshipResult.value?.starshipTraits ?? [],
    items: itemsResult.value?.infoboxes ?? [],
  }));

  const grants = computed(() => hullGrantsVisibleToActive(state.value, catalog.value));

  function grantFor(kind: CatalogKind, catalogId: number) {
    return grantForCatalogId(grants.value, kind, catalogId);
  }

  function sourceLabel(kind: CatalogKind, catalogId: number): string {
    const grant = grantFor(kind, catalogId);
    return grant ? grantSourceLabel(grant.sourceShipNames) : "";
  }

  return { catalog, grants, grantFor, sourceLabel };
}
