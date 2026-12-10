-- One identity per provider on a site user.
-- Discord and Google can both be linked. Two rows for the same provider cannot.
-- Additive: a unique index only. No existing table is rewritten.
-- CreateIndex
CREATE UNIQUE INDEX "SiteIdentity_userId_provider_key" ON "SiteIdentity"("userId", "provider");
