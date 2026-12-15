import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { AccountStatus, CareRequestStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RejectAccountDto, RequestInfoDto, VerifyAccountDto } from './admin.dto';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      pendingVerifications,
      verifiedPartners,
      verifiedRequesters,
      rejectedAccounts,
      openRequests,
      totalRequests,
      newEnquiries,
      totalEnquiries,
      pendingAccounts,
      recentAuditLogs,
    ] = await Promise.all([
      this.prisma.user.count({
        where: {
          status: AccountStatus.PENDING_VERIFICATION,
          role: { in: [Role.CARE_PARTNER, Role.CARE_REQUESTER] },
        },
      }),
      this.prisma.user.count({
        where: { role: Role.CARE_PARTNER, status: AccountStatus.VERIFIED },
      }),
      this.prisma.user.count({
        where: { role: Role.CARE_REQUESTER, status: AccountStatus.VERIFIED },
      }),
      this.prisma.user.count({
        where: { status: AccountStatus.REJECTED },
      }),
      this.prisma.careRequest.count({
        where: {
          status: { in: [CareRequestStatus.SUBMITTED, CareRequestStatus.UNDER_REVIEW] },
        },
      }),
      this.prisma.careRequest.count(),
      this.prisma.enquiry.count({ where: { status: 'NEW' } }),
      this.prisma.enquiry.count(),
      this.prisma.user.findMany({
        where: {
          status: AccountStatus.PENDING_VERIFICATION,
          role: { in: [Role.CARE_PARTNER, Role.CARE_REQUESTER] },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          infoRequestNote: true,
          createdAt: true,
          partnerProfile: { select: { city: true, skills: true, experienceYears: true, idProofName: true } },
          requesterProfile: { select: { city: true, relationshipToElder: true, idProofName: true } },
        },
      }),
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          actorUser: { select: { fullName: true, email: true, role: true } },
        },
      }),
    ]);

    return {
      kpis: {
        pendingVerifications,
        verifiedPartners,
        verifiedRequesters,
        rejectedAccounts,
        openRequests,
        totalRequests,
        newEnquiries,
        totalEnquiries,
      },
      pendingAccounts,
      recentActivity: recentAuditLogs,
    };
  }

  async listVerifications(role?: string, status?: string, search?: string) {
    const validRoles: Role[] =
      role === Role.CARE_PARTNER || role === Role.CARE_REQUESTER
        ? [role]
        : [Role.CARE_PARTNER, Role.CARE_REQUESTER];

    const validStatus =
      status && Object.values(AccountStatus).includes(status as AccountStatus)
        ? (status as AccountStatus)
        : undefined;

    const q = search?.trim();

    return this.prisma.user.findMany({
      where: {
        role: { in: validRoles },
        ...(validStatus ? { status: validStatus } : {}),
        ...(q
          ? {
              OR: [
                { fullName: { contains: q, mode: 'insensitive' } },
                { email: { contains: q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        verifiedAt: true,
        rejectionReason: true,
        infoRequestNote: true,
        createdAt: true,
        partnerProfile: true,
        requesterProfile: { include: { elders: true } },
      },
    });
  }

  private async ensureTargetUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.role === Role.ADMIN) {
      throw new NotFoundException({ message: 'Account not found in verification queue.' });
    }
    return user;
  }

  async verifyAccount(id: string, adminId: string, dto: VerifyAccountDto) {
    await this.ensureTargetUser(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        status: AccountStatus.VERIFIED,
        verifiedAt: new Date(),
        verifiedById: adminId,
        rejectionReason: null,
        infoRequestNote: dto.note ?? null,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        verifiedAt: true,
      },
    });

    await Promise.all([
      this.prisma.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'ACCOUNT_VERIFIED',
          targetType: 'User',
          targetId: id,
          details: { role: updated.role, note: dto.note ?? null },
        },
      }),
      this.prisma.notification.create({
        data: {
          userId: id,
          title: 'Account Verified',
          body: 'Your Sanidhyam account has been verified. You can now log in to your portal.',
        },
      }),
    ]);

    return updated;
  }

  async rejectAccount(id: string, adminId: string, dto: RejectAccountDto) {
    await this.ensureTargetUser(id);
    if (!dto.reason?.trim()) {
      throw new BadRequestException({ message: 'Rejection reason is required.' });
    }
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        status: AccountStatus.REJECTED,
        rejectionReason: dto.reason.trim(),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        rejectionReason: true,
      },
    });

    await Promise.all([
      this.prisma.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'ACCOUNT_REJECTED',
          targetType: 'User',
          targetId: id,
          details: { reason: dto.reason.trim() },
        },
      }),
      this.prisma.notification.create({
        data: {
          userId: id,
          title: 'Application Rejected',
          body: `Reason: ${dto.reason.trim()}`,
        },
      }),
    ]);

    return updated;
  }

  async requestMoreInfo(id: string, adminId: string, dto: RequestInfoDto) {
    await this.ensureTargetUser(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        status: AccountStatus.PENDING_VERIFICATION,
        infoRequestNote: dto.note.trim(),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        status: true,
        infoRequestNote: true,
      },
    });

    await Promise.all([
      this.prisma.auditLog.create({
        data: {
          actorUserId: adminId,
          action: 'ACCOUNT_INFO_REQUESTED',
          targetType: 'User',
          targetId: id,
          details: { note: dto.note.trim() },
        },
      }),
      this.prisma.notification.create({
        data: {
          userId: id,
          title: 'Additional Information Needed',
          body: dto.note.trim(),
        },
      }),
    ]);

    return updated;
  }

  async suspendAccount(id: string, adminId: string) {
    await this.ensureTargetUser(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: AccountStatus.SUSPENDED },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'ACCOUNT_SUSPENDED', targetType: 'User', targetId: id },
    });
    return updated;
  }

  async reactivateAccount(id: string, adminId: string) {
    await this.ensureTargetUser(id);
    const updated = await this.prisma.user.update({
      where: { id },
      data: { status: AccountStatus.VERIFIED, verifiedAt: new Date(), verifiedById: adminId },
      select: { id: true, fullName: true, email: true, role: true, status: true },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'ACCOUNT_REACTIVATED', targetType: 'User', targetId: id },
    });
    return updated;
  }

  async listCareRequests() {
    return this.prisma.careRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        requesterUser: { select: { fullName: true, email: true, phone: true } },
        assignedPartner: { select: { fullName: true, email: true, phone: true } },
        elderProfile: true,
      },
    });
  }

  async listEnquiries() {
    return this.prisma.enquiry.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async listAuditLogs() {
    return this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: { actorUser: { select: { fullName: true, email: true, role: true } } },
    });
  }
}
