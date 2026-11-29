<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import {
  isSignInFailure,
  loadSiteSignInState,
  requestSignIn,
  requestSignOut,
  returnPathForSignIn,
  shouldShowSiteSignIn,
  type SiteSignInState,
} from "@/logic/siteSignIn/client";
import { goToAuthorizationUrl } from "@/logic/siteSignIn/navigate";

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
    </template>

    <template v-else>
      <span class="site-sign-in__label">Sign in</span>
      <v-btn
        v-for="provider in state.providers"
        :key="provider.id"
        variant="text"
        size="small"
        :disabled="busy"
        :data-testid="`site-provider-${provider.id}`"
        @click="signIn(provider.id)"
      >
        {{ provider.label }}
      </v-btn>
    </template>
  </div>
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
.site-sign-in__status,
.site-sign-in__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
}

.site-sign-in__status {
  color: #ffb74d;
}
</style>
