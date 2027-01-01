import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.stubGlobal("visualViewport", {
  addEventListener() {},
  removeEventListener() {},
  width: 1024,
  height: 768,
  offsetLeft: 0,
  offsetTop: 0,
  scale: 1,
});
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { createMemoryHistory, createRouter } from "vue-router";
import { createVuetify } from "vuetify";
import CollectionSyncDialog from "@/components/collection/CollectionSyncDialog.vue";
import { COLLECTION_STORAGE_KEY } from "@/models/collection/localStorageRepository";
import { SITE_SESSION_EVENT } from "@/logic/siteSignIn/sessionBus";
import { COLLECTION_BACKUP_FORMAT } from "@/logic/collection/backup";
import { hydrateCollectionState } from "@/logic/collection/state";
import { createEmptyCollectionState, type CollectionState } from "@/logic/collection/types";
import { jsonbOrder } from "./mocks/jsonbOrder";

const CSRF = "csrf-token-value-0001";
const BEFORE = "2026-11-01T00:00:00.000Z";

function browserCollection(): CollectionState {
  return {
    ...createEmptyCollectionState(),
    accounts: [{ id: "a1", name: "PC", platform: "pc", createdAt: "2026-11-23T00:00:00.000Z" }],
    characters: [
      { id: "c1", name: "Ada", createdAt: "2026-11-23T00:00:00.000Z", accountId: "a1" },
    ],
    activeAccountId: "a1",
    activeCharacterId: "c1",
  };
}

function pendingCollection(): CollectionState {
  return {
    ...createEmptyCollectionState(),
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "ship",
        catalogId: 127,
        collectedAt: BEFORE,
      },
    ],
  };
}

async function mountDialog(state: CollectionState) {
  window.localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(state));
  const pinia = createPinia();
  setActivePinia(pinia);
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/", component: { template: "<div />" } },
      { path: "/privacy", component: { template: "<div />" } },
      { path: "/terms", component: { template: "<div />" } },
    ],
  });
  const wrapper = mount(CollectionSyncDialog, {
    attachTo: document.body,
    global: { plugins: [pinia, router, createVuetify()] },
  });
  await flushPromises();
  window.dispatchEvent(
    new CustomEvent(SITE_SESSION_EVENT, {
      detail: { signedIn: true, csrfToken: CSRF },
    }),
  );
  await flushPromises();
  return wrapper;
}

describe("CollectionSyncDialog", () => {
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
    window.localStorage.clear();
  });

  it("asks before uploading and does not PUT until confirmed", async () => {
    const puts: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") puts.push(init);
        return new Response(JSON.stringify({ collection: null }), { status: 200 });
      }),
    );
    await mountDialog(browserCollection());
    expect(document.body.textContent).toContain("Save this browser's collection?");
    expect(document.body.textContent).toContain("Nothing is uploaded until you confirm");
    expect(document.body.textContent?.toLowerCase()).not.toContain("user account");
    expect(puts).toHaveLength(0);
  });

  it("tells the visitor to finish the catalog repair and does not upload", async () => {
    const puts: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") puts.push(init);
        return new Response(JSON.stringify({ collection: null }), { status: 200 });
      }),
    );
    await mountDialog(pendingCollection());
    expect(document.body.textContent).toContain("Finish the collection repair first");
    expect(document.body.textContent).toContain("Nothing was uploaded");
    expect(puts).toHaveLength(0);
  });

  it("does not open the conflict dialog when only stamped catalog keys differ", async () => {
    const local = {
      ...browserCollection(),
      entries: [
        {
          id: "e1",
          characterId: "c1",
          kind: "item" as const,
          catalogId: 5,
          collectedAt: "2026-11-23T00:00:00.000Z",
          bind: "account" as const,
          catalogKey: { name: "Example Console", type: "Universal Console" },
        },
      ],
    };
    const server = {
      ...local,
      entries: local.entries.map((entry) => {
        const { catalogKey: _catalogKey, ...rest } = entry;
        return rest;
      }),
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            collection: {
              payload: server,
              formatVersion: COLLECTION_BACKUP_FORMAT,
              version: 4,
              updatedAt: "2026-12-31T00:00:00.000Z",
            },
          }),
          { status: 200 },
        ),
      ),
    );
    await mountDialog(local);
    expect(document.body.textContent).not.toContain("This browser and the saved collection differ");
    expect(document.body.textContent).not.toContain("Antonel");
  });

  it("does not open the conflict dialog when the saved copy is equivalent after JSONB key reorder", async () => {
    const local = browserCollection();
    const puts: RequestInit[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        if (init?.method === "PUT") puts.push(init);
        return new Response(
          JSON.stringify({
            collection: {
              payload: jsonbOrder(JSON.parse(JSON.stringify(local))),
              formatVersion: COLLECTION_BACKUP_FORMAT,
              version: 4,
              updatedAt: "2026-12-31T00:00:00.000Z",
            },
          }),
          { status: 200 },
        );
      }),
    );
    await mountDialog(local);
    expect(document.body.textContent).not.toContain("This browser and the saved collection differ");
    expect(puts).toHaveLength(0);
  });

  it("lists per-captain and build differences when the totals match", async () => {
    const local = collectionWithBuild("Tank", 5);
    const server = collectionWithBuild("Tank refit", 8);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            collection: {
              payload: server,
              formatVersion: COLLECTION_BACKUP_FORMAT,
              version: 4,
              updatedAt: "2026-12-31T00:00:00.000Z",
            },
          }),
          { status: 200 },
        ),
      ),
    );
    await mountDialog(local);
    expect(document.body.textContent).toContain("This browser and the saved collection differ");
    expect(document.body.textContent).toContain("This browser: 1 STO game account, 1 captain, 1 collected, 1 build");
    expect(document.body.textContent).toContain("Saved for your sign-in: 1 STO game account, 1 captain, 1 collected, 1 build");
    expect(document.body.textContent).toContain('Build "Tank" on Ada differs');
    expect(document.body.textContent).toContain("Neither copy is replaced until you choose");
  });
});

function collectionWithBuild(buildName: string, itemId: number): CollectionState {
  return hydrateCollectionState({
    ...browserCollection(),
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "item",
        catalogId: 5,
        collectedAt: "2026-11-23T00:00:00.000Z",
      },
    ],
    loadouts: [
      {
        id: "l1",
        characterId: "c1",
        shipId: 10,
        name: buildName,
        createdAt: "2026-11-23T00:00:00.000Z",
        updatedAt: "2026-11-23T00:00:00.000Z",
        slots: [{ slotId: "fore-0", itemId }],
      },
    ],
  });
}
