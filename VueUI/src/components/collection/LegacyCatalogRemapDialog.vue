<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQuery } from "@vue/apollo-composable";
import { storeToRefs } from "pinia";
import {
  InfoboxesDocument,
  ShipsDocument,
  StarshipTraitsDocument,
  TraitsDocument,
} from "@/graphql/generated/graphql";
import { useCollectionStore } from "@/stores/collection";
import {
  formatLegacyRemapSummary,
  type LegacyRemapSummary,
} from "@/logic/collection/legacyCatalogRemap";
import type { CurrentCatalog } from "@/logic/collection/catalogKey";
import { collectionBackupFilename } from "@/logic/collection/backup";

const store = useCollectionStore();
const { legacyRemapNeeded, legacyRemapSummary } = storeToRefs(store);

const { result: shipsResult } = useQuery(ShipsDocument);
const { result: traitsResult } = useQuery(TraitsDocument);
const { result: starshipResult } = useQuery(StarshipTraitsDocument);
const { result: itemsResult } = useQuery(InfoboxesDocument);

const dismissed = ref(false);
const downloaded = ref(false);
const applied = ref<LegacyRemapSummary | null>(null);

const catalog = computed<CurrentCatalog>(() => ({
  ships: shipsResult.value?.ships ?? [],
  traits: traitsResult.value?.traits ?? [],
  starshipTraits: starshipResult.value?.starshipTraits ?? [],
  items: itemsResult.value?.infoboxes ?? [],
}));

const catalogReady = computed(
  () => catalog.value.ships.length > 0 && catalog.value.starshipTraits.length > 0,
);

watch(
  catalog,
  (next) => {
    if (!next.ships.length && !next.traits.length && !next.starshipTraits.length && !next.items.length) {
      return;
    }
    store.syncCatalogKeys(next);
  },
  { immediate: true },
);

const open = computed(
  () =>
    (legacyRemapNeeded.value && !dismissed.value) || applied.value != null,
);

const summaryText = computed(() =>
  applied.value ? formatLegacyRemapSummary(applied.value) : "",
);

function downloadBackup() {
  const exportedAt = new Date().toISOString();
  const text = store.exportCollectionBackup(exportedAt);
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = collectionBackupFilename(exportedAt);
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  downloaded.value = true;
}

function applyRemap() {
  applied.value = store.applyLegacyRemap(catalog.value);
}

function close() {
  dismissed.value = true;
  applied.value = null;
}
</script>

<template>
  <v-dialog :model-value="open" max-width="520" persistent>
    <v-card>
      <v-card-title>
        {{ applied ? "Catalog ids updated" : "Collection ids need a remap" }}
      </v-card-title>
      <v-card-text>
        <template v-if="applied">
          <p>{{ summaryText }}</p>
          <ul v-if="applied.changes.length" class="legacy-remap__samples">
            <li v-for="change in applied.changes" :key="`${change.kind}-${change.fromId}-${change.name}`">
              {{ change.name }}
              <template v-if="change.toId != null"> (now #{{ change.toId }})</template>
              <template v-else> (no longer in the catalog)</template>
            </li>
          </ul>
          <p v-if="legacyRemapSummary && legacyRemapSummary.orphans">
            Unmatched rows are listed under Unknown / removed on the Collection page.
          </p>
        </template>
        <template v-else>
          <p>
            Ships and starship traits saved before November 22, 2026 used database
            ids that were renumbered when production Postgres was rebuilt. Download
            a backup, then remap this browser's collection onto wiki names.
          </p>
          <p>
            Saves from November 22 onward, personal traits, and items keep their ids.
            Builds use the build's created date for the same cutoff. A build with no
            dates is remapped from the old id tables.
          </p>
          <p v-if="!catalogReady">Waiting for the ship and starship-trait catalogs.</p>
        </template>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <template v-if="applied">
          <v-btn color="primary" @click="close">Close</v-btn>
        </template>
        <template v-else>
          <v-btn variant="text" @click="close">Not now</v-btn>
          <v-btn variant="outlined" color="primary" @click="downloadBackup">
            Download backup
          </v-btn>
          <v-btn color="primary" :disabled="!downloaded || !catalogReady" @click="applyRemap">
            Remap collection
          </v-btn>
        </template>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.legacy-remap__samples {
  margin: 0.5rem 0 0;
  padding-left: 1.1rem;
}
</style>
