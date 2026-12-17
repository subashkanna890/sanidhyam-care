import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  AssignmentStatus,
  CareRequestStatus,
  LeaveStatus,
  Prisma,
  ShiftStatus,
} from '@prisma/client';
import { generateShiftWindows } from '../common/shifts.helper';
import {
  evaluateCheckInWindow,
  evaluateVitals,
  haversineDistanceMeters,
} from '../common/state-machines';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SettingsService } from '../settings/settings.service';
import { createSignedUrlPath } from '../uploads/uploads.module';
import { CareLogPayloadDto } from './portals.dto';

@Injectable()
export class PartnerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getDashboard(partnerId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today.getTime() + 86400_000);
    const cfg = await this.settings.getAll();

    const [profile, todayShifts, nextShifts, pendingOffers, leaveBalances, monthAtt, notifications] =
      await Promise.all([
        this.prisma.partnerProfile.findUnique({ where: { userId: partnerId } }),
        this.prisma.shift.findMany({
          where: { partnerId, date: { gte: today, lt: tomorrow } },
          orderBy: { startTime: 'asc' },
          include: {
            careRequest: {
              select: {
                id: true,
                title: true,
                serviceAddress: true,
                city: true,
                latitude: true,
                longitude: true,
                elderProfile: { select: { id: true, name: true, age: true, mobilityLevel: true } },
              },
            },
            attendance: true,
            careLog: { select: { id: true, isDraft: true, submittedAt: true } },
          },
        }),
        this.prisma.shift.findMany({
          where: { partnerId, date: { gte: tomorrow }, status: ShiftStatus.SCHEDULED },
          orderBy: { startTime: 'asc' },
          take: 5,
          include: { careRequest: { select: { id: true, title: true, city: true, serviceAddress: true } } },
        }),
        this.prisma.assignment.findMany({
          where: { partnerId, status: AssignmentStatus.OFFERED },
          include: {
            careRequest: {
              select: {
                id: true,
                title: true,
                city: true,
                scheduleType: true,
                serviceTypes: true,
                elderProfile: { select: { age: true, gender: true, mobilityLevel: true } },
              },
            },
          },
        }),
        this.prisma.leaveBalance.findMany({
          where: { userId: partnerId, year: today.getFullYear() },
          include: { leaveType: true },
        }),
        this.prisma.attendance.findMany({
          where: {
            partnerId,
            createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) },
          },
        }),
        this.prisma.notification.findMany({
          where: { userId: partnerId },
          orderBy: { createdAt: 'desc' },
          take: 10,
        }),
      ]);

    const now = new Date();
    const enrichedToday = todayShifts.map((s) => ({
      ...s,
      checkInWindow: evaluateCheckInWindow(
        s.startTime,
        now,
        cfg.checkInOpenBeforeMinutes,
        cfg.checkInCloseAfterMinutes,
        cfg.graceMinutes,
      ),
      geofenceRadiusMeters: cfg.geofenceRadiusMeters,
    }));

    return {
      profile,
      settings: {
        geofenceRadiusMeters: cfg.geofenceRadiusMeters,
        requireCheckInSelfie: cfg.requireCheckInSelfie,
      },
      todayShifts: enrichedToday,
      nextShifts,
      pendingOffers,
      leaveBalances,
      monthlySummary: {
        onTime: monthAtt.filter((a) => a.status === 'ON_TIME' || a.status === 'MANUAL_APPROVED').length,
        late: monthAtt.filter((a) => a.status === 'LATE').length,
        absent: monthAtt.filter((a) => a.status === 'ABSENT').length,
        workedHours: Number(
          (monthAtt.reduce((acc, a) => acc + a.workedMinutes, 0) / 60).toFixed(1),
        ),
      },
      notifications,
    };
  }

  async listOffers(partnerId: string) {
    return this.prisma.assignment.findMany({
      where: { partnerId },
      orderBy: { offeredAt: 'desc' },
      include: {
        careRequest: {
          select: {
            id: true,
            title: true,
            city: true,
            scheduleType: true,
            workingDays: true,
            shiftStartTime: true,
            shiftEndTime: true,
            serviceTypes: true,
            elderProfile: { select: { age: true, gender: true, mobilityLevel: true, healthSummary: true } },
          },
        },
      },
    });
  }

  async respondOffer(
    assignmentId: string,
    partnerId: string,
    accept: boolean,
    declineReason?: string,
  ) {
    const offer = await this.prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: { careRequest: true, partner: { select: { fullName: true } } },
    });
    if (!offer || offer.partnerId !== partnerId) {
      throw new NotFoundException('Assignment offer not found.');
    }
    if (offer.status !== AssignmentStatus.OFFERED) {
      throw new BadRequestException(`Offer already processed (${offer.status}).`);
    }
    if (!accept && (!declineReason || declineReason.trim().length < 3)) {
      throw new BadRequestException('A decline reason (min 3 characters) is required.');
    }

    if (!accept) {
      const updated = await this.prisma.$transaction(async (tx) => {
        const dec = await tx.assignment.update({
          where: { id: assignmentId },
          data: {
            status: AssignmentStatus.DECLINED,
            declineReason: declineReason!.trim(),
            respondedAt: new Date(),
          },
        });
        await tx.careRequest.update({
          where: { id: offer.careRequestId },
          data: { status: CareRequestStatus.UNDER_REVIEW, assignedPartnerId: null },
        });
        return dec;
      });
      await this.notifications.notifyAdmins({
        type: 'OFFER_DECLINED',
        title: `Offer Declined: ${offer.careRequest.title}`,
        body: `${offer.partner.fullName} declined: ${declineReason}`,
        link: `/admin/care-requests/${offer.careRequestId}`,
        sendEmail: true,
      });
      return updated;
    }

    // Accept offer & automatically generate shifts
    const windows = generateShiftWindows({
      startDate: offer.careRequest.startDate,
      endDate: offer.careRequest.endDate,
      workingDays: offer.careRequest.workingDays,
      shiftStartTime: offer.careRequest.shiftStartTime,
      shiftEndTime: offer.careRequest.shiftEndTime,
    });

    const accepted = await this.prisma.$transaction(async (tx) => {
      const a = await tx.assignment.update({
        where: { id: assignmentId },
        data: { status: AssignmentStatus.ACTIVE, respondedAt: new Date() },
      });
      await tx.careRequest.update({
        where: { id: offer.careRequestId },
        data: { status: CareRequestStatus.ACTIVE, assignedPartnerId: partnerId },
      });
      if (windows.length > 0) {
        await tx.shift.createMany({
          data: windows.map((w) => ({
            careRequestId: offer.careRequestId,
            assignmentId,
            partnerId,
            date: w.date,
            startTime: w.startTime,
            endTime: w.endTime,
            status: ShiftStatus.SCHEDULED,
          })),
        });
      }
      return a;
    });

    await Promise.all([
      this.notifications.notifyAdmins({
        type: 'OFFER_ACCEPTED',
        title: `Assignment Accepted: ${offer.careRequest.title}`,
        body: `${offer.partner.fullName} accepted and ${windows.length} shift(s) were generated.`,
        link: `/admin/care-requests/${offer.careRequestId}`,
      }),
      this.notifications.notify({
        userIds: [offer.careRequest.requesterUserId],
        type: 'PARTNER_ACCEPTED',
        title: 'Sanidhyam Companion Confirmed!',
        body: `${offer.partner.fullName} accepted your Care Request. View schedule and contact details now.`,
        link: `/requester/requests/${offer.careRequestId}`,
        sendEmail: true,
        sendPush: true,
      }),
    ]);

    return { assignment: accepted, shiftsGenerated: windows.length };
  }

  async listActiveClients(partnerId: string) {
    // Privacy rule: reveal elder health details, address & emergency contacts ONLY for ACCEPTED/ACTIVE assignments
    return this.prisma.careRequest.findMany({
      where: {
        assignedPartnerId: partnerId,
        status: { in: [CareRequestStatus.ACTIVE, CareRequestStatus.ACCEPTED] },
      },
      include: {
        requesterUser: { select: { id: true, fullName: true, phone: true } },
        elderProfile: { include: { medicineSchedules: { where: { active: true } } } },
        shifts: { orderBy: { startTime: 'asc' }, take: 5 },
      },
    });
  }

  async listSchedule(partnerId: string) {
    return this.prisma.shift.findMany({
      where: { partnerId },
      orderBy: { startTime: 'desc' },
      take: 60,
      include: {
        careRequest: {
          select: {
            id: true,
            title: true,
            serviceAddress: true,
            city: true,
            latitude: true,
            longitude: true,
            serviceTypes: true,
            elderProfile: { select: { id: true, name: true } },
          },
        },
        attendance: true,
        careLog: { select: { id: true, isDraft: true, submittedAt: true, editableUntil: true } },
      },
    });
  }

  async checkIn(
    shiftId: string,
    partnerId: string,
    dto: { latitude: number; longitude: number; accuracyM: number; isMock?: boolean; deviceInfo?: string; selfieUrl?: string },
  ) {
    if (dto.isMock) {
      throw new BadRequestException({ code: 'MOCK_LOCATION_REJECTED', message: 'Mock GPS locations are not permitted.' });
    }
    const cfg = await this.settings.getAll();
    if (dto.accuracyM > 100) {
      throw new BadRequestException({
        code: 'LOW_GPS_ACCURACY',
        message: `GPS accuracy (${Math.round(dto.accuracyM)} m) must be 100 m or better.`,
      });
    }

    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true, attendance: true, partner: { select: { fullName: true } } },
    });
    if (!shift || shift.partnerId !== partnerId) {
      throw new NotFoundException('Shift not found.');
    }
    if (shift.attendance?.checkInAt) {
      throw new ConflictException({ code: 'ALREADY_CHECKED_IN', message: 'Already checked in for this shift.' });
    }
    if (shift.status !== ShiftStatus.SCHEDULED) {
      throw new BadRequestException(`Cannot check in when shift status is ${shift.status}.`);
    }

    const win = evaluateCheckInWindow(
      shift.startTime,
      new Date(),
      cfg.checkInOpenBeforeMinutes,
      cfg.checkInCloseAfterMinutes,
      cfg.graceMinutes,
    );
    if (!win.allowed) {
      throw new BadRequestException({ code: 'OUTSIDE_CHECKIN_WINDOW', message: win.reason });
    }

    let distanceM = 0;
    if (shift.careRequest.latitude != null && shift.careRequest.longitude != null) {
      distanceM = haversineDistanceMeters(
        dto.latitude,
        dto.longitude,
        shift.careRequest.latitude,
        shift.careRequest.longitude,
      );
      if (distanceM > cfg.geofenceRadiusMeters) {
        throw new BadRequestException({
          code: 'OUTSIDE_GEOFENCE',
          distanceM,
          allowedRadiusM: cfg.geofenceRadiusMeters,
          message: `You are ${distanceM} m away from the service home (must be within ${cfg.geofenceRadiusMeters} m). Use Request Manual Check-In if needed.`,
        });
      }
    }

    const attendance = await this.prisma.$transaction(async (tx) => {
      const att = await tx.attendance.create({
        data: {
          shiftId,
          partnerId,
          checkInAt: new Date(),
          checkInLat: dto.latitude,
          checkInLng: dto.longitude,
          checkInAccuracyM: dto.accuracyM,
          checkInDistanceM: distanceM,
          checkInDevice: dto.deviceInfo || 'Browser/Mobile GPS',
          checkInSelfieUrl: dto.selfieUrl,
          status: win.status,
          lateMinutes: win.lateMinutes,
        },
      });
      await tx.shift.update({ where: { id: shiftId }, data: { status: ShiftStatus.IN_PROGRESS } });
      return att;
    });

    this.realtime.emitBroadcast('shift:updated', { shiftId, status: 'IN_PROGRESS', attendanceStatus: win.status });
    await this.notifications.notify({
      userIds: [shift.careRequest.requesterUserId],
      type: 'SHIFT_CHECKIN',
      title: `Sanidhyam Companion Checked In (${win.status.replace('_', ' ')})`,
      body: `${shift.partner?.fullName || 'Sanidhyam Companion'} checked in for ${shift.careRequest.title} (${distanceM} m from home).`,
      link: '/requester/attendance',
      sendPush: true,
    });
    if (win.status === 'LATE') {
      await this.notifications.notifyAdmins({
        type: 'LATE_CHECKIN',
        title: `Late check-in (${win.lateMinutes}m late)`,
        body: `${shift.partner?.fullName || 'Partner'} checked in late for ${shift.careRequest.title}.`,
        link: '/admin/attendance',
      });
    }

    return attendance;
  }

  async requestManualCheckIn(
    shiftId: string,
    partnerId: string,
    dto: { reason: string; latitude?: number; longitude?: number; accuracyM?: number },
  ) {
    if (!dto.reason || dto.reason.trim().length < 3) {
      throw new BadRequestException('Reason is required for manual check-in.');
    }
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true, partner: { select: { fullName: true } } },
    });
    if (!shift || shift.partnerId !== partnerId) throw new NotFoundException('Shift not found.');

    let distanceM: number | null = null;
    if (dto.latitude != null && dto.longitude != null && shift.careRequest.latitude != null && shift.careRequest.longitude != null) {
      distanceM = haversineDistanceMeters(
        dto.latitude,
        dto.longitude,
        shift.careRequest.latitude,
        shift.careRequest.longitude,
      );
    }

    const att = await this.prisma.attendance.upsert({
      where: { shiftId },
      update: {
        status: 'MANUAL_PENDING',
        manualRequestReason: dto.reason.trim(),
        regularizationRequested: true,
        regularizationReason: dto.reason.trim(),
        regularizationStatus: 'PENDING',
        checkInLat: dto.latitude,
        checkInLng: dto.longitude,
        checkInAccuracyM: dto.accuracyM,
        checkInDistanceM: distanceM,
      },
      create: {
        shiftId,
        partnerId,
        status: 'MANUAL_PENDING',
        manualRequestReason: dto.reason.trim(),
        regularizationRequested: true,
        regularizationReason: dto.reason.trim(),
        regularizationStatus: 'PENDING',
        checkInLat: dto.latitude,
        checkInLng: dto.longitude,
        checkInAccuracyM: dto.accuracyM,
        checkInDistanceM: distanceM,
      },
    });

    await this.notifications.notifyAdmins({
      type: 'MANUAL_CHECKIN_REQUEST',
      title: `Manual Check-In Requested: ${shift.partner?.fullName || 'Partner'}`,
      body: `${shift.careRequest.title}: ${dto.reason.trim()}`,
      link: '/admin/attendance',
      sendEmail: true,
    });

    return att;
  }

  async checkOut(
    shiftId: string,
    partnerId: string,
    dto: { latitude: number; longitude: number; accuracyM: number; isMock?: boolean; deviceInfo?: string },
  ) {
    if (dto.isMock) {
      throw new BadRequestException('Mock GPS locations are not permitted.');
    }
    const cfg = await this.settings.getAll();
    if (dto.accuracyM > 100) {
      throw new BadRequestException('GPS accuracy must be 100 m or better.');
    }

    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true, attendance: true, careLog: true, partner: { select: { fullName: true } } },
    });
    if (!shift || shift.partnerId !== partnerId) throw new NotFoundException('Shift not found.');
    if (!shift.attendance?.checkInAt) {
      throw new BadRequestException('Must check in before checking out.');
    }
    if (shift.attendance.checkOutAt) {
      throw new ConflictException('Already checked out for this shift.');
    }
    if (!shift.careLog || shift.careLog.isDraft) {
      throw new BadRequestException({
        code: 'CARELOG_REQUIRED',
        message: 'Please submit the Daily Care Log for this shift before checking out.',
      });
    }

    let distanceM = 0;
    if (shift.careRequest.latitude != null && shift.careRequest.longitude != null) {
      distanceM = haversineDistanceMeters(
        dto.latitude,
        dto.longitude,
        shift.careRequest.latitude,
        shift.careRequest.longitude,
      );
      if (distanceM > cfg.geofenceRadiusMeters) {
        throw new BadRequestException({
          code: 'OUTSIDE_GEOFENCE',
          distanceM,
          message: `You are ${distanceM} m away from the service home (must be within ${cfg.geofenceRadiusMeters} m) to check out.`,
        });
      }
    }

    const now = new Date();
    const workedMinutes = Math.max(1, Math.round((now.getTime() - shift.attendance.checkInAt.getTime()) / 60_000));
    const scheduledMinutes = Math.max(60, Math.round((shift.endTime.getTime() - shift.startTime.getTime()) / 60_000));
    const overtimeMinutes = Math.max(0, workedMinutes - scheduledMinutes);

    const updated = await this.prisma.$transaction(async (tx) => {
      const a = await tx.attendance.update({
        where: { id: shift.attendance!.id },
        data: {
          checkOutAt: now,
          checkOutLat: dto.latitude,
          checkOutLng: dto.longitude,
          checkOutAccuracyM: dto.accuracyM,
          checkOutDistanceM: distanceM,
          checkOutDevice: dto.deviceInfo || 'Browser/Mobile GPS',
          workedMinutes,
          overtimeMinutes,
        },
      });
      await tx.shift.update({ where: { id: shiftId }, data: { status: ShiftStatus.COMPLETED } });
      if (shift.careRequest.elderProfileId) {
        await tx.familyChecklistItem.updateMany({
          where: {
            elderProfileId: shift.careRequest.elderProfileId,
            status: 'PENDING',
          },
          data: {
            status: 'CARRIED_OVER',
            carryOverCount: { increment: 1 },
          },
        });
      }
      return a;
    });

    this.realtime.emitBroadcast('shift:updated', { shiftId, status: 'COMPLETED' });
    await this.notifications.notify({
      userIds: [shift.careRequest.requesterUserId],
      type: 'SHIFT_CHECKOUT',
      title: 'Shift Completed & Checked Out',
      body: `${shift.partner?.fullName || 'Sanidhyam Companion'} checked out after ${(workedMinutes / 60).toFixed(1)} hrs.`,
      link: '/requester/reports',
      sendPush: true,
    });
    return updated;
  }

  async saveOrSubmitCareLog(
    shiftId: string,
    partnerId: string,
    submit: boolean,
    dto: CareLogPayloadDto,
  ) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: {
        careRequest: { include: { elderProfile: { include: { consentRecord: true } } } },
        careLog: true,
        partner: { select: { fullName: true } },
      },
    });
    if (!shift || shift.partnerId !== partnerId) throw new NotFoundException('Shift not found.');

    if (shift.careRequest.elderProfileId) {
      const consent = shift.careRequest.elderProfile?.consentRecord;
      if (Array.isArray(dto.photoUrls) && dto.photoUrls.length > 0 && !consent?.allowPhoto) {
        throw new BadRequestException({
          code: 'ELDER_PHOTO_CONSENT_REQUIRED',
          message: 'Visit photos require elder DPDP photo consent before attaching.',
        });
      }
      if (dto.voiceSummaryUrl?.trim() && !consent?.allowVoiceNote) {
        throw new BadRequestException({
          code: 'ELDER_VOICE_CONSENT_REQUIRED',
          message: 'Weekly voice summary references require elder DPDP voice consent before attaching.',
        });
      }
    }

    const isPlan3NurseShift =
      shift.careRequest.planCode === 'HOME_NURSE_DAY' ||
      shift.careRequest.planCode === 'HOME_NURSE_LIVE_IN' ||
      shift.careRequest.serviceTypes.some(
        (s) => s.toLowerCase().includes('nurse assistance') || s.toLowerCase().includes('plan 3'),
      );
    if (Array.isArray(dto.medicines)) {
      for (const m of dto.medicines) {
        if (m.status === 'ADMINISTERED_AS_PRESCRIBED' && !isPlan3NurseShift) {
          throw new BadRequestException({
            code: 'COMPANION_NO_MEDICINE_HANDLING',
            message:
              'Sanidhyam Companions never handle medicines, cash, OTPs, or PINs. Select REMINDED or OBSERVED; only Plan 3 Home Nurse shifts record administered medicines.',
          });
        }
      }
    }

    if (shift.careLog && !shift.careLog.isDraft) {
      if (!shift.careLog.editableUntil || new Date() > shift.careLog.editableUntil) {
        throw new ConflictException({
          code: 'CARELOG_LOCKED',
          message: 'Care log was already submitted and the 30-minute edit window has closed.',
        });
      }
    }

    const cfg = await this.settings.getAll();
    const vitalCheck = dto.vitals ? evaluateVitals(dto.vitals, cfg.vitalRanges) : { isAbnormal: false, abnormalFlags: [] };

    const log = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.careLog.upsert({
        where: { shiftId },
        update: {
          meals: dto.meals as Prisma.InputJsonValue | undefined,
          hydrationMl: dto.hydrationMl,
          mood: dto.mood,
          mobilityNotes: dto.mobilityNotes,
          hygieneCompleted: dto.hygieneCompleted ?? false,
          activities: dto.activities,
          vitals: dto.vitals as Prisma.InputJsonValue | undefined,
          medicines: dto.medicines as Prisma.InputJsonValue | undefined,
          notes: dto.notes,
          oneThingSaid: dto.oneThingSaid?.trim() || null,
          voiceSummaryUrl: dto.voiceSummaryUrl || null,
          checklistSnapshot: dto.checklistSnapshot as Prisma.InputJsonValue | undefined,
          photoUrls: dto.photoUrls ?? [],
          isDraft: !submit,
          ...(submit
            ? {
                submittedAt: new Date(),
                editableUntil: new Date(Date.now() + 30 * 60_000),
              }
            : {}),
        },
        create: {
          shiftId,
          careRequestId: shift.careRequestId,
          elderProfileId: shift.careRequest.elderProfileId,
          partnerId,
          meals: dto.meals as Prisma.InputJsonValue | undefined,
          hydrationMl: dto.hydrationMl,
          mood: dto.mood,
          mobilityNotes: dto.mobilityNotes,
          hygieneCompleted: dto.hygieneCompleted ?? false,
          activities: dto.activities,
          vitals: dto.vitals as Prisma.InputJsonValue | undefined,
          medicines: dto.medicines as Prisma.InputJsonValue | undefined,
          notes: dto.notes,
          oneThingSaid: dto.oneThingSaid?.trim() || null,
          voiceSummaryUrl: dto.voiceSummaryUrl || null,
          checklistSnapshot: dto.checklistSnapshot as Prisma.InputJsonValue | undefined,
          photoUrls: dto.photoUrls ?? [],
          isDraft: !submit,
          submittedAt: submit ? new Date() : null,
          editableUntil: submit ? new Date(Date.now() + 30 * 60_000) : null,
        },
      });

      if (submit && shift.careRequest.elderProfileId && dto.vitals) {
        await tx.vitalRecord.create({
          data: {
            elderProfileId: shift.careRequest.elderProfileId,
            shiftId,
            partnerId,
            bpSystolic: dto.vitals.bpSystolic,
            bpDiastolic: dto.vitals.bpDiastolic,
            sugarMgDl: dto.vitals.sugarMgDl,
            tempC: dto.vitals.tempC,
            pulseBpm: dto.vitals.pulseBpm,
            spo2Pct: dto.vitals.spo2Pct,
            isAbnormal: vitalCheck.isAbnormal,
            abnormalFlags: vitalCheck.abnormalFlags,
          },
        });
      }

      if (submit && shift.careRequest.elderProfileId && Array.isArray(dto.medicines)) {
        for (const m of dto.medicines) {
          await tx.medicineLog.create({
            data: {
              scheduleId: m.scheduleId,
              elderProfileId: shift.careRequest.elderProfileId,
              shiftId,
              partnerId,
              status: m.status,
              note: m.note,
            },
          });
        }
      }

      if (submit && vitalCheck.isAbnormal) {
        await tx.incident.create({
          data: {
            careRequestId: shift.careRequestId,
            shiftId,
            elderProfileId: shift.careRequest.elderProfileId,
            reportedById: partnerId,
            type: 'ABNORMAL_VITALS',
            severity: 'HIGH',
            description: `Abnormal vital signs recorded: ${vitalCheck.abnormalFlags.join('; ')}`,
          },
        });
      }

      return saved;
    });

    if (submit) {
      await this.notifications.notify({
        userIds: [shift.careRequest.requesterUserId],
        type: 'CARELOG_SUBMITTED',
        title: `Daily Care Log Submitted${vitalCheck.isAbnormal ? ' (Abnormal Vitals Alert)' : ''}`,
        body: vitalCheck.isAbnormal
          ? `Attention: ${vitalCheck.abnormalFlags.join(', ')}`
          : `${shift.partner?.fullName || 'Sanidhyam Companion'} submitted today's care log.`,
        link: '/requester/reports',
        sendEmail: vitalCheck.isAbnormal,
        sendPush: true,
      });

      if (vitalCheck.isAbnormal) {
        await this.notifications.notifyAdmins({
          type: 'ABNORMAL_VITALS',
          title: `Abnormal Vitals Alert: ${shift.careRequest.title}`,
          body: vitalCheck.abnormalFlags.join('; '),
          link: '/admin/reports',
          sendEmail: true,
        });
      }
    }

    return { careLog: log, vitalAlert: vitalCheck };
  }

  async reportIncident(
    partnerId: string,
    dto: { careRequestId?: string; shiftId?: string; type: string; severity: string; description: string },
  ) {
    let elderProfileId: string | null = null;
    let requesterUserId: string | null = null;
    if (dto.careRequestId) {
      const req = await this.prisma.careRequest.findUnique({ where: { id: dto.careRequestId } });
      if (!req || req.assignedPartnerId !== partnerId) {
        throw new ForbiddenException('You are not assigned to this Care Request.');
      }
      elderProfileId = req.elderProfileId;
      requesterUserId = req.requesterUserId;
    }

    const inc = await this.prisma.incident.create({
      data: {
        careRequestId: dto.careRequestId ?? null,
        shiftId: dto.shiftId ?? null,
        elderProfileId,
        reportedById: partnerId,
        type: dto.type,
        severity: dto.severity || 'MEDIUM',
        description: dto.description.trim(),
      },
    });

    await this.notifications.notifyAdmins({
      type: 'INCIDENT_REPORTED',
      title: `${dto.severity} Incident: ${dto.type}`,
      body: dto.description.trim(),
      link: '/admin/reports',
      sendEmail: true,
    });
    if (requesterUserId) {
      await this.notifications.notify({
        userIds: [requesterUserId],
        type: 'INCIDENT_REPORTED',
        title: `Incident Reported: ${dto.type}`,
        body: dto.description.trim(),
        link: '/requester/incidents',
        sendEmail: true,
        sendPush: true,
      });
    }
    return inc;
  }

  async applyLeave(
    partnerId: string,
    dto: { leaveTypeId: string; startDate: string; endDate: string; reason: string; documentUrl?: string },
  ) {
    const start = new Date(dto.startDate);
    const end = new Date(dto.endDate);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      throw new BadRequestException('Invalid leave date range.');
    }

    const minAllowedStart = new Date();
    minAllowedStart.setHours(0, 0, 0, 0);
    minAllowedStart.setDate(minAllowedStart.getDate() - 2);
    if (start < minAllowedStart) {
      throw new BadRequestException('Leave start date cannot be more than 2 days in the past.');
    }

    const daysCount = Math.floor((end.getTime() - start.getTime()) / 86400_000) + 1;
    const leaveType = await this.prisma.leaveType.findUnique({ where: { id: dto.leaveTypeId } });
    if (!leaveType) throw new NotFoundException('Leave type not found.');

    const overlap = await this.prisma.leaveRequest.findFirst({
      where: {
        partnerId,
        status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
        startDate: { lte: end },
        endDate: { gte: start },
      },
    });
    if (overlap) {
      throw new BadRequestException('Leave dates overlap an existing pending or approved leave request.');
    }

    if (leaveType.isPaid) {
      const bal = await this.prisma.leaveBalance.findUnique({
        where: { userId_leaveTypeId_year: { userId: partnerId, leaveTypeId: leaveType.id, year: start.getFullYear() } },
      });
      const remaining = bal ? bal.allocated - bal.used : leaveType.yearlyQuota;
      if (daysCount > remaining) {
        throw new BadRequestException(`Requested ${daysCount} day(s) exceeds remaining ${leaveType.name} balance (${remaining} day(s)). Choose Unpaid Leave instead.`);
      }
    }

    const created = await this.prisma.leaveRequest.create({
      data: {
        partnerId,
        leaveTypeId: leaveType.id,
        startDate: start,
        endDate: end,
        daysCount,
        reason: dto.reason.trim(),
        documentUrl: dto.documentUrl,
      },
      include: { leaveType: true },
    });

    await this.notifications.notifyAdmins({
      type: 'LEAVE_REQUESTED',
      title: 'New Sanidhyam Companion Leave Request',
      body: `${daysCount} day(s) of ${leaveType.name} requested from ${start.toISOString().slice(0, 10)}.`,
      link: '/admin/leave',
    });

    return created;
  }

  async cancelLeave(leaveId: string, partnerId: string) {
    const leave = await this.prisma.leaveRequest.findUnique({ where: { id: leaveId } });
    if (!leave || leave.partnerId !== partnerId) throw new NotFoundException('Leave request not found.');
    if (leave.status !== LeaveStatus.PENDING) {
      throw new BadRequestException('Only pending leave requests can be cancelled.');
    }
    return this.prisma.leaveRequest.update({
      where: { id: leaveId },
      data: { status: LeaveStatus.CANCELLED },
    });
  }

  async getAvailabilityAndDocs(partnerId: string) {
    const [profile, docs] = await Promise.all([
      this.prisma.partnerProfile.findUnique({ where: { userId: partnerId } }),
      this.prisma.document.findMany({ where: { ownerUserId: partnerId }, orderBy: { createdAt: 'desc' } }),
    ]);
    return {
      profile,
      documents: docs.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) })),
    };
  }

  async updateAvailability(
    partnerId: string,
    dto: {
      availabilityStatus?: string;
      pauseNewOffers?: boolean;
      serviceRadiusKm?: number;
      skills?: string[];
      weeklyAvailability?: Record<string, unknown>;
    },
  ) {
    return this.prisma.partnerProfile.update({
      where: { userId: partnerId },
      data: {
        ...(dto.availabilityStatus !== undefined ? { availabilityStatus: dto.availabilityStatus } : {}),
        ...(dto.pauseNewOffers !== undefined ? { pauseNewOffers: dto.pauseNewOffers } : {}),
        ...(dto.serviceRadiusKm !== undefined ? { serviceRadiusKm: dto.serviceRadiusKm } : {}),
        ...(dto.skills !== undefined ? { skills: dto.skills } : {}),
        ...(dto.weeklyAvailability !== undefined
          ? { weeklyAvailability: dto.weeklyAvailability as Prisma.InputJsonValue }
          : {}),
      },
    });
  }

  async handleSensitiveDocumentReplaced(partnerId: string, docType: string) {
    const upper = docType.toUpperCase();
    if (upper === 'ID_PROOF' || upper === 'POLICE_CLEARANCE') {
      await this.prisma.user.update({
        where: { id: partnerId },
        data: { status: AccountStatus.PENDING_VERIFICATION, infoRequestNote: `Re-uploaded ${upper} for review.` },
      });
      await this.notifications.notifyAdmins({
        type: 'DOCUMENT_REUPLOADED',
        title: 'Companion Document Re-uploaded — Verification Needed',
        body: `Sanidhyam Companion replaced ${upper}. Account returned to verification queue.`,
        link: '/admin/verifications',
        sendEmail: true,
      });
      return { verificationRequired: true };
    }
    return { verificationRequired: false };
  }
}
