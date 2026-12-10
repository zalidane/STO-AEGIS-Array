import { safeReturnPath } from "./returnTo.js";

export type OAuthIntent = "signin" | "link";

export type OAuthTransaction = {
  v: 1;
  provider: string;
  state: string;
  codeVerifier: string;
  returnTo: string;
  intent: OAuthIntent;
  /**
   * SHA-256 hex of the session cookie that started a link.
   * Null for sign-in. A link callback must match the live session.
   */
  sessionId: string | null;
};

export function encodeOAuthTransaction(transaction: OAuthTransaction): string {
  return JSON.stringify(transaction);
}

export function decodeOAuthTransaction(raw: string | undefined): OAuthTransaction | null {
  if (!raw || raw.length > 2048) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed.v !== 1) return null;
  if (typeof parsed.provider !== "string" || !/^[a-z][a-z0-9]{0,31}$/.test(parsed.provider)) {
    return null;
  }
  if (typeof parsed.state !== "string" || parsed.state.length < 16 || parsed.state.length > 128) {
    return null;
  }
  if (
    typeof parsed.codeVerifier !== "string" ||
    parsed.codeVerifier.length < 43 ||
    parsed.codeVerifier.length > 128
  ) {
    return null;
  }
  if (typeof parsed.returnTo !== "string") return null;
  let intent: OAuthIntent;
  if (parsed.intent === undefined || parsed.intent === "signin") intent = "signin";
  else if (parsed.intent === "link") intent = "link";
  else return null;
  let sessionId: string | null = null;
  if (intent === "link") {
    if (typeof parsed.sessionId !== "string" || !/^[a-f0-9]{64}$/.test(parsed.sessionId)) return null;
    sessionId = parsed.sessionId;
  } else if (parsed.sessionId !== undefined && parsed.sessionId !== null) {
    return null;
  }
  return {
    v: 1,
    provider: parsed.provider,
    state: parsed.state,
    codeVerifier: parsed.codeVerifier,
    returnTo: safeReturnPath(parsed.returnTo),
    intent,
    sessionId,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
