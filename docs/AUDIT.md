# Sanidhyam Codebase Audit vs. Detailed Project Report v1.2

**Source Report:** [`Sanidhyam-Detailed-Project-Report-v1_2.docx`](Sanidhyam-Detailed-Project-Report-v1_2.docx) (Sections 3–6, 9, and 11)  
**Audit Status Key:** `Built` | `Deferred (Phase 2 Expansion by Design)`  

---

## Section 3 — The Sanidhyam Idea & Differentiators

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| Brand terminology: **Sanidhyam Companion** vs Care Partner | `Built` | `COMPANION_LABEL = 'Sanidhyam Companion'` in `shared/src/tokens.ts`; updated across all public pages, service details, assignment/review views, notifications, and `mobile/src/portals/*` while retaining `Role.CARE_PARTNER` in PostgreSQL. |
| Primary + **Backup companion** introduced per parent | `Built` | `CareRequest.backupPartnerId` & `backupIntroVisitAt` in `backend/prisma/schema.prisma`, `CareOpsService.assignBackupPartner()` in `backend/src/care-ops/care-ops.service.ts`, UI in `web/src/app/admin/care-requests/[id]/page.tsx`. |
| "Request a different companion after 2 visits" (no reason required) | `Built` | `CareOpsService.getSwitchEligibility()` & `requestDifferentCompanion()` in `backend/src/care-ops/care-ops.service.ts`; button in `web/src/app/requester/requests/[id]/page.tsx`. |
| Strict Money / OTP / PIN / Medicine rule ("never touch OTPs, PINs, cash or medicines") | `Built` | Enforced in `PartnerService.saveOrSubmitCareLog()` (`COMPANION_NO_MEDICINE_HANDLING` rejects `ADMINISTERED_AS_PRESCRIBED` on Plan 1/2), `web/src/app/partner/care-log/page.tsx`, Agreement clauses (`pipeline.service.ts`), and Companion Code of Conduct (`partner/documents/page.tsx`). |
| Police-verified nursing students trained & Supervising Nurse sign-off before visiting alone | `Built` | `PartnerProfile` training/college/exam/supervised-visit/sign-off fields, `AdminOpsService.getCandidatePartners()` blocking unsigned companions, `CareOpsService.nurseSignOffPartner()`, and UI in `web/src/app/admin/partners/page.tsx`. |
| Nurse-written weekly report (photo, short voice summary permission, "one thing she said", WhatsApp share link) | `Built` | `WeeklyReport` model + `CareOpsService.createWeeklyReport()` & `publishWeeklyReport()` with `filterWeeklyReportByConsent()`, UI in `web/src/app/admin/weekly-reports/page.tsx` and `web/src/app/requester/reports/page.tsx`. |
| Monthly **Sanidhyam Circle** (4–6 seniors in same neighborhood) | `Built` | `SanidhyamCircle` + `CircleParticipant` models, capacity & DPDP consent-gallery check (`care-ops.service.ts`), UI in `web/src/app/admin/circles-memory/page.tsx` and `web/src/app/requester/circles/page.tsx`. |
| **Yearly Memory Book** (recipes & chosen life stories, PDF export) | `Built` | `MemoryBookEntry` model + `GET /api/v1/memory-book/:elderId/pdf` (`buildSimplePdf`), UI in `admin/circles-memory/page.tsx` and `requester/circles/page.tsx`. |

---

## Section 4 — Services, Plans & Pricing

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| Honest Thiruvananthapuram pilot service catalog (Plan 1, Plan 2, Plan 3, Escorts, Festival, Circle, Memory Book, Hospital-to-Home) | `Built` | Legacy conflicting services (Dementia, Palliative, Post-Surgery) removed from `shared/src/mockData.ts`, `backend/prisma/seed.ts`, and `web/src/app/requester/requests/page.tsx`. |
| Truthful metrics, Thiruvananthapuram pilot scope & Settings-driven contacts | `Built` | Fabricated `500+`, `2,000+`, `25+ Cities`, Kochi/Bengaluru/Chennai claims removed; `/api/v1/public/content` reads live DB counts & Settings (`[company phone]` / `[company email]` / `sanidhyamcare.com` / `sanidhyamcare.in`) in `web/src/hooks/usePublicContent.ts`. |
| Plans 1–3, Hospital-to-Home Pack & Editable Pricing (`₹6,500/mo`, `₹28,000+`, `₹38,000+`, `₹10,000`) | `Built` | Seeded `Plan` & `PlanAddon` models in `seed.ts`; editable by Admin in `web/src/app/admin/plans-billing/page.tsx`; pure calculation tested in `backend/src/plans-billing/plans-billing.spec.ts`. |
| Year-1 Billing Features (Monthly advance, Optional GST toggle, Annual Prepay 1 mo free, Sibling Bill-Splitting, Referral Free Visit, Community Association Discount Codes) | `Built` | `PlansBillingService` (`createSubscription`, `createBillingSplits`, public `/pay-split/[token]` token flow, `createReferral`, `DiscountCode`, optional `gstEnabled`), Razorpay test mode + Admin Manual Payment + Receipt PDF (`/payments/:id/receipt.pdf`), UI in `web/src/app/requester/plan-billing/page.tsx`. |
| Clinical Add-ons, Escorts, Hospital-to-Home Pack & External Provider Assignment (`DOCTOR`, `NURSE`, `NUTRITIONIST`, `YOGA_PHYSIO`) | `Built` | `Provider` & `AddonBooking` models + endpoints (`plans-billing.controller.ts`), `HOSPITAL_TO_HOME_PACK` add-on, booked visits surfaced in `/requester/attendance` Schedule, `/requester/plan-billing` Invoices, `/requester/addons`, `/admin/plans-billing`, and `mobile/src/portals/RequesterPortal.tsx`. |

---

## Section 5 — 9-Step Family Joining Process

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| 9-step Family Pipeline board (`LEAD` -> `INTRO_CALL_DONE` -> `HOME_SAFETY_DONE` -> `FIRST_VISIT_DONE` -> `AGREEMENT_SIGNED` -> `FIRST_PAYMENT_RECEIVED` -> `MATCHED` -> `ACTIVE` -> `NINETY_DAY_REVIEW_DUE` -> `RENEWED`/`CLOSED`) | `Built` | `FamilyOnboarding` model + `PipelineService` (`backend/src/pipeline/pipeline.service.ts`), UI in `web/src/app/admin/pipeline/page.tsx`. |
| Home Safety Checklist & First Visit Consent form | `Built` | `HomeSafetyCheck` model + `submitHomeSafetyCheck()` (auto-syncing DPDP photo/voice consent to `ConsentRecord`), First Visit gate blocking `FIRST_VISIT_DONE`/`MATCHED` until Safety Check passes, and First Visit modal in `web/src/app/admin/pipeline/page.tsx`. |
| Service Agreement PDF with Money/OTP Rule & Typed E-Signature | `Built` | `Agreement` model + `generateAgreement()`, `signAgreement()`, `buildAgreementPdf()` (`pipeline.service.ts`), UI in `web/src/app/requester/agreement/page.tsx`. |
| Companion Code of Conduct Acceptance (Onboarding + Annual 365-day Renewal) | `Built` | `PartnerProfile.codeOfConductAcceptedAt` / `codeOfConductSignedName`, 365-day expiry enforcement in `AdminOpsService.getCandidatePartners()`, UI in `web/src/app/partner/documents/page.tsx` & `mobile/src/portals/PartnerPortal.tsx`. |
| 90-Day Review Auto-Flagging & DPDP Retention Cron | `Built` | `JobsService.checkExpiringDocumentsAndDailySummary()` flags `ACTIVE` families at `ninetyDayDueAt <= now` and prunes `CareLog` / `WeeklyReport` photos older than `retentionDays` (`backend/src/cron/jobs.service.ts`). |

---

## Section 6 — Technology & App Features (Jan 2027 Launch vs. Phase 2)

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| GPS Check-In / Check-Out & Late Check-Out Alert Cron | `Built` | `PartnerService` geofence check-in/out + `JobsService.markMissedShifts()` alerting Manager when `IN_PROGRESS` shift is 30+ min past `endTime` and logging `EscalationRecord`. |
| Visit Note Form (Reminder/Observation rule, `oneThingSaid`, DPDP consent gate, checklist carryover) | `Built` | `CareLog` extended with `oneThingSaid`, `voiceSummaryUrl`, `checklistSnapshot`; `PartnerService.saveOrSubmitCareLog()` blocks `photoUrls`/`voiceSummaryUrl` without elder consent; Partner shift checkout increments `carryOverCount` on remaining `PENDING` tasks; updated `web/src/app/partner/care-log/page.tsx` & `mobile/src/portals/PartnerPortal.tsx`. |
| Overseas Family Checklist & Invite Link Access (`/family/[inviteId]`) | `Built` | `FamilyChecklistItem` & `FamilyMemberInvite` models, `PublicFamilyInviteController` (`care-ops.controller.ts`), web UI in `web/src/app/family/[inviteId]/page.tsx`, `web/src/app/requester/elders/page.tsx`, `web/src/app/partner/care-log/page.tsx`, and mobile portals. |
| Unified Escalation Log (`who raised it, who was told, open & overdue`) | `Built` | `EscalationRecord` model + `CareOpsService` escalation methods, Open/Overdue filters & SLA tracking in `web/src/app/admin/escalations/page.tsx`. |
| Website Callback Enquiry Widget (no fake AI chat) | `Built` | `web/src/components/home/SanidhyamAssistant.tsx` submits real callback enquiries (`type: 'CALLBACK'`) to `/api/v1/enquiries` and notes human coordinator follow-up. |
| AI Note Summarisation & Raw Audio Recording / AI Assistant | `Deferred (Phase 2 Expansion by Design)` | Explicitly excluded from Phase 1 per project report; DPDP consent architecture and Zero-Audio rule respected in Phase 1. |

---

## Section 9 — Execution Plan, Staff Sub-Roles & Pilot KPIs

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| Admin Staff Sub-Roles (`SUPER_ADMIN`, `OPERATIONS_MANAGER`, `SUPERVISING_NURSE`) + Permissions Matrix | `Built` | `AdminSubRole` enum + `@AdminSubRoles()` & `AdminSubRolesGuard` (`backend/src/auth/admin-subroles.guard.ts`), staff management matrix in `web/src/app/admin/settings/page.tsx`. |
| Pilot Targets & KPI Scorecard (Break-even 23 editable, 70% renewal, 95% on-time, 8/10 score, 75% retention, 0 serious incidents, MRR, plan mix) | `Built` | `CareOpsService.getPilotKpis()` (`GET /api/v1/admin/pilot-kpis`) displayed on `web/src/app/admin/page.tsx`; `1–10` review scoring in `requester.service.ts` & `web/src/app/requester/incidents/page.tsx`. |

---

## Section 11 — Risk Controls, Safety & DPDP Act Privacy

| Report Item | Status | Implemented Locations & Verification |
| :--- | :--- | :--- |
| Harassment/Safety Controls: "Leave This Visit" (zero penalty, alerts Manager), Daylight-only flag, Spot-Visit Log | `Built` | `CareOpsService.leaveVisitForSafety()`, `SpotVisit` log & `PartnerProfile.daylightOnly`, UI in `web/src/app/partner/check-in/page.tsx` & `web/src/app/admin/escalations/page.tsx`. |
| Confidential Private Concern Channel -> Operations Manager + Immediate Suspension | `Built` | `PrivateConcern` model + `/concerns` & `/admin/concerns/:id` (suspend in 1 click), UI in `partner/incidents/page.tsx`, `requester/complaints/page.tsx`, and `admin/escalations/page.tsx`. |
| India DPDP Act Compliance (Per-Elder ConsentRecord, Exportable/Deletable Personal Data, Retention Settings, Lawyer-Review Notice) | `Built` | `ConsentRecord` + `GET /api/v1/privacy/export` + `POST /api/v1/privacy/delete-request` + `retentionDays` setting + DPDP notices marked *"to be reviewed by our lawyer"* in `privacy/page.tsx`, `terms/page.tsx`, and `Agreement`. |
