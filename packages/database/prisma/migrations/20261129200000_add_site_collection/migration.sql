-- Site collection phase 2. Additive only: one new table, no changes to existing tables.
-- CreateTable
CREATE TABLE "SiteCollection" (
    "userId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "formatVersion" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteCollection_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "SiteCollection" ADD CONSTRAINT "SiteCollection_userId_fkey" FOREIGN KEY ("userId") REFERENCES "SiteUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
