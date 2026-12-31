<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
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
  kindLabel,
  kindOrder,
  ownedRowsForCaptain,
  parseSharedCollection,
} from "@/logic/collection/sharedCollectionView";
import {
  buildCatalogIndex,
  resolveCatalogRef,
} from "@/logic/collection/catalogKey";
import { displayInfoboxType } from "@/logic/collection/itemBrowser";
import type { CatalogKind, CollectionEntry } from "@/logic/collection/types";
import { getShipImageUrl } from "@/utils/shipImage";
import {
  getItemImageUrl,
  getStarshipTraitImageUrl,
  getTraitImageUrl,
} from "@/utils/wikiImage";

const route = useRoute();
const code = computed(() => String(route.params.code ?? ""));

const { result, loading, error } = useQuery(
  SharedCollectionDocument,
  () => ({ code: code.value }),
  { fetchPolicy: "network-only" },
);
const { result: shipsResult } = useQuery(ShipsDocument);
const { result: traitsResult } = useQuery(TraitsDocument);
const { result: starshipResult } = useQuery(StarshipTraitsDocument);
const { result: itemsResult } = useQuery(InfoboxesDocument);

const snapshot = computed(() => parseSharedCollection(result.value?.sharedCollection ?? null));
const missing = computed(
  () => !loading.value && !error.value && result.value != null && snapshot.value == null,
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

type DisplayRow = {
  key: string;
  name: string;
  subtitle: string;
  imageSrc: string | null;
  to: string | null;
  bind: string;
  ownerName: string;
  ownedBySelected: boolean;
};

function lookup(entry: CollectionEntry): { name: string; subtitle: string; imageSrc: string | null; to: string | null } {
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
    };
  }
  if (entry.kind === "trait") {
    const trait = traitsResult.value?.traits.find((row) => row.id === id);
    return {
      name: trait?.name ?? `Trait #${id}`,
      subtitle: [trait?.type, trait?.environment].filter(Boolean).join(" · ") || "Trait",
      imageSrc: getTraitImageUrl(trait?.name, trait?.iconName),
      to: trait ? `/traits/${trait.id}` : null,
    };
  }
  if (entry.kind === "starshipTrait") {
    const trait = starshipResult.value?.starshipTraits.find((row) => row.id === id);
    return {
      name: trait?.name ?? `Starship trait #${id}`,
      subtitle: trait?.type ?? "Starship trait",
      imageSrc: getStarshipTraitImageUrl(trait?.name, trait?.iconName),
      to: trait ? `/starship-traits/${trait.id}` : null,
    };
  }
  const item = itemsResult.value?.infoboxes.find((row) => row.id === id);
  return {
    name: item?.name ?? `Item #${id}`,
    subtitle: displayInfoboxType(item?.type) || "Item",
    imageSrc: getItemImageUrl(item?.image, item?.name),
    to: item ? `/items?id=${item.id}` : null,
  };
}

const groupedRows = computed(() => {
  if (!snapshot.value) return [];
  const owned = ownedRowsForCaptain(snapshot.value.state, selectedCharacterId.value, {
    ships: shipsResult.value?.ships ?? [],
    starshipTraits: starshipResult.value?.starshipTraits ?? [],
    items: itemsResult.value?.infoboxes ?? [],
  });
  return kindOrder().map((kind: CatalogKind) => ({
    kind,
    label: kindLabel(kind),
    rows: owned[kind].map((row): DisplayRow => {
      const info = lookup(row.entry);
      return {
        key: row.entry.id,
        name: info.name,
        subtitle: row.grantLabel ? `${info.subtitle} · ${row.grantLabel}` : info.subtitle,
        imageSrc: info.imageSrc,
        to: info.to,
        bind: bindLabel(row.bind),
        ownerName: row.ownerName,
        ownedBySelected: row.entry.characterId === selectedCharacterId.value,
      };
    }),
  }));
});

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
        and bind. It cannot change the collection, and opening it does not
        replace the collection in this browser.
      </p>
    </header>

    <LoadingPanel v-if="loading" />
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

      <section v-for="group in groupedRows" :key="group.kind" class="shared-collection__group">
        <h2>{{ group.label }} <span>{{ group.rows.length }}</span></h2>
        <p v-if="group.rows.length === 0" class="shared-collection__empty">Nothing collected.</p>
        <div v-else class="shared-collection__list">
          <component
            :is="row.to ? 'RouterLink' : 'div'"
            v-for="row in group.rows"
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
      </section>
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

.shared-collection__group {
  margin-bottom: 1.2rem;
}

.shared-collection__group h2 {
  font-size: 1rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.shared-collection__group h2 span {
  color: rgba(255, 255, 255, 0.5);
  font-weight: 400;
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
