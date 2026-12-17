import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AccountStatus, AssignmentStatus, CareRequestStatus, Prisma, Role, ShiftStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { buildSimplePdf } from '../common/pdf.service';
import {
  AcknowledgeEscalationDto,
  AssignBackupPartnerDto,
  CircleRsvpDto,
  CompleteChecklistItemDto,
  CreateChecklistItemDto,
  CreateCircleDto,
  CreateEscalationDto,
  CreateFamilyMemberDto,
  CreateMemoryEntryDto,
  CreatePrivateConcernDto,
  CreateSpotVisitDto,
  CreateWeeklyReportDto,
  DataDeleteRequestDto,
  DecideConcernDto,
  LeaveVisitSafetyDto,
  NurseSignOffDto,
  RequestDifferentCompanionDto,
  ResolveEscalationDto,
  UpdateCircleDto,
  UpdateConsentDto,
  UpdateWeeklyReportDto,
} from './care-ops.dto';

export function filterWeeklyReportByConsent<
  T extends { photoUrls: string[]; voiceNoteUrl?: string | null },
>(
  report: T,
  consent?: { allowPhoto?: boolean; allowVoiceNote?: boolean } | null,
): T {
  const allowPhoto = Boolean(consent?.allowPhoto);
  const allowVoice = Boolean(consent?.allowVoiceNote);
  return {
    ...report,
    photoUrls: allowPhoto ? report.photoUrls : [],
    voiceNoteUrl: allowVoice ? report.voiceNoteUrl ?? null : null,
  };
}

@Injectable()
export class CareOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly settings: SettingsService,
  ) {}

  // ---------- 1. BACKUP COMPANION & 2-VISIT SWITCH ----------

  async assignBackupPartner(careRequestId: string, dto: AssignBackupPartnerDto, adminId: string) {
    const req = await this.prisma.careRequest.findUnique({ where: { id: careRequestId } });
    if (!req) throw new NotFoundException('Care request not found.');
    if (req.assignedPartnerId === dto.backupPartnerId) {
      throw new BadRequestException('Backup companion must be different from the primary companion.');
    }

    const partner = await this.prisma.user.findFirst({
      where: { id: dto.backupPartnerId, role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED },
      include: { partnerProfile: true },
    });
    if (!partner) throw new NotFoundException('Backup companion not found.');
    if (!partner.partnerProfile?.nurseSignOffAt || !partner.partnerProfile?.codeOfConductAcceptedAt) {
      throw new BadRequestException('Backup companion must complete Supervising Nurse sign-off and Code of Conduct.');
    }

    const updated = await this.prisma.careRequest.update({
      where: { id: careRequestId },
      data: {
        backupPartnerId: dto.backupPartnerId,
        backupIntroVisitAt: dto.introVisitAt ? new Date(dto.introVisitAt) : null,
        backupIntroCompleted: Boolean(dto.introCompleted),
      },
      include: { backupPartner: { select: { id: true, fullName: true, phone: true } } },
    });

    if (dto.introVisitAt) {
      const start = new Date(dto.introVisitAt);
      const end = new Date(start.getTime() + 60 * 60_000);
      await this.prisma.shift.create({
        data: {
          careRequestId,
          partnerId: dto.backupPartnerId,
          date: start,
          startTime: start,
          endTime: end,
          status: dto.introCompleted ? ShiftStatus.COMPLETED : ShiftStatus.SCHEDULED,
          isBackupIntro: true,
          notes: 'Backup Companion introductory shadow visit',
        },
      });
    }

    await this.notifications.notify({
      userIds: [dto.backupPartnerId, req.requesterUserId],
      type: 'BACKUP_COMPANION_SET',
      title: `Backup Companion Assigned: ${partner.fullName}`,
      body: `Backup cover arranged for ${req.title}${dto.introVisitAt ? ` · Intro visit on ${new Date(dto.introVisitAt).toLocaleDateString('en-IN')}` : ''}.`,
      link: '/requester/requests',
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'BACKUP_COMPANION_ASSIGNED',
        targetType: 'CareRequest',
        targetId: careRequestId,
        details: { backupPartnerId: dto.backupPartnerId },
      },
    });

    return updated;
  }

  async getSwitchEligibility(careRequestId: string, requesterId: string) {
    const req = await this.prisma.careRequest.findUnique({ where: { id: careRequestId } });
    if (!req || req.requesterUserId !== requesterId) throw new NotFoundException('Care request not found.');
    const completedCount = req.assignedPartnerId
      ? await this.prisma.shift.count({
          where: { careRequestId, partnerId: req.assignedPartnerId, status: ShiftStatus.COMPLETED },
        })
      : 0;
    return {
      careRequestId,
      completedShifts: completedCount,
      requiredShifts: 2,
      eligible: completedCount >= 2 && Boolean(req.assignedPartnerId),
      backupPartnerId: req.backupPartnerId,
    };
  }

  async requestDifferentCompanion(
    careRequestId: string,
    requesterId: string,
    dto: RequestDifferentCompanionDto,
  ) {
    const elig = await this.getSwitchEligibility(careRequestId, requesterId);
    if (!elig.eligible) {
      throw new BadRequestException(
        `Request-a-different-companion unlocks after 2 completed visits (currently ${elig.completedShifts}/2). You may still contact the Coordinator Desk anytime.`,
      );
    }

    const req = await this.prisma.careRequest.findUnique({ where: { id: careRequestId } });
    if (!req) throw new NotFoundException('Care request not found.');

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.assignment.updateMany({
        where: { careRequestId, status: { in: [AssignmentStatus.ACTIVE, AssignmentStatus.ACCEPTED] } },
        data: { status: AssignmentStatus.REPLACED, replaceReason: dto.reason?.trim() || 'Family 2-visit companion switch guarantee (no reason required)' },
      });

      const nextStatus = req.backupPartnerId ? CareRequestStatus.UNDER_REVIEW : CareRequestStatus.UNDER_REVIEW;
      const savedReq = await tx.careRequest.update({
        where: { id: careRequestId },
        data: { status: nextStatus, assignedPartnerId: null },
      });

      await tx.escalationRecord.create({
        data: {
          careRequestId,
          elderProfileId: req.elderProfileId,
          sourceType: 'OTHER',
          severity: 'MEDIUM',
          title: `2-Visit Switch Guarantee Triggered: ${req.title}`,
          description: dto.reason?.trim() || 'Family clicked "Request a different companion" (no reason required after 2 visits).',
          raisedById: requesterId,
          whoWasTold: [{ role: 'OPERATIONS_MANAGER', channel: 'IN_APP', toldAt: new Date().toISOString() }],
        },
      });

      return savedReq;
    });

    await this.notifications.notifyAdmins({
      type: 'COMPANION_SWITCH_GUARANTEE',
      title: `Companion Change Requested (${req.title})`,
      body: `Family exercised the 2-visit guarantee.${req.backupPartnerId ? ' Backup companion is ready for re-assignment.' : ''}`,
      link: `/admin/care-requests/${careRequestId}`,
      sendEmail: true,
    });

    return { ok: true, careRequest: updated };
  }

  // ---------- 2. OVERSEAS FAMILY CHECKLIST & INVITES ----------

  async listFamilyMembers(elderId: string, userId: string) {
    return this.prisma.familyMemberInvite.findMany({
      where: { elderProfileId: elderId, requesterUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async inviteFamilyMember(elderId: string, userId: string, dto: CreateFamilyMemberDto) {
    const elder = await this.prisma.elderProfile.findUnique({
      where: { id: elderId },
      include: { requester: true },
    });
    if (!elder || elder.requester.userId !== userId) throw new NotFoundException('Elder profile not found.');
    const savedInvite = await this.prisma.familyMemberInvite.upsert({
      where: { elderProfileId_email: { elderProfileId: elderId, email: dto.email.trim().toLowerCase() } },
      update: { fullName: dto.fullName.trim(), relationship: dto.relationship.trim(), accessLevel: dto.accessLevel, active: true },
      create: {
        elderProfileId: elderId,
        requesterUserId: userId,
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        relationship: dto.relationship.trim(),
        accessLevel: dto.accessLevel,
      },
    });

    await this.notifications.sendExternalEmail(
      savedInvite.email,
      savedInvite.fullName,
      `Overseas Family Access Granted for ${elder.name}`,
      `You have been granted ${savedInvite.accessLevel.replace(/_/g, ' ')} access for ${elder.name}.\nOpen your family access link: /family/${savedInvite.id}`,
    );

    return savedInvite;
  }

  async getPublicFamilyInviteView(inviteId: string) {
    const invite = await this.prisma.familyMemberInvite.findUnique({
      where: { id: inviteId },
      include: {
        elderProfile: {
          include: {
            consentRecord: true,
            checklistItems: { orderBy: [{ status: 'asc' }, { createdAt: 'desc' }], take: 20 },
            weeklyReports: {
              where: { status: 'PUBLISHED' },
              orderBy: { publishedAt: 'desc' },
              take: 6,
              include: { authorNurse: { select: { fullName: true } } },
            },
          },
        },
      },
    });
    if (!invite || !invite.active) {
      throw new NotFoundException('Family access invite is invalid or has been revoked.');
    }
    const allowShare = invite.elderProfile.consentRecord?.allowFamilySharing ?? true;
    const reports = allowShare
      ? invite.elderProfile.weeklyReports.map((r) => filterWeeklyReportByConsent(r, invite.elderProfile.consentRecord))
      : [];
    return {
      invite: {
        id: invite.id,
        fullName: invite.fullName,
        relationship: invite.relationship,
        accessLevel: invite.accessLevel,
      },
      elder: {
        id: invite.elderProfile.id,
        name: invite.elderProfile.name,
        age: invite.elderProfile.age,
      },
      allowFamilySharing: allowShare,
      checklistItems: invite.elderProfile.checklistItems,
      weeklyReports: reports,
    };
  }

  async addPublicFamilyChecklistItem(inviteId: string, title: string, category?: string) {
    const invite = await this.prisma.familyMemberInvite.findUnique({ where: { id: inviteId } });
    if (!invite || !invite.active) {
      throw new NotFoundException('Family invite not found.');
    }
    if (invite.accessLevel === 'VIEW_ONLY') {
      throw new ForbiddenException('Your family access level is Read-Only.');
    }
    if (!title || title.trim().length < 2) {
      throw new BadRequestException('Checklist item title is required.');
    }
    return this.prisma.familyChecklistItem.create({
      data: {
        elderProfileId: invite.elderProfileId,
        addedByUserId: invite.requesterUserId,
        title: `${title.trim()} (${invite.fullName})`,
        category: category?.trim() || 'ROUTINE',
      },
    });
  }

  async listChecklist(elderId: string) {
    return this.prisma.familyChecklistItem.findMany({
      where: { elderProfileId: elderId },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async addChecklistItem(elderId: string, userId: string, dto: CreateChecklistItemDto) {
    const elder = await this.prisma.elderProfile.findUnique({
      where: { id: elderId },
      include: { requester: true },
    });
    if (!elder || elder.requester.userId !== userId) throw new NotFoundException('Elder profile not found.');

    return this.prisma.familyChecklistItem.create({
      data: {
        elderProfileId: elderId,
        careRequestId: dto.careRequestId || null,
        addedByUserId: userId,
        title: dto.title.trim(),
        category: dto.category?.trim() || 'ROUTINE',
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      },
    });
  }

  async deleteChecklistItem(itemId: string, userId: string) {
    const item = await this.prisma.familyChecklistItem.findUnique({ where: { id: itemId } });
    if (!item || item.addedByUserId !== userId) throw new NotFoundException('Checklist item not found.');
    return this.prisma.familyChecklistItem.delete({ where: { id: itemId } });
  }

  async listPartnerShiftChecklist(shiftId: string, partnerId: string) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true },
    });
    if (!shift || shift.partnerId !== partnerId) throw new NotFoundException('Shift not found.');
    if (!shift.careRequest.elderProfileId) return [];
    return this.prisma.familyChecklistItem.findMany({
      where: { elderProfileId: shift.careRequest.elderProfileId },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async completeChecklistItem(itemId: string, partnerId: string, dto: CompleteChecklistItemDto) {
    const item = await this.prisma.familyChecklistItem.findUnique({ where: { id: itemId } });
    if (!item) throw new NotFoundException('Checklist item not found.');

    return this.prisma.familyChecklistItem.update({
      where: { id: itemId },
      data: {
        status: 'DONE',
        completedByPartnerId: partnerId,
        completedShiftId: dto.shiftId || null,
        completedAt: new Date(),
        partnerNote: dto.partnerNote?.trim() || null,
      },
    });
  }

  // ---------- 3. SUPERVISING NURSE WEEKLY REPORTS ----------

  async listAdminWeeklyReports() {
    return this.prisma.weeklyReport.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        elderProfile: { include: { consentRecord: true } },
        careRequest: { select: { id: true, title: true } },
        authorNurse: { select: { id: true, fullName: true } },
      },
    });
  }

  async createWeeklyReport(dto: CreateWeeklyReportDto, nurseId: string) {
    return this.prisma.weeklyReport.create({
      data: {
        careRequestId: dto.careRequestId,
        elderProfileId: dto.elderProfileId,
        authorNurseId: nurseId,
        weekStart: new Date(dto.weekStart),
        weekEnd: new Date(dto.weekEnd),
        summaryText: dto.summaryText.trim(),
        oneThingSheSaid: dto.oneThingSheSaid?.trim() || null,
        vitalsSummary: dto.vitalsSummary?.trim() || null,
        photoUrls: dto.photoUrls || [],
        voiceNoteUrl: dto.voiceNoteUrl?.trim() || null,
        status: 'DRAFT',
      },
      include: { elderProfile: true },
    });
  }

  async updateWeeklyReport(id: string, dto: UpdateWeeklyReportDto) {
    const rep = await this.prisma.weeklyReport.findUnique({ where: { id } });
    if (!rep) throw new NotFoundException('Weekly report not found.');
    return this.prisma.weeklyReport.update({ where: { id }, data: dto });
  }

  async publishWeeklyReport(id: string, nurseId: string) {
    const rep = await this.prisma.weeklyReport.findUnique({
      where: { id },
      include: {
        careRequest: true,
        elderProfile: { include: { consentRecord: true, familyMembers: { where: { active: true } } } },
      },
    });
    if (!rep) throw new NotFoundException('Weekly report not found.');

    const filtered = filterWeeklyReportByConsent(rep, rep.elderProfile.consentRecord);
    const updated = await this.prisma.weeklyReport.update({
      where: { id },
      data: {
        photoUrls: filtered.photoUrls,
        voiceNoteUrl: filtered.voiceNoteUrl,
        status: 'PUBLISHED',
        publishedAt: new Date(),
        sharedChannels: ['EMAIL', 'PUSH', 'WHATSAPP_READY'],
      },
    });

    const allowShare = Boolean(rep.elderProfile.consentRecord?.allowFamilySharing ?? true);
    await this.notifications.notify({
      userIds: [rep.careRequest.requesterUserId],
      type: 'WEEKLY_REPORT_PUBLISHED',
      title: `Weekly Care Report Ready: ${rep.elderProfile.name}`,
      body: `${rep.oneThingSheSaid ? `"${rep.oneThingSheSaid}" — ` : ''}${rep.summaryText.slice(0, 120)}`,
      link: '/requester/reports',
      sendEmail: allowShare,
      sendPush: true,
    });

    if (allowShare && rep.elderProfile.familyMembers.length > 0) {
      for (const fm of rep.elderProfile.familyMembers) {
        await this.notifications.sendExternalEmail(
          fm.email,
          fm.fullName,
          `Weekly Care Report: ${rep.elderProfile.name}`,
          `${rep.summaryText}\n${rep.oneThingSheSaid ? `One thing shared: "${rep.oneThingSheSaid}"\n` : ''}\nView online: /family/${fm.id}`,
        );
      }
    }

    await this.prisma.auditLog.create({
      data: {
        actorUserId: nurseId,
        action: 'WEEKLY_REPORT_PUBLISHED',
        targetType: 'WeeklyReport',
        targetId: id,
        details: {
          photoIncluded: filtered.photoUrls.length > 0,
          voiceIncluded: Boolean(filtered.voiceNoteUrl),
        },
      },
    });

    return updated;
  }

  async listRequesterWeeklyReports(requesterId: string) {
    const reports = await this.prisma.weeklyReport.findMany({
      where: { status: 'PUBLISHED', careRequest: { requesterUserId: requesterId } },
      orderBy: { publishedAt: 'desc' },
      include: {
        elderProfile: { include: { consentRecord: true } },
        careRequest: { select: { id: true, title: true } },
        authorNurse: { select: { fullName: true } },
      },
    });
    return reports.map((r) => {
      const safe = filterWeeklyReportByConsent(r, r.elderProfile.consentRecord);
      const allowShare = r.elderProfile.consentRecord?.allowFamilySharing ?? true;
      const shareText = `Sanidhyam Weekly Care Summary for ${r.elderProfile.name}: ${r.summaryText}${r.oneThingSheSaid ? ` | One thing shared: "${r.oneThingSheSaid}"` : ''}`;
      return {
        ...safe,
        whatsappShareUrl: allowShare ? `https://wa.me/?text=${encodeURIComponent(shareText)}` : null,
      };
    });
  }

  // ---------- 4. UNIFIED ESCALATION LOG ----------

  async listEscalations(status?: string) {
    return this.prisma.escalationRecord.findMany({
      where: status ? { status } : {},
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
      include: {
        raisedBy: { select: { id: true, fullName: true, role: true } },
        resolvedBy: { select: { id: true, fullName: true } },
      },
    });
  }

  async createEscalation(dto: CreateEscalationDto, userId: string) {
    const whoWasTold = (dto.toldRoles && dto.toldRoles.length > 0 ? dto.toldRoles : ['OPERATIONS_MANAGER']).map(
      (role) => ({ role, channel: 'IN_APP', toldAt: new Date().toISOString() }),
    );
    return this.prisma.escalationRecord.create({
      data: {
        careRequestId: dto.careRequestId || null,
        elderProfileId: dto.elderProfileId || null,
        sourceType: dto.sourceType,
        severity: dto.severity,
        title: dto.title.trim(),
        description: dto.description.trim(),
        raisedById: userId,
        whoWasTold,
        dueAt: new Date(Date.now() + 2 * 3600_000),
      },
    });
  }

  async acknowledgeEscalation(id: string, dto: AcknowledgeEscalationDto, adminId: string) {
    const rec = await this.prisma.escalationRecord.findUnique({ where: { id } });
    if (!rec) throw new NotFoundException('Escalation record not found.');
    const told = Array.isArray(rec.whoWasTold) ? (rec.whoWasTold as object[]) : [];
    const actions = Array.isArray(rec.actionsTaken) ? (rec.actionsTaken as object[]) : [];
    return this.prisma.escalationRecord.update({
      where: { id },
      data: {
        status: rec.status === 'OPEN' ? 'ACKNOWLEDGED' : rec.status,
        whoWasTold: [
          ...told,
          { role: dto.toldRole, name: dto.toldPersonName, channel: dto.channel, toldAt: new Date().toISOString(), loggedBy: adminId },
        ],
        ...(dto.actionNote?.trim()
          ? {
              actionsTaken: [
                ...actions,
                { note: dto.actionNote.trim(), by: adminId, at: new Date().toISOString() },
              ],
            }
          : {}),
      },
    });
  }

  async resolveEscalation(id: string, dto: ResolveEscalationDto, adminId: string) {
    const rec = await this.prisma.escalationRecord.findUnique({ where: { id } });
    if (!rec) throw new NotFoundException('Escalation record not found.');
    const actions = Array.isArray(rec.actionsTaken) ? (rec.actionsTaken as object[]) : [];
    return this.prisma.escalationRecord.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolutionNote: dto.resolutionNote.trim(),
        resolvedById: adminId,
        resolvedAt: new Date(),
        actionsTaken: [...actions, { note: `Resolved: ${dto.resolutionNote.trim()}`, by: adminId, at: new Date().toISOString() }],
      },
    });
  }

  // ---------- 5. SANIDHYAM CIRCLE & MEMORY BOOK ----------

  async listCircles() {
    return this.prisma.sanidhyamCircle.findMany({
      orderBy: { eventDate: 'desc' },
      include: {
        participants: {
          include: {
            elderProfile: { select: { id: true, name: true, consentRecord: { select: { allowCircleGallery: true } } } },
          },
        },
      },
    });
  }

  async createCircle(dto: CreateCircleDto, adminId: string) {
    return this.prisma.sanidhyamCircle.create({
      data: {
        title: dto.title.trim(),
        eventDate: new Date(dto.eventDate),
        venue: dto.venue.trim(),
        capacity: dto.capacity ?? 6,
        description: dto.description.trim(),
        facilitatorName: dto.facilitatorName?.trim() || null,
        createdById: adminId,
      },
    });
  }

  async updateCircle(id: string, dto: UpdateCircleDto) {
    const circle = await this.prisma.sanidhyamCircle.findUnique({
      where: { id },
      include: { participants: { include: { elderProfile: { include: { consentRecord: true } } } } },
    });
    if (!circle) throw new NotFoundException('Circle event not found.');
    const confirmed = circle.participants.filter((p) => p.rsvpStatus !== 'DECLINED');
    const allHaveGalleryConsent =
      confirmed.length === 0 || confirmed.every((p) => Boolean(p.elderProfile.consentRecord?.allowCircleGallery));
    if (dto.galleryUrls && dto.galleryUrls.length > 0 && !allHaveGalleryConsent) {
      throw new BadRequestException(
        'Cannot publish Circle gallery photos until all participating elders have allowCircleGallery DPDP consent.',
      );
    }
    return this.prisma.sanidhyamCircle.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.galleryUrls ? { galleryUrls: dto.galleryUrls, photoConsentAllVerified: allHaveGalleryConsent } : {}),
      },
    });
  }

  async rsvpCircle(circleId: string, userId: string, dto: CircleRsvpDto) {
    const [circle, elder] = await Promise.all([
      this.prisma.sanidhyamCircle.findUnique({
        where: { id: circleId },
        include: { _count: { select: { participants: true } } },
      }),
      this.prisma.elderProfile.findUnique({ where: { id: dto.elderProfileId }, include: { requester: true } }),
    ]);
    if (!circle) throw new NotFoundException('Circle event not found.');
    if (!elder || elder.requester.userId !== userId) throw new NotFoundException('Elder not found.');

    const existing = await this.prisma.circleParticipant.findUnique({
      where: { circleId_elderProfileId: { circleId, elderProfileId: dto.elderProfileId } },
    });
    if (!existing && dto.rsvpStatus !== 'DECLINED' && circle._count.participants >= circle.capacity) {
      throw new BadRequestException(`This Sanidhyam Circle is capped at ${circle.capacity} seniors.`);
    }

    return this.prisma.circleParticipant.upsert({
      where: { circleId_elderProfileId: { circleId, elderProfileId: dto.elderProfileId } },
      update: { rsvpStatus: dto.rsvpStatus, transportNeeded: Boolean(dto.transportNeeded) },
      create: {
        circleId,
        elderProfileId: dto.elderProfileId,
        requesterUserId: userId,
        rsvpStatus: dto.rsvpStatus,
        transportNeeded: Boolean(dto.transportNeeded),
      },
    });
  }

  async listMemoryBook(elderId: string) {
    const [elder, entries, consent] = await Promise.all([
      this.prisma.elderProfile.findUnique({ where: { id: elderId }, select: { id: true, name: true, age: true } }),
      this.prisma.memoryBookEntry.findMany({ where: { elderProfileId: elderId }, orderBy: { entryDate: 'desc' } }),
      this.prisma.consentRecord.findUnique({ where: { elderProfileId: elderId } }),
    ]);
    if (!elder) throw new NotFoundException('Elder not found.');
    const allowBook = consent?.allowMemoryBook ?? true;
    const allowPhoto = Boolean(consent?.allowPhoto);
    return {
      elder,
      allowMemoryBook: allowBook,
      entries: allowBook
        ? entries.map((e) => ({ ...e, photoUrl: allowPhoto ? e.photoUrl : null }))
        : [],
    };
  }

  async addMemoryEntry(dto: CreateMemoryEntryDto, userId: string) {
    return this.prisma.memoryBookEntry.create({
      data: {
        elderProfileId: dto.elderProfileId,
        createdById: userId,
        title: dto.title.trim(),
        story: dto.story.trim(),
        quoteFromElder: dto.quoteFromElder?.trim() || null,
        photoUrl: dto.photoUrl?.trim() || null,
        approvedByElder: Boolean(dto.approvedByElder ?? true),
      },
    });
  }

  async buildMemoryBookPdf(elderId: string) {
    const data = await this.listMemoryBook(elderId);
    return buildSimplePdf(
      `Yearly Memory Book — ${data.elder.name}`,
      `Compiled stories & moments from Sanidhyam visits & Sanidhyam Circle (${data.entries.length} entries)`,
      data.entries.length === 0
        ? [{ heading: 'Memory Book', lines: ['No approved memory entries recorded yet or DPDP Memory Book consent is disabled.'] }]
        : data.entries.map((e) => ({
            heading: `${e.entryDate.toISOString().slice(0, 10)} · ${e.title}`,
            lines: [
              e.story,
              ...(e.quoteFromElder ? [`Quote shared: "${e.quoteFromElder}"`] : []),
            ],
          })),
    );
  }

  // ---------- 6. SAFETY CONTROLS, NURSE SIGN-OFF, DPDP & PILOT KPIs ----------

  async leaveVisitForSafety(shiftId: string, partnerId: string, dto: LeaveVisitSafetyDto) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true, partner: { select: { fullName: true } } },
    });
    if (!shift || shift.partnerId !== partnerId) throw new NotFoundException('Shift not found.');

    const updated = await this.prisma.$transaction(async (tx) => {
      const s = await tx.shift.update({
        where: { id: shiftId },
        data: {
          status: ShiftStatus.CANCELLED,
          safetyAborted: true,
          safetyAbortReason: dto.reason.trim(),
          notes: `Zero-penalty safety exit: ${dto.reason.trim()}`,
        },
      });
      await tx.escalationRecord.create({
        data: {
          careRequestId: shift.careRequestId,
          elderProfileId: shift.careRequest.elderProfileId,
          sourceType: 'SAFETY_ABORT',
          sourceId: shiftId,
          severity: 'HIGH',
          title: `Companion Used "Leave This Visit" Safety Exit`,
          description: `${shift.partner?.fullName || 'Companion'} exited visit safely with zero penalty: ${dto.reason.trim()}`,
          raisedById: partnerId,
          whoWasTold: [{ role: 'OPERATIONS_MANAGER', channel: 'IMMEDIATE_ALERT', toldAt: new Date().toISOString() }],
        },
      });
      return s;
    });

    await this.notifications.notifyAdmins({
      type: 'SAFETY_EXIT',
      title: `URGENT: Companion Left Visit for Safety`,
      body: `${shift.partner?.fullName || 'Companion'} used the zero-penalty safety exit on ${shift.careRequest.title}: ${dto.reason.trim()}`,
      link: '/admin/escalations',
      sendEmail: true,
      sendPush: true,
    });

    return { ok: true, zeroPenalty: true, shift: updated };
  }

  async nurseSignOffPartner(partnerId: string, dto: NurseSignOffDto, nurseId: string) {
    const profile = await this.prisma.partnerProfile.findUnique({ where: { userId: partnerId } });
    if (!profile) throw new NotFoundException('Sanidhyam Companion profile not found.');

    const visits = dto.supervisedVisitsCount ?? profile.supervisedVisitsCount;
    if (dto.grantSignOff && visits < 2) {
      throw new BadRequestException('Supervising Nurse sign-off requires at least 2 completed supervised visits.');
    }

    const updated = await this.prisma.partnerProfile.update({
      where: { userId: partnerId },
      data: {
        ...(dto.collegeName !== undefined ? { collegeName: dto.collegeName } : {}),
        ...(dto.courseYear !== undefined ? { courseYear: dto.courseYear } : {}),
        ...(dto.examDates !== undefined ? { examDates: dto.examDates as unknown as Prisma.InputJsonValue } : {}),
        ...(dto.supervisedVisitsCount !== undefined ? { supervisedVisitsCount: dto.supervisedVisitsCount } : {}),
        ...(dto.daylightOnly !== undefined ? { daylightOnly: dto.daylightOnly } : {}),
        ...(dto.trainingCompleted ? { trainingCompletedAt: new Date() } : {}),
        ...(dto.trainingNotes !== undefined ? { trainingNotes: dto.trainingNotes } : {}),
        ...(dto.grantSignOff ? { nurseSignOffById: nurseId, nurseSignOffAt: new Date() } : {}),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: nurseId,
        action: dto.grantSignOff ? 'COMPANION_NURSE_SIGNOFF' : 'COMPANION_TRAINING_UPDATED',
        targetType: 'PartnerProfile',
        targetId: updated.id,
        details: { supervisedVisitsCount: visits, grantSignOff: dto.grantSignOff },
      },
    });

    return updated;
  }

  async listSpotVisits() {
    return this.prisma.spotVisit.findMany({
      orderBy: { visitDate: 'desc' },
      include: {
        partner: { select: { id: true, fullName: true } },
        inspector: { select: { id: true, fullName: true, adminSubRole: true } },
      },
    });
  }

  async createSpotVisit(dto: CreateSpotVisitDto, inspectorId: string) {
    const visit = await this.prisma.spotVisit.create({
      data: {
        partnerId: dto.partnerId,
        careRequestId: dto.careRequestId || null,
        elderProfileId: dto.elderProfileId || null,
        inspectorUserId: inspectorId,
        cleanlinessOk: dto.cleanlinessOk,
        punctualityOk: dto.punctualityOk,
        elderComfortOk: dto.elderComfortOk,
        medicineRuleOk: dto.medicineRuleOk,
        scoreOutOf10: dto.scoreOutOf10,
        findings: dto.findings.trim(),
        actionRequired: dto.actionRequired?.trim() || null,
      },
      include: { partner: { select: { fullName: true } } },
    });

    if (!dto.medicineRuleOk || dto.scoreOutOf10 <= 5) {
      await this.prisma.escalationRecord.create({
        data: {
          careRequestId: dto.careRequestId || null,
          elderProfileId: dto.elderProfileId || null,
          sourceType: 'OTHER',
          sourceId: visit.id,
          severity: 'HIGH',
          title: `Spot Visit Concern: ${visit.partner.fullName} (Score ${dto.scoreOutOf10}/10)`,
          description: `${!dto.medicineRuleOk ? 'Medicine/Money compliance flag! ' : ''}${dto.findings.trim()}`,
          raisedById: inspectorId,
          whoWasTold: [{ role: 'OPERATIONS_MANAGER', channel: 'SPOT_VISIT_LOG', toldAt: new Date().toISOString() }],
        },
      });
    }

    return visit;
  }

  async createPrivateConcern(dto: CreatePrivateConcernDto, reporterId: string) {
    const concern = await this.prisma.privateConcern.create({
      data: {
        reporterUserId: reporterId,
        againstUserId: dto.againstUserId || null,
        careRequestId: dto.careRequestId || null,
        category: dto.category,
        subject: dto.subject.trim(),
        details: dto.details.trim(),
      },
    });

    await this.prisma.escalationRecord.create({
      data: {
        careRequestId: dto.careRequestId || null,
        sourceType: 'PRIVATE_CONCERN',
        sourceId: concern.id,
        severity: 'HIGH',
        title: `Confidential Concern (${dto.category}): ${dto.subject.trim()}`,
        description: 'Submitted confidentially directly to Operations Manager.',
        raisedById: reporterId,
        whoWasTold: [{ role: 'OPERATIONS_MANAGER', channel: 'CONFIDENTIAL_QUEUE', toldAt: new Date().toISOString() }],
      },
    });

    await this.notifications.notifyAdmins({
      type: 'PRIVATE_CONCERN',
      title: `Confidential Safety/Boundary Concern Filed`,
      body: `${dto.category}: ${dto.subject.trim()} (Operations Manager review only)`,
      link: '/admin/escalations',
    });

    return { ok: true, id: concern.id };
  }

  async listPrivateConcernsAdmin() {
    return this.prisma.privateConcern.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { id: true, fullName: true, role: true } },
        againstUser: { select: { id: true, fullName: true, role: true, status: true } },
      },
    });
  }

  async decideConcern(id: string, dto: DecideConcernDto, managerId: string) {
    const concern = await this.prisma.privateConcern.findUnique({ where: { id } });
    if (!concern) throw new NotFoundException('Private concern not found.');

    const updated = await this.prisma.$transaction(async (tx) => {
      const c = await tx.privateConcern.update({
        where: { id },
        data: {
          status: dto.status,
          managerNote: dto.managerNote?.trim() || null,
          handledById: managerId,
          handledAt: new Date(),
        },
      });
      if (dto.suspendSubject && concern.againstUserId) {
        await tx.user.update({
          where: { id: concern.againstUserId },
          data: { status: AccountStatus.SUSPENDED },
        });
      }
      return c;
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: managerId,
        action: dto.suspendSubject ? 'CONCERN_SUBJECT_SUSPENDED' : 'CONCERN_DECIDED',
        targetType: 'PrivateConcern',
        targetId: id,
      },
    });
    return updated;
  }

  async listRequesterConsents(userId: string) {
    const profile = await this.prisma.requesterProfile.findUnique({
      where: { userId },
      include: { elders: { where: { archivedAt: null }, include: { consentRecord: true } } },
    });
    if (!profile) return [];
    return profile.elders.map((e) => ({
      elderId: e.id,
      elderName: e.name,
      consent: e.consentRecord || {
        allowPhoto: false,
        allowVoiceNote: false,
        allowFamilySharing: true,
        allowMemoryBook: true,
        allowCircleGallery: false,
      },
    }));
  }

  async getOrUpdateConsent(elderId: string, userId: string, role: string, dto?: UpdateConsentDto) {
    const elder = await this.prisma.elderProfile.findUnique({
      where: { id: elderId },
      include: { requester: true, consentRecord: true },
    });
    if (!elder) throw new NotFoundException('Elder not found.');
    if (role !== 'ADMIN' && elder.requester.userId !== userId) throw new ForbiddenException('Access denied.');

    if (!dto) {
      return elder.consentRecord || { elderProfileId: elderId, allowPhoto: false, allowVoiceNote: false, allowFamilySharing: true, allowMemoryBook: false, allowCircleGallery: false };
    }

    const prevHistory = Array.isArray(elder.consentRecord?.history) ? (elder.consentRecord!.history as object[]) : [];
    const saved = await this.prisma.consentRecord.upsert({
      where: { elderProfileId: elderId },
      update: {
        allowPhoto: dto.allowPhoto,
        allowVoiceNote: dto.allowVoiceNote,
        allowFamilySharing: dto.allowFamilySharing,
        allowMemoryBook: dto.allowMemoryBook,
        allowCircleGallery: dto.allowCircleGallery,
        elderConfirmedVerbally: Boolean(dto.elderConfirmedVerbally ?? true),
        notes: dto.notes?.trim() || null,
        recordedByUserId: userId,
        history: [...prevHistory, { at: new Date().toISOString(), by: userId, ...dto }],
      },
      create: {
        elderProfileId: elderId,
        allowPhoto: dto.allowPhoto,
        allowVoiceNote: dto.allowVoiceNote,
        allowFamilySharing: dto.allowFamilySharing,
        allowMemoryBook: dto.allowMemoryBook,
        allowCircleGallery: dto.allowCircleGallery,
        elderConfirmedVerbally: Boolean(dto.elderConfirmedVerbally ?? true),
        notes: dto.notes?.trim() || null,
        recordedByUserId: userId,
        history: [{ at: new Date().toISOString(), by: userId, ...dto }],
      },
    });
    return saved;
  }

  async exportPersonalData(userId: string) {
    const [user, requests, agreements, subs, tickets] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          requesterProfile: { include: { elders: { include: { consentRecord: true } } } },
          partnerProfile: true,
        },
      }),
      this.prisma.careRequest.findMany({ where: { requesterUserId: userId } }),
      this.prisma.agreement.findMany({ where: { requesterUserId: userId } }),
      this.prisma.subscription.findMany({ where: { requesterUserId: userId }, include: { payments: true } }),
      this.prisma.supportTicket.findMany({ where: { userId } }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      act: 'Digital Personal Data Protection Act (India DPDP)',
      user,
      careRequests: requests,
      agreements,
      subscriptions: subs,
      supportTickets: tickets,
    };
  }

  async requestDataDeletion(userId: string, dto: DataDeleteRequestDto) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId,
        category: 'DPDP_DELETION_REQUEST',
        subject: 'Personal Data Erasure Request (DPDP Act)',
        message: dto.reason.trim(),
      },
    });
    await this.notifications.notifyAdmins({
      type: 'DPDP_DELETE_REQUEST',
      title: 'Personal Data Deletion Request Logged',
      body: `User ${userId} submitted a DPDP deletion request.`,
      link: '/admin/settings',
    });
    return { ok: true, ticketId: ticket.id };
  }

  async getPilotKpis() {
    const cfg = await this.settings.getAll();
    const [
      activeSubs,
      allOnboardings,
      totalShifts,
      onTimeAttendances,
      allAttendances,
      reviews,
      allPartners,
      activePartners,
      highSeverityIncidents,
      weeklyReportsCount,
    ] = await Promise.all([
      this.prisma.subscription.findMany({ where: { status: 'ACTIVE' }, include: { plan: true } }),
      this.prisma.familyOnboarding.findMany(),
      this.prisma.shift.count({ where: { status: { in: [ShiftStatus.COMPLETED, ShiftStatus.MISSED] } } }),
      this.prisma.attendance.count({ where: { status: 'ON_TIME' } }),
      this.prisma.attendance.count(),
      this.prisma.review.aggregate({ _avg: { rating: true }, _count: true }),
      this.prisma.user.count({ where: { role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED } }),
      this.prisma.user.count({
        where: { role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED, partnerProfile: { availabilityStatus: 'AVAILABLE' } },
      }),
      this.prisma.escalationRecord.count({ where: { severity: { in: ['HIGH', 'CRITICAL'] } } }),
      this.prisma.weeklyReport.count({ where: { status: 'PUBLISHED' } }),
    ]);

    const activeFamiliesCount = activeSubs.length;
    const eligibleForRenewal = allOnboardings.filter((o) => ['NINETY_DAY_REVIEW_DUE', 'RENEWED', 'CLOSED'].includes(o.stage)).length;
    const renewedCount = allOnboardings.filter((o) => o.stage === 'RENEWED').length;
    const renewalRatePct = eligibleForRenewal > 0 ? Math.round((renewedCount / eligibleForRenewal) * 100) : 100;
    const onTimeVisitPct = allAttendances > 0 ? Math.round((onTimeAttendances / allAttendances) * 100) : 100;
    const companionRetentionPct = allPartners > 0 ? Math.round((activePartners / allPartners) * 100) : 100;
    const mrrInr = activeSubs.reduce(
      (sum, s) => sum + (s.billingCycle === 'ANNUAL' ? Math.round(s.totalPayableInr / 12) : s.totalPayableInr),
      0,
    );

    const planMix: Record<string, number> = {};
    for (const s of activeSubs) {
      planMix[s.plan.code] = (planMix[s.plan.code] || 0) + 1;
    }

    return {
      pilotDistrict: cfg.cities[0] || 'Thiruvananthapuram',
      breakEvenTargetFamilies: cfg.breakEvenFamilies,
      activeFamilies: activeFamiliesCount,
      familiesGapToBreakEven: Math.max(0, cfg.breakEvenFamilies - activeFamiliesCount),
      mrrInr,
      planMix,
      renewalRatePct,
      renewalGoalPct: 70,
      onTimeVisitPct,
      onTimeGoalPct: 95,
      avgFamilyScoreOutOf10: Number((reviews._avg.rating || 0).toFixed(1)),
      familyScoreGoalOutOf10: 8,
      reviewsCount: reviews._count,
      companionRetentionPct,
      companionRetentionGoalPct: 75,
      seriousSafetyIncidents: highSeverityIncidents,
      safetyGoal: 0,
      publishedWeeklyReports: weeklyReportsCount,
      totalCompletedOrMissedShifts: totalShifts,
    };
  }
}
