import { COLLECTION_BACKUP_FORMAT } from "@/logic/collection/backup";
import {
  collectedEntrySyncDiffs,
  collectionFingerprint,
  collectionsEquivalent,
  describeCollectionDifferences,
} from "@/logic/collection/canonical";
import { needsLegacyCatalogRemap } from "@/logic/collection/legacyCatalogRemap";
import { hydrateCollectionState } from "@/logic/collection/state";
import {
  createEmptyCollectionState,
  type CollectionState,
} from "@/logic/collection/types";
import type {
  FetchSiteCollectionResult,
  SaveSiteCollectionResult,
  SiteCollectionBody,
} from "@/logic/collection/siteCollectionClient";

export const COLLECTION_SYNC_DEBOUNCE_MS = 800;

export type CollectionSyncAuth = {
  signedIn: boolean;
  csrfToken: string | null;
};

export type SyncPrompt =
  | { kind: "remap" }
  | { kind: "upload"; reason: "empty" | "repair" }
  | { kind: "choose"; server: CollectionState; serverVersion: number }
  | { kind: "server-needs-repair" }
  | { kind: "newer-format" }
  | { kind: "unreadable" }
  | { kind: "unavailable" };

export type SyncView = {
  prompt: SyncPrompt | null;
  busy: boolean;
  error: string | null;
};

export type SyncDecision =
  | { type: "remap-blocked" }
  | { type: "server-needs-repair" }
  | { type: "newer-format" }
  | { type: "unreadable" }
  | { type: "confirm-upload"; reason: "empty" | "repair" }
  | { type: "choose"; server: CollectionState; version: number }
  | { type: "adopt-server"; server: CollectionState; version: number }
  | { type: "linked"; version: number };

export type ServerCollectionView = {
  state: CollectionState;
  version: number;
  formatVersion: number;
  rawNonEmpty: boolean;
};

type SaveInput = {
  csrfToken: string;
  payload: CollectionState;
  formatVersion: number;
  expectedVersion: number;
};

export type CollectionSyncDeps = {
  getLocal: () => CollectionState;
  setLocal: (state: CollectionState) => void;
  fetchCollection: () => Promise<FetchSiteCollectionResult>;
  saveCollection: (input: SaveInput) => Promise<SaveSiteCollectionResult>;
  onChange: (view: SyncView) => void;
  schedule?: (fn: () => void, ms: number) => void;
  cancelSchedule?: () => void;
};

type Mode =
  | { type: "off" }
  | { type: "paused" }
  | { type: "blocked" }
  | { type: "upload" }
  | { type: "choose"; server: CollectionState; version: number }
  | { type: "linked"; version: number };

export function isCollectionEmpty(state: CollectionState): boolean {
  return (
    state.accounts.length === 0 &&
    state.characters.length === 0 &&
    state.entries.length === 0 &&
    state.loadouts.length === 0
  );
}

export {
  collectedEntrySyncDiffs,
  collectionFingerprint,
  collectionsEquivalent,
  describeCollectionDifferences,
};

export function describeCollectionForSync(state: CollectionState): string {
  const accounts = state.accounts.length;
  const captains = state.characters.length;
  const collected = state.entries.length;
  const builds = state.loadouts.length;
  return [
    `${accounts} STO game ${accounts === 1 ? "account" : "accounts"}`,
    `${captains} ${captains === 1 ? "captain" : "captains"}`,
    `${collected} collected`,
    `${builds} ${builds === 1 ? "build" : "builds"}`,
  ].join(", ");
}

export function syncPromptCopy(prompt: SyncPrompt): { title: string; body: string } {
  switch (prompt.kind) {
    case "remap":
      return {
        title: "Finish the collection repair first",
        body: "This browser's collection still uses catalog ids from before the November 22, 2026 repair. Finish that repair before this collection can be saved to your sign-in. Nothing was uploaded, and the server copy was not changed.",
      };
    case "upload":
      return prompt.reason === "repair"
        ? {
            title: "Replace the saved collection?",
            body: "The collection saved for your sign-in still needs the catalog repair, so it was not loaded. You can replace it with this browser's collection. Download a backup of this browser first if you want a copy. Nothing is uploaded until you confirm.",
          }
        : {
            title: "Save this browser's collection?",
            body: "Your sign-in does not have a saved collection yet, and this browser does. Upload it only if this browser's collection should be the one saved for your sign-in. Download a backup first if you want a copy. Nothing is uploaded until you confirm.",
          };
    case "choose":
      return {
        title: "This browser and the saved collection differ",
        body: "Choose which copy to keep. The totals can match even when captains, collected items, or builds differ. You can download a backup of each first. Neither copy is replaced until you choose.",
      };
    case "server-needs-repair":
      return {
        title: "Saved collection was not loaded",
        body: "The collection stored for your sign-in still needs the catalog repair, so it was not applied to this browser and it was not changed.",
      };
    case "newer-format":
      return {
        title: "Saved collection was not loaded",
        body: "The collection stored for your sign-in was written by a newer version of this site. It was not changed, and this browser's collection was not replaced.",
      };
    case "unreadable":
      return {
        title: "Saved collection was not loaded",
        body: "The collection stored for your sign-in could not be read. Nothing was uploaded, and this browser's collection was not replaced.",
      };
    case "unavailable":
      return {
        title: "Saved collection could not be loaded",
        body: "The site could not load the collection for your sign-in, so nothing was uploaded or replaced.",
      };
  }
}

/**
 * First look after sign-in. A pending catalog repair never uploads and never
 * replaces the local collection. An empty browser adopts a clean server copy
 * because there is nothing local to overwrite.
 */
export function decideInitialSync(input: {
  local: CollectionState;
  server: ServerCollectionView | null;
}): SyncDecision {
  if (needsLegacyCatalogRemap(input.local) && !isCollectionEmpty(input.local)) {
    return { type: "remap-blocked" };
  }
  const server = input.server;
  if (!server) {
    return isCollectionEmpty(input.local)
      ? { type: "linked", version: 0 }
      : { type: "confirm-upload", reason: "empty" };
  }
  if (server.formatVersion > COLLECTION_BACKUP_FORMAT) return { type: "newer-format" };
  if (server.rawNonEmpty && isCollectionEmpty(server.state)) return { type: "unreadable" };
  if (needsLegacyCatalogRemap(server.state)) {
    return isCollectionEmpty(input.local)
      ? { type: "server-needs-repair" }
      : { type: "confirm-upload", reason: "repair" };
  }
  if (isCollectionEmpty(input.local)) {
    return isCollectionEmpty(server.state)
      ? { type: "linked", version: server.version }
      : { type: "adopt-server", server: server.state, version: server.version };
  }
  if (isCollectionEmpty(server.state)) return { type: "confirm-upload", reason: "empty" };
  if (collectionsEquivalent(input.local, server.state)) {
    return { type: "linked", version: server.version };
  }
  logCollectedSyncDiff(input.local, server.state);
  return { type: "choose", server: server.state, version: server.version };
}

function logCollectedSyncDiff(local: CollectionState, server: CollectionState) {
  if (!import.meta.env.DEV) return;
  const diffs = collectedEntrySyncDiffs(local, server);
  if (diffs.length === 0) return;
  console.debug("[collection-sync] collected rows differ", diffs);
}

export function createCollectionSyncSession(deps: CollectionSyncDeps) {
  let mode: Mode = { type: "off" };
  let view: SyncView = { prompt: null, busy: false, error: null };
  let csrfToken: string | null = null;
  let lastFingerprint: string | null = null;
  let epoch = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const schedule =
    deps.schedule ??
    ((fn: () => void, ms: number) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(fn, ms);
    });
  const cancelSchedule =
    deps.cancelSchedule ??
    (() => {
      if (timer) clearTimeout(timer);
      timer = null;
    });

  function publish(next: SyncView) {
    view = next;
    deps.onChange(view);
  }

  function block(prompt: SyncPrompt) {
    cancelSchedule();
    mode = { type: "blocked" };
    publish({ prompt, busy: false, error: null });
  }

  function rememberLocal(version: number) {
    lastFingerprint = collectionFingerprint(deps.getLocal());
    mode = { type: "linked", version };
    publish({ prompt: null, busy: false, error: null });
  }

  function applyDecision(decision: SyncDecision) {
    if (decision.type === "remap-blocked") {
      block({ kind: "remap" });
      return;
    }
    if (decision.type === "server-needs-repair") {
      block({ kind: "server-needs-repair" });
      return;
    }
    if (decision.type === "newer-format") {
      block({ kind: "newer-format" });
      return;
    }
    if (decision.type === "unreadable") {
      block({ kind: "unreadable" });
      return;
    }
    if (decision.type === "confirm-upload") {
      mode = { type: "upload" };
      publish({ prompt: { kind: "upload", reason: decision.reason }, busy: false, error: null });
      return;
    }
    if (decision.type === "choose") {
      mode = { type: "choose", server: decision.server, version: decision.version };
      publish({
        prompt: { kind: "choose", server: decision.server, serverVersion: decision.version },
        busy: false,
        error: null,
      });
      return;
    }
    if (decision.type === "adopt-server") {
      try {
        deps.setLocal(hydrateCollectionState(decision.server));
      } catch {
        mode = { type: "blocked" };
        publish({
          prompt: { kind: "unreadable" },
          busy: false,
          error: "Could not store the saved collection in this browser.",
        });
        return;
      }
      rememberLocal(decision.version);
      return;
    }
    rememberLocal(decision.version);
  }

  function decisionFromBody(collection: SiteCollectionBody | null): SyncDecision {
    if (!collection) return decideInitialSync({ local: deps.getLocal(), server: null });
    const state = hydrateCollectionState(collection.payload);
    return decideInitialSync({
      local: deps.getLocal(),
      server: {
        state,
        version: collection.version,
        formatVersion: collection.formatVersion,
        rawNonEmpty: documentIsNonEmpty(collection.payload),
      },
    });
  }

  async function loadAndDecide(generation: number) {
    publish({ ...view, busy: true, error: null });
    const fetched = await deps.fetchCollection();
    if (generation !== epoch) return;
    if (!fetched.ok) {
      if (fetched.error === "unauthenticated") {
        stop();
        return;
      }
      const kind =
        fetched.error === "newer-format"
          ? "newer-format"
          : fetched.error === "invalid"
            ? "unreadable"
            : "unavailable";
      block({ kind });
      return;
    }
    applyDecision(decisionFromBody(fetched.collection));
  }

  async function start(auth: CollectionSyncAuth) {
    if (!auth.signedIn) {
      stop();
      return;
    }
    csrfToken = auth.csrfToken;
    if (mode.type !== "off") return;
    const generation = ++epoch;
    await loadAndDecide(generation);
  }

  function stop() {
    epoch += 1;
    cancelSchedule();
    mode = { type: "off" };
    csrfToken = null;
    lastFingerprint = null;
    publish({ prompt: null, busy: false, error: null });
  }

  function notifyLocalChange() {
    const local = deps.getLocal();
    if (mode.type === "blocked" && !needsLegacyCatalogRemap(local)) {
      mode = { type: "off" };
      void start({ signedIn: true, csrfToken });
      return;
    }
    if (mode.type !== "linked") return;
    if (needsLegacyCatalogRemap(local)) {
      block({ kind: "remap" });
      return;
    }
    if (collectionFingerprint(local) === lastFingerprint) return;
    cancelSchedule();
    schedule(() => {
      void flush();
    }, COLLECTION_SYNC_DEBOUNCE_MS);
  }

  async function flush() {
    if (mode.type !== "linked") return;
    const local = deps.getLocal();
    if (needsLegacyCatalogRemap(local)) {
      block({ kind: "remap" });
      return;
    }
    if (collectionFingerprint(local) === lastFingerprint) return;
    await persist(mode.version);
  }

  async function uploadLocal() {
    if (mode.type !== "upload") return;
    await persist(0);
  }

  async function keepDevice() {
    if (mode.type !== "choose") return;
    await persist(mode.version);
  }

  function keepServer() {
    if (mode.type !== "choose") return;
    if (needsLegacyCatalogRemap(mode.server)) {
      block({ kind: "server-needs-repair" });
      return;
    }
    const version = mode.version;
    try {
      deps.setLocal(hydrateCollectionState(mode.server));
    } catch {
      publish({
        ...view,
        busy: false,
        error: "Could not store the saved collection in this browser.",
      });
      return;
    }
    rememberLocal(version);
  }

  function dismiss() {
    cancelSchedule();
    mode = { type: "paused" };
    publish({ prompt: null, busy: false, error: null });
  }

  async function persist(expectedVersion: number) {
    const local = deps.getLocal();
    if (needsLegacyCatalogRemap(local)) {
      block({ kind: "remap" });
      return;
    }
    if (!csrfToken) {
      publish({
        ...view,
        busy: false,
        error: "Sign-in could not be confirmed, so this collection was not uploaded.",
      });
      return;
    }
    const generation = epoch;
    const fingerprint = collectionFingerprint(local);
    publish({ ...view, busy: true, error: null });
    const result = await deps.saveCollection({
      csrfToken,
      payload: local,
      formatVersion: COLLECTION_BACKUP_FORMAT,
      expectedVersion,
    });
    if (generation !== epoch) return;
    if (result.ok) {
      lastFingerprint = fingerprint;
      mode = { type: "linked", version: result.collection.version };
      publish({ prompt: null, busy: false, error: null });
      if (collectionFingerprint(deps.getLocal()) !== fingerprint) notifyLocalChange();
      return;
    }
    if (result.error === "remap_pending") {
      block({ kind: "remap" });
      return;
    }
    if (result.error === "newer-format") {
      block({ kind: "newer-format" });
      return;
    }
    if (result.error === "unauthenticated") {
      stop();
      return;
    }
    if (result.error === "conflict") {
      if (!result.collection) {
        mode = { type: "upload" };
        publish({
          prompt: { kind: "upload", reason: "empty" },
          busy: false,
          error: "The saved collection changed. Choose again.",
        });
        return;
      }
      const state = hydrateCollectionState(result.collection.payload);
      if (needsLegacyCatalogRemap(deps.getLocal())) {
        block({ kind: "remap" });
        return;
      }
      if (needsLegacyCatalogRemap(state)) {
        mode = { type: "upload" };
        publish({ prompt: { kind: "upload", reason: "repair" }, busy: false, error: null });
        return;
      }
      if (collectionsEquivalent(deps.getLocal(), state)) {
        rememberLocal(result.collection.version);
        return;
      }
      logCollectedSyncDiff(deps.getLocal(), state);
      mode = { type: "choose", server: state, version: result.collection.version };
      publish({
        prompt: { kind: "choose", server: state, serverVersion: result.collection.version },
        busy: false,
        error: null,
      });
      return;
    }
    publish({
      ...view,
      busy: false,
      error: "The collection could not be saved. Nothing was replaced.",
    });
  }

  return { start, stop, notifyLocalChange, flush, uploadLocal, keepDevice, keepServer, dismiss };
}

function documentIsNonEmpty(payload: unknown): boolean {
  if (!payload || typeof payload !== "object") return false;
  const value = payload as Record<string, unknown>;
  return ["accounts", "characters", "entries", "loadouts"].some(
    (key) => Array.isArray(value[key]) && value[key].length > 0,
  );
}

export function emptyCollectionState(): CollectionState {
  return createEmptyCollectionState();
}
