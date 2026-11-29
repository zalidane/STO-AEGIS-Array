import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SESSION_TTL_MS,
  generateSessionToken,
  hashSessionToken,
  isSessionToken,
  refreshedSessionExpiry,
  sessionExpiry,
} from "./session.js";

describe("site sessions", () => {
  it("stores a hash of the cookie token", () => {
    const token = generateSessionToken(() => Buffer.alloc(32, 7));
    assert.equal(isSessionToken(token), true);
    const hash = hashSessionToken(token);
    assert.notEqual(hash, token);
    assert.match(hash, /^[a-f0-9]{64}$/);
    assert.equal(hashSessionToken(token), hash);
  });

  it("expires after 30 days and slides forward once a day has passed", () => {
    const now = new Date("2026-11-29T00:00:00.000Z");
    const created = sessionExpiry(now);
    assert.equal(created.getTime() - now.getTime(), SESSION_TTL_MS);

    const stillFresh = new Date(now.getTime() + 12 * 60 * 60 * 1000);
    assert.equal(refreshedSessionExpiry(created, stillFresh)?.getTime(), created.getTime());

    const nextDay = new Date(now.getTime() + 24 * 60 * 60 * 1000 + 1000);
    const slid = refreshedSessionExpiry(created, nextDay);
    assert.equal(slid?.getTime(), nextDay.getTime() + SESSION_TTL_MS);

    const expired = new Date(created.getTime() + 1000);
    assert.equal(refreshedSessionExpiry(created, expired), null);
  });
});
