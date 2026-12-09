/** Relative path only. Anything else becomes the site root. */
export function safeReturnPath(input: unknown): string {
  if (typeof input !== "string") return "/";
  if (input.length === 0 || input.length > 512) return "/";
  if (!input.startsWith("/") || input.startsWith("//") || input.startsWith("/\\")) return "/";
  if (input.includes("\\") || input.includes("\0") || input.includes("@")) return "/";
  let decoded = input;
  try {
    decoded = decodeURIComponent(input);
  } catch {
    return "/";
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.includes("://") || decoded.includes("\\")) {
    return "/";
  }
  return input;
}

export function successRedirect(returnTo: string): string {
  const url = new URL(safeReturnPath(returnTo), "http://local");
  url.searchParams.delete("signin");
  const search = url.searchParams.toString();
  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}

export const SIGN_IN_RESULTS = ["failed", "linked", "link-owned", "link-present", "link-failed"] as const;

export type SignInResult = (typeof SIGN_IN_RESULTS)[number];

export function signInResultRedirect(returnTo: string, result: SignInResult): string {
  const url = new URL(safeReturnPath(returnTo), "http://local");
  url.searchParams.set("signin", result);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function failureRedirect(returnTo: string): string {
  return signInResultRedirect(returnTo, "failed");
}

/** Authorization redirects may only leave for https, or http on localhost. */
export function safeAuthorizationUrl(value: string): string | null {
  if (value.length === 0 || value.length > 2048) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  if (url.protocol === "https:") return url.toString();
  if (url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1")) {
    return url.toString();
  }
  return null;
}
