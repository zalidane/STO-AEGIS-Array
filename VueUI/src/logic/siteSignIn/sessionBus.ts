export const SITE_SESSION_EVENT = "aegis-site-session";

export type SiteSessionDetail = {
  signedIn: boolean;
  csrfToken: string | null;
};

let latest: SiteSessionDetail | null = null;

export function emitSiteSession(detail: SiteSessionDetail): void {
  latest = detail;
  window.dispatchEvent(new CustomEvent(SITE_SESSION_EVENT, { detail }));
}

/** The most recent sign-in snapshot, including one emitted before a listener mounted. */
export function currentSiteSession(): SiteSessionDetail | null {
  return latest;
}
