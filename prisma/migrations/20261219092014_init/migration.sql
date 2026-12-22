-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('DRAFT', 'PENDING', 'REVISION', 'VERIFIED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('UNPUBLISHED', 'PUBLISHED', 'HIDDEN');

-- CreateEnum
CREATE TYPE "BusinessStatus" AS ENUM ('ACTIVE', 'TEMPORARILY_CLOSED', 'INACTIVE');

-- CreateEnum
CREATE TYPE "LegalStatus" AS ENUM ('UNKNOWN', 'NONE', 'IN_PROGRESS', 'OWNED');

-- CreateEnum
CREATE TYPE "ImageType" AS ENUM ('MAIN', 'STOREFRONT', 'PRODUCT', 'PACKAGING', 'PRODUCTION', 'OTHER');

-- CreateEnum
CREATE TYPE "ProductKind" AS ENUM ('PRODUCT', 'SERVICE');

-- CreateEnum
CREATE TYPE "Availability" AS ENUM ('AVAILABLE', 'OUT_OF_STOCK');

-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('INSTAGRAM', 'FACEBOOK', 'TIKTOK', 'WEBSITE', 'SHOPEE', 'TOKOPEDIA', 'TIKTOK_SHOP', 'OTHER');

-- CreateEnum
CREATE TYPE "ConsentType" AS ENUM ('PROFILE', 'BUSINESS_PHOTO', 'PRODUCT_PHOTO', 'WHATSAPP', 'SOCIAL_LINKS', 'LOCATION', 'OWNER_NAME', 'ADMIN_DATA');

-- CreateEnum
CREATE TYPE "AssistanceType" AS ENUM ('NIB', 'LEGALITY', 'DIGITAL_PROMOTION', 'PACKAGING', 'TRAINING', 'ONLINE_MARKETING');

-- CreateEnum
CREATE TYPE "AssistanceStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'DONE');

-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "permissions" TEXT[],

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sessionVersion" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "color" TEXT NOT NULL DEFAULT '#176B45',
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Umkm" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "businessName" TEXT NOT NULL,
    "brand" TEXT,
    "ownerName" TEXT,
    "privatePhone" TEXT,
    "categoryId" TEXT,
    "subcategory" TEXT,
    "description" TEXT,
    "establishedYear" INTEGER,
    "businessStatus" "BusinessStatus" NOT NULL DEFAULT 'ACTIVE',
    "address" TEXT,
    "rt" TEXT,
    "rw" TEXT,
    "kelurahan" TEXT NOT NULL DEFAULT 'Medokan Semampir',
    "kecamatan" TEXT NOT NULL DEFAULT 'Sukolilo',
    "city" TEXT NOT NULL DEFAULT 'Surabaya',
    "landmark" TEXT,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "isHomeBased" BOOLEAN NOT NULL DEFAULT false,
    "nibStatus" "LegalStatus" NOT NULL DEFAULT 'UNKNOWN',
    "nibNumber" TEXT,
    "halalStatus" "LegalStatus" NOT NULL DEFAULT 'UNKNOWN',
    "permitStatus" "LegalStatus" NOT NULL DEFAULT 'UNKNOWN',
    "otherCertification" TEXT,
    "whatsapp" TEXT,
    "altPhone" TEXT,
    "acceptsOnline" BOOLEAN NOT NULL DEFAULT false,
    "acceptsWalkIn" BOOLEAN NOT NULL DEFAULT false,
    "hasDelivery" BOOLEAN NOT NULL DEFAULT false,
    "hasPickup" BOOLEAN NOT NULL DEFAULT false,
    "deliveryArea" TEXT,
    "openDays" TEXT[],
    "openTime" TEXT,
    "closeTime" TEXT,
    "paymentMethods" TEXT[],
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'DRAFT',
    "publicationStatus" "PublicationStatus" NOT NULL DEFAULT 'UNPUBLISHED',
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "enumeratorId" TEXT NOT NULL,
    "updatedById" TEXT NOT NULL,
    "verifiedById" TEXT,
    "publishedById" TEXT,
    "submittedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),
    "revision" INTEGER NOT NULL DEFAULT 1,
    "lastClientKey" TEXT,

    CONSTRAINT "Umkm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" "ProductKind" NOT NULL DEFAULT 'PRODUCT',
    "category" TEXT,
    "description" TEXT,
    "price" INTEGER,
    "priceUnit" TEXT,
    "showPrice" BOOLEAN NOT NULL DEFAULT false,
    "variants" TEXT[],
    "availability" "Availability" NOT NULL DEFAULT 'AVAILABLE',
    "acceptsCustomOrder" BOOLEAN NOT NULL DEFAULT false,
    "acceptsPreorder" BOOLEAN NOT NULL DEFAULT false,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProductImage" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ProductImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessImage" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "imageType" "ImageType" NOT NULL,
    "altText" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "BusinessImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessSocialLink" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "BusinessSocialLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessConsent" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "consentType" "ConsentType" NOT NULL,
    "isGranted" BOOLEAN NOT NULL,
    "consentVersion" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessConsent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessSurvey" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "surveyDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "challenges" TEXT,
    "hopes" TEXT,
    "notes" TEXT,
    "completenessPercentage" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssistanceRequest" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "assistanceType" "AssistanceType" NOT NULL,
    "status" "AssistanceStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssistanceRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VerificationLog" (
    "id" TEXT NOT NULL,
    "umkmId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "previousStatus" "VerificationStatus" NOT NULL,
    "newStatus" "VerificationStatus" NOT NULL,
    "previousPublication" "PublicationStatus" NOT NULL,
    "newPublication" "PublicationStatus" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VerificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Role_name_key" ON "Role"("name");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_roleId_idx" ON "User"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "Category_name_key" ON "Category"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Umkm_slug_key" ON "Umkm"("slug");

-- CreateIndex
CREATE INDEX "Umkm_publicationStatus_verificationStatus_deletedAt_idx" ON "Umkm"("publicationStatus", "verificationStatus", "deletedAt");

-- CreateIndex
CREATE INDEX "Umkm_categoryId_idx" ON "Umkm"("categoryId");

-- CreateIndex
CREATE INDEX "Umkm_enumeratorId_verificationStatus_idx" ON "Umkm"("enumeratorId", "verificationStatus");

-- CreateIndex
CREATE INDEX "Umkm_rw_rt_idx" ON "Umkm"("rw", "rt");

-- CreateIndex
CREATE INDEX "Umkm_createdAt_idx" ON "Umkm"("createdAt");

-- CreateIndex
CREATE INDEX "Product_umkmId_deletedAt_idx" ON "Product"("umkmId", "deletedAt");

-- CreateIndex
CREATE INDEX "Product_isPublished_deletedAt_idx" ON "Product"("isPublished", "deletedAt");

-- CreateIndex
CREATE INDEX "ProductImage_productId_idx" ON "ProductImage"("productId");

-- CreateIndex
CREATE INDEX "ProductImage_storageKey_idx" ON "ProductImage"("storageKey");

-- CreateIndex
CREATE INDEX "BusinessImage_umkmId_idx" ON "BusinessImage"("umkmId");

-- CreateIndex
CREATE INDEX "BusinessImage_storageKey_idx" ON "BusinessImage"("storageKey");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessSocialLink_umkmId_platform_key" ON "BusinessSocialLink"("umkmId", "platform");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessConsent_umkmId_consentType_key" ON "BusinessConsent"("umkmId", "consentType");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessSurvey_umkmId_key" ON "BusinessSurvey"("umkmId");

-- CreateIndex
CREATE UNIQUE INDEX "AssistanceRequest_umkmId_assistanceType_key" ON "AssistanceRequest"("umkmId", "assistanceType");

-- CreateIndex
CREATE INDEX "VerificationLog_umkmId_createdAt_idx" ON "VerificationLog"("umkmId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_action_entityId_createdAt_idx" ON "AuditLog"("action", "entityId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_createdAt_idx" ON "AuditLog"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Umkm" ADD CONSTRAINT "Umkm_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Umkm" ADD CONSTRAINT "Umkm_enumeratorId_fkey" FOREIGN KEY ("enumeratorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Umkm" ADD CONSTRAINT "Umkm_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Umkm" ADD CONSTRAINT "Umkm_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Umkm" ADD CONSTRAINT "Umkm_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductImage" ADD CONSTRAINT "ProductImage_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessImage" ADD CONSTRAINT "BusinessImage_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessSocialLink" ADD CONSTRAINT "BusinessSocialLink_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessConsent" ADD CONSTRAINT "BusinessConsent_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessConsent" ADD CONSTRAINT "BusinessConsent_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessSurvey" ADD CONSTRAINT "BusinessSurvey_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssistanceRequest" ADD CONSTRAINT "AssistanceRequest_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationLog" ADD CONSTRAINT "VerificationLog_umkmId_fkey" FOREIGN KEY ("umkmId") REFERENCES "Umkm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VerificationLog" ADD CONSTRAINT "VerificationLog_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
