-- CreateEnum
CREATE TYPE "AdminSubRole" AS ENUM ('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISING_NURSE');

-- AlterTable
ALTER TABLE "CareLog" ADD COLUMN     "checklistSnapshot" JSONB,
ADD COLUMN     "oneThingSaid" TEXT,
ADD COLUMN     "voiceSummaryUrl" TEXT;

-- AlterTable
ALTER TABLE "CareRequest" ADD COLUMN     "backupIntroCompleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "backupIntroVisitAt" TIMESTAMP(3),
ADD COLUMN     "backupPartnerId" TEXT,
ADD COLUMN     "planCode" TEXT;

-- AlterTable
ALTER TABLE "ElderProfile" ADD COLUMN     "retentionDaysOverride" INTEGER;

-- AlterTable
ALTER TABLE "PartnerProfile" ADD COLUMN     "codeOfConductAcceptedAt" TIMESTAMP(3),
ADD COLUMN     "codeOfConductSignedName" TEXT,
ADD COLUMN     "collegeName" TEXT,
ADD COLUMN     "courseYear" TEXT,
ADD COLUMN     "daylightOnly" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "examDates" JSONB,
ADD COLUMN     "nurseSignOffAt" TIMESTAMP(3),
ADD COLUMN     "nurseSignOffById" TEXT,
ADD COLUMN     "supervisedVisitsCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "trainingCompletedAt" TIMESTAMP(3),
ADD COLUMN     "trainingNotes" TEXT;

-- AlterTable
ALTER TABLE "Shift" ADD COLUMN     "isBackupIntro" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isSupervisedVisit" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "lateCheckoutAlerted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "safetyAbortReason" TEXT,
ADD COLUMN     "safetyAborted" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "adminSubRole" "AdminSubRole";

-- CreateTable
CREATE TABLE "Plan" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "monthlyPriceInr" INTEGER NOT NULL,
    "perVisitPriceInr" INTEGER,
    "visitsPerWeek" INTEGER,
    "directCostInr" INTEGER,
    "hoursLabel" TEXT NOT NULL,
    "includes" TEXT[],
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanAddon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'CLINICAL_ADDON',
    "minPriceInr" INTEGER NOT NULL,
    "maxPriceInr" INTEGER NOT NULL,
    "defaultPriceInr" INTEGER NOT NULL,
    "unitLabel" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlanAddon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiscountCode" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "partnerOrg" TEXT,
    "discountType" TEXT NOT NULL DEFAULT 'PERCENT',
    "discountValue" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DiscountCode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferralReward" (
    "id" TEXT NOT NULL,
    "referrerUserId" TEXT NOT NULL,
    "referredEmail" TEXT NOT NULL,
    "referredUserId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "freeVisitsEarned" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "redeemedAt" TIMESTAMP(3),

    CONSTRAINT "ReferralReward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT,
    "requesterUserId" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY',
    "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    "baseAmountInr" INTEGER NOT NULL,
    "addonAmountInr" INTEGER NOT NULL DEFAULT 0,
    "discountCode" TEXT,
    "discountAmountInr" INTEGER NOT NULL DEFAULT 0,
    "annualFreeMonthApplied" BOOLEAN NOT NULL DEFAULT false,
    "gstEnabled" BOOLEAN NOT NULL DEFAULT false,
    "gstRatePct" DOUBLE PRECISION NOT NULL DEFAULT 18,
    "gstAmountInr" INTEGER NOT NULL DEFAULT 0,
    "totalPayableInr" INTEGER NOT NULL,
    "referralCreditUsed" BOOLEAN NOT NULL DEFAULT false,
    "nextBillingDate" TIMESTAMP(3),
    "lastPaidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingSplit" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "payerName" TEXT NOT NULL,
    "payerEmail" TEXT NOT NULL,
    "payerPhone" TEXT,
    "sharePct" INTEGER NOT NULL,
    "amountInr" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paymentLinkToken" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3),
    "paymentRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingSplit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentRecord" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "billingSplitId" TEXT,
    "invoiceId" TEXT,
    "requesterUserId" TEXT NOT NULL,
    "amountInr" INTEGER NOT NULL,
    "gstAmountInr" INTEGER NOT NULL DEFAULT 0,
    "provider" TEXT NOT NULL DEFAULT 'RAZORPAY_TEST',
    "gatewayOrderId" TEXT,
    "gatewayPaymentId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "receiptNumber" TEXT NOT NULL,
    "recordedById" TEXT,
    "notes" TEXT,
    "paidAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Provider" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "city" TEXT NOT NULL DEFAULT 'Thiruvananthapuram',
    "registrationNo" TEXT,
    "rateInr" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Provider_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AddonBooking" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "careRequestId" TEXT,
    "elderProfileId" TEXT,
    "requesterUserId" TEXT NOT NULL,
    "addonId" TEXT NOT NULL,
    "providerId" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "priceInr" INTEGER NOT NULL,
    "gstAmountInr" INTEGER NOT NULL DEFAULT 0,
    "totalInr" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'REQUESTED',
    "paymentStatus" TEXT NOT NULL DEFAULT 'UNPAID',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AddonBooking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyOnboarding" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT,
    "enquiryId" TEXT,
    "requesterUserId" TEXT NOT NULL,
    "elderName" TEXT,
    "stage" TEXT NOT NULL DEFAULT 'LEAD',
    "introCallAt" TIMESTAMP(3),
    "introCallNotes" TEXT,
    "firstVisitAt" TIMESTAMP(3),
    "firstVisitNotes" TEXT,
    "matchedAt" TIMESTAMP(3),
    "activeAt" TIMESTAMP(3),
    "ninetyDayDueAt" TIMESTAMP(3),
    "renewedAt" TIMESTAMP(3),
    "closedReason" TEXT,
    "assignedManagerId" TEXT,
    "stageHistory" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyOnboarding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HomeSafetyCheck" (
    "id" TEXT NOT NULL,
    "onboardingId" TEXT,
    "elderProfileId" TEXT,
    "careRequestId" TEXT,
    "conductedById" TEXT NOT NULL,
    "checklist" JSONB NOT NULL,
    "hazardsFound" TEXT,
    "recommendations" TEXT,
    "passed" BOOLEAN NOT NULL DEFAULT true,
    "photoConsentObtained" BOOLEAN NOT NULL DEFAULT false,
    "voiceNoteConsentObtained" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HomeSafetyCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Agreement" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT,
    "onboardingId" TEXT,
    "requesterUserId" TEXT NOT NULL,
    "planSummary" TEXT NOT NULL,
    "monthlyFeeInr" INTEGER NOT NULL,
    "includesMoneyRule" BOOLEAN NOT NULL DEFAULT true,
    "includesPrivacyNotice" BOOLEAN NOT NULL DEFAULT true,
    "bodyText" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING_SIGNATURE',
    "signedName" TEXT,
    "signedIp" TEXT,
    "signedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Agreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyMemberInvite" (
    "id" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "requesterUserId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "accessLevel" TEXT NOT NULL DEFAULT 'VIEW_AND_CHECKLIST',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FamilyMemberInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FamilyChecklistItem" (
    "id" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "careRequestId" TEXT,
    "addedByUserId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'ROUTINE',
    "dueDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "completedByPartnerId" TEXT,
    "completedShiftId" TEXT,
    "completedAt" TIMESTAMP(3),
    "partnerNote" TEXT,
    "carryOverCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FamilyChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyReport" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "authorNurseId" TEXT NOT NULL,
    "weekStart" TIMESTAMP(3) NOT NULL,
    "weekEnd" TIMESTAMP(3) NOT NULL,
    "summaryText" TEXT NOT NULL,
    "oneThingSheSaid" TEXT,
    "vitalsSummary" TEXT,
    "photoUrls" TEXT[],
    "voiceNoteUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "sharedChannels" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EscalationRecord" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT,
    "elderProfileId" TEXT,
    "sourceType" TEXT NOT NULL,
    "sourceId" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'MEDIUM',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "raisedById" TEXT NOT NULL,
    "whoWasTold" JSONB NOT NULL,
    "actionsTaken" JSONB,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "dueAt" TIMESTAMP(3),
    "resolvedById" TEXT,
    "resolutionNote" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EscalationRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SanidhyamCircle" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "eventDate" TIMESTAMP(3) NOT NULL,
    "venue" TEXT NOT NULL,
    "city" TEXT NOT NULL DEFAULT 'Thiruvananthapuram',
    "capacity" INTEGER NOT NULL DEFAULT 6,
    "description" TEXT NOT NULL,
    "facilitatorName" TEXT,
    "photoConsentAllVerified" BOOLEAN NOT NULL DEFAULT false,
    "galleryUrls" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'UPCOMING',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SanidhyamCircle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CircleParticipant" (
    "id" TEXT NOT NULL,
    "circleId" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "requesterUserId" TEXT NOT NULL,
    "rsvpStatus" TEXT NOT NULL DEFAULT 'INVITED',
    "transportNeeded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CircleParticipant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemoryBookEntry" (
    "id" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "title" TEXT NOT NULL,
    "story" TEXT NOT NULL,
    "quoteFromElder" TEXT,
    "photoUrl" TEXT,
    "approvedByElder" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MemoryBookEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsentRecord" (
    "id" TEXT NOT NULL,
    "elderProfileId" TEXT NOT NULL,
    "allowPhoto" BOOLEAN NOT NULL DEFAULT false,
    "allowVoiceNote" BOOLEAN NOT NULL DEFAULT false,
    "allowFamilySharing" BOOLEAN NOT NULL DEFAULT true,
    "allowMemoryBook" BOOLEAN NOT NULL DEFAULT false,
    "allowCircleGallery" BOOLEAN NOT NULL DEFAULT false,
    "recordedByUserId" TEXT NOT NULL,
    "elderConfirmedVerbally" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "history" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ConsentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpotVisit" (
    "id" TEXT NOT NULL,
    "careRequestId" TEXT,
    "elderProfileId" TEXT,
    "partnerId" TEXT NOT NULL,
    "inspectorUserId" TEXT NOT NULL,
    "visitDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cleanlinessOk" BOOLEAN NOT NULL DEFAULT true,
    "punctualityOk" BOOLEAN NOT NULL DEFAULT true,
    "elderComfortOk" BOOLEAN NOT NULL DEFAULT true,
    "medicineRuleOk" BOOLEAN NOT NULL DEFAULT true,
    "scoreOutOf10" INTEGER NOT NULL DEFAULT 8,
    "findings" TEXT NOT NULL,
    "actionRequired" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpotVisit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrivateConcern" (
    "id" TEXT NOT NULL,
    "reporterUserId" TEXT NOT NULL,
    "againstUserId" TEXT,
    "careRequestId" TEXT,
    "category" TEXT NOT NULL DEFAULT 'SAFETY',
    "subject" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "managerNote" TEXT,
    "handledById" TEXT,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PrivateConcern_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Plan_code_key" ON "Plan"("code");

-- CreateIndex
CREATE UNIQUE INDEX "PlanAddon_code_key" ON "PlanAddon"("code");

-- CreateIndex
CREATE UNIQUE INDEX "DiscountCode_code_key" ON "DiscountCode"("code");

-- CreateIndex
CREATE INDEX "ReferralReward_referrerUserId_status_idx" ON "ReferralReward"("referrerUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_careRequestId_key" ON "Subscription"("careRequestId");

-- CreateIndex
CREATE INDEX "Subscription_requesterUserId_status_idx" ON "Subscription"("requesterUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BillingSplit_paymentLinkToken_key" ON "BillingSplit"("paymentLinkToken");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentRecord_receiptNumber_key" ON "PaymentRecord"("receiptNumber");

-- CreateIndex
CREATE INDEX "PaymentRecord_requesterUserId_status_idx" ON "PaymentRecord"("requesterUserId", "status");

-- CreateIndex
CREATE INDEX "AddonBooking_requesterUserId_status_idx" ON "AddonBooking"("requesterUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyOnboarding_careRequestId_key" ON "FamilyOnboarding"("careRequestId");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyOnboarding_enquiryId_key" ON "FamilyOnboarding"("enquiryId");

-- CreateIndex
CREATE INDEX "FamilyOnboarding_stage_requesterUserId_idx" ON "FamilyOnboarding"("stage", "requesterUserId");

-- CreateIndex
CREATE INDEX "Agreement_requesterUserId_status_idx" ON "Agreement"("requesterUserId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "FamilyMemberInvite_elderProfileId_email_key" ON "FamilyMemberInvite"("elderProfileId", "email");

-- CreateIndex
CREATE INDEX "FamilyChecklistItem_elderProfileId_status_idx" ON "FamilyChecklistItem"("elderProfileId", "status");

-- CreateIndex
CREATE INDEX "WeeklyReport_careRequestId_status_idx" ON "WeeklyReport"("careRequestId", "status");

-- CreateIndex
CREATE INDEX "EscalationRecord_status_severity_idx" ON "EscalationRecord"("status", "severity");

-- CreateIndex
CREATE UNIQUE INDEX "CircleParticipant_circleId_elderProfileId_key" ON "CircleParticipant"("circleId", "elderProfileId");

-- CreateIndex
CREATE INDEX "MemoryBookEntry_elderProfileId_entryDate_idx" ON "MemoryBookEntry"("elderProfileId", "entryDate");

-- CreateIndex
CREATE UNIQUE INDEX "ConsentRecord_elderProfileId_key" ON "ConsentRecord"("elderProfileId");

-- CreateIndex
CREATE INDEX "SpotVisit_partnerId_visitDate_idx" ON "SpotVisit"("partnerId", "visitDate");

-- CreateIndex
CREATE INDEX "PrivateConcern_status_createdAt_idx" ON "PrivateConcern"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "CareRequest" ADD CONSTRAINT "CareRequest_backupPartnerId_fkey" FOREIGN KEY ("backupPartnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferralReward" ADD CONSTRAINT "ReferralReward_referrerUserId_fkey" FOREIGN KEY ("referrerUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "Plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingSplit" ADD CONSTRAINT "BillingSplit_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRecord" ADD CONSTRAINT "PaymentRecord_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRecord" ADD CONSTRAINT "PaymentRecord_billingSplitId_fkey" FOREIGN KEY ("billingSplitId") REFERENCES "BillingSplit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_addonId_fkey" FOREIGN KEY ("addonId") REFERENCES "PlanAddon"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AddonBooking" ADD CONSTRAINT "AddonBooking_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyOnboarding" ADD CONSTRAINT "FamilyOnboarding_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyOnboarding" ADD CONSTRAINT "FamilyOnboarding_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyOnboarding" ADD CONSTRAINT "FamilyOnboarding_assignedManagerId_fkey" FOREIGN KEY ("assignedManagerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeSafetyCheck" ADD CONSTRAINT "HomeSafetyCheck_onboardingId_fkey" FOREIGN KEY ("onboardingId") REFERENCES "FamilyOnboarding"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeSafetyCheck" ADD CONSTRAINT "HomeSafetyCheck_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeSafetyCheck" ADD CONSTRAINT "HomeSafetyCheck_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HomeSafetyCheck" ADD CONSTRAINT "HomeSafetyCheck_conductedById_fkey" FOREIGN KEY ("conductedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agreement" ADD CONSTRAINT "Agreement_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agreement" ADD CONSTRAINT "Agreement_onboardingId_fkey" FOREIGN KEY ("onboardingId") REFERENCES "FamilyOnboarding"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Agreement" ADD CONSTRAINT "Agreement_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyMemberInvite" ADD CONSTRAINT "FamilyMemberInvite_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyChecklistItem" ADD CONSTRAINT "FamilyChecklistItem_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FamilyChecklistItem" ADD CONSTRAINT "FamilyChecklistItem_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_careRequestId_fkey" FOREIGN KEY ("careRequestId") REFERENCES "CareRequest"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyReport" ADD CONSTRAINT "WeeklyReport_authorNurseId_fkey" FOREIGN KEY ("authorNurseId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationRecord" ADD CONSTRAINT "EscalationRecord_raisedById_fkey" FOREIGN KEY ("raisedById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EscalationRecord" ADD CONSTRAINT "EscalationRecord_resolvedById_fkey" FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CircleParticipant" ADD CONSTRAINT "CircleParticipant_circleId_fkey" FOREIGN KEY ("circleId") REFERENCES "SanidhyamCircle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CircleParticipant" ADD CONSTRAINT "CircleParticipant_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryBookEntry" ADD CONSTRAINT "MemoryBookEntry_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsentRecord" ADD CONSTRAINT "ConsentRecord_elderProfileId_fkey" FOREIGN KEY ("elderProfileId") REFERENCES "ElderProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpotVisit" ADD CONSTRAINT "SpotVisit_partnerId_fkey" FOREIGN KEY ("partnerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpotVisit" ADD CONSTRAINT "SpotVisit_inspectorUserId_fkey" FOREIGN KEY ("inspectorUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateConcern" ADD CONSTRAINT "PrivateConcern_reporterUserId_fkey" FOREIGN KEY ("reporterUserId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrivateConcern" ADD CONSTRAINT "PrivateConcern_againstUserId_fkey" FOREIGN KEY ("againstUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
