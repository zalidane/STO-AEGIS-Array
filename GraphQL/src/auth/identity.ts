import type { NewIdentity, SiteAuthRepository, SiteUserView, StoredIdentity } from "./types.js";

export class IdentityConflictError extends Error {
  constructor() {
    super("identity_conflict");
    this.name = "IdentityConflictError";
  }
}

/**
 * Find the provider identity or create a new site user for it.
 * Same provider + provider user id reuses the site user and may refresh the
 * display name. A different provider always creates a different site user.
 * There is no email argument on purpose.
 */
export async function upsertSiteIdentity(
  repository: SiteAuthRepository,
  input: NewIdentity,
): Promise<StoredIdentity> {
  const existing = await repository.findIdentity(input.provider, input.providerUserId);
  if (existing) {
    if (input.displayName && input.displayName !== existing.displayName) {
      await repository.updateIdentityDisplayName(existing.id, input.displayName);
      return { ...existing, displayName: input.displayName };
    }
    return existing;
  }

  try {
    return await repository.createUserWithIdentity(input);
  } catch (err) {
    if (!(err instanceof IdentityConflictError)) throw err;
    const raced = await repository.findIdentity(input.provider, input.providerUserId);
    if (!raced) throw err;
    return raced;
  }
}

export function toSiteUserView(
  identities: { provider: string; displayName: string | null }[],
): SiteUserView {
  const providers = identities.map((identity) => ({
    provider: identity.provider,
    displayName: identity.displayName,
  }));
  const displayName = providers.find((identity) => identity.displayName)?.displayName ?? null;
  return { displayName, providers };
}
