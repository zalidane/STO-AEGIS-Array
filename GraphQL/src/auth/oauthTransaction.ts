import { safeReturnPath } from "./returnTo.js";

export type OAuthTransaction = {
  v: 1;
  provider: string;
  state: string;
  codeVerifier: string;
  returnTo: string;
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
  return {
    v: 1,
    provider: parsed.provider,
    state: parsed.state,
    codeVerifier: parsed.codeVerifier,
    returnTo: safeReturnPath(parsed.returnTo),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
