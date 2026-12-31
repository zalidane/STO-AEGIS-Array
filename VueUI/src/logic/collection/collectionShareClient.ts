import { CSRF_HEADER } from "@/logic/siteSignIn/client";

export type CollectionShareStatus = {
  publicCode: string;
  createdAt: string;
};

export type FetchCollectionShareResult =
  | { ok: true; share: CollectionShareStatus | null }
  | { ok: false; error: "unauthenticated" | "unavailable" };

export type MutateCollectionShareResult =
  | { ok: true; share: CollectionShareStatus | null }
  | {
      ok: false;
      error: "unauthenticated" | "csrf" | "no_collection" | "unavailable";
    };

export function sharedCollectionPath(publicCode: string): string {
  return `/c/${publicCode}`;
}

export function sharedCollectionUrl(publicCode: string, origin?: string): string {
  const path = sharedCollectionPath(publicCode);
  if (!origin) return path;
  return `${origin.replace(/\/$/, "")}${path}`;
}

export async function fetchCollectionShare(
  fetchImpl: typeof fetch,
): Promise<FetchCollectionShareResult> {
  try {
    const response = await fetchImpl("/auth/collection-share", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (response.status === 401) return { ok: false, error: "unauthenticated" };
    if (!response.ok) return { ok: false, error: "unavailable" };
    return parseShareBody(await response.json().catch(() => null));
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

export async function enableCollectionShare(
  fetchImpl: typeof fetch,
  csrfToken: string,
): Promise<MutateCollectionShareResult> {
  return mutateShare(fetchImpl, "/auth/collection-share", csrfToken);
}

export async function revokeCollectionShare(
  fetchImpl: typeof fetch,
  csrfToken: string,
): Promise<MutateCollectionShareResult> {
  return mutateShare(fetchImpl, "/auth/collection-share/revoke", csrfToken);
}

export async function regenerateCollectionShare(
  fetchImpl: typeof fetch,
  csrfToken: string,
): Promise<MutateCollectionShareResult> {
  return mutateShare(fetchImpl, "/auth/collection-share/regenerate", csrfToken);
}

async function mutateShare(
  fetchImpl: typeof fetch,
  path: string,
  csrfToken: string,
): Promise<MutateCollectionShareResult> {
  try {
    const response = await fetchImpl(path, {
      method: "POST",
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        [CSRF_HEADER]: csrfToken,
      },
      body: "{}",
    });
    if (response.status === 401) return { ok: false, error: "unauthenticated" };
    if (response.status === 403) return { ok: false, error: "csrf" };
    if (response.status === 409) {
      const body = await response.json().catch(() => null);
      if (isRecord(body) && body.error === "no_collection") {
        return { ok: false, error: "no_collection" };
      }
      return { ok: false, error: "unavailable" };
    }
    if (!response.ok) return { ok: false, error: "unavailable" };
    const parsed = parseShareBody(await response.json().catch(() => null));
    if (!parsed.ok) return { ok: false, error: "unavailable" };
    return parsed;
  } catch {
    return { ok: false, error: "unavailable" };
  }
}

function parseShareBody(
  body: unknown,
): { ok: true; share: CollectionShareStatus | null } | { ok: false; error: "unavailable" } {
  if (!isRecord(body) || !("share" in body)) return { ok: false, error: "unavailable" };
  if (body.share === null) return { ok: true, share: null };
  if (!isRecord(body.share)) return { ok: false, error: "unavailable" };
  if (typeof body.share.publicCode !== "string" || body.share.publicCode.length === 0) {
    return { ok: false, error: "unavailable" };
  }
  return {
    ok: true,
    share: {
      publicCode: body.share.publicCode,
      createdAt: typeof body.share.createdAt === "string" ? body.share.createdAt : "",
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
