-- Site sign-in phase 1. Additive only: new tables, no changes to existing tables.
-- CreateTable
CREATE TABLE "SiteUser" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteIdentity" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerUserId" TEXT NOT NULL,
    "displayName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteIdentity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SiteIdentity_provider_providerUserId_key" ON "SiteIdentity"("provider", "providerUserId");

-- CreateIndex
CREATE INDEX "SiteIdentity_userId_idx" ON "SiteIdentity"("userId");

-- CreateIndex
CREATE INDEX "SiteSession_userId_idx" ON "SiteSession"("userId");

-- CreateIndex
CREATE INDEX "SiteSession_expiresAt_idx" ON "SiteSession"("expiresAt");

-- AddForeignKey
ALTER TABLE "SiteIdentity" ADD CONSTRAINT "SiteIdentity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "SiteUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteSession" ADD CONSTRAINT "SiteSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "SiteUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
