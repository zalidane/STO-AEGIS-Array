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
  requestLinkSignIn,
  requestSignIn,
  requestSignOut,
  requestUnlinkSignIn,
  returnPathForSignIn,
  shouldShowSiteSignIn,
  signInMethods,
  signInNotice,
  signInNoticeMessage,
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
    expect(returnPathForSignIn("/?signin=link-owned")).toBe("/");
    expect(returnPathForSignIn("https://evil.example")).toBe("/");
    expect(isSignInFailure("failed")).toBe(true);
    expect(isSignInFailure(["failed"])).toBe(true);
    expect(isSignInFailure("ok")).toBe(false);
    expect(isSignInFailure("link-owned")).toBe(false);
    expect(signInNotice("link-owned")).toBe("link-owned");
    expect(signInNotice(["linked"])).toBe("linked");
    expect(signInNotice("nope")).toBeNull();
    expect(signInNoticeMessage("link-owned")).toMatch(/different site user/);
    expect(signInNoticeMessage("link-owned")).toMatch(/neither collection was changed/);
    expect(signInNoticeMessage("link-owned").toLowerCase()).not.toContain("account");
  });

  it("lists every configured provider and only allows unlink when another identity remains", () => {
    const one = signInMethods({
      providers: [
        { id: "discord", label: "Discord" },
        { id: "google", label: "Google" },
        { id: "microsoft", label: "Microsoft" },
      ],
      siteUser: {
        displayName: "Ada",
        providers: [{ provider: "discord", displayName: "Ada" }],
      },
    });
    expect(one.map((row) => [row.id, row.linked, row.canUnlink])).toEqual([
      ["discord", true, false],
      ["google", false, false],
      ["microsoft", false, false],
    ]);

    const two = signInMethods({
      providers: [
        { id: "discord", label: "Discord" },
        { id: "google", label: "Google" },
      ],
      siteUser: {
        displayName: "Ada",
        providers: [
          { provider: "discord", displayName: "Ada" },
          { provider: "steam", displayName: "Ada Steam" },
        ],
      },
    });
    expect(two.map((row) => [row.id, row.linked, row.canUnlink])).toEqual([
      ["discord", true, true],
      ["google", false, false],
      ["steam", true, true],
    ]);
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

    const linkFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      return jsonResponse({ authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth" });
    });
    expect(
      await requestLinkSignIn(linkFetch, {
        providerId: "google",
        csrfToken: "from-memory",
        returnTo: "/collection",
      }),
    ).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(String(linkFetch.mock.calls[0]?.[0])).toBe("/auth/link/google");
    expect(new Headers(linkFetch.mock.calls[0]?.[1]?.headers).get(CSRF_HEADER)).toBe(
      "from-memory",
    );

    const unlinkFetch = vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
      void init;
      return jsonResponse({
        ok: true,
        siteUser: {
          displayName: "Ada",
          providers: [{ provider: "discord", displayName: "Ada" }],
        },
      });
    });
    const unlinked = await requestUnlinkSignIn(unlinkFetch, {
      providerId: "google",
      csrfToken: "from-memory",
    });
    expect(unlinked.status).toBe("unlinked");
    expect(String(unlinkFetch.mock.calls[0]?.[0])).toBe("/auth/unlink/google");

    const refused = await requestUnlinkSignIn(
      vi.fn(async () => ({ status: 409, ok: false, json: async () => ({ error: "last_identity" }) }) as Response),
      { providerId: "discord", csrfToken: "from-memory" },
    );
    expect(refused.status).toBe("last_identity");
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
    expect(signedInBar.text()).toContain("Sign-in methods");
    expect(document.body.querySelector("[data-testid='site-sign-in-methods-dialog']")).toBeNull();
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
    expect(document.body.textContent).toContain("every linked sign-in");
    expect(document.body.textContent?.toLowerCase()).not.toContain("account");
    (confirm as HTMLButtonElement).click();
    await flushPromises();
    const deleteCall = calls.find((call) => call.url === "/auth/delete");
    expect(deleteCall?.init?.method).toBe("POST");
    expect(new Headers(deleteCall?.init?.headers).get(CSRF_HEADER)).toBe("csrf-token-value-0001");
    expect(deleteCall?.init?.body).toBe(JSON.stringify({ confirm: "delete-site-user" }));
    expect(wrapper.find("[data-testid='site-user-name']").exists()).toBe(false);
  });

  it("links another provider and unlinks one when two are linked", async () => {
    vi.mocked(goToAuthorizationUrl).mockClear();
    const calls: { url: string; init?: RequestInit }[] = [];
    const providers = {
      providers: [
        { id: "discord", label: "Discord" },
        { id: "google", label: "Google" },
        { id: "microsoft", label: "Microsoft" },
      ],
      csrfToken: "csrf-token-value-0001",
    };
    const discordOnly = {
      siteUser: {
        displayName: "Ada",
        providers: [{ provider: "discord", displayName: "Ada" }],
      },
      csrfToken: "csrf-token-value-0001",
    };
    const both = {
      siteUser: {
        displayName: "Ada",
        providers: [
          { provider: "discord", displayName: "Ada" },
          { provider: "google", displayName: "Ada Google" },
        ],
      },
      csrfToken: "csrf-token-value-0001",
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, init });
        if (url === "/auth/providers") return jsonResponse(providers);
        if (url === "/auth/link/google") {
          return jsonResponse({ authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth?x=1" });
        }
        return jsonResponse(discordOnly);
      }),
    );

    const alone = await mountSignIn(fetch);
    await alone.get("[data-testid='site-sign-in-methods']").trigger("click");
    await flushPromises();
    const aloneDialog = document.body.querySelector("[data-testid='site-sign-in-methods-dialog']");
    expect(aloneDialog?.querySelector("[data-testid='site-link-google']")).not.toBeNull();
    expect(aloneDialog?.querySelector("[data-testid='site-link-microsoft']")).not.toBeNull();
    expect(aloneDialog?.querySelector("[data-testid='site-unlink-discord']")).toBeNull();
    expect(aloneDialog?.textContent).toContain("The last sign-in stays until you use Delete sign-in.");
    expect(aloneDialog?.textContent?.toLowerCase()).not.toContain("account");
    (aloneDialog?.querySelector("[data-testid='site-link-google']") as HTMLButtonElement).click();
    await flushPromises();
    expect(goToAuthorizationUrl).toHaveBeenCalledWith(
      "https://accounts.google.com/o/oauth2/v2/auth?x=1",
    );
    const started = calls.find((call) => call.url === "/auth/link/google");
    expect(started?.init?.method).toBe("POST");
    expect(new Headers(started?.init?.headers).get(CSRF_HEADER)).toBe("csrf-token-value-0001");
    expect(started?.init?.body).toBe(JSON.stringify({ returnTo: "/" }));
    alone.unmount();
    document.body.innerHTML = "";

    calls.length = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        calls.push({ url, init });
        if (url === "/auth/providers") return jsonResponse(providers);
        if (url === "/auth/unlink/discord") {
          return jsonResponse({
            ok: true,
            siteUser: {
              displayName: "Ada Google",
              providers: [{ provider: "google", displayName: "Ada Google" }],
            },
          });
        }
        return jsonResponse(both);
      }),
    );
    await mountSignIn(fetch, "/?signin=link-owned");
    expect(document.body.textContent).toContain(
      "That sign-in is already linked to a different site user.",
    );
    expect(document.body.textContent).toContain("neither collection was changed");
    const dialog = document.body.querySelector("[data-testid='site-sign-in-methods-dialog']");
    expect(dialog?.querySelector("[data-testid='site-link-microsoft']")).not.toBeNull();
    expect(dialog?.querySelector("[data-testid='site-link-google']")).toBeNull();
    expect(dialog?.querySelector("[data-testid='site-unlink-discord']")).not.toBeNull();
    expect(dialog?.textContent).not.toContain("The last sign-in stays");
    (dialog?.querySelector("[data-testid='site-unlink-discord']") as HTMLButtonElement).click();
    await flushPromises();
    expect(document.body.textContent).toContain("Remove Discord from this site user?");
    (document.body.querySelector("[data-testid='site-unlink-confirm']") as HTMLButtonElement).click();
    await flushPromises();
    const unlinkCall = calls.find((call) => call.url === "/auth/unlink/discord");
    expect(unlinkCall?.init?.method).toBe("POST");
    expect(new Headers(unlinkCall?.init?.headers).get(CSRF_HEADER)).toBe("csrf-token-value-0001");
    expect(document.body.textContent).toContain("The last sign-in stays until you use Delete sign-in.");
    expect(document.body.querySelector("[data-testid='site-unlink-google']")).toBeNull();
  });
});
