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

export function isSignInFailure(value: unknown): boolean {
  if (value === "failed") return true;
  return Array.isArray(value) && value.includes("failed");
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
  const response = await fetchImpl(`/auth/signin/${input.providerId}`, {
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
    if (!isRecord(item) || typeof item.provider !== "string") return [];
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
