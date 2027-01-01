<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery } from "@vue/apollo-composable";
import {
  InfoboxesDocument,
  SharedCollectionDocument,
  ShipsDocument,
  StarshipTraitsDocument,
  TraitsDocument,
} from "@/graphql/generated/graphql";
import AppBreadcrumbs from "@/components/shared/AppBreadcrumbs.vue";
import LoadingPanel from "@/components/shared/LoadingPanel.vue";
import WikiIcon from "@/components/shared/WikiIcon.vue";
import {
  bindLabel,
  captainsForAccount,
  defaultSharedAccountId,
  defaultSharedCharacterId,
  kindOrder,
  ownedRowsForCaptain,
  parseSharedCollection,
} from "@/logic/collection/sharedCollectionView";
import {
  buildCatalogIndex,
  resolveCatalogRef,
} from "@/logic/collection/catalogKey";
import { displayInfoboxType } from "@/logic/collection/itemBrowser";
import {
  buildSharedTabs,
  resolveSharedSubtab,
  resolveSharedTab,
  rowsForSharedSubtab,
  type SharedTabSourceRow,
} from "@/logic/collection/sharedCollectionTabs";
import type { CatalogKind, CollectionEntry } from "@/logic/collection/types";
import { getShipImageUrl } from "@/utils/shipImage";
import {
  getItemImageUrl,
  getStarshipTraitImageUrl,
  getTraitImageUrl,
} from "@/utils/wikiImage";

const route = useRoute();
const router = useRouter();
const code = computed(() => String(route.params.code ?? ""));

const { result, loading, error } = useQuery(
  SharedCollectionDocument,
  () => ({ code: code.value }),
  { fetchPolicy: "network-only" },
);
const { result: shipsResult, loading: shipsLoading } = useQuery(ShipsDocument);
const { result: traitsResult, loading: traitsLoading } = useQuery(TraitsDocument);
const { result: starshipResult, loading: starshipLoading } = useQuery(StarshipTraitsDocument);
const { result: itemsResult, loading: itemsLoading } = useQuery(InfoboxesDocument);

const snapshot = computed(() => parseSharedCollection(result.value?.sharedCollection ?? null));
const missing = computed(
  () => !loading.value && !error.value && result.value != null && snapshot.value == null,
);
const catalogReady = computed(
  () =>
    !shipsLoading.value &&
    !traitsLoading.value &&
    !starshipLoading.value &&
    !itemsLoading.value,
);

const selectedAccountId = ref<string | null>(null);
const selectedCharacterId = ref<string | null>(null);

watch(
  snapshot,
  (next) => {
    if (!next) {
      selectedAccountId.value = null;
      selectedCharacterId.value = null;
      return;
    }
    selectedAccountId.value = defaultSharedAccountId(next.state);
    selectedCharacterId.value = defaultSharedCharacterId(next.state, selectedAccountId.value);
  },
  { immediate: true },
);

const accounts = computed(() => snapshot.value?.state.accounts ?? []);
const captains = computed(() =>
  snapshot.value ? captainsForAccount(snapshot.value.state, selectedAccountId.value) : [],
);
const captainBuilds = computed(() => {
  const state = snapshot.value?.state;
  if (!state || !selectedCharacterId.value) return [];
  return state.loadouts
    .filter((loadout) => loadout.characterId === selectedCharacterId.value)
    .map((loadout) => ({
      id: loadout.id,
      name: loadout.name,
      ship: loadout.shipKey ?? `Ship #${loadout.shipId}`,
      updatedAt: loadout.updatedAt,
    }));
});

watch(selectedAccountId, (accountId) => {
  if (!snapshot.value) return;
  const next = defaultSharedCharacterId(snapshot.value.state, accountId);
  if (next !== selectedCharacterId.value) selectedCharacterId.value = next;
});

const catalogIndex = computed(() =>
  buildCatalogIndex({
    ships: shipsResult.value?.ships ?? [],
    traits: traitsResult.value?.traits ?? [],
    starshipTraits: starshipResult.value?.starshipTraits ?? [],
    items: itemsResult.value?.infoboxes ?? [],
  }),
);

type DisplayRow = SharedTabSourceRow & {
  name: string;
  subtitle: string;
  imageSrc: string | null;
  to: string | null;
  bind: string;
  ownerName: string;
  ownedBySelected: boolean;
};

function lookup(entry: CollectionEntry): {
  name: string;
  subtitle: string;
  imageSrc: string | null;
  to: string | null;
  itemType?: string | null;
  traitEnvironment?: string | null;
  starshipTraitType?: string | null;
  faction?: string | null;
  factionLede?: string | null;
  facSort?: string | null;
} {
  const resolved = resolveCatalogRef(entry.kind, entry.catalogId, entry.catalogKey, catalogIndex.value);
  if (resolved.status === "orphan") {
    return {
      name: resolved.label,
      subtitle: "Unknown / removed",
      imageSrc: null,
      to: null,
    };
  }
  const id = resolved.id;
  if (entry.kind === "ship") {
    const ship = shipsResult.value?.ships.find((row) => row.id === id) ?? null;
    return {
      name: ship?.name ?? `Ship #${id}`,
      subtitle: ship?.type ?? "Ship",
      imageSrc: getShipImageUrl(ship?.image),
      to: ship ? `/ships/${ship.id}` : null,
      faction: ship?.faction,
      factionLede: ship?.factionLede,
      facSort: ship?.facSort,
    };
  }
  if (entry.kind === "trait") {
    const trait = traitsResult.value?.traits.find((row) => row.id === id);
    return {
      name: trait?.name ?? `Trait #${id}`,
      subtitle: [trait?.type, trait?.environment].filter(Boolean).join(" · ") || "Trait",
      imageSrc: getTraitImageUrl(trait?.name, trait?.iconName),
      to: trait ? `/traits/${trait.id}` : null,
      traitEnvironment: trait?.environment,
    };
  }
  if (entry.kind === "starshipTrait") {
    const trait = starshipResult.value?.starshipTraits.find((row) => row.id === id);
    return {
      name: trait?.name ?? `Starship trait #${id}`,
      subtitle: trait?.type ?? "Starship trait",
      imageSrc: getStarshipTraitImageUrl(trait?.name, trait?.iconName),
      to: trait ? `/starship-traits/${trait.id}` : null,
      starshipTraitType: trait?.type,
    };
  }
  const item = itemsResult.value?.infoboxes.find((row) => row.id === id);
  return {
    name: item?.name ?? `Item #${id}`,
    subtitle: displayInfoboxType(item?.type) || "Item",
    imageSrc: getItemImageUrl(item?.image, item?.name),
    to: item ? `/items?id=${item.id}` : null,
    itemType: item?.type,
  };
}

const displayRows = computed<DisplayRow[]>(() => {
  if (!snapshot.value) return [];
  const owned = ownedRowsForCaptain(snapshot.value.state, selectedCharacterId.value, {
    ships: shipsResult.value?.ships ?? [],
    starshipTraits: starshipResult.value?.starshipTraits ?? [],
    items: itemsResult.value?.infoboxes ?? [],
  });
  return kindOrder().flatMap((kind: CatalogKind) =>
    owned[kind].map((row): DisplayRow => {
      const info = lookup(row.entry);
      return {
        key: row.entry.id,
        kind: row.entry.kind,
        name: info.name,
        subtitle: row.grantLabel ? `${info.subtitle} · ${row.grantLabel}` : info.subtitle,
        imageSrc: info.imageSrc,
        to: info.to,
        bind: bindLabel(row.bind),
        ownerName: row.ownerName,
        ownedBySelected: row.entry.characterId === selectedCharacterId.value,
        itemType: info.itemType,
        traitEnvironment: info.traitEnvironment,
        starshipTraitType: info.starshipTraitType,
        faction: info.faction,
        factionLede: info.factionLede,
        facSort: info.facSort,
      };
    }),
  );
});

const tabs = computed(() => buildSharedTabs(displayRows.value));

const activeTabId = computed(() =>
  resolveSharedTab(queryValue("tab"), tabs.value.map((tab) => tab.id)),
);

const activeTab = computed(
  () => tabs.value.find((tab) => tab.id === activeTabId.value) ?? null,
);

const activeSubtabId = computed(() =>
  resolveSharedSubtab(
    queryValue("sub"),
    activeTab.value?.subtabs.map((tab) => tab.id) ?? [],
  ),
);

const visibleRows = computed(() =>
  [...rowsForSharedSubtab(activeTab.value ?? undefined, activeSubtabId.value)].sort(
    (left, right) => left.name.localeCompare(right.name),
  ),
);

function queryValue(key: string): string {
  const raw = route.query[key];
  return typeof raw === "string" ? raw : "";
}

function selectTab(tabId: string) {
  if (!tabId || tabId === queryValue("tab")) return;
  const tab = tabs.value.find((entry) => entry.id === tabId);
  const sub = resolveSharedSubtab("all", tab?.subtabs.map((entry) => entry.id) ?? []);
  void router.push({
    query: {
      ...route.query,
      tab: tabId,
      ...(sub ? { sub } : {}),
    },
  });
}

function selectSubtab(subId: string) {
  if (!subId || subId === queryValue("sub")) return;
  void router.push({
    query: {
      ...route.query,
      tab: activeTabId.value ?? undefined,
      sub: subId,
    },
  });
}

watch(
  [activeTabId, activeSubtabId, () => tabs.value.length, catalogReady],
  () => {
    if (!catalogReady.value || !activeTabId.value) return;
    const tab = queryValue("tab");
    const sub = queryValue("sub");
    const subMatches = !activeSubtabId.value || sub === activeSubtabId.value;
    if (tab === activeTabId.value && subMatches) return;
    void router.replace({
      query: {
        ...route.query,
        tab: activeTabId.value,
        ...(activeSubtabId.value ? { sub: activeSubtabId.value } : {}),
      },
    });
  },
);

function selectAccount(id: string) {
  selectedAccountId.value = id;
}

function selectCaptain(id: string) {
  selectedCharacterId.value = id;
}
</script>

<template>
  <app-breadcrumbs />
  <v-container class="shared-collection" fluid>
    <header class="shared-collection__header">
      <div class="shared-collection__eyebrow">STO-AEGIS Array // Shared collection</div>
      <h1 class="shared-collection__title">View-only collection</h1>
      <p class="shared-collection__lede">
        This link shows STO game accounts, captains, owned ships, items, traits,
        bind, and saved builds. It cannot change the collection, and opening it does not
        replace the collection in this browser.
      </p>
    </header>

    <LoadingPanel v-if="loading || (snapshot && !catalogReady)" />
    <v-alert v-else-if="error" type="warning">Could not load that collection link.</v-alert>
    <v-alert v-else-if="missing || !snapshot" type="warning">
      That collection link was not found. It may have been turned off or replaced.
    </v-alert>

    <template v-else>
      <div class="shared-collection__pickers">
        <div>
          <div class="shared-collection__label">STO game accounts</div>
          <div class="shared-collection__chips">
            <v-btn
              v-for="account in accounts"
              :key="account.id"
              size="small"
              :variant="account.id === selectedAccountId ? 'flat' : 'outlined'"
              color="primary"
              @click="selectAccount(account.id)"
            >
              {{ account.name }}
            </v-btn>
            <span v-if="accounts.length === 0" class="shared-collection__empty">No game accounts.</span>
          </div>
        </div>
        <div>
          <div class="shared-collection__label">Captains</div>
          <div class="shared-collection__chips">
            <v-btn
              v-for="captain in captains"
              :key="captain.id"
              size="small"
              :variant="captain.id === selectedCharacterId ? 'flat' : 'outlined'"
              color="primary"
              @click="selectCaptain(captain.id)"
            >
              {{ captain.name }}
            </v-btn>
            <span v-if="captains.length === 0" class="shared-collection__empty">No captains.</span>
          </div>
        </div>
      </div>

      <section v-if="captainBuilds.length" class="shared-collection__builds" aria-labelledby="shared-builds-heading">
        <h2 id="shared-builds-heading" class="shared-collection__label">Builds</h2>
        <ul class="shared-collection__build-list">
          <li v-for="build in captainBuilds" :key="build.id">
            {{ build.name }} · {{ build.ship }}
          </li>
        </ul>
      </section>

      <p v-if="tabs.length === 0" class="shared-collection__empty">Nothing collected.</p>
      <template v-else>
        <v-tabs
          :model-value="activeTabId"
          color="primary"
          bg-color="transparent"
          show-arrows
          class="shared-collection__tabs"
          @update:model-value="selectTab(String($event))"
        >
          <v-tab v-for="tab in tabs" :key="tab.id" :value="tab.id">
            {{ tab.label }}
            <span class="shared-collection__count">{{ tab.count }}</span>
          </v-tab>
        </v-tabs>

        <v-tabs
          v-if="(activeTab?.subtabs.length ?? 0) > 1"
          :model-value="activeSubtabId"
          color="primary"
          bg-color="transparent"
          show-arrows
          density="compact"
          class="shared-collection__subtabs"
          @update:model-value="selectSubtab(String($event))"
        >
          <v-tab v-for="subtab in activeTab?.subtabs ?? []" :key="subtab.id" :value="subtab.id">
            {{ subtab.label }}
            <span class="shared-collection__count">{{ subtab.rows.length }}</span>
          </v-tab>
        </v-tabs>

        <div class="shared-collection__list">
          <component
            :is="row.to ? 'RouterLink' : 'div'"
            v-for="row in visibleRows"
            :key="row.key"
            :to="row.to ?? undefined"
            class="shared-collection__row"
          >
            <WikiIcon :src="row.imageSrc" :alt="row.name" :size="40" />
            <div>
              <div class="shared-collection__name">{{ row.name }}</div>
              <div class="shared-collection__meta">
                {{ row.subtitle }} · {{ row.bind }}
                <span v-if="!row.ownedBySelected"> · On {{ row.ownerName }}</span>
              </div>
            </div>
          </component>
        </div>
      </template>
    </template>
  </v-container>
</template>

<style scoped>
.shared-collection {
  max-width: 1100px;
}

.shared-collection__header {
  margin-bottom: 1.2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid rgba(125, 211, 252, 0.55);
}

.shared-collection__eyebrow {
  color: #7dd3fc;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.shared-collection__title {
  margin: 0 0 8px;
  font-size: clamp(1.5rem, 2.4vw, 2rem);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.shared-collection__lede,
.shared-collection__empty,
.shared-collection__meta {
  color: rgba(255, 255, 255, 0.68);
}

.shared-collection__pickers {
  display: grid;
  gap: 1rem;
  margin-bottom: 1.2rem;
}

.shared-collection__builds {
  margin: 0 0 1.2rem;
}

.shared-collection__build-list {
  margin: 0;
  padding-left: 1.1rem;
  color: rgba(255, 255, 255, 0.78);
}

.shared-collection__label {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 0.4rem;
  color: rgba(255, 255, 255, 0.55);
}

.shared-collection__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.shared-collection__tabs,
.shared-collection__subtabs {
  margin-bottom: 0.75rem;
}

.shared-collection__count {
  margin-left: 0.35rem;
  color: rgba(255, 255, 255, 0.55);
  font-size: 0.85em;
}

.shared-collection__list {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.shared-collection__row {
  display: flex;
  gap: 0.7rem;
  align-items: center;
  padding: 0.55rem 0.7rem;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}

.shared-collection__name {
  font-weight: 600;
}
</style>
