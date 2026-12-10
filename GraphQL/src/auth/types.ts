/**
 * Site sign-in providers.
 *
 * `oauth2` is the authorization-code flow with PKCE (Discord, Google, and
 * later Microsoft and Epic). `openid2` is reserved for Steam, which is not
 * OAuth: a later phase verifies an OpenID 2.0 assertion against
 * steamcommunity.com/openid. Phase 1 rejects that protocol.
 */
export type SiteAuthProtocol = "oauth2" | "openid2";

export type ProviderProfile = {
  providerUserId: string;
  displayName: string | null;
};

export type OAuthStart = {
  authorizationUrl: string;
  state: string;
  codeVerifier: string;
};

export type OAuthComplete = {
  code: string;
  codeVerifier: string;
  redirectUri: string;
};

export interface SiteOAuth2Provider {
  id: string;
  label: string;
  protocol: "oauth2";
  start(redirectUri: string): Promise<OAuthStart>;
  complete(input: OAuthComplete): Promise<ProviderProfile>;
}

export interface SiteOpenId2Provider {
  id: string;
  label: string;
  protocol: "openid2";
}

export type SiteAuthProvider = SiteOAuth2Provider | SiteOpenId2Provider;

export type StoredIdentity = {
  id: string;
  userId: string;
  provider: string;
  providerUserId: string;
  displayName: string | null;
};

export type LinkedProvider = {
  provider: string;
  displayName: string | null;
};

/** Public site-user payload. Provider user ids and email are never included. */
export type SiteUserView = {
  displayName: string | null;
  providers: LinkedProvider[];
};

export type SessionRecord = {
  id: string;
  userId: string;
  expiresAt: Date;
  siteUser: SiteUserView;
};

export type NewIdentity = {
  provider: string;
  providerUserId: string;
  displayName: string | null;
};

export type IdentityRemoval = "deleted" | "last_identity" | "missing";

export interface SiteAuthRepository {
  findIdentity(provider: string, providerUserId: string): Promise<StoredIdentity | null>;
  listIdentities(userId: string): Promise<StoredIdentity[]>;
  createUserWithIdentity(input: NewIdentity): Promise<StoredIdentity>;
  /** Attaches an identity to an existing site user. Does not create a site user. */
  createIdentityForUser(userId: string, input: NewIdentity): Promise<StoredIdentity>;
  updateIdentityDisplayName(id: string, displayName: string): Promise<void>;
  /**
   * Deletes one identity only when that site user still has another.
   * Does not delete the site user, sessions, or the collection.
   */
  deleteIdentityPreservingLast(input: {
    userId: string;
    identityId: string;
  }): Promise<IdentityRemoval>;
  createSession(input: { id: string; userId: string; expiresAt: Date }): Promise<void>;
  findSession(id: string): Promise<SessionRecord | null>;
  updateSessionExpiry(id: string, expiresAt: Date): Promise<void>;
  deleteSession(id: string): Promise<void>;
  /** Deletes the site user. Identities, sessions, and the collection cascade. */
  deleteUser(userId: string): Promise<void>;
}
