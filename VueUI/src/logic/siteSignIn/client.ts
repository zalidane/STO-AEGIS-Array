export type SiteProviderChoice = {
  id: string;
  label: string;
};

export type SiteUserView = {
  displayName: string | null;
  providers: { provider: string; displayName: string | null }[];
};

export type SiteSignInState = {
  available: boolean;
  providers: SiteProviderChoice[];
  siteUser: SiteUserView | null;
  csrfToken: string | null;
};

export const CSRF_HEADER = "X-CSRF-Token";

const emptyState = (): SiteSignInState => ({
  available: false,
  providers: [],
  siteUser: null,
  csrfToken: null,
});

export function shouldShowSiteSignIn(state: {
  providers: readonly SiteProviderChoice[];
  siteUser: SiteUserView | null;
}): boolean {
  return state.providers.length > 0 || state.siteUser !== null;
}

export type SignInNotice = "failed" | "linked" | "link-owned" | "link-present" | "link-failed";

const SIGN_IN_NOTICES = new Set<SignInNotice>([
  "failed",
  "linked",
  "link-owned",
  "link-present",
  "link-failed",
]);

export type SignInMethod = {
  id: string;
  label: string;
  linked: boolean;
  displayName: string | null;
  canUnlink: boolean;
};

const PROVIDER_ID = /^[a-z][a-z0-9]{0,31}$/;

export function isSignInFailure(value: unknown): boolean {
  if (value === "failed") return true;
  return Array.isArray(value) && value.includes("failed");
}

export function signInNotice(value: unknown): SignInNotice | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (typeof raw !== "string" || !SIGN_IN_NOTICES.has(raw as SignInNotice)) return null;
  return raw as SignInNotice;
}

export function signInNoticeMessage(notice: SignInNotice): string {
  switch (notice) {
    case "failed":
      return "Sign-in didn't complete.";
    case "linked":
      return "That sign-in is linked to this site user.";
    case "link-owned":
      return "That sign-in is already linked to a different site user. It was not attached, and neither collection was changed.";
    case "link-present":
      return "This site user already has that sign-in method. The other identity was not attached, and neither collection was changed.";
    case "link-failed":
      return "Linking didn't complete. This site user was not changed.";
  }
}

/**
 * Configured providers plus any already linked provider the server still returns.
 * A later provider shows up from the configured list without a layout change.
 * Unlink is offered only when another identity would remain.
 */
export function signInMethods(input: {
  providers: readonly SiteProviderChoice[];
  siteUser: SiteUserView;
}): SignInMethod[] {
  const linked = new Map(input.siteUser.providers.map((provider) => [provider.provider, provider]));
  const canUnlink = input.siteUser.providers.length > 1;
  const seen = new Set<string>();
  const rows: SignInMethod[] = [];
  for (const provider of input.providers) {
    if (!PROVIDER_ID.test(provider.id)) continue;
    seen.add(provider.id);
    const match = linked.get(provider.id);
    rows.push({
      id: provider.id,
      label: provider.label,
      linked: Boolean(match),
      displayName: match?.displayName ?? null,
      canUnlink: Boolean(match) && canUnlink,
    });
  }
  for (const identity of input.siteUser.providers) {
    if (seen.has(identity.provider) || !PROVIDER_ID.test(identity.provider)) continue;
    rows.push({
      id: identity.provider,
      label: providerLabel(identity.provider),
      linked: true,
      displayName: identity.displayName,
      canUnlink,
    });
  }
  return rows;
}

function providerLabel(id: string): string {
  return id.slice(0, 1).toUpperCase() + id.slice(1);
}

export function returnPathForSignIn(fullPath: string): string {
  if (!fullPath.startsWith("/") || fullPath.startsWith("//")) return "/";
  try {
    const url = new URL(fullPath, "http://local");
    url.searchParams.delete("signin");
    const search = url.searchParams.toString();
    return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
  } catch {
    return "/";
  }
}

/** Only http(s) authorization URLs may be followed. */
export function authorizationNavigationTarget(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export async function loadSiteSignInState(
  fetchImpl: typeof fetch = fetch,
): Promise<SiteSignInState> {
  try {
    const providersResponse = await fetchImpl("/auth/providers", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    });
    if (!providersResponse.ok) return emptyState();
    const providersBody = parseProviders(await providersResponse.json().catch(() => null));
    const meResponse = await fetchImpl("/auth/me", {
      credentials: "same-origin",
      headers: { Accept: "application/json" },
    }).catch(() => null);
    const meBody =
      meResponse && meResponse.ok
        ? parseMe(await meResponse.json().catch(() => null))
        : { siteUser: null, csrfToken: null };
    return {
      available: true,
      providers: providersBody.providers,
      siteUser: meBody.siteUser,
      csrfToken: meBody.csrfToken ?? providersBody.csrfToken,
    };
  } catch {
    return emptyState();
  }
}

export async function requestSignIn(
  fetchImpl: typeof fetch,
  input: { providerId: string; csrfToken: string; returnTo: string },
): Promise<string | null> {
  return requestAuthorization(fetchImpl, "signin", input);
}

export async function requestLinkSignIn(
  fetchImpl: typeof fetch,
  input: { providerId: string; csrfToken: string; returnTo: string },
): Promise<string | null> {
  return requestAuthorization(fetchImpl, "link", input);
}

async function requestAuthorization(
  fetchImpl: typeof fetch,
  action: "signin" | "link",
  input: { providerId: string; csrfToken: string; returnTo: string },
): Promise<string | null> {
  if (!PROVIDER_ID.test(input.providerId)) return null;
  const response = await fetchImpl(`/auth/${action}/${input.providerId}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      [CSRF_HEADER]: input.csrfToken,
    },
    body: JSON.stringify({ returnTo: input.returnTo }),
  });
  if (!response.ok) return null;
  const body = (await response.json().catch(() => null)) as { authorizationUrl?: unknown } | null;
  if (!body || typeof body.authorizationUrl !== "string") return null;
  return authorizationNavigationTarget(body.authorizationUrl);
}

export async function requestUnlinkSignIn(
  fetchImpl: typeof fetch,
  input: { providerId: string; csrfToken: string },
): Promise<
  | { status: "unlinked"; siteUser: SiteUserView }
  | { status: "last_identity" }
  | { status: "failed" }
> {
  if (!PROVIDER_ID.test(input.providerId)) return { status: "failed" };
  const response = await fetchImpl(`/auth/unlink/${input.providerId}`, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      [CSRF_HEADER]: input.csrfToken,
    },
  });
  if (response.status === 409) return { status: "last_identity" };
  if (!response.ok) return { status: "failed" };
  const body = (await response.json().catch(() => null)) as { siteUser?: unknown } | null;
  const siteUser = body ? parseSiteUser(body.siteUser) : null;
  if (!siteUser) return { status: "failed" };
  return { status: "unlinked", siteUser };
}

export async function requestDeleteSiteUser(
  fetchImpl: typeof fetch,
  csrfToken: string,
): Promise<boolean> {
  const response = await fetchImpl("/auth/delete", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      [CSRF_HEADER]: csrfToken,
    },
    body: JSON.stringify({ confirm: "delete-site-user" }),
  });
  return response.ok;
}

export async function requestSignOut(
  fetchImpl: typeof fetch,
  csrfToken: string,
): Promise<boolean> {
  const response = await fetchImpl("/auth/signout", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      [CSRF_HEADER]: csrfToken,
    },
  });
  return response.ok;
}

function parseProviders(body: unknown): {
  providers: SiteProviderChoice[];
  csrfToken: string | null;
} {
  if (!isRecord(body) || !Array.isArray(body.providers)) {
    return { providers: [], csrfToken: null };
  }
  const providers = body.providers.filter(isProviderChoice);
  return { providers, csrfToken: csrfToken(body.csrfToken) };
}

function parseMe(body: unknown): { siteUser: SiteUserView | null; csrfToken: string | null } {
  if (!isRecord(body)) return { siteUser: null, csrfToken: null };
  return { siteUser: parseSiteUser(body.siteUser), csrfToken: csrfToken(body.csrfToken) };
}

function parseSiteUser(value: unknown): SiteUserView | null {
  if (!isRecord(value) || !Array.isArray(value.providers)) return null;
  const providers = value.providers.flatMap((item) => {
    if (!isRecord(item) || typeof item.provider !== "string" || !PROVIDER_ID.test(item.provider)) {
      return [];
    }
    return [
      {
        provider: item.provider,
        displayName: typeof item.displayName === "string" ? item.displayName : null,
      },
    ];
  });
  return {
    displayName: typeof value.displayName === "string" ? value.displayName : null,
    providers,
  };
}

function isProviderChoice(value: unknown): value is SiteProviderChoice {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    /^[a-z][a-z0-9]{0,31}$/.test(value.id) &&
    typeof value.label === "string" &&
    value.label.length > 0 &&
    value.label.length <= 40
  );
}

function csrfToken(value: unknown): string | null {
  if (typeof value !== "string" || value.length < 20 || value.length > 200) return null;
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
