import type { NewIdentity, SiteAuthRepository, SiteUserView, StoredIdentity } from "./types.js";

export class IdentityConflictError extends Error {
  constructor() {
    super("identity_conflict");
    this.name = "IdentityConflictError";
  }
}

export type LinkIdentityResult =
  | { status: "linked"; identity: StoredIdentity }
  | { status: "already_linked"; identity: StoredIdentity }
  | { status: "owned_by_other" }
  | { status: "provider_already_linked" };

export type UnlinkIdentityResult =
  | { status: "unlinked"; siteUser: SiteUserView }
  | { status: "last_identity" }
  | { status: "not_linked" };

/**
 * Find the provider identity or create a new site user for it.
 * Same provider + provider user id reuses the site user and may refresh the
 * display name. A different provider always creates a different site user.
 * Linking onto the current site user is `linkSiteIdentity`, not this function.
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

/**
 * Attach a provider identity to an existing site user.
 * An identity already on this site user is left as it is.
 * An identity on a different site user is refused and nothing is written.
 * A second identity for a provider this site user already has is refused.
 * There is no email argument on purpose, and no collection is read or written.
 */
export async function linkSiteIdentity(
  repository: SiteAuthRepository,
  userId: string,
  input: NewIdentity,
): Promise<LinkIdentityResult> {
  const identity = identityFields(input);
  const existing = await repository.findIdentity(identity.provider, identity.providerUserId);
  if (existing) return existingOnUser(existing, userId);

  if (await userHasProvider(repository, userId, identity.provider)) {
    return { status: "provider_already_linked" };
  }

  try {
    return { status: "linked", identity: await repository.createIdentityForUser(userId, identity) };
  } catch (err) {
    if (!(err instanceof IdentityConflictError)) throw err;
    const raced = await repository.findIdentity(identity.provider, identity.providerUserId);
    if (raced) return existingOnUser(raced, userId);
    if (await userHasProvider(repository, userId, identity.provider)) {
      return { status: "provider_already_linked" };
    }
    throw err;
  }
}

/**
 * Remove one provider from a site user that still has another identity.
 * The last identity is refused here. Delete sign-in is the full removal.
 */
export async function unlinkSiteIdentity(
  repository: SiteAuthRepository,
  userId: string,
  provider: string,
): Promise<UnlinkIdentityResult> {
  const identities = await repository.listIdentities(userId);
  const target = identities.find((identity) => identity.provider === provider);
  if (!target) return { status: "not_linked" };
  const removed = await repository.deleteIdentityPreservingLast({
    userId,
    identityId: target.id,
  });
  if (removed === "last_identity") return { status: "last_identity" };
  if (removed !== "deleted") return { status: "not_linked" };
  return { status: "unlinked", siteUser: toSiteUserView(await repository.listIdentities(userId)) };
}

function existingOnUser(existing: StoredIdentity, userId: string): LinkIdentityResult {
  if (existing.userId === userId) return { status: "already_linked", identity: existing };
  return { status: "owned_by_other" };
}

async function userHasProvider(
  repository: SiteAuthRepository,
  userId: string,
  provider: string,
): Promise<boolean> {
  const identities = await repository.listIdentities(userId);
  return identities.some((identity) => identity.provider === provider);
}

function identityFields(input: NewIdentity): NewIdentity {
  return {
    provider: input.provider,
    providerUserId: input.providerUserId,
    displayName: input.displayName,
  };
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
