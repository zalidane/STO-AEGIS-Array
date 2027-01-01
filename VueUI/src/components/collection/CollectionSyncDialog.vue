<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { storeToRefs } from "pinia";
import { useCollectionStore } from "@/stores/collection";
import {
  collectionBackupFilename,
  stringifyCollectionBackup,
} from "@/logic/collection/backup";
import {
  fetchSiteCollection,
  saveSiteCollection,
} from "@/logic/collection/siteCollectionClient";
import {
  createCollectionSyncSession,
  describeCollectionDifferences,
  describeCollectionForSync,
  syncPromptCopy,
  type SyncPrompt,
} from "@/logic/collection/siteSync";
import {
  currentSiteSession,
  SITE_SESSION_EVENT,
  type SiteSessionDetail,
} from "@/logic/siteSignIn/sessionBus";

const store = useCollectionStore();
const { state } = storeToRefs(store);
const prompt = ref<SyncPrompt | null>(null);
const busy = ref(false);
const error = ref<string | null>(null);
let applying = false;

const session = createCollectionSyncSession({
  getLocal: () => store.state,
  setLocal(next) {
    applying = true;
    try {
      store.replaceCollection(next);
    } finally {
      void nextTick(() => {
        applying = false;
      });
    }
  },
  fetchCollection: () => fetchSiteCollection(fetch),
  saveCollection: (input) => saveSiteCollection(fetch, input),
  onChange(view) {
    prompt.value = view.prompt;
    busy.value = view.busy;
    error.value = view.error;
  },
});

const choiceOpen = computed(
  () => prompt.value?.kind === "upload" || prompt.value?.kind === "choose",
);
const copy = computed(() => (prompt.value ? syncPromptCopy(prompt.value) : null));
const localSummary = computed(() => describeCollectionForSync(state.value));
const serverSummary = computed(() =>
  prompt.value?.kind === "choose" ? describeCollectionForSync(prompt.value.server) : "",
);
const differences = computed(() =>
  prompt.value?.kind === "choose"
    ? describeCollectionDifferences(state.value, prompt.value.server)
    : [],
);

watch(
  state,
  () => {
    if (applying) return;
    session.notifyLocalChange();
  },
  { deep: true },
);

function onSession(event: Event) {
  const detail = (event as CustomEvent<SiteSessionDetail>).detail;
  if (!detail) return;
  void session.start(detail);
}

onMounted(() => {
  window.addEventListener(SITE_SESSION_EVENT, onSession);
  const current = currentSiteSession();
  if (current) void session.start(current);
});

onBeforeUnmount(() => {
  window.removeEventListener(SITE_SESSION_EVENT, onSession);
  session.stop();
});

function downloadText(text: string, exportedAt: string) {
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
}

function downloadLocal() {
  const exportedAt = new Date().toISOString();
  downloadText(store.exportCollectionBackup(exportedAt), exportedAt);
}

function downloadServer() {
  if (prompt.value?.kind !== "choose") return;
  const exportedAt = new Date().toISOString();
  downloadText(stringifyCollectionBackup(prompt.value.server, exportedAt), exportedAt);
}
</script>

<template>
  <v-dialog :model-value="choiceOpen" max-width="640" persistent>
    <v-card v-if="copy" data-testid="collection-sync-dialog">
      <v-card-title>{{ copy.title }}</v-card-title>
      <v-card-text>
        <p>{{ copy.body }}</p>
        <p data-testid="collection-sync-local">This browser: {{ localSummary }}</p>
        <p v-if="prompt?.kind === 'choose'" data-testid="collection-sync-server">
          Saved for your sign-in: {{ serverSummary }}
        </p>
        <ul
          v-if="differences.length > 0"
          class="collection-sync__diffs"
          data-testid="collection-sync-diffs"
        >
          <li v-for="line in differences" :key="line">{{ line }}</li>
        </ul>
        <p v-if="error" class="collection-sync__error" role="status">{{ error }}</p>
        <p class="collection-sync__legal">
          <RouterLink to="/privacy">Privacy</RouterLink>
          <span aria-hidden="true"> · </span>
          <RouterLink to="/terms">Terms</RouterLink>
        </p>
      </v-card-text>
      <v-card-actions class="collection-sync__actions">
        <v-btn variant="text" :disabled="busy" data-testid="collection-sync-dismiss" @click="session.dismiss()">
          Not now
        </v-btn>
        <v-btn variant="outlined" :disabled="busy" data-testid="collection-sync-backup-local" @click="downloadLocal">
          Download this browser
        </v-btn>
        <v-btn
          v-if="prompt?.kind === 'choose'"
          variant="outlined"
          :disabled="busy"
          data-testid="collection-sync-backup-server"
          @click="downloadServer"
        >
          Download saved copy
        </v-btn>
        <v-spacer />
        <template v-if="prompt?.kind === 'upload'">
          <v-btn color="primary" :disabled="busy" data-testid="collection-sync-upload" @click="session.uploadLocal()">
            Upload this browser
          </v-btn>
        </template>
        <template v-else>
          <v-btn variant="outlined" :disabled="busy" data-testid="collection-sync-keep-server" @click="session.keepServer()">
            Keep saved copy
          </v-btn>
          <v-btn color="primary" :disabled="busy" data-testid="collection-sync-keep-device" @click="session.keepDevice()">
            Keep this browser
          </v-btn>
        </template>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-alert
    v-if="prompt && !choiceOpen"
    class="collection-sync-alert"
    type="warning"
    variant="tonal"
    data-testid="collection-sync-alert"
  >
    <p class="collection-sync-alert__title">{{ copy?.title }}</p>
    <p>{{ copy?.body }}</p>
  </v-alert>
</template>

<style scoped>
.collection-sync__error {
  color: #ffb74d;
}

.collection-sync__diffs {
  margin: 0.75rem 0 0;
  padding-left: 1.2rem;
}

.collection-sync__legal {
  margin-top: 0.75rem;
}

.collection-sync__legal a {
  color: #7ec4ff;
}

.collection-sync__actions {
  flex-wrap: wrap;
}

.collection-sync-alert {
  position: fixed;
  z-index: 12;
  left: 1rem;
  right: 1rem;
  bottom: 1rem;
  max-width: 40rem;
  margin-inline: auto;
}

.collection-sync-alert__title {
  font-weight: 650;
  margin-bottom: 0.25rem;
}
</style>
