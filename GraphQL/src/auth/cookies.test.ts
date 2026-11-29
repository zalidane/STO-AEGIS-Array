import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CSRF_COOKIE,
  OAUTH_COOKIE,
  SESSION_COOKIE,
  csrfCookie,
  oauthCookie,
  readCookies,
  serializeCookie,
  sessionCookie,
  tokensMatch,
} from "./cookies.js";

const now = new Date("2026-11-29T00:00:00.000Z");
const expires = new Date("2026-12-29T00:00:00.000Z");

describe("session cookies", () => {
  it("sets a host-only httpOnly Lax cookie and adds Secure only for https", () => {
    const local = sessionCookie("token-value", expires, now, { secure: false });
    assert.match(local, new RegExp(`^${SESSION_COOKIE}=`));
    assert.match(local, /Path=\//);
    assert.match(local, /HttpOnly/);
    assert.match(local, /SameSite=Lax/);
    assert.doesNotMatch(local, /Secure/);
    assert.doesNotMatch(local, /Domain/i);

    const prod = sessionCookie("token-value", expires, now, { secure: true });
    assert.match(prod, /Secure/);
    assert.doesNotMatch(prod, /Domain/i);
  });

  it("keeps the CSRF and OAuth cookies httpOnly and host-only", () => {
    const csrf = csrfCookie("csrf-token", now, { secure: true });
    const oauth = oauthCookie('{"v":1}', { secure: true });
    assert.match(csrf, new RegExp(`^${CSRF_COOKIE}=`));
    assert.match(csrf, /HttpOnly/);
    assert.match(csrf, /SameSite=Lax/);
    assert.match(oauth, new RegExp(`^${OAUTH_COOKIE}=`));
    assert.match(oauth, /Path=\/auth/);
    assert.match(oauth, /Max-Age=600/);
    assert.doesNotMatch(`${csrf} ${oauth}`, /Domain/i);
  });

  it("round-trips encoded cookie values", () => {
    const header = serializeCookie("aegis_oauth", '{"v":1,"returnTo":"/ships"}', {
      path: "/auth",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
    const cookies = readCookies(header.split(";")[0]);
    assert.equal(cookies.get("aegis_oauth"), '{"v":1,"returnTo":"/ships"}');
  });

  it("compares CSRF tokens without treating a different length as equal", () => {
    assert.equal(tokensMatch("abc", "abc"), true);
    assert.equal(tokensMatch("abc", "abd"), false);
    assert.equal(tokensMatch("abc", "abcd"), false);
    assert.equal(tokensMatch(undefined, "abc"), false);
  });
});
