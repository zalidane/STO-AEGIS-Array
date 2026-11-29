import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";

vi.stubGlobal("visualViewport", {
  addEventListener() {},
  removeEventListener() {},
  width: 1024,
  height: 768,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1,
});
import { mount, flushPromises } from "@vue/test-utils";
import { createRouter, createMemoryHistory } from "vue-router";
import { createVuetify } from "vuetify";
import SiteSignIn from "@/components/layout/SiteSignIn.vue";
import { COLLECTION_STORAGE_KEY } from "@/models/collection/localStorageRepository";
import {
  CSRF_HEADER,
  authorizationNavigationTarget,
  isSignInFailure,
  loadSiteSignInState,
  requestSignIn,
  requestSignOut,
  returnPathForSignIn,
  shouldShowSiteSignIn,
} from "@/logic/siteSignIn/client";
import { goToAuthorizationUrl } from "@/logic/siteSignIn/navigate";

vi.mock("@/logic/siteSignIn/navigate", () => ({
  goToAuthorizationUrl: vi.fn(),
}));

function jsonResponse(body: unknown, ok = true): Response {
  return {
    ok,
    json: async () => body,
  } as Response;
}

describe("site sign-in client", () => {
  it("hides sign-in when nothing is configured and shows it for a provider or a site user", () => {
    expect(shouldShowSiteSignIn({ providers: [], siteUser: null })).toBe(false);
    expect(
      shouldShowSiteSignIn({
        providers: [{ id: "discord", label: "Discord" }],
        siteUser: null,
      }),
    ).toBe(true);
    expect(
      shouldShowSiteSignIn({
        providers: [],
        siteUser: { displayName: "Ada", providers: [] },
      }),
    ).toBe(true);
  });

  it("keeps the return path on this site and drops the failure flag", () => {
    expect(returnPathForSignIn("/ships?tab=1&signin=failed")).toBe("/ships?tab=1");
    expect(returnPathForSignIn("https://evil.example")).toBe("/");
    expect(isSignInFailure("failed")).toBe(true);
    expect(isSignInFailure(["failed"])).toBe(true);
    expect(isSignInFailure("ok")).toBe(false);
  });

  it("follows only http(s) authorization URLs", () => {
    expect(authorizationNavigationTarget("https://discord.com/oauth2/authorize")).toBe(
      "https://discord.com/oauth2/authorize",
    );
    expect(authorizationNavigationTarget("javascript:alert(1)")).toBeNull();
  });

  it("sends the CSRF token from memory and does not touch the collection", async () => {
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, "{\"kept\":true}");
    document.cookie = "aegis_csrf=from-cookie";
    const fetchImpl = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      return jsonResponse({ authorizationUrl: "https://discord.com/oauth" });
    });
    const url = await requestSignIn(fetchImpl, {
      providerId: "discord",
      csrfToken: "from-memory",
      returnTo: "/ships",
    });
    expect(url).toBe("https://discord.com/oauth");
    const init = fetchImpl.mock.calls[0]?.[1];
    expect(init).toBeTruthy();
    const headers = new Headers(init?.headers);
    expect(headers.get(CSRF_HEADER)).toBe("from-memory");
    expect(window.localStorage.getItem(COLLECTION_STORAGE_KEY)).toBe("{\"kept\":true}");

    const signOutFetch = vi.fn(async () => jsonResponse({ ok: true }));
    expect(await requestSignOut(signOutFetch, "from-memory")).toBe(true);
    expect(window.localStorage.getItem(COLLECTION_STORAGE_KEY)).toBe("{\"kept\":true}");
  });

  it("treats a failed providers request as signed-out with sign-in hidden", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("offline");
    });
    await expect(loadSiteSignInState(fetchImpl)).resolves.toEqual({
      available: false,
      providers: [],
      siteUser: null,
      csrfToken: null,
    });
  });
});

describe("SiteSignIn", () => {
  beforeEach(() => {
    vi.stubGlobal("visualViewport", {
      addEventListener() {},
      removeEventListener() {},
      width: 1024,
      height: 768,
      offsetLeft: 0,
      offsetTop: 0,
      scale: 1,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  async function mountSignIn(fetchImpl: typeof fetch, path = "/") {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: "/", component: { template: "<div />" } },
        { path: "/privacy", component: { template: "<div />" } },
        { path: "/terms", component: { template: "<div />" } },
      ],
    });
    await router.push(path);
    await router.isReady();
    const wrapper = mount(SiteSignIn, {
      attachTo: document.body,
      global: { plugins: [router, createVuetify()] },
    });
    await flushPromises();
    return wrapper;
  }

  it("renders nothing when sign-in is not configured and leaves localStorage alone", async () => {
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, "collection-bytes");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/auth/providers") return jsonResponse({ providers: [], csrfToken: null });
        return jsonResponse({ siteUser: null, csrfToken: null });
      }),
    );
    const wrapper = await mountSignIn(fetch);
    expect(wrapper.find("[data-testid='site-sign-in']").exists()).toBe(false);
    expect(wrapper.text().toLowerCase()).not.toContain("account");
    expect(window.localStorage.getItem(COLLECTION_STORAGE_KEY)).toBe("collection-bytes");
  });

  it("opens Sign in into a dialog of providers and legal links, then shows the site user", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, init });
        if (url === "/auth/providers") {
          return jsonResponse({
            providers: [
              { id: "discord", label: "Discord" },
              { id: "google", label: "Google" },
              { id: "epic", label: "Epic" },
            ],
            csrfToken: "csrf-token-value-0001",
          });
        }
        if (url === "/auth/me") {
          return jsonResponse({ siteUser: null, csrfToken: "csrf-token-value-0001" });
        }
        if (url === "/auth/signin/discord") {
          return jsonResponse({ authorizationUrl: "https://discord.com/oauth2/authorize?x=1" });
        }
        if (url === "/auth/signout") return jsonResponse({ ok: true });
        return jsonResponse({}, false);
      }),
    );

    const wrapper = await mountSignIn(fetch, "/?signin=failed");
    const bar = wrapper.get("[data-testid='site-sign-in']");
    expect(bar.text()).toContain("Sign-in didn't complete.");
    expect(bar.text()).toContain("Sign in");
    expect(bar.text()).not.toContain("Discord");
    expect(bar.text()).not.toContain("Google");
    expect(bar.text()).not.toContain("Privacy");
    expect(bar.text()).not.toContain("Terms");
    expect(bar.find("a").exists()).toBe(false);
    expect(bar.find("[data-testid^='site-provider-']").exists()).toBe(false);
    expect(wrapper.text().toLowerCase()).not.toContain("account");
    expect(document.body.querySelector("[data-testid='site-sign-in-dialog']")).toBeNull();

    await wrapper.get("[data-testid='site-sign-in-open']").trigger("click");
    await flushPromises();
    const dialog = document.body.querySelector("[data-testid='site-sign-in-dialog']");
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain("Discord");
    expect(dialog?.textContent).toContain("Google");
    expect(dialog?.textContent).toContain("Epic");
    expect(dialog?.textContent?.toLowerCase()).not.toContain("account");
    expect(bar.find("[data-testid='site-provider-discord']").exists()).toBe(false);

    const privacy = dialog?.querySelector("[data-testid='site-sign-in-privacy']");
    expect(privacy?.getAttribute("href")).toBe("/privacy");
    expect(privacy?.getAttribute("target")).toBe("_blank");
    expect(privacy?.getAttribute("rel")).toBe("noopener noreferrer");
    const terms = dialog?.querySelector("[data-testid='site-sign-in-terms']");
    expect(terms?.getAttribute("href")).toBe("/terms");
    expect(terms?.getAttribute("target")).toBe("_blank");
    expect(terms?.getAttribute("rel")).toBe("noopener noreferrer");

    (document.body.querySelector("[data-testid='site-provider-discord']") as HTMLButtonElement).click();
    await flushPromises();
    expect(goToAuthorizationUrl).toHaveBeenCalledWith(
      "https://discord.com/oauth2/authorize?x=1",
    );
    const signInCall = calls.find((call) => call.url === "/auth/signin/discord");
    const headers = new Headers(signInCall?.init?.headers);
    expect(headers.get(CSRF_HEADER)).toBe("csrf-token-value-0001");
    expect(signInCall?.init?.body).toBe(JSON.stringify({ returnTo: "/" }));

    wrapper.unmount();
    calls.length = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === "/auth/providers") {
          return jsonResponse({
            providers: [{ id: "discord", label: "Discord" }],
            csrfToken: "csrf-token-value-0001",
          });
        }
        return jsonResponse({
          siteUser: {
            displayName: "Ada",
            providers: [{ provider: "discord", displayName: "Ada" }],
          },
          csrfToken: "csrf-token-value-0001",
        });
      }),
    );
    const signedIn = await mountSignIn(fetch);
    const signedInBar = signedIn.get("[data-testid='site-sign-in']");
    expect(signedInBar.get("[data-testid='site-user-name']").text()).toBe("Ada");
    expect(signedInBar.text()).toContain("Sign out");
    expect(signedInBar.text()).toContain("Delete sign-in");
    expect(signedInBar.text()).not.toContain("Sign in");
    expect(signedInBar.text()).not.toContain("Privacy");
    expect(signedInBar.text()).not.toContain("Terms");
    expect(signedInBar.find("a").exists()).toBe(false);
    expect(signedIn.find("[data-testid='site-sign-in-dialog']").exists()).toBe(false);
  });

  it("deletes the site sign-in only after confirmation", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, init });
        if (url === "/auth/providers") {
          return jsonResponse({
            providers: [{ id: "discord", label: "Discord" }],
            csrfToken: "csrf-token-value-0001",
          });
        }
        if (url === "/auth/delete") return jsonResponse({ ok: true });
        return jsonResponse({
          siteUser: {
            displayName: "Ada",
            providers: [{ provider: "discord", displayName: "Ada" }],
          },
          csrfToken: "csrf-token-value-0001",
        });
      }),
    );
    const wrapper = await mountSignIn(fetch);
    expect(wrapper.find("[data-testid='site-delete-dialog']").exists()).toBe(false);
    await wrapper.get("[data-testid='site-delete-sign-in']").trigger("click");
    await flushPromises();
    const confirm = document.body.querySelector("[data-testid='site-delete-confirm']");
    expect(confirm).not.toBeNull();
    expect(document.body.textContent).toContain("collection in this browser stays");
    (confirm as HTMLButtonElement).click();
    await flushPromises();
    const deleteCall = calls.find((call) => call.url === "/auth/delete");
    expect(deleteCall?.init?.method).toBe("POST");
    expect(new Headers(deleteCall?.init?.headers).get(CSRF_HEADER)).toBe("csrf-token-value-0001");
    expect(deleteCall?.init?.body).toBe(JSON.stringify({ confirm: "delete-site-user" }));
    expect(wrapper.find("[data-testid='site-user-name']").exists()).toBe(false);
  });
});
