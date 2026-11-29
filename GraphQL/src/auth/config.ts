import type { SiteAuthProvider } from "./types.js";
import { createDiscordProvider, createGoogleProvider } from "./providers.js";

export type SiteAuthConfig = {
  baseUrl: string | null;
  secureCookies: boolean;
  providers: readonly SiteAuthProvider[];
};

export function callbackUrl(baseUrl: string, providerId: string): string {
  return `${baseUrl}/auth/callback/${providerId}`;
}

export function resolveAuthBaseUrl(env: NodeJS.ProcessEnv): string | null {
  const raw = env.AUTH_BASE_URL?.trim();
  if (!raw) return isHosted(env) ? null : "http://localhost:5173";
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.search || url.hash) return null;
  if (url.pathname !== "/" && url.pathname !== "") return null;
  if (url.protocol === "http:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    return null;
  }
  return url.origin;
}

export function loadSiteAuthConfig(env: NodeJS.ProcessEnv): SiteAuthConfig {
  const baseUrl = resolveAuthBaseUrl(env);
  const providers: SiteAuthProvider[] = [];
  if (baseUrl) {
    const discordId = credential(env, "DISCORD_CLIENT_ID");
    const discordSecret = credential(env, "DISCORD_CLIENT_SECRET");
    if (discordId && discordSecret) {
      providers.push(createDiscordProvider({ clientId: discordId, clientSecret: discordSecret }));
    }
    const googleId = credential(env, "GOOGLE_CLIENT_ID");
    const googleSecret = credential(env, "GOOGLE_CLIENT_SECRET");
    if (googleId && googleSecret) {
      providers.push(createGoogleProvider({ clientId: googleId, clientSecret: googleSecret }));
    }
  }
  return {
    baseUrl,
    secureCookies: baseUrl?.startsWith("https://") ?? false,
    providers,
  };
}

function credential(env: NodeJS.ProcessEnv, name: string): string | null {
  const value = env[name];
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isHosted(env: NodeJS.ProcessEnv): boolean {
  return Boolean(env.NODE_ENV === "production" || env.RAILWAY_ENVIRONMENT || env.RAILWAY_PROJECT_ID);
}
