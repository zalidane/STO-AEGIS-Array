import { computed, toValue, type MaybeRefOrGetter } from "vue";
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

const EMPTY_SHIPS: HullGrantCatalog["ships"] = [];
const EMPTY_TRAITS: HullGrantCatalog["starshipTraits"] = [];
const EMPTY_ITEMS: HullGrantCatalog["items"] = [];

export function useHullGrantOwnership(
  enabled: MaybeRefOrGetter<boolean> = true,
  needsItems: MaybeRefOrGetter<boolean> = true,
) {
  const store = useCollectionStore();
  const { state } = storeToRefs(store);
  const active = computed(() => toValue(enabled));
  const loadItems = computed(() => active.value && toValue(needsItems));
  const queryOptions = () => ({ enabled: active.value });
  const itemQueryOptions = () => ({ enabled: loadItems.value });
  const { result: shipsResult } = useQuery(ShipsDocument, undefined, queryOptions);
  const { result: starshipResult } = useQuery(
    StarshipTraitsDocument,
    undefined,
    queryOptions,
  );
  const { result: itemsResult } = useQuery(
    InfoboxesDocument,
    undefined,
    itemQueryOptions,
  );

  const catalog = computed<HullGrantCatalog>(() => ({
    ships: shipsResult.value?.ships ?? EMPTY_SHIPS,
    starshipTraits: starshipResult.value?.starshipTraits ?? EMPTY_TRAITS,
    items: itemsResult.value?.infoboxes ?? EMPTY_ITEMS,
  }));

  const grants = computed(() =>
    active.value ? hullGrantsVisibleToActive(state.value, catalog.value) : [],
  );

  function grantFor(kind: CatalogKind, catalogId: number) {
    return grantForCatalogId(grants.value, kind, catalogId);
  }

  function sourceLabel(kind: CatalogKind, catalogId: number): string {
    const grant = grantFor(kind, catalogId);
    return grant ? grantSourceLabel(grant.sourceShipNames) : "";
  }

  return { catalog, grants, grantFor, sourceLabel };
}
