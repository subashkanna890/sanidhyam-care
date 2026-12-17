import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.module';
import { buildSimplePdf } from '../common/pdf.service';
import {
  AdvancePipelineStageDto,
  CreateAgreementDto,
  CreateOnboardingDto,
  SignAgreementDto,
  SignCodeOfConductDto,
  SubmitHomeSafetyCheckDto,
} from './pipeline.dto';

@Injectable()
export class PipelineService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async listPipelineBoard() {
    const items = await this.prisma.familyOnboarding.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        requesterUser: { select: { id: true, fullName: true, email: true, phone: true } },
        assignedManager: { select: { id: true, fullName: true } },
        careRequest: {
          select: {
            id: true,
            title: true,
            planCode: true,
            status: true,
            elderProfileId: true,
            assignedPartner: { select: { id: true, fullName: true } },
          },
        },
        homeSafetyChecks: { orderBy: { completedAt: 'desc' }, take: 1 },
        agreements: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
    return items;
  }

  async createOnboarding(dto: CreateOnboardingDto, adminId: string) {
    const reqUser = await this.prisma.user.findUnique({ where: { id: dto.requesterUserId } });
    if (!reqUser) throw new NotFoundException('Care Requester not found.');

    return this.prisma.familyOnboarding.create({
      data: {
        requesterUserId: dto.requesterUserId,
        careRequestId: dto.careRequestId || null,
        enquiryId: dto.enquiryId || null,
        elderName: dto.elderName?.trim() || null,
        stage: 'LEAD',
        assignedManagerId: adminId,
        introCallNotes: dto.notes?.trim() || null,
        stageHistory: [{ stage: 'LEAD', at: new Date().toISOString(), by: adminId, note: dto.notes || 'Created' }],
      },
      include: { requesterUser: { select: { id: true, fullName: true, email: true } } },
    });
  }

  async ensureOnboardingForCareRequest(requesterUserId: string, careRequestId: string, elderName?: string) {
    const existing = await this.prisma.familyOnboarding.findUnique({ where: { careRequestId } });
    if (existing) return existing;
    return this.prisma.familyOnboarding.create({
      data: {
        requesterUserId,
        careRequestId,
        elderName: elderName || null,
        stage: 'LEAD',
        stageHistory: [{ stage: 'LEAD', at: new Date().toISOString(), note: 'Auto-created from Care Request' }],
      },
    });
  }

  async advanceStage(id: string, dto: AdvancePipelineStageDto, adminId: string) {
    const row = await this.prisma.familyOnboarding.findUnique({
      where: { id },
      include: { homeSafetyChecks: true, careRequest: { select: { elderProfileId: true } } },
    });
    if (!row) throw new NotFoundException('Onboarding record not found.');

    if (
      (dto.stage === 'FIRST_VISIT_DONE' || dto.stage === 'MATCHED') &&
      !row.homeSafetyChecks.some((c) => c.passed)
    ) {
      throw new BadRequestException(
        'A passed Home Safety Check is required before the First Visit or Companion Matching.',
      );
    }

    const now = new Date();
    const history = Array.isArray(row.stageHistory) ? row.stageHistory : [];
    const structuredFirstVisit = [
      dto.notes?.trim(),
      dto.planAgreed?.trim() ? `Plan Agreed: ${dto.planAgreed.trim()}` : '',
      dto.emergencyContacts?.trim() ? `Emergency Contacts: ${dto.emergencyContacts.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const data: Record<string, unknown> = {
      stage: dto.stage,
      stageHistory: [...history, { stage: dto.stage, at: now.toISOString(), by: adminId, note: structuredFirstVisit || dto.notes || '' }],
    };

    if (dto.stage === 'INTRO_CALL_DONE') {
      data.introCallAt = now;
      if (dto.notes) data.introCallNotes = dto.notes;
    } else if (dto.stage === 'FIRST_VISIT_DONE') {
      data.firstVisitAt = now;
      if (structuredFirstVisit) data.firstVisitNotes = structuredFirstVisit;
    } else if (dto.stage === 'MATCHED') {
      data.matchedAt = now;
    } else if (dto.stage === 'ACTIVE') {
      data.activeAt = now;
      const ninety = new Date(now.getTime() + 90 * 86400_000);
      data.ninetyDayDueAt = ninety;
    } else if (dto.stage === 'RENEWED') {
      data.renewedAt = now;
    } else if (dto.stage === 'CLOSED' && dto.closedReason) {
      data.closedReason = dto.closedReason;
    }

    const updated = await this.prisma.familyOnboarding.update({
      where: { id },
      data,
    });

    if (
      dto.stage === 'FIRST_VISIT_DONE' &&
      row.careRequest?.elderProfileId &&
      (dto.photoConsentObtained !== undefined || dto.voiceNoteConsentObtained !== undefined)
    ) {
      const existing = await this.prisma.consentRecord.findUnique({
        where: { elderProfileId: row.careRequest.elderProfileId },
      });
      const prevHist = Array.isArray(existing?.history) ? (existing!.history as object[]) : [];
      const allowPhoto = dto.photoConsentObtained ?? existing?.allowPhoto ?? false;
      const allowVoiceNote = dto.voiceNoteConsentObtained ?? existing?.allowVoiceNote ?? false;
      await this.prisma.consentRecord.upsert({
        where: { elderProfileId: row.careRequest.elderProfileId },
        update: {
          allowPhoto,
          allowVoiceNote,
          recordedByUserId: adminId,
          history: [...prevHist, { at: now.toISOString(), by: adminId, source: 'FIRST_VISIT', allowPhoto, allowVoiceNote }],
        },
        create: {
          elderProfileId: row.careRequest.elderProfileId,
          allowPhoto,
          allowVoiceNote,
          allowFamilySharing: true,
          recordedByUserId: adminId,
          history: [{ at: now.toISOString(), by: adminId, source: 'FIRST_VISIT', allowPhoto, allowVoiceNote }],
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'PIPELINE_STAGE_CHANGED',
        targetType: 'FamilyOnboarding',
        targetId: id,
        details: { from: row.stage, to: dto.stage, notes: dto.notes },
      },
    });

    return updated;
  }

  async submitHomeSafetyCheck(onboardingId: string, dto: SubmitHomeSafetyCheckDto, adminId: string) {
    const row = await this.prisma.familyOnboarding.findUnique({ where: { id: onboardingId } });
    if (!row) throw new NotFoundException('Onboarding record not found.');

    const check = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.homeSafetyCheck.create({
        data: {
          onboardingId,
          elderProfileId: dto.elderProfileId || null,
          careRequestId: dto.careRequestId || row.careRequestId || null,
          conductedById: adminId,
          checklist: dto.checklist as object,
          hazardsFound: dto.hazardsFound?.trim() || null,
          recommendations: dto.recommendations?.trim() || null,
          passed: dto.passed,
          photoConsentObtained: Boolean(dto.photoConsentObtained),
          voiceNoteConsentObtained: Boolean(dto.voiceNoteConsentObtained),
        },
      });

      const history = Array.isArray(row.stageHistory) ? row.stageHistory : [];
      await tx.familyOnboarding.update({
        where: { id: onboardingId },
        data: {
          stage: dto.passed ? 'HOME_SAFETY_DONE' : row.stage,
          stageHistory: [
            ...history,
            { stage: dto.passed ? 'HOME_SAFETY_DONE' : 'HOME_SAFETY_FAILED', at: new Date().toISOString(), by: adminId },
          ],
        },
      });

      if (dto.elderProfileId) {
        const existingConsent = await tx.consentRecord.findUnique({ where: { elderProfileId: dto.elderProfileId } });
        const prevHistory = Array.isArray(existingConsent?.history) ? existingConsent.history : [];
        await tx.consentRecord.upsert({
          where: { elderProfileId: dto.elderProfileId },
          update: {
            allowPhoto: Boolean(dto.photoConsentObtained),
            allowVoiceNote: Boolean(dto.voiceNoteConsentObtained),
            recordedByUserId: adminId,
            history: [
              ...prevHistory,
              {
                at: new Date().toISOString(),
                by: adminId,
                source: 'HOME_SAFETY_CHECK',
                allowPhoto: Boolean(dto.photoConsentObtained),
                allowVoiceNote: Boolean(dto.voiceNoteConsentObtained),
              },
            ],
          },
          create: {
            elderProfileId: dto.elderProfileId,
            allowPhoto: Boolean(dto.photoConsentObtained),
            allowVoiceNote: Boolean(dto.voiceNoteConsentObtained),
            allowFamilySharing: true,
            recordedByUserId: adminId,
            history: [
              {
                at: new Date().toISOString(),
                by: adminId,
                source: 'HOME_SAFETY_CHECK',
                allowPhoto: Boolean(dto.photoConsentObtained),
                allowVoiceNote: Boolean(dto.voiceNoteConsentObtained),
              },
            ],
          },
        });
      }

      return saved;
    });

    return check;
  }

  async generateAgreement(onboardingId: string, dto: CreateAgreementDto, adminId: string) {
    const row = await this.prisma.familyOnboarding.findUnique({
      where: { id: onboardingId },
      include: { requesterUser: { select: { fullName: true, email: true } } },
    });
    if (!row) throw new NotFoundException('Onboarding record not found.');

    const bodyText = [
      `SANIDHYAM FAMILY CARE AGREEMENT (PILOT — TO BE REVIEWED BY OUR LAWYER)`,
      `Care Requester: ${row.requesterUser.fullName} (${row.requesterUser.email})`,
      `Plan Summary: ${dto.planSummary}`,
      `Monthly Advance Fee: INR ${dto.monthlyFeeInr.toLocaleString('en-IN')}`,
      `1. Money & Medicine Rule: Sanidhyam Companions provide companionship and remind/observe only—never administering medicines (reserved solely for registered Plan 3 Nurse shifts) and never handling family cash, ATM cards, OTPs, or PINs.`,
      `2. Backup & Replacement Guarantee: Every family has a named backup companion and may request a different companion after 2 completed visits with no reason required.`,
      `3. Data Privacy (India DPDP Act): Photos and weekly voice summaries are collected and shared strictly per the elder's recorded ConsentRecord.`,
      `4. 90-Day Review: Sanidhyam conducts a scheduled 90-day care & renewal review with the family.`,
    ].join('\n\n');

    const agreement = await this.prisma.agreement.create({
      data: {
        onboardingId,
        careRequestId: dto.careRequestId || row.careRequestId || null,
        requesterUserId: row.requesterUserId,
        planSummary: dto.planSummary,
        monthlyFeeInr: dto.monthlyFeeInr,
        bodyText,
      },
    });

    await this.notifications.notify({
      userIds: [row.requesterUserId],
      type: 'AGREEMENT_READY',
      title: 'Care Service Agreement Ready for E-Signature',
      body: `Please review and digitally sign your agreement for ${dto.planSummary}.`,
      link: '/requester/agreement',
      sendEmail: true,
    });

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'AGREEMENT_GENERATED', targetType: 'Agreement', targetId: agreement.id },
    });

    return agreement;
  }

  async listRequesterAgreements(userId: string) {
    return this.prisma.agreement.findMany({
      where: { requesterUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: { careRequest: { select: { id: true, title: true } } },
    });
  }

  async listAdminAgreements() {
    return this.prisma.agreement.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        requesterUser: { select: { fullName: true, email: true } },
        careRequest: { select: { id: true, title: true } },
      },
    });
  }

  async signAgreement(id: string, userId: string, dto: SignAgreementDto, ipAddress: string) {
    const ag = await this.prisma.agreement.findUnique({ where: { id } });
    if (!ag || ag.requesterUserId !== userId) throw new NotFoundException('Agreement not found.');
    if (ag.status === 'SIGNED') throw new BadRequestException('Agreement is already signed.');

    const updated = await this.prisma.$transaction(async (tx) => {
      const signed = await tx.agreement.update({
        where: { id },
        data: {
          status: 'SIGNED',
          signedName: dto.signedName.trim(),
          signedIp: ipAddress,
          signedAt: new Date(),
        },
      });

      if (ag.onboardingId) {
        const ob = await tx.familyOnboarding.findUnique({ where: { id: ag.onboardingId } });
        if (ob && ['LEAD', 'INTRO_CALL_DONE', 'HOME_SAFETY_DONE', 'FIRST_VISIT_DONE'].includes(ob.stage)) {
          const history = Array.isArray(ob.stageHistory) ? ob.stageHistory : [];
          await tx.familyOnboarding.update({
            where: { id: ob.id },
            data: {
              stage: 'AGREEMENT_SIGNED',
              stageHistory: [
                ...history,
                { stage: 'AGREEMENT_SIGNED', at: new Date().toISOString(), note: `Signed by ${dto.signedName.trim()}` },
              ],
            },
          });
        }
      }

      return signed;
    });

    await this.notifications.notifyAdmins({
      type: 'AGREEMENT_SIGNED',
      title: `Agreement Signed: ${ag.planSummary}`,
      body: `Signed digitally by ${dto.signedName.trim()} from ${ipAddress}.`,
      link: '/admin/pipeline',
    });

    return updated;
  }

  async buildAgreementPdf(id: string, user: { id: string; role: string }) {
    const ag = await this.prisma.agreement.findUnique({
      where: { id },
      include: { requesterUser: { select: { fullName: true, email: true } } },
    });
    if (!ag) throw new NotFoundException('Agreement not found.');
    if (user.role !== 'ADMIN' && ag.requesterUserId !== user.id) {
      throw new ForbiddenException('Access denied.');
    }

    return buildSimplePdf(
      'Sanidhyam Family Care Service Agreement',
      `Requester: ${ag.requesterUser.fullName} · Status: ${ag.status}`,
      [
        {
          heading: 'Agreement Clauses',
          lines: ag.bodyText.split('\n\n'),
        },
        {
          heading: 'Signature Record',
          lines:
            ag.status === 'SIGNED'
              ? [
                  `Signed Name: ${ag.signedName}`,
                  `Signed Timestamp: ${ag.signedAt?.toISOString()}`,
                  `Recorded IP: ${ag.signedIp || 'Verified Session'}`,
                ]
              : ['Pending Care Requester digital signature.'],
        },
      ],
    );
  }

  async signPartnerCodeOfConduct(partnerId: string, dto: SignCodeOfConductDto) {
    if (!dto.acceptedAllRules) {
      throw new BadRequestException('Please confirm all Code of Conduct rules before signing.');
    }
    const updated = await this.prisma.partnerProfile.update({
      where: { userId: partnerId },
      data: {
        codeOfConductAcceptedAt: new Date(),
        codeOfConductSignedName: dto.signedName.trim(),
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: partnerId,
        action: 'CODE_OF_CONDUCT_SIGNED',
        targetType: 'PartnerProfile',
        targetId: updated.id,
        details: { signedName: dto.signedName.trim() },
      },
    });
    return updated;
  }
}
