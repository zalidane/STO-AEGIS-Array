import { describe, expect, it, vi } from "vitest";
import { COLLECTION_BACKUP_FORMAT } from "@/logic/collection/backup";
import { needsLegacyCatalogRemap } from "@/logic/collection/legacyCatalogRemap";
import type { SaveSiteCollectionResult, SiteCollectionBody } from "@/logic/collection/siteCollectionClient";
import { hydrateCollectionState } from "@/logic/collection/state";
import { saveSiteCollection } from "@/logic/collection/siteCollectionClient";
import {
  collectionFingerprint,
  createCollectionSyncSession,
  decideInitialSync,
  describeCollectionForSync,
  isCollectionEmpty,
  syncPromptCopy,
  type SyncView,
} from "@/logic/collection/siteSync";
import {
  createEmptyCollectionState,
  type CollectionState,
} from "@/logic/collection/types";
import { CSRF_HEADER } from "@/logic/siteSignIn/client";
import { jsonbOrder } from "./mocks/jsonbOrder";

const CSRF = "csrf-token-value-0001";
const BEFORE = "2026-11-01T00:00:00.000Z";
const AFTER = "2026-11-23T00:00:00.000Z";

function localWith(name: string, bind: "account" | "character" | "unknown" = "character"): CollectionState {
  return {
    ...createEmptyCollectionState(),
    activeAccountId: "a1",
    activeCharacterId: "c1",
    accounts: [{ id: "a1", name, platform: "pc", createdAt: AFTER }],
    characters: [{ id: "c1", name: "Ada", createdAt: AFTER, accountId: "a1" }],
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "item",
        catalogId: 5,
        collectedAt: AFTER,
        bind,
      },
    ],
  };
}

function pendingShip(): CollectionState {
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

function unmappedShip(): CollectionState {
  return {
    ...createEmptyCollectionState(),
    entries: [
      {
        id: "e1",
        characterId: "c1",
        kind: "ship",
        catalogId: 200,
        collectedAt: BEFORE,
        catalogKey: { name: "", unmapped: true },
      },
    ],
  };
}

function hydrateLikeJsonb(state: CollectionState): CollectionState {
  return hydrateCollectionState(jsonbOrder(JSON.parse(JSON.stringify(state))));
}

function bodyOf(state: CollectionState, version: number): SiteCollectionBody {
  return {
    payload: state,
    formatVersion: COLLECTION_BACKUP_FORMAT,
    version,
    updatedAt: AFTER,
  };
}

function harness(options: {
  local: CollectionState;
  fetch: () => Promise<{ ok: true; collection: SiteCollectionBody | null } | { ok: false; error: "unauthenticated" | "newer-format" | "invalid" | "unavailable" }>;
  save?: (input: { expectedVersion: number; payload: CollectionState }) => Promise<SaveSiteCollectionResult>;
}) {
  let current = options.local;
  const saves: { expectedVersion: number; payload: CollectionState; csrfToken: string }[] = [];
  const views: SyncView[] = [];
  let scheduled: (() => void) | null = null;
  const session = createCollectionSyncSession({
    getLocal: () => current,
    setLocal: (state) => {
      current = state;
    },
    fetchCollection: options.fetch,
    saveCollection: async (input) => {
      saves.push({
        expectedVersion: input.expectedVersion,
        payload: input.payload,
        csrfToken: input.csrfToken,
      });
      if (options.save) return options.save(input);
      return { ok: true, collection: bodyOf(input.payload, input.expectedVersion + 1 || 1) };
    },
    onChange: (view) => {
      views.push(view);
    },
    schedule: (fn) => {
      scheduled = fn;
    },
    cancelSchedule: () => {
      scheduled = null;
    },
  });
  return {
    session,
    saves,
    views,
    runScheduled: () => {
      const fn = scheduled;
      scheduled = null;
      fn?.();
    },
    scheduled: () => scheduled,
    local: () => current,
    setLocal: (state: CollectionState) => {
      current = state;
    },
    latest: () => views[views.length - 1] ?? null,
  };
}

describe("collection sync decisions", () => {
  it("keeps a signed-out visitor on an empty decision and treats an empty collection as empty", () => {
    expect(isCollectionEmpty(createEmptyCollectionState())).toBe(true);
    expect(isCollectionEmpty(localWith("PC"))).toBe(false);
    expect(describeCollectionForSync(localWith("PC"))).toBe(
      "1 STO game account, 1 captain, 1 collected, 0 builds",
    );
  });

  it("asks before uploading a non-empty browser onto an empty sign-in", () => {
    const decision = decideInitialSync({ local: localWith("PC"), server: null });
    expect(decision).toEqual({ type: "confirm-upload", reason: "empty" });
    expect(syncPromptCopy({ kind: "upload", reason: "empty" }).body).toMatch(/Nothing is uploaded until you confirm/);
  });

  it("links two empty collections and adopts a server collection onto an empty browser", () => {
    expect(decideInitialSync({ local: createEmptyCollectionState(), server: null })).toEqual({
      type: "linked",
      version: 0,
    });
    const server = localWith("PC");
    expect(
      decideInitialSync({
        local: createEmptyCollectionState(),
        server: { state: server, version: 4, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "adopt-server", server, version: 4 });
  });

  it("asks when both copies exist and differ, and links them when they match", () => {
    const local = localWith("PC");
    const server = localWith("Steam");
    expect(
      decideInitialSync({
        local,
        server: { state: server, version: 3, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "choose", server, version: 3 });
    expect(
      decideInitialSync({
        local,
        server: { state: local, version: 3, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "linked", version: 3 });
    expect(collectionFingerprint(local)).toBe(collectionFingerprint(local));
  });

  it("links a browser copy whose collected rows were stamped with catalog keys", () => {
    const server = localWith("PC");
    const local = {
      ...server,
      entries: server.entries.map((entry) => ({
        ...entry,
        catalogKey: { name: "Example Console", type: "Universal Console" },
      })),
    };
    expect(
      decideInitialSync({
        local,
        server: { state: server, version: 9, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "linked", version: 9 });
  });

  it("links equivalent copies whose JSON keys or row order differ", () => {
    const local = localWith("PC");
    const server = hydrateLikeJsonb(local);
    expect(JSON.stringify(local)).not.toBe(JSON.stringify(server));
    expect(
      decideInitialSync({
        local,
        server: { state: server, version: 8, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "linked", version: 8 });
  });

  it("blocks upload while the pre-2026-11-22 remap is still pending", () => {
    expect(needsLegacyCatalogRemap(pendingShip())).toBe(true);
    expect(needsLegacyCatalogRemap(unmappedShip())).toBe(false);
    expect(decideInitialSync({ local: pendingShip(), server: null })).toEqual({
      type: "remap-blocked",
    });
    const server = localWith("PC");
    expect(
      decideInitialSync({
        local: pendingShip(),
        server: { state: server, version: 2, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "remap-blocked" });
    expect(syncPromptCopy({ kind: "remap" }).body).toMatch(/Nothing was uploaded/);
    expect(syncPromptCopy({ kind: "remap" }).body).toMatch(/server copy was not changed/);
  });

  it("does not load a server collection that still needs the repair", () => {
    expect(
      decideInitialSync({
        local: createEmptyCollectionState(),
        server: { state: pendingShip(), version: 1, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "server-needs-repair" });
    expect(
      decideInitialSync({
        local: localWith("PC"),
        server: { state: pendingShip(), version: 1, formatVersion: 2, rawNonEmpty: true },
      }),
    ).toEqual({ type: "confirm-upload", reason: "repair" });
  });

  it("does not treat an unmapped catalog key as a real new entry or as pending", () => {
    const decision = decideInitialSync({ local: unmappedShip(), server: null });
    expect(decision.type).toBe("confirm-upload");
    if (decision.type === "confirm-upload") {
      expect(unmappedShip().entries[0]?.catalogKey).toEqual({ name: "", unmapped: true });
    }
  });
});

describe("collection sync session", () => {
  it("does not upload until the visitor confirms, then saves with version 0", async () => {
    const box = harness({
      local: localWith("PC", "account"),
      fetch: async () => ({ ok: true, collection: null }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.latest()?.prompt).toEqual({ kind: "upload", reason: "empty" });
    expect(box.saves).toHaveLength(0);
    await box.session.uploadLocal();
    expect(box.saves).toHaveLength(1);
    expect(box.saves[0]?.expectedVersion).toBe(0);
    expect(box.saves[0]?.payload.entries[0]?.bind).toBe("account");
    expect(box.saves[0]?.csrfToken).toBe(CSRF);
    expect(box.latest()?.prompt).toBeNull();
  });

  it("does not upload or replace local data while a remap is pending", async () => {
    const box = harness({
      local: pendingShip(),
      fetch: async () => ({ ok: true, collection: bodyOf(localWith("Server"), 2) }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.latest()?.prompt?.kind).toBe("remap");
    expect(box.saves).toHaveLength(0);
    expect(box.local().entries[0]?.catalogId).toBe(127);
    await box.session.uploadLocal();
    await box.session.keepDevice();
    expect(box.saves).toHaveLength(0);
  });

  it("adopts the server collection when this browser is empty and does not write", async () => {
    const server = localWith("PC", "unknown");
    const box = harness({
      local: createEmptyCollectionState(),
      fetch: async () => ({ ok: true, collection: bodyOf(server, 6) }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.saves).toHaveLength(0);
    expect(box.local().accounts[0]?.name).toBe("PC");
    expect(box.local().entries[0]?.bind).toBe("unknown");
    expect(box.latest()?.prompt).toBeNull();
  });

  it("saves a bind-choice change and links the round-tripped copy on the next load", async () => {
    const local = localWith("PC", "character");
    const saved: CollectionState[] = [];
    const box = harness({
      local,
      fetch: async () => ({
        ok: true,
        collection: bodyOf(saved[saved.length - 1] ?? local, saved.length + 2),
      }),
      save: async (input) => {
        saved.push(input.payload);
        return { ok: true, collection: bodyOf(input.payload, saved.length + 2) };
      },
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.latest()?.prompt).toBeNull();
    box.setLocal(localWith("PC", "account"));
    await box.session.flush();
    expect(box.saves[0]?.payload.entries[0]?.bind).toBe("account");
    const roundTrip = hydrateLikeJsonb(saved[0]!);
    const reload = harness({
      local: roundTrip,
      fetch: async () => ({ ok: true, collection: bodyOf(roundTrip, 3) }),
    });
    await reload.session.start({ signedIn: true, csrfToken: CSRF });
    expect(reload.latest()?.prompt).toBeNull();
    expect(reload.saves).toHaveLength(0);
    expect(reload.local().entries[0]?.bind).toBe("account");
  });

  it("silently links a JSONB-reordered saved copy and does not write", async () => {
    const local = localWith("PC");
    const box = harness({
      local,
      fetch: async () => ({ ok: true, collection: bodyOf(hydrateLikeJsonb(local), 6) }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.latest()?.prompt).toBeNull();
    expect(box.saves).toHaveLength(0);
    expect(box.local().accounts[0]?.name).toBe("PC");
  });

  it("links a version conflict when the saved copy is equivalent and does not overwrite", async () => {
    const local = localWith("PC");
    const box = harness({
      local,
      fetch: async () => ({ ok: true, collection: bodyOf(local, 2) }),
      save: async () => ({
        ok: false,
        error: "conflict",
        collection: bodyOf(hydrateLikeJsonb(localWith("Edited")), 5),
      }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    box.setLocal(localWith("Edited"));
    await box.session.flush();
    expect(box.latest()?.prompt).toBeNull();
    expect(box.local().accounts[0]?.name).toBe("Edited");
    expect(box.saves).toHaveLength(1);
  });

  it("keeps the chosen copy when both exist", async () => {
    const server = localWith("Server");
    const keepServer = harness({
      local: localWith("Browser"),
      fetch: async () => ({ ok: true, collection: bodyOf(server, 4) }),
    });
    await keepServer.session.start({ signedIn: true, csrfToken: CSRF });
    expect(keepServer.latest()?.prompt?.kind).toBe("choose");
    expect(keepServer.saves).toHaveLength(0);
    keepServer.session.keepServer();
    expect(keepServer.saves).toHaveLength(0);
    expect(keepServer.local().accounts[0]?.name).toBe("Server");

    const keepDevice = harness({
      local: localWith("Browser"),
      fetch: async () => ({ ok: true, collection: bodyOf(server, 4) }),
    });
    await keepDevice.session.start({ signedIn: true, csrfToken: CSRF });
    await keepDevice.session.keepDevice();
    expect(keepDevice.saves[0]?.expectedVersion).toBe(4);
    expect(keepDevice.saves[0]?.payload.accounts[0]?.name).toBe("Browser");
    expect(keepDevice.local().accounts[0]?.name).toBe("Browser");
  });

  it("debounces a later edit and opens the same choice on a version conflict", async () => {
    const box = harness({
      local: localWith("PC"),
      fetch: async () => ({ ok: true, collection: bodyOf(localWith("PC"), 2) }),
      save: async () => ({
        ok: false,
        error: "conflict",
        collection: bodyOf(localWith("Other device"), 5),
      }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    expect(box.latest()?.prompt).toBeNull();
    expect(box.saves).toHaveLength(0);
    box.setLocal(localWith("Edited"));
    box.session.notifyLocalChange();
    expect(box.saves).toHaveLength(0);
    expect(box.scheduled()).not.toBeNull();
    await box.session.flush();
    expect(box.saves[0]?.expectedVersion).toBe(2);
    const prompt = box.latest()?.prompt;
    expect(prompt?.kind).toBe("choose");
    if (prompt?.kind === "choose") {
      expect(prompt.server.accounts[0]?.name).toBe("Other device");
    }
    box.setLocal(localWith("Edited again"));
    box.session.notifyLocalChange();
    expect(box.saves).toHaveLength(1);
  });

  it("does not save after the visitor dismisses the prompt", async () => {
    const box = harness({
      local: localWith("PC"),
      fetch: async () => ({ ok: true, collection: null }),
    });
    await box.session.start({ signedIn: true, csrfToken: CSRF });
    box.session.dismiss();
    expect(box.latest()?.prompt).toBeNull();
    box.setLocal(localWith("Edited"));
    box.session.notifyLocalChange();
    await box.session.flush();
    expect(box.saves).toHaveLength(0);
  });

  it("does not fetch or upload when signed out", async () => {
    const fetchCollection = vi.fn(async () => ({ ok: true as const, collection: null }));
    const box = harness({ local: localWith("PC"), fetch: fetchCollection });
    await box.session.start({ signedIn: false, csrfToken: null });
    expect(fetchCollection).not.toHaveBeenCalled();
    box.session.notifyLocalChange();
    await box.session.flush();
    expect(box.saves).toHaveLength(0);
    expect(box.local().accounts[0]?.name).toBe("PC");
  });
});

describe("site collection client", () => {
  it("sends the version and CSRF header and reads a conflict", async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, init });
      if (init?.method === "PUT") {
        return new Response(
          JSON.stringify({ error: "conflict", collection: bodyOf(localWith("Server"), 3) }),
          { status: 409, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ collection: null }), { status: 200 });
    });
    await expect(saveSiteCollection(fetchImpl as typeof fetch, {
      csrfToken: CSRF,
      payload: localWith("PC", "account"),
      formatVersion: 2,
      expectedVersion: 2,
    })).resolves.toMatchObject({
      ok: false,
      error: "conflict",
      collection: { version: 3 },
    });
    const headers = new Headers(calls[0]?.init?.headers);
    expect(headers.get(CSRF_HEADER)).toBe(CSRF);
    expect(JSON.parse(String(calls[0]?.init?.body))).toMatchObject({
      formatVersion: 2,
      expectedVersion: 2,
      payload: { entries: [{ bind: "account" }] },
    });
  });

  it("reports remap_pending without treating it as a successful save", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ error: "remap_pending" }), { status: 422 }));
    await expect(
      saveSiteCollection(fetchImpl as typeof fetch, {
        csrfToken: CSRF,
        payload: pendingShip(),
        formatVersion: 2,
        expectedVersion: 0,
      }),
    ).resolves.toEqual({ ok: false, error: "remap_pending" });
  });
});
