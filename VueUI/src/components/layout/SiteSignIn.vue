<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import {
  loadSiteSignInState,
  requestDeleteSiteUser,
  requestLinkSignIn,
  requestSignIn,
  requestSignOut,
  requestUnlinkSignIn,
  returnPathForSignIn,
  shouldShowSiteSignIn,
  signInMethods,
  signInNotice,
  signInNoticeMessage,
  type SignInMethod,
  type SignInNotice,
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
const notice = ref<SignInNotice | null>(null);
const busy = ref(false);
const confirmDelete = ref(false);
const signInOpen = ref(false);
const methodsOpen = ref(false);
const unlinkTarget = ref<SignInMethod | null>(null);
const methodsHint = ref("");

const visible = computed(
  () => state.value.available && shouldShowSiteSignIn(state.value),
);
const displayName = computed(
  () => state.value.siteUser?.displayName || "Signed in",
);
const methods = computed(() =>
  state.value.siteUser
    ? signInMethods({ providers: state.value.providers, siteUser: state.value.siteUser })
    : [],
);
const noticeText = computed(() =>
  notice.value ? signInNoticeMessage(notice.value) : "",
);
const lastSignInOnly = computed(
  () => (state.value.siteUser?.providers.length ?? 0) < 2,
);

onMounted(() => {
  void load();
});

async function load() {
  try {
    const found = signInNotice(route.query.signin);
    if (found) {
      notice.value = found;
      const query = { ...route.query };
      delete query.signin;
      await router.replace({ query });
    }
  } catch {
    notice.value = "failed";
  }
  state.value = await loadSiteSignInState(fetch);
  emitSiteSession({
    signedIn: state.value.siteUser != null,
    csrfToken: state.value.csrfToken,
  });
  if (
    state.value.siteUser &&
    (notice.value === "link-owned" ||
      notice.value === "link-present" ||
      notice.value === "link-failed")
  ) {
    methodsOpen.value = true;
  }
}

async function signIn(providerId: string) {
  const csrfToken = state.value.csrfToken;
  if (!csrfToken || busy.value) return;
  busy.value = true;
  notice.value = null;
  try {
    const url = await requestSignIn(fetch, {
      providerId,
      csrfToken,
      returnTo: returnPathForSignIn(route.fullPath),
    });
    if (url) goToAuthorizationUrl(url);
    else notice.value = "failed";
  } catch {
    notice.value = "failed";
  } finally {
    busy.value = false;
  }
}

async function linkProvider(providerId: string) {
  const csrfToken = state.value.csrfToken;
  if (!csrfToken || busy.value) return;
  busy.value = true;
  notice.value = null;
  try {
    const url = await requestLinkSignIn(fetch, {
      providerId,
      csrfToken,
      returnTo: returnPathForSignIn(route.fullPath),
    });
    if (url) goToAuthorizationUrl(url);
    else notice.value = "link-failed";
  } catch {
    notice.value = "link-failed";
  } finally {
    busy.value = false;
  }
}

async function unlinkProvider() {
  const csrfToken = state.value.csrfToken;
  const target = unlinkTarget.value;
  if (!csrfToken || !target || busy.value) return;
  busy.value = true;
  try {
    const result = await requestUnlinkSignIn(fetch, {
      providerId: target.id,
      csrfToken,
    });
    if (result.status === "unlinked") {
      unlinkTarget.value = null;
      methodsHint.value = "";
      notice.value = null;
      state.value = { ...state.value, siteUser: result.siteUser };
      return;
    }
    if (result.status === "last_identity") {
      unlinkTarget.value = null;
      const fresh = await loadSiteSignInState(fetch);
      if (fresh.available && fresh.siteUser) {
        state.value = {
          ...state.value,
          providers: fresh.providers,
          siteUser: fresh.siteUser,
          csrfToken: fresh.csrfToken ?? state.value.csrfToken,
        };
      }
      if ((state.value.siteUser?.providers.length ?? 0) > 1) {
        methodsHint.value = "The last sign-in stays until you use Delete sign-in.";
      }
      return;
    }
  } catch {
    // Leave the linked providers in place when the request fails.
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
      v-if="noticeText"
      class="site-sign-in__status"
      role="status"
      data-testid="site-sign-in-status"
    >
      {{ noticeText }}
    </span>

    <template v-if="state.siteUser">
      <span class="site-sign-in__name" data-testid="site-user-name">{{
        displayName
      }}</span>
      <v-btn
        variant="text"
        size="small"
        :disabled="busy"
        data-testid="site-sign-in-methods"
        aria-haspopup="dialog"
        :aria-expanded="methodsOpen"
        @click="methodsOpen = true"
      >
        Sign-in methods
      </v-btn>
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
          v-if="noticeText"
          class="site-sign-in-dialog__status"
          role="status"
          data-testid="site-sign-in-dialog-status"
        >
          {{ noticeText }}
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

  <v-dialog
    v-if="methodsOpen"
    :model-value="true"
    max-width="480"
    scrollable
    aria-labelledby="site-sign-in-methods-title"
    @update:model-value="methodsOpen = $event"
  >
    <v-card data-testid="site-sign-in-methods-dialog">
      <v-card-title id="site-sign-in-methods-title">Sign-in methods</v-card-title>
      <v-card-text>
        <p
          v-if="noticeText"
          class="site-sign-in-dialog__status"
          role="status"
          data-testid="site-sign-in-methods-status"
        >
          {{ noticeText }}
        </p>
        <p>
          Linked sign-ins open the same saved collection. Linking does not
          combine two site users. If a sign-in already belongs to a different
          site user, it stays there and neither collection is changed.
        </p>
        <ul class="site-methods">
          <li
            v-for="method in methods"
            :key="method.id"
            class="site-methods__row"
            :data-testid="`site-method-${method.id}`"
          >
            <span>
              <span class="site-methods__label">{{ method.label }}</span>
              <span v-if="method.linked" class="site-methods__linked">
                Linked<template v-if="method.displayName">
                  · {{ method.displayName }}</template
                >
              </span>
            </span>
            <v-btn
              v-if="!method.linked"
              variant="outlined"
              size="small"
              :disabled="busy"
              :aria-label="`Link ${method.label}`"
              :data-testid="`site-link-${method.id}`"
              @click="linkProvider(method.id)"
            >
              Link
            </v-btn>
            <v-btn
              v-else-if="method.canUnlink"
              variant="text"
              size="small"
              :disabled="busy"
              :aria-label="`Unlink ${method.label}`"
              :data-testid="`site-unlink-${method.id}`"
              @click="unlinkTarget = method"
            >
              Unlink
            </v-btn>
          </li>
        </ul>
        <p v-if="methodsHint" class="site-methods__copy" role="status">
          {{ methodsHint }}
        </p>
        <p v-if="lastSignInOnly" class="site-methods__copy">
          The last sign-in stays until you use Delete sign-in.
        </p>
        <p class="site-methods__copy">
          Unlink removes one sign-in only when another is still linked. Delete
          sign-in removes this site user and the saved collection.
        </p>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          data-testid="site-sign-in-methods-close"
          @click="methodsOpen = false"
        >
          Close
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog
    v-if="unlinkTarget"
    :model-value="true"
    max-width="480"
    persistent
    aria-labelledby="site-unlink-title"
  >
    <v-card data-testid="site-unlink-dialog">
      <v-card-title id="site-unlink-title">Unlink {{ unlinkTarget.label }}</v-card-title>
      <v-card-text>
        <p>
          Remove {{ unlinkTarget.label }} from this site user? The other linked
          sign-in still opens the saved collection. Delete sign-in is what
          removes the site user and the collection.
        </p>
      </v-card-text>
      <v-card-actions>
        <v-btn variant="text" :disabled="busy" @click="unlinkTarget = null">
          Cancel
        </v-btn>
        <v-spacer />
        <v-btn
          color="error"
          :disabled="busy"
          data-testid="site-unlink-confirm"
          @click="unlinkProvider"
        >
          Unlink
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <v-dialog v-if="confirmDelete" :model-value="true" max-width="480" persistent>
    <v-card data-testid="site-delete-dialog">
      <v-card-title>Delete sign-in</v-card-title>
      <v-card-text>
        <p>
          This removes your site sign-in, every linked sign-in, and the
          collection saved on the server. The collection in this browser stays.
          Shared build links are separate and are not removed.
        </p>
        <p>
          Unlink removes one sign-in only when another is still linked. Delete
          sign-in is what removes the last one.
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
  flex-wrap: wrap;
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

.site-methods {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}

.site-methods__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.site-methods__label {
  font-weight: 600;
}

.site-methods__linked {
  display: block;
  font-size: 0.75rem;
  opacity: 0.8;
}

.site-methods__copy {
  margin-top: 0.75rem;
  margin-bottom: 0;
  font-size: 0.875rem;
}
</style>
