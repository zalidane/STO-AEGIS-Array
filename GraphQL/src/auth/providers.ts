import { Discord, Google, decodeIdToken, generateCodeVerifier, generateState } from "antarctic";
import { profileFromDiscordUser, profileFromGoogleClaims } from "./profiles.js";
import type { SiteOAuth2Provider } from "./types.js";

/**
 * Phase 1 factories. Microsoft (`MicrosoftEntraId`) and Epic (`EpicGames`)
 * are the same OAuth code + PKCE shape and can be added beside these.
 * Steam is OpenID 2.0 and must implement `SiteOpenId2Provider` instead.
 */
const DISCORD_SCOPES = ["identify"];
const GOOGLE_SCOPES = ["openid", "profile"];

export function createDiscordProvider(options: {
  clientId: string;
  clientSecret: string;
  fetchImpl?: typeof fetch;
}): SiteOAuth2Provider {
  const fetchImpl = options.fetchImpl ?? fetch;
  return {
    id: "discord",
    label: "Discord",
    protocol: "oauth2",
    async start(redirectUri) {
      const state = generateState();
      const codeVerifier = generateCodeVerifier();
      const client = new Discord(options.clientId, options.clientSecret, redirectUri);
      const url = await client.createAuthorizationURL(state, codeVerifier, DISCORD_SCOPES);
      return { authorizationUrl: url.toString(), state, codeVerifier };
    },
    async complete({ code, codeVerifier, redirectUri }) {
      const client = new Discord(options.clientId, options.clientSecret, redirectUri);
      const tokens = await client.validateAuthorizationCode(code, codeVerifier);
      const response = await fetchImpl("https://discord.com/api/users/@me", {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${tokens.accessToken()}`,
        },
      });
      if (!response.ok) throw new Error("profile_failed");
      const profile = profileFromDiscordUser(await response.json());
      if (!profile) throw new Error("profile_incomplete");
      return profile;
    },
  };
}

export function createGoogleProvider(options: {
  clientId: string;
  clientSecret: string;
}): SiteOAuth2Provider {
  return {
    id: "google",
    label: "Google",
    protocol: "oauth2",
    async start(redirectUri) {
      const state = generateState();
      const codeVerifier = generateCodeVerifier();
      const client = new Google(options.clientId, options.clientSecret, redirectUri);
      const url = await client.createAuthorizationURL(state, codeVerifier, GOOGLE_SCOPES);
      return { authorizationUrl: url.toString(), state, codeVerifier };
    },
    async complete({ code, codeVerifier, redirectUri }) {
      const client = new Google(options.clientId, options.clientSecret, redirectUri);
      const tokens = await client.validateAuthorizationCode(code, codeVerifier);
      const profile = profileFromGoogleClaims(decodeIdToken(tokens.idToken()));
      if (!profile) throw new Error("profile_incomplete");
      return profile;
    },
  };
}
