import {
  computed,
  effectScope,
  onScopeDispose,
  ref,
  toValue,
  type MaybeRefOrGetter,
} from "vue";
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
  type DerivedHullGrant,
  type HullGrantCatalog,
} from "@/logic/collection/hullGrantOwnership";
import type { CatalogKind } from "@/logic/collection/types";

const EMPTY_SHIPS: HullGrantCatalog["ships"] = [];
const EMPTY_TRAITS: HullGrantCatalog["starshipTraits"] = [];
const EMPTY_ITEMS: HullGrantCatalog["items"] = [];

type HullGrantApi = {
  catalog: { value: HullGrantCatalog };
  grants: { value: DerivedHullGrant[] };
  grantFor: (kind: CatalogKind, catalogId: number) => DerivedHullGrant | null;
  sourceLabel: (kind: CatalogKind, catalogId: number) => string;
};

let sharedScope: ReturnType<typeof effectScope> | null = null;
let sharedApi: HullGrantApi | null = null;
const grantUsers = ref(0);
const itemUsers = ref(0);

function createSharedApi(): HullGrantApi {
  const store = useCollectionStore();
  const { state } = storeToRefs(store);
  const grantsEnabled = computed(() => grantUsers.value > 0);
  const itemsEnabled = computed(() => grantsEnabled.value && itemUsers.value > 0);
  const { result: shipsResult } = useQuery(ShipsDocument, undefined, () => ({
    enabled: grantsEnabled.value,
  }));
  const { result: starshipResult } = useQuery(
    StarshipTraitsDocument,
    undefined,
    () => ({ enabled: grantsEnabled.value }),
  );
  const { result: itemsResult } = useQuery(InfoboxesDocument, undefined, () => ({
    enabled: itemsEnabled.value,
  }));

  const catalog = computed<HullGrantCatalog>(() => ({
    ships: shipsResult.value?.ships ?? EMPTY_SHIPS,
    starshipTraits: starshipResult.value?.starshipTraits ?? EMPTY_TRAITS,
    items: itemsResult.value?.infoboxes ?? EMPTY_ITEMS,
  }));

  const grants = computed(() =>
    grantsEnabled.value
      ? hullGrantsVisibleToActive(state.value, catalog.value)
      : [],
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

function sharedHullGrants(): HullGrantApi {
  if (!sharedApi) {
    sharedScope = effectScope(true);
    sharedApi = sharedScope.run(() => createSharedApi())!;
  }
  return sharedApi;
}

/** One catalog subscription and grant list for every Collect button on the page. */
export function useHullGrantOwnership(
  enabled: MaybeRefOrGetter<boolean> = true,
  needsItems: MaybeRefOrGetter<boolean> = true,
) {
  const api = sharedHullGrants();
  const wantsGrants = computed(() => toValue(enabled));
  const wantsItems = computed(() => wantsGrants.value && toValue(needsItems));
  let countedGrants = false;
  let countedItems = false;

  function syncDemand() {
    if (wantsGrants.value && !countedGrants) {
      grantUsers.value += 1;
      countedGrants = true;
    } else if (!wantsGrants.value && countedGrants) {
      grantUsers.value -= 1;
      countedGrants = false;
    }
    if (wantsItems.value && !countedItems) {
      itemUsers.value += 1;
      countedItems = true;
    } else if (!wantsItems.value && countedItems) {
      itemUsers.value -= 1;
      countedItems = false;
    }
  }

  syncDemand();
  onScopeDispose(() => {
    if (countedGrants) grantUsers.value -= 1;
    if (countedItems) itemUsers.value -= 1;
    countedGrants = false;
    countedItems = false;
  });

  return api;
}
