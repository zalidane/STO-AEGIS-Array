import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { decodeOAuthTransaction, encodeOAuthTransaction, type OAuthTransaction } from "./oauthTransaction.js";

const sessionId = "ab".repeat(32);

function transaction(overrides: Partial<OAuthTransaction> = {}): OAuthTransaction {
  return {
    v: 1,
    provider: "google",
    state: "google-state-0123456789abcdef",
    codeVerifier: "google-verifier-".padEnd(43, "x"),
    returnTo: "/ships",
    intent: "signin",
    sessionId: null,
    ...overrides,
  };
}

describe("oauth transaction cookie", () => {
  it("keeps an in-flight sign-in cookie that has no intent", () => {
    const decoded = decodeOAuthTransaction(
      JSON.stringify({
        v: 1,
        provider: "discord",
        state: "discord-state-0123456789",
        codeVerifier: "d".repeat(43),
        returnTo: "/ships",
      }),
    );
    assert.equal(decoded?.intent, "signin");
    assert.equal(decoded?.sessionId, null);
    assert.equal(decoded?.returnTo, "/ships");
  });

  it("round-trips a link bound to the session that started it", () => {
    const encoded = encodeOAuthTransaction(transaction({ intent: "link", sessionId }));
    const decoded = decodeOAuthTransaction(encoded);
    assert.equal(decoded?.intent, "link");
    assert.equal(decoded?.sessionId, sessionId);
  });

  it("rejects a link that is not bound to a session hash", () => {
    assert.equal(
      decodeOAuthTransaction(JSON.stringify({ ...transaction(), intent: "link", sessionId: null })),
      null,
    );
    assert.equal(
      decodeOAuthTransaction(JSON.stringify({ ...transaction(), intent: "link", sessionId: "short" })),
      null,
    );
    assert.equal(
      decodeOAuthTransaction(JSON.stringify({ ...transaction(), intent: "signin", sessionId })),
      null,
    );
  });
});
