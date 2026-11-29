import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { callbackUrl, loadSiteAuthConfig, resolveAuthBaseUrl } from "./config.js";
import { createDiscordProvider, createGoogleProvider } from "./providers.js";

describe("site auth config", () => {
  it("hides every provider when the env vars are missing", () => {
    const config = loadSiteAuthConfig({});
    assert.equal(config.baseUrl, "http://localhost:5173");
    assert.deepEqual(config.providers, []);
    assert.equal(config.secureCookies, false);
  });

  it("hides sign-in on a hosted deploy until AUTH_BASE_URL is set", () => {
    const hosted = loadSiteAuthConfig({
      NODE_ENV: "production",
      RAILWAY_ENVIRONMENT: "production",
      DISCORD_CLIENT_ID: "discord-id",
      DISCORD_CLIENT_SECRET: "discord-secret",
      GOOGLE_CLIENT_ID: "google-id",
      GOOGLE_CLIENT_SECRET: "google-secret",
    });
    assert.equal(hosted.baseUrl, null);
    assert.deepEqual(hosted.providers, []);
  });

  it("registers only the providers that have both a client id and a secret", () => {
    const config = loadSiteAuthConfig({
      AUTH_BASE_URL: "https://aegisarray.com/ignored",
      DISCORD_CLIENT_ID: "discord-id",
      DISCORD_CLIENT_SECRET: "discord-secret",
      GOOGLE_CLIENT_ID: " ",
      GOOGLE_CLIENT_SECRET: "google-secret",
    });
    assert.equal(config.baseUrl, null);
    assert.equal(
      resolveAuthBaseUrl({ AUTH_BASE_URL: "https://aegisarray.com" }),
      "https://aegisarray.com",
    );
    assert.equal(resolveAuthBaseUrl({ AUTH_BASE_URL: "http://aegisarray.com" }), null);

    const ready = loadSiteAuthConfig({
      AUTH_BASE_URL: "https://aegisarray.com",
      DISCORD_CLIENT_ID: "discord-id",
      DISCORD_CLIENT_SECRET: "discord-secret",
      GOOGLE_CLIENT_ID: " ",
      GOOGLE_CLIENT_SECRET: "google-secret",
    });
    assert.equal(ready.baseUrl, "https://aegisarray.com");
    assert.equal(ready.secureCookies, true);
    assert.deepEqual(
      ready.providers.map((provider) => provider.id),
      ["discord"],
    );
    assert.equal(
      callbackUrl(ready.baseUrl ?? "", "discord"),
      "https://aegisarray.com/auth/callback/discord",
    );
    assert.equal(
      callbackUrl("http://localhost:5173", "google"),
      "http://localhost:5173/auth/callback/google",
    );
  });
});

describe("OAuth authorization URLs", () => {
  it("sends Discord through PKCE with the identify scope only", async () => {
    const provider = createDiscordProvider({
      clientId: "discord-id",
      clientSecret: "discord-secret",
    });
    const redirectUri = "https://aegisarray.com/auth/callback/discord";
    const started = await provider.start(redirectUri);
    const url = new URL(started.authorizationUrl);
    const challenge = createHash("sha256").update(started.codeVerifier).digest("base64url");

    assert.equal(url.origin + url.pathname, "https://discord.com/oauth2/authorize");
    assert.equal(url.searchParams.get("response_type"), "code");
    assert.equal(url.searchParams.get("redirect_uri"), redirectUri);
    assert.equal(url.searchParams.get("state"), started.state);
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("code_challenge"), challenge);
    assert.equal(url.searchParams.get("scope"), "identify");
    assert.doesNotMatch(url.search, /email/i);
  });

  it("sends Google through PKCE with openid and profile, not email", async () => {
    const provider = createGoogleProvider({
      clientId: "google-id",
      clientSecret: "google-secret",
    });
    const redirectUri = "http://localhost:5173/auth/callback/google";
    const started = await provider.start(redirectUri);
    const url = new URL(started.authorizationUrl);
    const challenge = createHash("sha256").update(started.codeVerifier).digest("base64url");

    assert.equal(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
    assert.equal(url.searchParams.get("redirect_uri"), redirectUri);
    assert.equal(url.searchParams.get("code_challenge_method"), "S256");
    assert.equal(url.searchParams.get("code_challenge"), challenge);
    assert.equal(url.searchParams.get("scope"), "openid profile");
    assert.doesNotMatch(url.search, /email/i);
  });
});
