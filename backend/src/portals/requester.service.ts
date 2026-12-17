import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CareRequestStatus,
  ComplaintStatus,
  Prisma,
  ShiftStatus,
} from '@prisma/client';
import { buildSimplePdf } from '../common/pdf.service';
import { generateShiftWindows } from '../common/shifts.helper';
import { assertCareRequestTransition } from '../common/state-machines';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SettingsService } from '../settings/settings.service';
import { createSignedUrlPath } from '../uploads/uploads.module';

@Injectable()
export class RequesterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  private async ensureProfile(userId: string) {
    let profile = await this.prisma.requesterProfile.findUnique({ where: { userId } });
    if (!profile) {
      profile = await this.prisma.requesterProfile.create({
        data: { userId, city: 'Thiruvananthapuram' },
      });
    }
    return profile;
  }

  async getDashboard(requesterId: string) {
    const profile = await this.ensureProfile(requesterId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 86400_000);

    const [elders, requests, todayShifts, upcomingShifts, addonBookings, latestLogs, incidents, notifications] =
      await Promise.all([
        this.prisma.elderProfile.findMany({
          where: { requesterId: profile.id, archivedAt: null },
          include: { medicineSchedules: { where: { active: true } } },
        }),
        this.prisma.careRequest.findMany({
          where: { requesterUserId: requesterId },
          orderBy: { createdAt: 'desc' },
          include: {
            assignedPartner: {
              select: {
                id: true,
                fullName: true,
                phone: true,
                partnerProfile: { select: { city: true, skills: true, ratingAvg: true } },
              },
            },
            elderProfile: true,
          },
        }),
        this.prisma.shift.findMany({
          where: { careRequest: { requesterUserId: requesterId }, date: { gte: today, lt: tomorrow } },
          include: {
            careRequest: { select: { id: true, title: true } },
            partner: { select: { fullName: true } },
            attendance: true,
          },
        }),
        this.prisma.shift.findMany({
          where: {
            careRequest: { requesterUserId: requesterId },
            date: { gte: today },
            status: { in: [ShiftStatus.SCHEDULED, ShiftStatus.NEEDS_REPLACEMENT] },
          },
          orderBy: { startTime: 'asc' },
          take: 6,
          include: { careRequest: { select: { id: true, title: true } }, partner: { select: { fullName: true } } },
        }),
        this.prisma.addonBooking.findMany({
          where: { requesterUserId: requesterId, status: { not: 'CANCELLED' } },
          orderBy: { scheduledAt: 'asc' },
          take: 10,
          include: { addon: true, provider: true, elderProfile: { select: { name: true } } },
        }),
        this.prisma.careLog.findMany({
          where: { careRequest: { requesterUserId: requesterId }, isDraft: false },
          orderBy: { submittedAt: 'desc' },
          take: 3,
          include: { partner: { select: { fullName: true } }, elderProfile: { select: { name: true } } },
        }),
        this.prisma.incident.findMany({
          where: { careRequest: { requesterUserId: requesterId }, status: { not: 'RESOLVED' } },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
        this.prisma.notification.findMany({
          where: { userId: requesterId },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
      ]);

    // Privacy filter: reveal partner phone only once partner ACCEPTED / ACTIVE
    const safeRequests = requests.map((r) => {
      const unlocked = ['ACCEPTED', 'ACTIVE', 'PAUSED', 'COMPLETED'].includes(r.status);
      return {
        ...r,
        assignedPartner: r.assignedPartner
          ? {
              ...r.assignedPartner,
              phone: unlocked ? r.assignedPartner.phone : null,
            }
          : null,
      };
    });

    return {
      profile: { ...profile, elders },
      requests: safeRequests,
      todayShifts,
      upcomingShifts,
      addonBookings,
      latestLogs,
      openIncidents: incidents,
      notifications,
    };
  }

  async listElders(requesterId: string) {
    const profile = await this.ensureProfile(requesterId);
    return this.prisma.elderProfile.findMany({
      where: { requesterId: profile.id, archivedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { medicineSchedules: { where: { active: true }, orderBy: { createdAt: 'asc' } } },
    });
  }

  async createElder(
    requesterId: string,
    dto: {
      name: string;
      age: number;
      gender: string;
      healthSummary: string;
      mobilityLevel: string;
      medications?: string;
      allergies?: string;
      dietNotes?: string;
      preferredLanguage?: string;
      doctorName?: string;
      doctorPhone?: string;
      hospitalName?: string;
      emergencyContact: string;
    },
  ) {
    const profile = await this.ensureProfile(requesterId);
    return this.prisma.elderProfile.create({
      data: { requesterId: profile.id, ...dto },
      include: { medicineSchedules: true },
    });
  }

  async updateElder(
    elderId: string,
    requesterId: string,
    dto: Partial<{
      name: string;
      age: number;
      gender: string;
      healthSummary: string;
      mobilityLevel: string;
      medications: string;
      allergies: string;
      dietNotes: string;
      preferredLanguage: string;
      doctorName: string;
      doctorPhone: string;
      hospitalName: string;
      emergencyContact: string;
      archived: boolean;
    }>,
  ) {
    const profile = await this.ensureProfile(requesterId);
    const elder = await this.prisma.elderProfile.findUnique({ where: { id: elderId } });
    if (!elder || elder.requesterId !== profile.id) throw new NotFoundException('Elder profile not found.');

    const { archived, ...fields } = dto;
    return this.prisma.elderProfile.update({
      where: { id: elderId },
      data: {
        ...fields,
        ...(archived ? { archivedAt: new Date() } : {}),
      },
      include: { medicineSchedules: true },
    });
  }

  async addMedicineSchedule(
    elderId: string,
    requesterId: string,
    dto: { name: string; dosage: string; timesOfDay: string[]; instructions?: string },
  ) {
    const profile = await this.ensureProfile(requesterId);
    const elder = await this.prisma.elderProfile.findUnique({ where: { id: elderId } });
    if (!elder || elder.requesterId !== profile.id) throw new NotFoundException('Elder profile not found.');

    return this.prisma.medicineSchedule.create({
      data: {
        elderProfileId: elderId,
        name: dto.name.trim(),
        dosage: dto.dosage.trim(),
        timesOfDay: dto.timesOfDay,
        instructions: dto.instructions?.trim(),
      },
    });
  }

  async createCareRequest(
    requesterId: string,
    dto: {
      elderProfileId?: string;
      title: string;
      serviceTypes: string[];
      city: string;
      urgency?: string;
      scheduleType: string;
      workingDays?: string[];
      shiftStartTime?: string;
      shiftEndTime?: string;
      hoursPerDay?: number;
      startDate?: string;
      endDate?: string;
      budgetInr?: number;
      serviceAddress: string;
      latitude?: number;
      longitude?: number;
      languagePref?: string;
      genderPref?: string;
      notes?: string;
      isDraft?: boolean;
      planCode?: string;
    },
  ) {
    const start = dto.startDate ? new Date(dto.startDate) : new Date();
    const end = dto.endDate ? new Date(dto.endDate) : null;
    const req = await this.prisma.careRequest.create({
      data: {
        requesterUserId: requesterId,
        elderProfileId: dto.elderProfileId || null,
        planCode: dto.planCode || null,
        title: dto.title.trim(),
        serviceTypes: dto.serviceTypes,
        city: dto.city.trim(),
        urgency: dto.urgency || 'NORMAL',
        scheduleType: dto.scheduleType,
        workingDays: dto.workingDays && dto.workingDays.length > 0 ? dto.workingDays : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        shiftStartTime: dto.shiftStartTime || '09:00',
        shiftEndTime: dto.shiftEndTime || '18:00',
        hoursPerDay: dto.hoursPerDay ?? 8,
        startDate: start,
        endDate: end,
        budgetInr: dto.budgetInr,
        serviceAddress: dto.serviceAddress.trim(),
        latitude: dto.latitude,
        longitude: dto.longitude,
        languagePref: dto.languagePref,
        genderPref: dto.genderPref,
        notes: dto.notes?.trim(),
        isDraft: Boolean(dto.isDraft),
        status: CareRequestStatus.SUBMITTED,
        statusHistory: [{ status: 'SUBMITTED', at: new Date().toISOString(), by: requesterId }],
      },
    });

    if (!req.isDraft) {
      await this.prisma.familyOnboarding.upsert({
        where: { careRequestId: req.id },
        update: {},
        create: {
          requesterUserId: requesterId,
          careRequestId: req.id,
          stage: 'LEAD',
          stageHistory: [{ stage: 'LEAD', at: new Date().toISOString(), note: 'Submitted Care Request' }],
        },
      });
      await this.notifications.notifyAdmins({
        type: 'NEW_CARE_REQUEST',
        title: `New Care Request: ${req.title}`,
        body: `${req.city} · ${req.serviceTypes.join(', ')}`,
        link: `/admin/care-requests/${req.id}`,
        sendEmail: true,
      });
    }
    return req;
  }

  async editCareRequest(
    id: string,
    requesterId: string,
    dto: Partial<{
      title: string;
      serviceTypes: string[];
      scheduleType: string;
      workingDays: string[];
      shiftStartTime: string;
      shiftEndTime: string;
      serviceAddress: string;
      latitude: number;
      longitude: number;
      notes: string;
      isDraft: boolean;
    }>,
  ) {
    const req = await this.prisma.careRequest.findUnique({ where: { id } });
    if (!req || req.requesterUserId !== requesterId) throw new NotFoundException('Care request not found.');
    if (!req.isDraft && req.status !== CareRequestStatus.SUBMITTED && req.status !== CareRequestStatus.UNDER_REVIEW) {
      throw new BadRequestException('Requests can only be edited while Draft, Submitted, or Under Review.');
    }
    return this.prisma.careRequest.update({ where: { id }, data: dto });
  }

  async getRequestDetail(id: string, requesterId: string) {
    const req = await this.prisma.careRequest.findUnique({
      where: { id },
      include: {
        elderProfile: true,
        assignedPartner: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            partnerProfile: { select: { city: true, skills: true, languages: true, ratingAvg: true, experienceYears: true } },
          },
        },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: { partner: { select: { fullName: true } } },
        },
        shifts: { orderBy: { date: 'asc' }, include: { attendance: true, careLog: { select: { id: true, isDraft: true, submittedAt: true } } } },
        reviews: true,
      },
    });
    if (!req || req.requesterUserId !== requesterId) throw new NotFoundException('Care request not found.');

    const unlocked = ['ACCEPTED', 'ACTIVE', 'PAUSED', 'COMPLETED'].includes(req.status);
    let partnerDocs: { id: string; title: string; type: string; signedUrl: string }[] = [];
    if (unlocked && req.assignedPartnerId) {
      const rawDocs = await this.prisma.document.findMany({ where: { ownerUserId: req.assignedPartnerId } });
      partnerDocs = rawDocs.map((d) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        signedUrl: createSignedUrlPath(d.id),
      }));
    }

    return {
      ...req,
      assignedPartner: req.assignedPartner
        ? { ...req.assignedPartner, phone: unlocked ? req.assignedPartner.phone : null }
        : null,
      partnerDocs,
    };
  }

  async requesterTransition(
    id: string,
    requesterId: string,
    action: 'CANCEL' | 'PAUSE' | 'RESUME' | 'EXTEND',
    reason?: string,
    extensionEndDate?: string,
  ) {
    const req = await this.prisma.careRequest.findUnique({ where: { id } });
    if (!req || req.requesterUserId !== requesterId) throw new NotFoundException('Care request not found.');

    if (action === 'CANCEL') {
      if (req.status === CareRequestStatus.COMPLETED || req.status === CareRequestStatus.CANCELLED) {
        throw new BadRequestException(`Cannot cancel when request is ${req.status}.`);
      }
      if (!reason || reason.trim().length < 3) {
        throw new BadRequestException('Cancellation reason is required.');
      }
      assertCareRequestTransition(req.status, CareRequestStatus.CANCELLED);
      const updated = await this.prisma.$transaction(async (tx) => {
        const u = await tx.careRequest.update({
          where: { id },
          data: { status: CareRequestStatus.CANCELLED, cancellationReason: reason.trim() },
        });
        await tx.shift.updateMany({
          where: { careRequestId: id, status: ShiftStatus.SCHEDULED },
          data: { status: ShiftStatus.CANCELLED },
        });
        return u;
      });
      await this.notifications.notifyAdmins({
        type: 'REQUEST_CANCELLED',
        title: `Family Cancelled Request: ${req.title}`,
        body: `Reason: ${reason.trim()}`,
        link: `/admin/care-requests/${id}`,
      });
      return updated;
    }

    if (action === 'PAUSE') {
      assertCareRequestTransition(req.status, CareRequestStatus.PAUSED);
      return this.prisma.$transaction(async (tx) => {
        const u = await tx.careRequest.update({
          where: { id },
          data: { status: CareRequestStatus.PAUSED, pauseReason: reason?.trim() || 'Paused by family' },
        });
        await tx.shift.updateMany({
          where: { careRequestId: id, status: ShiftStatus.SCHEDULED, date: { gt: new Date() } },
          data: { status: ShiftStatus.CANCELLED },
        });
        return u;
      });
    }

    if (action === 'RESUME') {
      assertCareRequestTransition(req.status, CareRequestStatus.ACTIVE);
      const windows = generateShiftWindows({
        startDate: new Date(),
        endDate: req.endDate,
        workingDays: req.workingDays,
        shiftStartTime: req.shiftStartTime,
        shiftEndTime: req.shiftEndTime,
      });
      return this.prisma.$transaction(async (tx) => {
        const u = await tx.careRequest.update({ where: { id }, data: { status: CareRequestStatus.ACTIVE } });
        if (req.assignedPartnerId && windows.length > 0) {
          await tx.shift.createMany({
            data: windows.map((w) => ({
              careRequestId: id,
              partnerId: req.assignedPartnerId!,
              date: w.date,
              startTime: w.startTime,
              endTime: w.endTime,
              status: ShiftStatus.SCHEDULED,
            })),
          });
        }
        return u;
      });
    }

    // EXTEND: allowed when ACTIVE and within 7 days of endDate
    if (req.status !== CareRequestStatus.ACTIVE) {
      throw new BadRequestException('Extension can be requested only for ACTIVE requests.');
    }
    if (req.endDate) {
      const daysRemaining = Math.ceil((req.endDate.getTime() - Date.now()) / 86400_000);
      if (daysRemaining > 7) {
        throw new BadRequestException(`Extension unlocks within 7 days of end date (${daysRemaining} days left).`);
      }
    }
    if (!extensionEndDate) throw new BadRequestException('New end date is required.');
    const nextEnd = new Date(extensionEndDate);
    const updated = await this.prisma.careRequest.update({
      where: { id },
      data: { endDate: nextEnd, extensionRequestedEndDate: nextEnd, extensionStatus: 'APPROVED' },
    });
    if (req.assignedPartnerId) {
      const windows = generateShiftWindows({
        startDate: req.endDate || new Date(),
        endDate: nextEnd,
        workingDays: req.workingDays,
        shiftStartTime: req.shiftStartTime,
        shiftEndTime: req.shiftEndTime,
      });
      if (windows.length > 0) {
        await this.prisma.shift.createMany({
          data: windows.map((w) => ({
            careRequestId: id,
            partnerId: req.assignedPartnerId!,
            date: w.date,
            startTime: w.startTime,
            endTime: w.endTime,
            status: ShiftStatus.SCHEDULED,
          })),
        });
      }
    }
    return updated;
  }

  async getReportsAndVitals(requesterId: string) {
    const [logs, vitals, medicineLogs] = await Promise.all([
      this.prisma.careLog.findMany({
        where: { careRequest: { requesterUserId: requesterId }, isDraft: false },
        orderBy: { submittedAt: 'desc' },
        take: 40,
        include: {
          partner: { select: { fullName: true } },
          elderProfile: { select: { id: true, name: true } },
          careRequest: { select: { id: true, title: true } },
          shift: { select: { date: true } },
        },
      }),
      this.prisma.vitalRecord.findMany({
        where: { elderProfile: { requester: { userId: requesterId } } },
        orderBy: { recordedAt: 'desc' },
        take: 30,
        include: { elderProfile: { select: { name: true } } },
      }),
      this.prisma.medicineLog.findMany({
        where: { elderProfile: { requester: { userId: requesterId } } },
        orderBy: { recordedAt: 'desc' },
        take: 100,
      }),
    ]);

    const givenCount = medicineLogs.filter((m) =>
      ['GIVEN', 'REMINDED', 'OBSERVED', 'ADMINISTERED_AS_PRESCRIBED'].includes(m.status),
    ).length;
    const adherencePct =
      medicineLogs.length > 0 ? Math.round((givenCount / medicineLogs.length) * 100) : 100;

    return { logs, vitals, adherencePct, totalMedicineLogs: medicineLogs.length };
  }

  async exportCareReportPdf(requesterId: string, period: 'daily' | 'weekly' | 'monthly'): Promise<Buffer> {
    const days = period === 'daily' ? 1 : period === 'weekly' ? 7 : 30;
    const since = new Date(Date.now() - days * 86400_000);
    const logs = await this.prisma.careLog.findMany({
      where: {
        careRequest: { requesterUserId: requesterId },
        isDraft: false,
        submittedAt: { gte: since },
      },
      orderBy: { submittedAt: 'desc' },
      include: {
        elderProfile: { select: { name: true } },
        partner: { select: { fullName: true } },
      },
    });

    return buildSimplePdf(
      `Elder Care Report (${period.toUpperCase()})`,
      `Generated on ${new Date().toLocaleString()} · ${logs.length} care log(s)`,
      logs.length === 0
        ? [{ heading: 'Summary', lines: ['No submitted daily care logs in this period.'] }]
        : logs.map((l) => {
            const v = (l.vitals as Record<string, unknown> | null) || {};
            return {
              heading: `${l.elderProfile?.name || 'Elder'} — ${l.submittedAt ? new Date(l.submittedAt).toLocaleDateString() : ''} (Partner: ${l.partner.fullName})`,
              lines: [
                `Mood: ${l.mood || 'Calm'} | Hydration: ${l.hydrationMl || 0} ml | Hygiene Completed: ${l.hygieneCompleted ? 'Yes' : 'No'}`,
                `Vitals: BP ${v.bpSystolic || '--'}/${v.bpDiastolic || '--'} mmHg, Sugar ${v.sugarMgDl || '--'} mg/dL, SpO2 ${v.spo2Pct || '--'}%`,
                `Mobility: ${l.mobilityNotes || 'Normal'}`,
                `Notes: ${l.notes || 'None'}`,
              ],
            };
          }),
    );
  }

  async submitReview(
    requesterId: string,
    dto: { careRequestId: string; rating: number; comment?: string },
  ) {
    if (dto.rating < 1 || dto.rating > 10) {
      throw new BadRequestException('Satisfaction score must be between 1 and 10.');
    }
    const req = await this.prisma.careRequest.findUnique({
      where: { id: dto.careRequestId },
      include: {
        assignments: { where: { status: { in: ['ACTIVE', 'COMPLETED'] } }, orderBy: { createdAt: 'desc' }, take: 1 },
        shifts: { where: { status: ShiftStatus.COMPLETED }, take: 1 },
      },
    });
    if (!req || req.requesterUserId !== requesterId) throw new NotFoundException('Care request not found.');
    if (req.shifts.length === 0) {
      throw new BadRequestException('You can review the Sanidhyam Companion only after at least one completed shift.');
    }
    const assignment = req.assignments[0];
    if (!assignment) throw new BadRequestException('No active assignment found to review.');

    const reviewMonth = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const exists = await this.prisma.review.findUnique({
      where: { assignmentId_reviewMonth: { assignmentId: assignment.id, reviewMonth } },
    });
    if (exists) {
      throw new ConflictException(`You have already submitted a review for ${reviewMonth} on this assignment.`);
    }

    const review = await this.prisma.review.create({
      data: {
        careRequestId: req.id,
        assignmentId: assignment.id,
        requesterId,
        partnerId: assignment.partnerId,
        rating: dto.rating,
        comment: dto.comment?.trim(),
        reviewMonth,
      },
    });

    const agg = await this.prisma.review.aggregate({
      where: { partnerId: assignment.partnerId, hidden: false },
      _avg: { rating: true },
    });
    await this.prisma.partnerProfile.updateMany({
      where: { userId: assignment.partnerId },
      data: { ratingAvg: Number((agg._avg.rating || dto.rating).toFixed(2)) },
    });

    await this.notifications.notify({
      userIds: [assignment.partnerId],
      type: 'NEW_REVIEW',
      title: `New ${dto.rating}/10 Family Satisfaction Score`,
      body: dto.comment?.trim() || 'A family shared a satisfaction rating for your visits.',
      link: '/partner/incidents',
    });

    if (dto.rating <= 6) {
      await this.notifications.notifyAdmins({
        type: 'LOW_RATING_ALERT',
        title: `Below-Target Satisfaction Score (${dto.rating}/10)`,
        body: `Care Request "${req.title}" received ${dto.rating}/10 (pilot target >= 8/10). Follow-up recommended.`,
        link: '/admin/complaints',
        sendEmail: true,
      });
    }
    return review;
  }

  async fileComplaintOrPartnerChange(
    requesterId: string,
    dto: { careRequestId?: string; category: string; subject: string; description: string },
  ) {
    let againstUserId: string | null = null;
    if (dto.careRequestId) {
      const req = await this.prisma.careRequest.findUnique({ where: { id: dto.careRequestId } });
      if (!req || req.requesterUserId !== requesterId) throw new ForbiddenException('Access denied.');
      againstUserId = req.assignedPartnerId;
    }

    const comp = await this.prisma.complaint.create({
      data: {
        careRequestId: dto.careRequestId ?? null,
        filedById: requesterId,
        againstUserId,
        category: dto.category || 'SERVICE_QUALITY',
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        status: ComplaintStatus.OPEN,
      },
    });

    await this.notifications.notifyAdmins({
      type: 'NEW_COMPLAINT',
      title: `${dto.category === 'PARTNER_CHANGE' ? 'Partner Change Request' : 'New Complaint'}: ${comp.subject}`,
      body: dto.description.trim(),
      link: '/admin/complaints',
      sendEmail: true,
    });
    return comp;
  }

  async getDocumentsAndInvoices(requesterId: string) {
    const cfg = await this.settings.getAll();
    const [ownDocs, invoices, acceptedRequests] = await Promise.all([
      this.prisma.document.findMany({ where: { ownerUserId: requesterId }, orderBy: { createdAt: 'desc' } }),
      this.prisma.invoice.findMany({
        where: { requesterUserId: requesterId },
        orderBy: { createdAt: 'desc' },
        include: { careRequest: { select: { title: true } } },
      }),
      this.prisma.careRequest.findMany({
        where: {
          requesterUserId: requesterId,
          status: { in: [CareRequestStatus.ACCEPTED, CareRequestStatus.ACTIVE, CareRequestStatus.PAUSED, CareRequestStatus.COMPLETED] },
          assignedPartnerId: { not: null },
        },
        select: { assignedPartnerId: true },
      }),
    ]);

    const partnerIds = Array.from(new Set(acceptedRequests.map((r) => r.assignedPartnerId).filter(Boolean) as string[]));
    const partnerDocs = partnerIds.length
      ? await this.prisma.document.findMany({ where: { ownerUserId: { in: partnerIds } } })
      : [];

    return {
      billingEnabled: cfg.billingEnabled,
      ownDocs: ownDocs.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) })),
      partnerDocs: partnerDocs.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) })),
      invoices,
    };
  }
}
