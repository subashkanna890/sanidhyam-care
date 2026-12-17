import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AccountStatus,
  AdminSubRole,
  AssignmentStatus,
  CareRequestStatus,
  ComplaintStatus,
  LeaveStatus,
  Prisma,
  Role,
  ShiftStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { buildSimplePdf } from '../common/pdf.service';
import {
  assertCareRequestTransition,
  assertComplaintTransition,
  assertLeaveTransition,
  haversineDistanceMeters,
} from '../common/state-machines';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SettingsService } from '../settings/settings.service';
import { createSignedUrlPath } from '../uploads/uploads.module';
import {
  AssignPartnerDto,
  BroadcastMessageDto,
  BulkVerificationDto,
  CreateAdminUserDto,
  DecideComplaintDto,
  DecideLeaveDto,
  DecideManualAttendanceDto,
  ModerateReviewDto,
  ResolveAlertDto,
  ResolveIncidentDto,
  TransitionRequestDto,
  UpdateEnquiryDto,
  UpdatePartnerAdminDto,
} from './admin.dto';

@Injectable()
export class AdminOpsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getExtendedOverview() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const in6Hours = new Date(Date.now() + 6 * 60 * 60_000);
    const older24h = new Date(Date.now() - 24 * 60 * 60_000);
    const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60_000);

    const [
      partnersOnDutyToday,
      shiftsMissedToday,
      activeAssignments,
      openComplaints,
      openSosAlerts,
      unassignedOldRequests,
      expiringOffers,
      replacementShifts,
      expiringDocs,
      allAttendances,
      reviewsAgg,
      recentRequests,
    ] = await Promise.all([
      this.prisma.shift.count({
        where: { date: { gte: startOfToday }, status: { in: [ShiftStatus.IN_PROGRESS, ShiftStatus.COMPLETED] } },
      }),
      this.prisma.shift.count({
        where: { date: { gte: startOfToday }, status: ShiftStatus.MISSED },
      }),
      this.prisma.careRequest.count({
        where: { status: { in: [CareRequestStatus.ACTIVE, CareRequestStatus.ACCEPTED] } },
      }),
      this.prisma.complaint.count({
        where: { status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_REVIEW] } },
      }),
      this.prisma.sosAlert.count({ where: { status: 'OPEN' } }),
      this.prisma.careRequest.findMany({
        where: {
          status: { in: [CareRequestStatus.SUBMITTED, CareRequestStatus.UNDER_REVIEW] },
          createdAt: { lte: older24h },
        },
        select: { id: true, title: true, city: true, createdAt: true },
        take: 5,
      }),
      this.prisma.assignment.findMany({
        where: { status: AssignmentStatus.OFFERED, expiresAt: { lte: in6Hours } },
        include: {
          careRequest: { select: { id: true, title: true } },
          partner: { select: { fullName: true } },
        },
        take: 5,
      }),
      this.prisma.shift.findMany({
        where: { status: ShiftStatus.NEEDS_REPLACEMENT },
        include: {
          careRequest: { select: { id: true, title: true, city: true } },
          partner: { select: { fullName: true } },
        },
        take: 5,
      }),
      this.prisma.document.findMany({
        where: { expiresAt: { lte: in14Days, gte: new Date() } },
        include: { ownerUser: { select: { id: true, fullName: true } } },
        take: 5,
      }),
      this.prisma.attendance.findMany({ select: { status: true } }),
      this.prisma.review.aggregate({ _avg: { rating: true }, _count: true }),
      this.prisma.careRequest.findMany({
        where: { createdAt: { gte: new Date(Date.now() - 42 * 86400_000) } },
        select: { createdAt: true },
      }),
    ]);

    const onTimeCount = allAttendances.filter((a) => a.status === 'ON_TIME' || a.status === 'MANUAL_APPROVED').length;
    const lateCount = allAttendances.filter((a) => a.status === 'LATE').length;
    const absentCount = allAttendances.filter((a) => a.status === 'ABSENT').length;
    const totalAtt = allAttendances.length || 1;

    // Group recentRequests into last 6 weekly buckets
    const weeklyMap = new Map<string, number>();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(Date.now() - i * 7 * 86400_000);
      weeklyMap.set(`W${6 - i} (${d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })})`, 0);
    }
    const labels = Array.from(weeklyMap.keys());
    for (const r of recentRequests) {
      const ageWeeks = Math.min(5, Math.floor((Date.now() - r.createdAt.getTime()) / (7 * 86400_000)));
      const label = labels[5 - ageWeeks];
      if (label) weeklyMap.set(label, (weeklyMap.get(label) ?? 0) + 1);
    }

    return {
      extraKpis: {
        partnersOnDutyToday,
        shiftsMissedToday,
        activeAssignments,
        openComplaints,
        openSosAlerts,
        attendanceRatePct: Math.round(((onTimeCount + lateCount) / totalAtt) * 100),
        averageRating: Number((reviewsAgg._avg.rating || 0).toFixed(1)),
        totalReviews: reviewsAgg._count,
      },
      charts: {
        requestsPerWeek: Array.from(weeklyMap.entries()).map(([week, count]) => ({ week, count })),
        attendanceBreakdown: {
          onTime: onTimeCount,
          late: lateCount,
          absent: absentCount,
        },
      },
      needsAttention: {
        unassignedOldRequests,
        expiringOffers,
        replacementShifts,
        expiringDocs,
      },
    };
  }

  async bulkVerifyAction(adminId: string, dto: BulkVerificationDto) {
    if (!dto.userIds || dto.userIds.length === 0) {
      throw new BadRequestException('Select at least one account.');
    }
    const statusMap: Record<BulkVerificationDto['action'], AccountStatus> = {
      VERIFY: AccountStatus.VERIFIED,
      SUSPEND: AccountStatus.SUSPENDED,
      REACTIVATE: AccountStatus.VERIFIED,
    };
    const nextStatus = statusMap[dto.action];
    const result = await this.prisma.user.updateMany({
      where: { id: { in: dto.userIds }, role: { not: Role.ADMIN } },
      data: {
        status: nextStatus,
        ...(nextStatus === AccountStatus.VERIFIED
          ? { verifiedAt: new Date(), verifiedById: adminId, rejectionReason: null }
          : {}),
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: `BULK_${dto.action}`,
        targetType: 'User',
        details: { userIds: dto.userIds, count: result.count, note: dto.note },
      },
    });
    await this.notifications.notify({
      userIds: dto.userIds,
      type: 'ACCOUNT_STATUS',
      title: nextStatus === AccountStatus.VERIFIED ? 'Account Verified' : 'Account Suspended',
      body:
        nextStatus === AccountStatus.VERIFIED
          ? 'Your Sanidhyam account is verified and ready.'
          : 'Your Sanidhyam account has been suspended. Contact support.',
      sendEmail: true,
    });
    return { updatedCount: result.count };
  }

  async listRequestsFiltered(query: {
    status?: string;
    city?: string;
    urgency?: string;
    service?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: Prisma.CareRequestWhereInput = {
      isDraft: false,
      ...(query.status && Object.values(CareRequestStatus).includes(query.status as CareRequestStatus)
        ? { status: query.status as CareRequestStatus }
        : {}),
      ...(query.city ? { city: { contains: query.city.trim(), mode: 'insensitive' } } : {}),
      ...(query.urgency ? { urgency: query.urgency } : {}),
      ...(query.service ? { serviceTypes: { has: query.service } } : {}),
      ...(query.search?.trim()
        ? {
            OR: [
              { title: { contains: query.search.trim(), mode: 'insensitive' } },
              { city: { contains: query.search.trim(), mode: 'insensitive' } },
              { requesterUser: { fullName: { contains: query.search.trim(), mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.careRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          requesterUser: { select: { id: true, fullName: true, email: true, phone: true } },
          assignedPartner: { select: { id: true, fullName: true, email: true, phone: true } },
          elderProfile: { select: { id: true, name: true, age: true, gender: true } },
        },
      }),
      this.prisma.careRequest.count({ where }),
    ]);

    return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async getRequestDetail(id: string, adminId: string) {
    const req = await this.prisma.careRequest.findUnique({
      where: { id },
      include: {
        requesterUser: { select: { id: true, fullName: true, email: true, phone: true, status: true } },
        assignedPartner: {
          select: { id: true, fullName: true, email: true, phone: true, partnerProfile: true },
        },
        elderProfile: { include: { medicineSchedules: true } },
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: {
            partner: { select: { id: true, fullName: true, email: true, phone: true } },
          },
        },
        shifts: { orderBy: { date: 'asc' }, take: 30, include: { attendance: true, careLog: true } },
        documents: true,
        complaints: true,
        reviews: true,
      },
    });
    if (!req) throw new NotFoundException('Care request not found.');

    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'VIEW_CARE_REQUEST_HEALTH_DATA',
        targetType: 'CareRequest',
        targetId: id,
      },
    });

    return {
      ...req,
      documents: req.documents.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) })),
    };
  }

  async transitionRequest(id: string, adminId: string, dto: TransitionRequestDto) {
    const req = await this.prisma.careRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Care request not found.');
    assertCareRequestTransition(req.status, dto.status);

    if (
      (dto.status === CareRequestStatus.REJECTED || dto.status === CareRequestStatus.CANCELLED) &&
      (!dto.reason || dto.reason.trim().length < 3)
    ) {
      throw new BadRequestException('A reason (min 3 characters) is required when rejecting or cancelling.');
    }

    const history = Array.isArray(req.statusHistory) ? [...(req.statusHistory as object[])] : [];
    history.push({ status: dto.status, at: new Date().toISOString(), by: adminId, reason: dto.reason?.trim() });

    const updated = await this.prisma.careRequest.update({
      where: { id },
      data: {
        status: dto.status,
        statusHistory: history as Prisma.InputJsonValue,
        ...(dto.status === CareRequestStatus.REJECTED ? { rejectionReason: dto.reason?.trim() } : {}),
        ...(dto.status === CareRequestStatus.CANCELLED ? { cancellationReason: dto.reason?.trim() } : {}),
        ...(dto.status === CareRequestStatus.PAUSED ? { pauseReason: dto.reason?.trim() } : {}),
      },
    });

    if (dto.status === CareRequestStatus.CANCELLED || dto.status === CareRequestStatus.REJECTED) {
      await this.prisma.shift.updateMany({
        where: { careRequestId: id, status: ShiftStatus.SCHEDULED },
        data: { status: ShiftStatus.CANCELLED },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: `REQUEST_TRANSITION_${dto.status}`,
        targetType: 'CareRequest',
        targetId: id,
        details: { from: req.status, to: dto.status, reason: dto.reason },
      },
    });

    await this.notifications.notify({
      userIds: [req.requesterUserId, ...(req.assignedPartnerId ? [req.assignedPartnerId] : [])],
      type: 'REQUEST_STATUS',
      title: `Care Request ${dto.status.replace('_', ' ')}`,
      body: `${req.title} is now ${dto.status.replace('_', ' ')}.${dto.reason ? ` Note: ${dto.reason}` : ''}`,
      link: `/requester/requests/${id}`,
      sendEmail: true,
    });
    this.realtime.emitBroadcast('care-request:updated', { id, status: dto.status });
    return updated;
  }

  async getCandidatePartners(careRequestId: string) {
    const req = await this.prisma.careRequest.findUnique({ where: { id: careRequestId } });
    if (!req) throw new NotFoundException('Care request not found.');
    const cfg = await this.settings.getAll();

    const partners = await this.prisma.user.findMany({
      where: { role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED, deletedAt: null },
      include: {
        partnerProfile: true,
        assignmentsAsPartner: {
          where: { status: { in: [AssignmentStatus.ACTIVE, AssignmentStatus.ACCEPTED, AssignmentStatus.OFFERED] } },
          include: { careRequest: { select: { id: true, workingDays: true, shiftStartTime: true, shiftEndTime: true } } },
        },
        leaveRequests: {
          where: { status: LeaveStatus.APPROVED, endDate: { gte: new Date() } },
        },
      },
    });

    const reqStart = req.startDate || new Date();
    const reqEnd = req.endDate || new Date(reqStart.getTime() + 30 * 86400_000);

    return partners
      .map((p) => {
        const prof = p.partnerProfile;
        const conflicts: string[] = [];
        const warnings: string[] = [];

        if (!prof || prof.availabilityStatus === 'UNAVAILABLE' || prof.pauseNewOffers) {
          conflicts.push('Companion marked unavailable or paused new offers');
        }
        if (!prof?.nurseSignOffAt || !prof?.codeOfConductAcceptedAt) {
          conflicts.push('Pending Supervising Nurse sign-off and/or signed Code of Conduct');
        } else if (Date.now() - prof.codeOfConductAcceptedAt.getTime() > 365 * 86400_000) {
          conflicts.push('Annual Code of Conduct renewal overdue (> 12 months)');
        }

        const missingSkills = req.serviceTypes.filter(
          (svc) => !(prof?.skills || []).some((s) => s.toLowerCase().includes(svc.toLowerCase().split(' ')[0])),
        );
        if (req.serviceTypes.length > 0 && missingSkills.length === req.serviceTypes.length) {
          conflicts.push(`Does not offer requested services (${req.serviceTypes.join(', ')})`);
        } else if (missingSkills.length > 0) {
          warnings.push(`Partial skill match (missing: ${missingSkills.join(', ')})`);
        }

        const activeClientCount = p.assignmentsAsPartner.filter((a) => a.careRequestId !== req.id).length;
        if (activeClientCount >= cfg.maxClientsPerPartner) {
          conflicts.push(`At max client capacity (${activeClientCount}/${cfg.maxClientsPerPartner})`);
        }

        const overlappingAssignment = p.assignmentsAsPartner.some((a) => {
          if (a.careRequestId === req.id) return false;
          const other = a.careRequest;
          const sharedDay = other.workingDays.some((d) => req.workingDays.includes(d));
          return sharedDay && !(other.shiftEndTime <= req.shiftStartTime || other.shiftStartTime >= req.shiftEndTime);
        });
        if (overlappingAssignment) {
          conflicts.push('Schedule overlaps an existing active assignment');
        }

        const overlappingLeave = p.leaveRequests.some(
          (l) => l.startDate <= reqEnd && l.endDate >= reqStart,
        );
        if (overlappingLeave) {
          conflicts.push('Has approved leave overlapping request dates');
        }

        let distanceKm: number | null = null;
        if (req.latitude && req.longitude && prof?.latitude && prof?.longitude) {
          distanceKm = Number(
            (haversineDistanceMeters(req.latitude, req.longitude, prof.latitude, prof.longitude) / 1000).toFixed(1),
          );
          if (distanceKm > (prof.serviceRadiusKm || 15)) {
            conflicts.push(`Outside partner service radius (${distanceKm} km > ${prof.serviceRadiusKm} km)`);
          }
        } else if (prof?.city && prof.city.toLowerCase() !== req.city.toLowerCase()) {
          warnings.push(`Different base city (${prof.city} vs ${req.city})`);
        }

        if (req.genderPref && req.genderPref !== 'Any' && prof?.gender && prof.gender !== req.genderPref) {
          warnings.push(`Gender preference mismatch (${prof.gender} vs ${req.genderPref})`);
        }
        if (
          req.languagePref &&
          !(prof?.languages || []).some((l) => l.toLowerCase() === req.languagePref?.toLowerCase())
        ) {
          warnings.push(`Language preference mismatch (${req.languagePref})`);
        }

        const score =
          (conflicts.length === 0 ? 100 : 0) +
          (prof?.ratingAvg || 0) * 10 -
          (distanceKm ?? 10) -
          warnings.length * 5;

        return {
          partnerId: p.id,
          fullName: p.fullName,
          email: p.email,
          phone: p.phone,
          city: prof?.city || req.city,
          gender: prof?.gender,
          skills: prof?.skills || [],
          languages: prof?.languages || [],
          ratingAvg: prof?.ratingAvg || 0,
          activeClients: activeClientCount,
          distanceKm,
          eligible: conflicts.length === 0,
          conflicts,
          warnings,
          score,
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  async assignPartner(careRequestId: string, adminId: string, dto: AssignPartnerDto, isReassign = false) {
    const req = await this.prisma.careRequest.findUnique({ where: { id: careRequestId } });
    if (!req) throw new NotFoundException('Care request not found.');

    if (!isReassign && req.status !== CareRequestStatus.UNDER_REVIEW && req.status !== CareRequestStatus.SUBMITTED) {
      throw new BadRequestException(`Cannot assign from status ${req.status}. Move to UNDER_REVIEW first.`);
    }

    const candidates = await this.getCandidatePartners(careRequestId);
    const chosen = candidates.find((c) => c.partnerId === dto.partnerId);
    if (!chosen) {
      throw new BadRequestException('Selected companion must be a VERIFIED, active Sanidhyam Companion.');
    }
    if (!chosen.eligible) {
      throw new BadRequestException({
        code: 'ASSIGNMENT_CONFLICTS',
        message: `Partner cannot be assigned: ${chosen.conflicts.join('; ')}`,
        conflicts: chosen.conflicts,
      });
    }
    if (chosen.warnings.length > 0 && !dto.overrideWarnings) {
      throw new BadRequestException({
        code: 'ASSIGNMENT_WARNINGS',
        message: `Preference warnings detected: ${chosen.warnings.join('; ')}. Confirm overrideWarnings to proceed.`,
        warnings: chosen.warnings,
      });
    }

    const result = await this.prisma.$transaction(async (tx) => {
      if (isReassign) {
        await tx.assignment.updateMany({
          where: {
            careRequestId,
            status: { in: [AssignmentStatus.OFFERED, AssignmentStatus.ACCEPTED, AssignmentStatus.ACTIVE] },
          },
          data: {
            status: AssignmentStatus.REPLACED,
            replaceReason: dto.reason || 'Reassigned by Admin coordinator',
            replacedById: adminId,
          },
        });
        await tx.shift.updateMany({
          where: { careRequestId, status: ShiftStatus.SCHEDULED },
          data: { status: ShiftStatus.CANCELLED },
        });
      }

      const expiresAt = new Date(Date.now() + 24 * 60 * 60_000);
      const assignment = await tx.assignment.create({
        data: {
          careRequestId,
          partnerId: dto.partnerId,
          assignedById: adminId,
          status: AssignmentStatus.OFFERED,
          salaryInr: dto.salaryInr ?? req.budgetInr ?? 22000,
          expiresAt,
          history: [{ event: isReassign ? 'REASSIGNED' : 'OFFERED', by: adminId, at: new Date().toISOString() }],
        },
      });

      const history = Array.isArray(req.statusHistory) ? [...(req.statusHistory as object[])] : [];
      history.push({ status: CareRequestStatus.ASSIGNED, partnerId: dto.partnerId, at: new Date().toISOString(), by: adminId });

      const updatedReq = await tx.careRequest.update({
        where: { id: careRequestId },
        data: {
          status: CareRequestStatus.ASSIGNED,
          assignedPartnerId: dto.partnerId,
          statusHistory: history as Prisma.InputJsonValue,
        },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: isReassign ? 'PARTNER_REASSIGNED' : 'PARTNER_ASSIGNED',
          targetType: 'CareRequest',
          targetId: careRequestId,
          details: { partnerId: dto.partnerId, assignmentId: assignment.id, reason: dto.reason },
        },
      });

      return { request: updatedReq, assignment };
    });

    await Promise.all([
      this.notifications.notify({
        userIds: [dto.partnerId],
        type: 'ASSIGNMENT_OFFER',
        title: 'New Care Assignment Offer',
        body: `You have been matched with ${req.title} in ${req.city}. Please accept or decline within 24 hours.`,
        link: '/partner/offers',
        sendEmail: true,
        sendPush: true,
      }),
      this.notifications.notify({
        userIds: [req.requesterUserId],
        type: 'REQUEST_ASSIGNED',
        title: 'Sanidhyam Companion Assigned (Awaiting Confirmation)',
        body: `${chosen.fullName} has been offered your request "${req.title}".`,
        link: `/requester/requests/${careRequestId}`,
      }),
    ]);

    this.realtime.emitBroadcast('assignment:updated', { careRequestId, partnerId: dto.partnerId });
    return result;
  }

  async listAssignmentsAndReplacements() {
    const [assignments, replacementShifts] = await Promise.all([
      this.prisma.assignment.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          careRequest: { select: { id: true, title: true, city: true, status: true, serviceAddress: true } },
          partner: { select: { id: true, fullName: true, email: true, phone: true } },
        },
      }),
      this.prisma.shift.findMany({
        where: { status: ShiftStatus.NEEDS_REPLACEMENT },
        orderBy: { startTime: 'asc' },
        include: {
          careRequest: { select: { id: true, title: true, city: true, serviceAddress: true } },
          partner: { select: { id: true, fullName: true } },
        },
      }),
    ]);
    return { assignments, replacementShifts };
  }

  async assignShiftReplacement(shiftId: string, partnerId: string, adminId: string) {
    const shift = await this.prisma.shift.findUnique({
      where: { id: shiftId },
      include: { careRequest: true },
    });
    if (!shift) throw new NotFoundException('Shift not found.');
    const partner = await this.prisma.user.findFirst({
      where: { id: partnerId, role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED },
    });
    if (!partner) throw new BadRequestException('Replacement partner must be VERIFIED.');

    const updated = await this.prisma.shift.update({
      where: { id: shiftId },
      data: {
        partnerId,
        replacementPartnerId: partnerId,
        status: ShiftStatus.SCHEDULED,
        notes: `Replacement partner ${partner.fullName} assigned by Admin.`,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'SHIFT_REPLACEMENT_ASSIGNED',
        targetType: 'Shift',
        targetId: shiftId,
        details: { partnerId },
      },
    });

    await Promise.all([
      this.notifications.notify({
        userIds: [partnerId],
        type: 'SHIFT_REPLACEMENT',
        title: 'Replacement Shift Assigned',
        body: `You are scheduled for replacement cover on ${shift.careRequest.title}.`,
        link: '/partner/schedule',
        sendPush: true,
      }),
      this.notifications.notify({
        userIds: [shift.careRequest.requesterUserId],
        type: 'SHIFT_REPLACEMENT',
        title: 'Replacement Sanidhyam Companion Confirmed',
        body: `${partner.fullName} will cover your shift on ${shift.date.toISOString().slice(0, 10)}.`,
        link: '/requester/attendance',
      }),
    ]);

    return updated;
  }

  async listEnquiriesFiltered(status?: string, search?: string) {
    return this.prisma.enquiry.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(search?.trim()
          ? {
              OR: [
                { fullName: { contains: search.trim(), mode: 'insensitive' } },
                { city: { contains: search.trim(), mode: 'insensitive' } },
                { email: { contains: search.trim(), mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        assignedStaff: { select: { id: true, fullName: true } },
        convertedRequest: { select: { id: true, title: true, status: true } },
      },
    });
  }

  async updateEnquiry(id: string, adminId: string, dto: UpdateEnquiryDto) {
    const enq = await this.prisma.enquiry.findUnique({ where: { id } });
    if (!enq) throw new NotFoundException('Enquiry not found.');

    const notes = Array.isArray(enq.notes) ? [...(enq.notes as object[])] : [];
    if (dto.note?.trim()) {
      notes.push({ text: dto.note.trim(), by: adminId, at: new Date().toISOString() });
    }

    return this.prisma.enquiry.update({
      where: { id },
      data: {
        ...(dto.status ? { status: dto.status } : {}),
        ...(dto.assignedStaffId ? { assignedStaffId: dto.assignedStaffId } : {}),
        notes: notes as Prisma.InputJsonValue,
      },
    });
  }

  async convertEnquiryToRequest(id: string, adminId: string) {
    const enq = await this.prisma.enquiry.findUnique({ where: { id } });
    if (!enq) throw new NotFoundException('Enquiry not found.');
    if (enq.status === 'CONVERTED') {
      throw new BadRequestException('This enquiry has already been converted.');
    }

    // Match existing requester by email or attach to admin placeholder until user signs up
    let requester = enq.email
      ? await this.prisma.user.findUnique({ where: { email: enq.email.toLowerCase() } })
      : null;
    if (!requester) {
      requester = await this.prisma.user.findFirst({ where: { role: Role.CARE_REQUESTER, status: AccountStatus.VERIFIED } });
    }
    if (!requester) {
      throw new BadRequestException('No Care Requester account available to link draft Care Request.');
    }

    const req = await this.prisma.$transaction(async (tx) => {
      const created = await tx.careRequest.create({
        data: {
          requesterUserId: requester!.id,
          enquiryId: enq.id,
          title: `${enq.serviceInterest || 'Companion Visits (Plan 1)'} — ${enq.fullName}`,
          serviceTypes: [enq.serviceInterest || 'Companion Visits (Plan 1)'],
          city: enq.city || 'Thiruvananthapuram',
          scheduleType: 'Companion Visits (2x/week · 3 hrs)',
          serviceAddress: `${enq.city || 'Thiruvananthapuram'} (From enquiry by ${enq.fullName})`,
          notes: enq.message,
          isDraft: true,
          status: CareRequestStatus.SUBMITTED,
        },
      });
      await tx.familyOnboarding.create({
        data: {
          requesterUserId: requester!.id,
          careRequestId: created.id,
          enquiryId: enq.id,
          elderName: enq.fullName,
          stage: 'LEAD',
          assignedManagerId: adminId,
          stageHistory: [{ stage: 'LEAD', at: new Date().toISOString(), by: adminId, note: 'Converted from Enquiry' }],
        },
      });
      await tx.enquiry.update({ where: { id }, data: { status: 'CONVERTED' } });
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'ENQUIRY_CONVERTED',
          targetType: 'Enquiry',
          targetId: id,
          details: { careRequestId: created.id },
        },
      });
      return created;
    });

    return { enquiryId: id, careRequest: req };
  }

  async listPartnersDetailed() {
    const partners = await this.prisma.user.findMany({
      where: { role: Role.CARE_PARTNER, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        partnerProfile: true,
        _count: {
          select: {
            assignmentsAsPartner: true,
            attendances: true,
            complaintsAgainst: true,
            leaveRequests: true,
          },
        },
      },
    });
    return partners;
  }

  async getPartnerDetail(partnerId: string, adminId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: partnerId, role: Role.CARE_PARTNER },
      include: {
        partnerProfile: true,
        documentsOwned: true,
        assignmentsAsPartner: {
          orderBy: { createdAt: 'desc' },
          include: { careRequest: { select: { id: true, title: true, city: true, status: true } } },
        },
        attendances: { orderBy: { createdAt: 'desc' }, take: 30 },
        leaveRequests: { orderBy: { createdAt: 'desc' }, include: { leaveType: true } },
        complaintsAgainst: { orderBy: { createdAt: 'desc' } },
        reviewsReceived: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new NotFoundException('Sanidhyam Companion not found.');

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'VIEW_PARTNER_PROFILE', targetType: 'User', targetId: partnerId },
    });

    return {
      ...user,
      documentsOwned: user.documentsOwned.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) })),
    };
  }

  async updatePartnerAdmin(partnerId: string, adminId: string, dto: UpdatePartnerAdminDto) {
    const updated = await this.prisma.partnerProfile.update({
      where: { userId: partnerId },
      data: dto,
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'PARTNER_PROFILE_EDITED', targetType: 'User', targetId: partnerId },
    });
    return updated;
  }

  async listRequestersDetailed() {
    return this.prisma.user.findMany({
      where: { role: Role.CARE_REQUESTER, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        requesterProfile: { include: { elders: true } },
        _count: { select: { careRequests: true, complaintsFiled: true, invoicesAsRequester: true } },
      },
    });
  }

  async getRequesterDetail(requesterId: string, adminId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: requesterId, role: Role.CARE_REQUESTER },
      include: {
        requesterProfile: { include: { elders: { include: { medicineSchedules: true } } } },
        careRequests: {
          orderBy: { createdAt: 'desc' },
          include: { assignedPartner: { select: { id: true, fullName: true } } },
        },
        complaintsFiled: { orderBy: { createdAt: 'desc' } },
        invoicesAsRequester: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) throw new NotFoundException('Care Requester not found.');

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'VIEW_REQUESTER_HEALTH_PROFILE', targetType: 'User', targetId: requesterId },
    });
    return user;
  }

  async listAttendanceAdmin(from?: string, to?: string, status?: string) {
    const whereShift: Prisma.ShiftWhereInput = {
      ...(from || to
        ? {
            date: {
              ...(from ? { gte: new Date(from) } : {}),
              ...(to ? { lte: new Date(to) } : {}),
            },
          }
        : {}),
    };
    const shifts = await this.prisma.shift.findMany({
      where: whereShift,
      orderBy: { startTime: 'desc' },
      take: 100,
      include: {
        careRequest: { select: { id: true, title: true, city: true, serviceAddress: true, latitude: true, longitude: true } },
        partner: { select: { id: true, fullName: true, phone: true } },
        attendance: true,
      },
    });

    return status
      ? shifts.filter((s) => s.attendance?.status === status || s.status === status)
      : shifts;
  }

  async decideManualAttendance(attendanceId: string, adminId: string, dto: DecideManualAttendanceDto) {
    const att = await this.prisma.attendance.findUnique({
      where: { id: attendanceId },
      include: { shift: true },
    });
    if (!att) throw new NotFoundException('Attendance record not found.');

    const approved = dto.decision === 'APPROVE';
    const updated = await this.prisma.$transaction(async (tx) => {
      const a = await tx.attendance.update({
        where: { id: attendanceId },
        data: {
          status: approved ? 'MANUAL_APPROVED' : 'MANUAL_REJECTED',
          regularizationStatus: approved ? 'APPROVED' : 'REJECTED',
          manualApprovedById: adminId,
          manualDecisionNote: dto.note?.trim() || null,
          checkInAt: att.checkInAt || (approved ? att.shift.startTime : null),
        },
      });
      if (approved && att.shift.status === ShiftStatus.SCHEDULED) {
        await tx.shift.update({ where: { id: att.shiftId }, data: { status: ShiftStatus.IN_PROGRESS } });
      }
      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: `MANUAL_ATTENDANCE_${dto.decision}`,
          targetType: 'Attendance',
          targetId: attendanceId,
          details: { note: dto.note },
        },
      });
      return a;
    });

    await this.notifications.notify({
      userIds: [att.partnerId],
      type: 'ATTENDANCE_DECISION',
      title: `Manual Attendance ${approved ? 'Approved' : 'Rejected'}`,
      body: dto.note || `Your attendance regularization request was ${approved ? 'approved' : 'rejected'}.`,
      link: '/partner/attendance',
    });

    return updated;
  }

  async exportAttendanceCsv(): Promise<string> {
    const rows = await this.prisma.attendance.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      include: {
        partner: { select: { fullName: true, email: true } },
        shift: { include: { careRequest: { select: { title: true, city: true } } } },
      },
    });
    const header = 'ShiftDate,Partner,Email,CareRequest,City,Status,CheckInAt,CheckOutAt,DistanceMeters,LateMinutes,WorkedMinutes';
    const body = rows.map((r) =>
      [
        r.shift.date.toISOString().slice(0, 10),
        `"${r.partner.fullName.replace(/"/g, '""')}"`,
        r.partner.email,
        `"${r.shift.careRequest.title.replace(/"/g, '""')}"`,
        `"${r.shift.careRequest.city}"`,
        r.status,
        r.checkInAt?.toISOString() || '',
        r.checkOutAt?.toISOString() || '',
        r.checkInDistanceM ?? '',
        r.lateMinutes,
        r.workedMinutes,
      ].join(','),
    );
    return [header, ...body].join('\n');
  }

  async listLeavesAdmin() {
    const leaves = await this.prisma.leaveRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        partner: { select: { id: true, fullName: true, email: true } },
        leaveType: true,
      },
    });
    const balances = await this.prisma.leaveBalance.findMany({
      where: { year: new Date().getFullYear() },
      include: { leaveType: true },
    });
    return { leaves, balances };
  }

  async decideLeave(leaveId: string, adminId: string, dto: DecideLeaveDto) {
    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id: leaveId },
      include: { leaveType: true, partner: { select: { id: true, fullName: true } } },
    });
    if (!leave) throw new NotFoundException('Leave request not found.');

    const targetStatus = dto.decision === 'APPROVED' ? LeaveStatus.APPROVED : LeaveStatus.REJECTED;
    assertLeaveTransition(leave.status, targetStatus);

    if (targetStatus === LeaveStatus.REJECTED && (!dto.note || dto.note.trim().length < 3)) {
      throw new BadRequestException('A rejection reason is required.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.leaveRequest.update({
        where: { id: leaveId },
        data: {
          status: targetStatus,
          decidedById: adminId,
          decisionNote: dto.note?.trim(),
          decidedAt: new Date(),
        },
      });

      let affectedShifts: { id: string; careRequestId: string; date: Date; careRequest: { requesterUserId: string; title: string } }[] = [];

      if (targetStatus === LeaveStatus.APPROVED) {
        if (leave.leaveType.isPaid) {
          await tx.leaveBalance.updateMany({
            where: {
              userId: leave.partnerId,
              leaveTypeId: leave.leaveTypeId,
              year: leave.startDate.getFullYear(),
            },
            data: { used: { increment: leave.daysCount } },
          });
        }

        const endDay = new Date(leave.endDate);
        endDay.setHours(23, 59, 59, 999);
        affectedShifts = await tx.shift.findMany({
          where: {
            partnerId: leave.partnerId,
            status: ShiftStatus.SCHEDULED,
            date: { gte: leave.startDate, lte: endDay },
          },
          include: { careRequest: { select: { requesterUserId: true, title: true } } },
        });

        if (affectedShifts.length > 0) {
          await tx.shift.updateMany({
            where: { id: { in: affectedShifts.map((s) => s.id) } },
            data: { status: ShiftStatus.NEEDS_REPLACEMENT },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          actorUserId: adminId,
          action: `LEAVE_${targetStatus}`,
          targetType: 'LeaveRequest',
          targetId: leaveId,
          details: { affectedShifts: affectedShifts.length, note: dto.note },
        },
      });

      return { updated, affectedShifts };
    });

    await this.notifications.notify({
      userIds: [leave.partnerId],
      type: 'LEAVE_DECISION',
      title: `Leave Request ${targetStatus}`,
      body: `Your ${leave.leaveType.name} request was ${targetStatus.toLowerCase()}.${dto.note ? ` Note: ${dto.note}` : ''}`,
      link: '/partner/leave',
      sendEmail: true,
      sendPush: true,
    });

    if (result.affectedShifts.length > 0) {
      const requesterIds = Array.from(new Set(result.affectedShifts.map((s) => s.careRequest.requesterUserId)));
      await this.notifications.notify({
        userIds: requesterIds,
        type: 'PARTNER_LEAVE',
        title: 'Sanidhyam Companion Leave & Replacement Scheduled',
        body: `${leave.partner.fullName} has approved leave; Sanidhyam is arranging a verified replacement for affected shift(s).`,
        link: '/requester/attendance',
      });
      await this.notifications.notifyAdmins({
        type: 'REPLACEMENT_NEEDED',
        title: `${result.affectedShifts.length} shift(s) need replacement`,
        body: `${leave.partner.fullName}'s approved leave left ${result.affectedShifts.length} shift(s) needing cover.`,
        link: '/admin/assignments',
      });
    }

    return result.updated;
  }

  async listCareReportsAndIncidents() {
    const [careLogs, vitals, incidents] = await Promise.all([
      this.prisma.careLog.findMany({
        where: { isDraft: false },
        orderBy: { submittedAt: 'desc' },
        take: 50,
        include: {
          careRequest: { select: { id: true, title: true, city: true } },
          elderProfile: { select: { id: true, name: true } },
          partner: { select: { id: true, fullName: true } },
        },
      }),
      this.prisma.vitalRecord.findMany({
        orderBy: { recordedAt: 'desc' },
        take: 50,
        include: { elderProfile: { select: { id: true, name: true } } },
      }),
      this.prisma.incident.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          careRequest: { select: { id: true, title: true } },
          reportedBy: { select: { id: true, fullName: true, role: true } },
        },
      }),
    ]);
    return { careLogs, vitals, incidents };
  }

  async resolveIncident(id: string, adminId: string, dto: ResolveIncidentDto) {
    const inc = await this.prisma.incident.findUnique({ where: { id } });
    if (!inc) throw new NotFoundException('Incident not found.');
    const nextStatus = dto.status || 'RESOLVED';
    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        status: nextStatus,
        ...(dto.followUpUserId ? { followUpUserId: dto.followUpUserId } : {}),
        ...(dto.resolutionNote ? { resolutionNote: dto.resolutionNote.trim() } : {}),
        ...(nextStatus === 'RESOLVED' ? { resolvedAt: new Date() } : {}),
      },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'INCIDENT_UPDATED', targetType: 'Incident', targetId: id, details: { nextStatus } },
    });
    return updated;
  }

  async listComplaintsAndReviews() {
    const [complaints, reviews] = await Promise.all([
      this.prisma.complaint.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          filedBy: { select: { id: true, fullName: true, role: true } },
          againstUser: { select: { id: true, fullName: true } },
          careRequest: { select: { id: true, title: true } },
        },
      }),
      this.prisma.review.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          requester: { select: { id: true, fullName: true } },
          partner: { select: { id: true, fullName: true } },
          careRequest: { select: { id: true, title: true } },
        },
      }),
    ]);
    return { complaints, reviews };
  }

  async decideComplaint(id: string, adminId: string, dto: DecideComplaintDto) {
    const comp = await this.prisma.complaint.findUnique({ where: { id } });
    if (!comp) throw new NotFoundException('Complaint not found.');
    assertComplaintTransition(comp.status, dto.status);

    const updated = await this.prisma.complaint.update({
      where: { id },
      data: {
        status: dto.status,
        adminNote: dto.adminNote.trim(),
        resolvedById: adminId,
        ...(dto.status === ComplaintStatus.RESOLVED || dto.status === ComplaintStatus.DISMISSED
          ? { resolvedAt: new Date() }
          : {}),
      },
    });

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: `COMPLAINT_${dto.status}`, targetType: 'Complaint', targetId: id },
    });

    await this.notifications.notify({
      userIds: [comp.filedById],
      type: 'COMPLAINT_UPDATE',
      title: `Complaint ${dto.status.replace('_', ' ')}`,
      body: dto.adminNote.trim(),
      link: '/requester/complaints',
    });

    return updated;
  }

  async moderateReview(id: string, adminId: string, dto: ModerateReviewDto) {
    const updated = await this.prisma.review.update({
      where: { id },
      data: {
        ...(dto.flagged !== undefined ? { flagged: dto.flagged } : {}),
        ...(dto.hidden !== undefined ? { hidden: dto.hidden } : {}),
        ...(dto.moderationNote !== undefined ? { moderationNote: dto.moderationNote } : {}),
      },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'REVIEW_MODERATED', targetType: 'Review', targetId: id },
    });
    return updated;
  }

  async listSosAlerts() {
    return this.prisma.sosAlert.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        raisedBy: { select: { id: true, fullName: true, phone: true, role: true } },
        careRequest: { select: { id: true, title: true, serviceAddress: true } },
        resolvedBy: { select: { fullName: true } },
      },
    });
  }

  async resolveSosAlert(id: string, adminId: string, dto: ResolveAlertDto) {
    const alert = await this.prisma.sosAlert.findUnique({ where: { id } });
    if (!alert) throw new NotFoundException('SOS alert not found.');
    const updated = await this.prisma.sosAlert.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedById: adminId,
        resolutionNote: dto.resolutionNote.trim(),
        resolvedAt: new Date(),
      },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'SOS_RESOLVED', targetType: 'SosAlert', targetId: id, details: { note: dto.resolutionNote } },
    });
    await this.notifications.notify({
      userIds: [alert.raisedById],
      type: 'SOS_RESOLVED',
      title: 'SOS Alert Marked Resolved',
      body: dto.resolutionNote.trim(),
    });
    this.realtime.emitBroadcast('sos:resolved', { id });
    return updated;
  }

  async broadcastAnnouncement(adminId: string, dto: BroadcastMessageDto) {
    const roles =
      dto.targetRole === 'ALL'
        ? [Role.CARE_PARTNER, Role.CARE_REQUESTER]
        : [dto.targetRole as Role];
    const recipients = await this.prisma.user.findMany({
      where: { role: { in: roles }, status: AccountStatus.VERIFIED, deletedAt: null },
      select: { id: true },
    });

    await this.notifications.notify({
      userIds: recipients.map((r) => r.id),
      type: 'ANNOUNCEMENT',
      title: dto.title.trim(),
      body: dto.body.trim(),
      sendEmail: true,
      sendPush: true,
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'BROADCAST_SENT',
        targetType: 'Notification',
        details: { targetRole: dto.targetRole, recipientCount: recipients.length },
      },
    });
    return { sentCount: recipients.length };
  }

  async getAnalyticsAndBilling() {
    const cfg = await this.settings.getAll();
    const [
      totalShifts,
      completedShifts,
      missedShifts,
      partnerPerformance,
      invoices,
      payouts,
    ] = await Promise.all([
      this.prisma.shift.count(),
      this.prisma.shift.count({ where: { status: ShiftStatus.COMPLETED } }),
      this.prisma.shift.count({ where: { status: ShiftStatus.MISSED } }),
      this.prisma.user.findMany({
        where: { role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED },
        select: {
          id: true,
          fullName: true,
          partnerProfile: { select: { city: true, ratingAvg: true } },
          _count: { select: { shiftsAsPartner: true, attendances: true, reviewsReceived: true } },
        },
      }),
      this.prisma.invoice.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          requesterUser: { select: { fullName: true } },
          careRequest: { select: { title: true } },
        },
      }),
      this.prisma.payout.findMany({
        orderBy: { createdAt: 'desc' },
        include: { partner: { select: { fullName: true } } },
      }),
    ]);

    return {
      billingEnabled: cfg.billingEnabled,
      delivery: { totalShifts, completedShifts, missedShifts },
      partnerPerformance,
      invoices,
      payouts,
    };
  }

  async generateMonthlyBilling(adminId: string) {
    const month = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`;
    const assignments = await this.prisma.assignment.findMany({
      where: { status: { in: [AssignmentStatus.ACTIVE, AssignmentStatus.COMPLETED] } },
      include: {
        careRequest: true,
        shifts: { where: { status: ShiftStatus.COMPLETED }, include: { attendance: true } },
      },
    });

    let generatedCount = 0;
    for (const a of assignments) {
      const completed = a.shifts.length;
      const amount = a.salaryInr || Math.max(1000, completed * 900);
      await this.prisma.invoice.upsert({
        where: { careRequestId_billingMonth: { careRequestId: a.careRequestId, billingMonth: month } },
        update: { completedShifts: completed, amountInr: amount },
        create: {
          careRequestId: a.careRequestId,
          requesterUserId: a.careRequest.requesterUserId,
          billingMonth: month,
          completedShifts: completed,
          amountInr: amount,
        },
      });
      const workedHours = a.shifts.reduce((acc, s) => acc + (s.attendance?.workedMinutes || 480) / 60, 0);
      await this.prisma.payout.upsert({
        where: { assignmentId_periodMonth: { assignmentId: a.id, periodMonth: month } },
        update: { workedHours, amountInr: Math.round(amount * 0.85) },
        create: {
          assignmentId: a.id,
          partnerId: a.partnerId,
          periodMonth: month,
          workedHours,
          amountInr: Math.round(amount * 0.85),
        },
      });
      generatedCount += 1;
    }

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'BILLING_GENERATED', targetType: 'Invoice', details: { month, generatedCount } },
    });
    return { month, generatedCount };
  }

  async exportAnalyticsPdf(): Promise<Buffer> {
    const data = await this.getAnalyticsAndBilling();
    return buildSimplePdf(
      'Sanidhyam Operations & Service Delivery Report',
      `Generated on ${new Date().toLocaleString()}`,
      [
        {
          heading: 'Shift Delivery Summary',
          lines: [
            `Total Scheduled Shifts: ${data.delivery.totalShifts}`,
            `Completed Shifts: ${data.delivery.completedShifts}`,
            `Missed Shifts: ${data.delivery.missedShifts}`,
          ],
        },
        {
          heading: 'Verified Sanidhyam Companion Performance',
          lines: data.partnerPerformance.map(
            (p) =>
              `• ${p.fullName} (${p.partnerProfile?.city || 'Thiruvananthapuram'}): Score ${p.partnerProfile?.ratingAvg || 0}/10 · ${p._count.shiftsAsPartner} shift(s) · ${p._count.reviewsReceived} review(s)`,
          ),
        },
      ],
    );
  }

  async getCmsAll() {
    const [blogs, faqs, services] = await Promise.all([
      this.prisma.blogPost.findMany({ orderBy: { publishedAt: 'desc' } }),
      this.prisma.faq.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.serviceCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
    ]);
    return { blogs, faqs, services };
  }

  async createAdminAccount(creatorId: string, dto: CreateAdminUserDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new BadRequestException('Email already registered.');
    const passwordHash = await argon2.hash(dto.password);
    const subRole = dto.adminSubRole ?? AdminSubRole.OPERATIONS_MANAGER;
    const created = await this.prisma.user.create({
      data: {
        fullName: dto.fullName.trim(),
        email,
        phone: dto.phone?.trim() || null,
        passwordHash,
        role: Role.ADMIN,
        adminSubRole: subRole,
        status: AccountStatus.VERIFIED,
        verifiedAt: new Date(),
        verifiedById: creatorId,
      },
      select: { id: true, fullName: true, email: true, role: true, adminSubRole: true, status: true },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: creatorId,
        action: 'ADMIN_USER_CREATED',
        targetType: 'User',
        targetId: created.id,
        details: { adminSubRole: subRole },
      },
    });
    return created;
  }

  async listAdminAccounts() {
    return this.prisma.user.findMany({
      where: { role: Role.ADMIN, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, fullName: true, email: true, phone: true, adminSubRole: true, status: true, createdAt: true },
    });
  }

  async updateAdminSubRole(targetUserId: string, adminSubRole: AdminSubRole, actorId: string) {
    const user = await this.prisma.user.findFirst({ where: { id: targetUserId, role: Role.ADMIN } });
    if (!user) throw new NotFoundException('Admin user not found.');
    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { adminSubRole },
      select: { id: true, fullName: true, email: true, adminSubRole: true, status: true },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: actorId,
        action: 'ADMIN_SUBROLE_UPDATED',
        targetType: 'User',
        targetId: targetUserId,
        details: { adminSubRole },
      },
    });
    return updated;
  }
}
