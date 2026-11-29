<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import {
  isSignInFailure,
  loadSiteSignInState,
  requestDeleteSiteUser,
  requestSignIn,
  requestSignOut,
  returnPathForSignIn,
  shouldShowSiteSignIn,
  type SiteSignInState,
} from "@/logic/siteSignIn/client";
import { goToAuthorizationUrl } from "@/logic/siteSignIn/navigate";
import { emitSiteSession } from "@/logic/siteSignIn/sessionBus";

const route = useRoute();
const router = useRouter();

const state = ref<SiteSignInState>({
  available: false,
  providers: [],
  siteUser: null,
  csrfToken: null,
});
const failed = ref(false);
const busy = ref(false);
const confirmDelete = ref(false);
const signInOpen = ref(false);

const visible = computed(
  () => state.value.available && shouldShowSiteSignIn(state.value),
);
const displayName = computed(
  () => state.value.siteUser?.displayName || "Signed in",
);

onMounted(() => {
  void load();
});

async function load() {
  try {
    if (isSignInFailure(route.query.signin)) {
      failed.value = true;
      const query = { ...route.query };
      delete query.signin;
      await router.replace({ query });
    }
  } catch {
    failed.value = true;
  }
  state.value = await loadSiteSignInState(fetch);
  emitSiteSession({
    signedIn: state.value.siteUser != null,
    csrfToken: state.value.csrfToken,
  });
}

async function signIn(providerId: string) {
  const csrfToken = state.value.csrfToken;
  if (!csrfToken || busy.value) return;
  busy.value = true;
  failed.value = false;
  try {
    const url = await requestSignIn(fetch, {
      providerId,
      csrfToken,
      returnTo: returnPathForSignIn(route.fullPath),
    });
    if (url) goToAuthorizationUrl(url);
    else failed.value = true;
  } catch {
    failed.value = true;
  } finally {
    busy.value = false;
  }
}

async function signOut() {
  const csrfToken = state.value.csrfToken;
  if (!csrfToken || busy.value) return;
  busy.value = true;
  try {
    const ok = await requestSignOut(fetch, csrfToken);
    if (!ok) return;
    state.value = { ...state.value, siteUser: null };
    emitSiteSession({ signedIn: false, csrfToken: state.value.csrfToken });
  } catch {
    // Leave the signed-in indicator in place when the request fails.
  } finally {
    busy.value = false;
  }
}

async function deleteSignIn() {
  const csrfToken = state.value.csrfToken;
  if (!csrfToken || busy.value) return;
  busy.value = true;
  try {
    const ok = await requestDeleteSiteUser(fetch, csrfToken);
    if (!ok) return;
    confirmDelete.value = false;
    state.value = { ...state.value, siteUser: null };
    emitSiteSession({ signedIn: false, csrfToken: state.value.csrfToken });
  } catch {
    // Leave the signed-in indicator in place when the request fails.
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div v-if="visible" class="site-sign-in" data-testid="site-sign-in">
    <span
      v-if="failed"
      class="site-sign-in__status"
      role="status"
      data-testid="site-sign-in-status"
    >
      Sign-in didn't complete.
    </span>

    <template v-if="state.siteUser">
      <span class="site-sign-in__name" data-testid="site-user-name">{{
        displayName
      }}</span>
      <v-btn
        variant="text"
        size="small"
        :disabled="busy"
        data-testid="site-sign-out"
        @click="signOut"
      >
        Sign out
      </v-btn>
      <v-btn
        variant="text"
        size="small"
        :disabled="busy"
        data-testid="site-delete-sign-in"
        @click="confirmDelete = true"
      >
        Delete sign-in
      </v-btn>
    </template>

    <template v-else>
      <v-btn
        variant="text"
        size="small"
        :disabled="busy"
        data-testid="site-sign-in-open"
        aria-haspopup="dialog"
        :aria-expanded="signInOpen"
        @click="signInOpen = true"
      >
        Sign in
      </v-btn>
    </template>
  </div>

  <v-dialog
    v-if="signInOpen"
    :model-value="true"
    max-width="420"
    scrollable
    aria-labelledby="site-sign-in-title"
    @update:model-value="signInOpen = $event"
  >
    <v-card data-testid="site-sign-in-dialog">
      <v-card-title id="site-sign-in-title">Sign in</v-card-title>
      <v-card-text>
        <p
          v-if="failed"
          class="site-sign-in-dialog__status"
          role="status"
          data-testid="site-sign-in-dialog-status"
        >
          Sign-in didn't complete.
        </p>
        <div class="site-sign-in-dialog__providers">
          <v-btn
            v-for="provider in state.providers"
            :key="provider.id"
            class="site-sign-in-dialog__provider"
            variant="outlined"
            color="primary"
            block
            :disabled="busy"
            :data-testid="`site-provider-${provider.id}`"
            @click="signIn(provider.id)"
          >
            {{ provider.label }}
          </v-btn>
        </div>
        <p class="site-sign-in-dialog__legal">
          <a
            href="/privacy"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="site-sign-in-privacy"
            >Privacy</a
          >
          <span class="site-sign-in-dialog__sep" aria-hidden="true">·</span>
          <a
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            data-testid="site-sign-in-terms"
            >Terms</a
          >
        </p>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          data-testid="site-sign-in-close"
          @click="signInOpen = false"
        >
          Close
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-if="confirmDelete" :model-value="true" max-width="480" persistent>
    <v-card data-testid="site-delete-dialog">
      <v-card-title>Delete sign-in</v-card-title>
      <v-card-text>
        <p>
          This removes your site sign-in, the linked Discord or Google identity,
          and the collection saved on the server. The collection in this browser
          stays. Shared build links are separate and are not removed.
        </p>
        <p>
          <RouterLink to="/privacy">Privacy Policy</RouterLink>
        </p>
      </v-card-text>
      <v-card-actions>
        <v-btn variant="text" :disabled="busy" @click="confirmDelete = false">
          Cancel
        </v-btn>
        <v-spacer />
        <v-btn
          color="error"
          :disabled="busy"
          data-testid="site-delete-confirm"
          @click="deleteSignIn"
        >
          Delete sign-in
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.site-sign-in {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-inline-end: 8px;
  min-width: 0;
}

.site-sign-in__name,
.site-sign-in__status {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
}

.site-sign-in__status,
.site-sign-in-dialog__status {
  color: #ffb74d;
}

.site-sign-in-dialog__status {
  margin-bottom: 0.75rem;
}

.site-sign-in-dialog__providers {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.site-sign-in-dialog__providers :deep(.v-btn) {
  height: auto;
  min-height: 36px;
}

.site-sign-in-dialog__providers :deep(.v-btn__content) {
  white-space: normal;
  text-align: center;
  padding-block: 8px;
}

.site-sign-in-dialog__legal {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-top: 1rem;
  margin-bottom: 0;
  font-size: 0.75rem;
}

.site-sign-in-dialog__legal a {
  color: #7ec4ff;
  text-decoration: none;
}

.site-sign-in-dialog__legal a:hover {
  text-decoration: underline;
}

.site-sign-in-dialog__sep {
  opacity: 0.55;
}
</style>
