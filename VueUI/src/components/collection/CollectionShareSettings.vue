<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import {
  enableCollectionShare,
  fetchCollectionShare,
  regenerateCollectionShare,
  revokeCollectionShare,
  sharedCollectionUrl,
  type CollectionShareStatus,
} from "@/logic/collection/collectionShareClient";
import { COLLECTION_SHARE_VISIBILITY_NOTE } from "@/logic/collection/collectionShareCopy";
import {
  currentSiteSession,
  SITE_SESSION_EVENT,
  type SiteSessionDetail,
} from "@/logic/siteSignIn/sessionBus";

const signedIn = ref(false);
const csrfToken = ref<string | null>(null);
const share = ref<CollectionShareStatus | null>(null);
const busy = ref(false);
const error = ref("");
const copied = ref(false);
const loaded = ref(false);

const shareUrl = computed(() =>
  share.value ? sharedCollectionUrl(share.value.publicCode, window.location.origin) : "",
);

function applySession(detail: SiteSessionDetail | null) {
  signedIn.value = detail?.signedIn === true;
  csrfToken.value = detail?.csrfToken ?? null;
}

async function refreshShare() {
  error.value = "";
  if (!signedIn.value) {
    share.value = null;
    loaded.value = true;
    return;
  }
  const result = await fetchCollectionShare(fetch);
  loaded.value = true;
  if (!result.ok) {
    share.value = null;
    if (result.error === "unauthenticated") signedIn.value = false;
    else error.value = "Could not load the share link.";
    return;
  }
  share.value = result.share;
}

async function turnOn() {
  if (!csrfToken.value) {
    error.value = "Sign in again to turn sharing on.";
    return;
  }
  busy.value = true;
  error.value = "";
  const result = await enableCollectionShare(fetch, csrfToken.value);
  busy.value = false;
  if (!result.ok) {
    error.value = shareErrorCopy(result.error);
    return;
  }
  share.value = result.share;
}

async function turnOff() {
  if (!csrfToken.value) return;
  busy.value = true;
  error.value = "";
  const result = await revokeCollectionShare(fetch, csrfToken.value);
  busy.value = false;
  if (!result.ok) {
    error.value = shareErrorCopy(result.error);
    return;
  }
  share.value = null;
}

async function makeNewLink() {
  if (!csrfToken.value) return;
  busy.value = true;
  error.value = "";
  const result = await regenerateCollectionShare(fetch, csrfToken.value);
  busy.value = false;
  if (!result.ok) {
    error.value = shareErrorCopy(result.error);
    return;
  }
  share.value = result.share;
}

async function copyLink() {
  if (!shareUrl.value) return;
  try {
    await navigator.clipboard.writeText(shareUrl.value);
    copied.value = true;
    window.setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    error.value = "Could not copy the link. Select it and copy it yourself.";
  }
}

function shareErrorCopy(code: string): string {
  if (code === "no_collection") {
    return "Save this collection to your site user first, then turn sharing on.";
  }
  if (code === "unauthenticated") return "Sign in to share this collection.";
  if (code === "csrf") return "Refresh the page and try again.";
  return "Could not update the share link.";
}

function onSession(event: Event) {
  const detail = (event as CustomEvent<SiteSessionDetail>).detail;
  applySession(detail);
  void refreshShare();
}

onMounted(() => {
  applySession(currentSiteSession());
  window.addEventListener(SITE_SESSION_EVENT, onSession);
  void refreshShare();
});

onBeforeUnmount(() => {
  window.removeEventListener(SITE_SESSION_EVENT, onSession);
});
</script>

<template>
  <section class="collection-share" aria-labelledby="collection-share-title">
    <h2 id="collection-share-title" class="collection-share__title">Share this collection</h2>
    <p class="collection-share__lede">
      A view-only link lets someone else see STO game accounts, captains, owned
      ships, items, traits, and bind. It is off until you turn it on. The page
      does not show your sign-in name, provider, or email.
    </p>
    <p class="collection-share__visibility">{{ COLLECTION_SHARE_VISIBILITY_NOTE }}</p>

    <p v-if="!signedIn" class="collection-share__signed-out">
      Sharing needs sign-in, because the collection has to be saved on the
      server. Signed out, this browser keeps using local storage only.
    </p>

    <template v-else-if="loaded">
      <p v-if="!share" class="collection-share__status">Sharing is off.</p>
      <div v-else class="collection-share__link-row">
        <label class="collection-share__label" for="collection-share-url">View-only link</label>
        <input
          id="collection-share-url"
          class="collection-share__url"
          type="text"
          readonly
          :value="shareUrl"
        />
      </div>
      <div class="collection-share__actions">
        <v-btn
          v-if="!share"
          size="small"
          color="primary"
          :loading="busy"
          @click="turnOn"
        >
          Turn on sharing
        </v-btn>
        <template v-else>
          <v-btn size="small" color="primary" variant="outlined" @click="copyLink">
            {{ copied ? "Copied" : "Copy link" }}
          </v-btn>
          <v-btn size="small" variant="outlined" :loading="busy" @click="makeNewLink">
            New link
          </v-btn>
          <v-btn size="small" variant="text" color="error" :loading="busy" @click="turnOff">
            Turn off
          </v-btn>
        </template>
      </div>
    </template>

    <v-alert v-if="error" class="mt-2" type="warning" variant="tonal" density="compact">
      {{ error }}
    </v-alert>
  </section>
</template>

<style scoped>
.collection-share {
  margin-top: 1rem;
  padding: 0.9rem 1rem;
  border: 1px solid rgba(125, 211, 252, 0.35);
  border-radius: 8px;
}

.collection-share__title {
  margin: 0 0 0.35rem;
  font-size: 0.95rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.collection-share__lede,
.collection-share__visibility,
.collection-share__signed-out,
.collection-share__status {
  margin: 0 0 0.7rem;
  color: rgba(255, 255, 255, 0.72);
  font-size: 0.9rem;
}

.collection-share__link-row {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin-bottom: 0.7rem;
}

.collection-share__label {
  font-size: 0.75rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.55);
}

.collection-share__url {
  width: 100%;
  padding: 0.45rem 0.6rem;
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.25);
  color: inherit;
}

.collection-share__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
</style>
