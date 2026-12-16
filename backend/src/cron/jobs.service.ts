import { Injectable, Logger, Module } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AssignmentStatus, CareRequestStatus, ShiftStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SettingsService } from '../settings/settings.service';

@Injectable()
export class JobsService {
  private readonly logger = new Logger(JobsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async markMissedShifts() {
    const cfg = await this.settings.getAll();
    const cutoffMs = (cfg.graceMinutes + 30) * 60_000;
    const cutoff = new Date(Date.now() - cutoffMs);

    const overdue = await this.prisma.shift.findMany({
      where: {
        status: ShiftStatus.SCHEDULED,
        startTime: { lte: cutoff },
        attendance: null,
      },
      include: {
        careRequest: { select: { id: true, title: true, requesterUserId: true } },
        partner: { select: { id: true, fullName: true } },
      },
    });

    for (const shift of overdue) {
      await this.prisma.$transaction(async (tx) => {
        await tx.shift.update({
          where: { id: shift.id },
          data: { status: ShiftStatus.MISSED },
        });
        if (shift.partnerId) {
          await tx.attendance.upsert({
            where: { shiftId: shift.id },
            update: { status: 'ABSENT' },
            create: {
              shiftId: shift.id,
              partnerId: shift.partnerId,
              status: 'ABSENT',
            },
          });
        }
      });

      this.realtime.emitBroadcast('shift:updated', { shiftId: shift.id, status: 'MISSED' });
      await this.notifications.notifyAdmins({
        type: 'MISSED_SHIFT',
        title: `Missed shift: ${shift.careRequest.title}`,
        body: `${shift.partner?.fullName || 'Assigned partner'} did not check in within grace window.`,
        link: '/admin/attendance',
      });
      await this.notifications.notify({
        userIds: [shift.careRequest.requesterUserId],
        type: 'MISSED_SHIFT',
        title: `Shift missed alert`,
        body: `Care Partner missed scheduled check-in for ${shift.careRequest.title}. Coordinators have been alerted.`,
        link: '/requester/attendance',
      });
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async expireUnansweredOffers() {
    const now = new Date();
    const expiredOffers = await this.prisma.assignment.findMany({
      where: {
        status: AssignmentStatus.OFFERED,
        expiresAt: { lte: now },
      },
      include: {
        careRequest: { select: { id: true, title: true } },
        partner: { select: { fullName: true } },
      },
    });

    for (const offer of expiredOffers) {
      await this.prisma.$transaction(async (tx) => {
        await tx.assignment.update({
          where: { id: offer.id },
          data: {
            status: AssignmentStatus.DECLINED,
            declineReason: 'Offer expired after 24 hours without response',
            respondedAt: now,
          },
        });
        await tx.careRequest.updateMany({
          where: { id: offer.careRequestId, status: CareRequestStatus.ASSIGNED },
          data: { status: CareRequestStatus.UNDER_REVIEW, assignedPartnerId: null },
        });
      });

      await this.notifications.notifyAdmins({
        type: 'OFFER_EXPIRED',
        title: `Assignment offer expired: ${offer.careRequest.title}`,
        body: `${offer.partner.fullName} did not respond within 24h. Request returned to Under Review.`,
        link: `/admin/care-requests/${offer.careRequestId}`,
      });
    }
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async sendUpcomingShiftReminders() {
    const now = new Date();
    const windowEnd = new Date(now.getTime() + 35 * 60_000);
    const windowStart = new Date(now.getTime() + 20 * 60_000);

    const upcoming = await this.prisma.shift.findMany({
      where: {
        status: ShiftStatus.SCHEDULED,
        startTime: { gte: windowStart, lte: windowEnd },
        partnerId: { not: null },
      },
      include: { careRequest: { select: { title: true, serviceAddress: true } } },
    });

    for (const shift of upcoming) {
      if (!shift.partnerId) continue;
      const alreadySent = await this.prisma.notification.findFirst({
        where: {
          userId: shift.partnerId,
          type: 'SHIFT_REMINDER',
          createdAt: { gte: new Date(now.getTime() - 60 * 60_000) },
          body: { contains: shift.id },
        },
      });
      if (!alreadySent) {
        await this.notifications.notify({
          userIds: [shift.partnerId],
          type: 'SHIFT_REMINDER',
          title: 'Upcoming shift in ~30 minutes',
          body: `Reminder (${shift.id}): ${shift.careRequest.title} at ${shift.careRequest.serviceAddress}.`,
          link: '/partner/check-in',
          sendPush: true,
        });
      }
    }
  }

  @Cron(CronExpression.EVERY_DAY_AT_8AM)
  async checkExpiringDocumentsAndDailySummary() {
    const in14Days = new Date(Date.now() + 14 * 24 * 60 * 60_000);
    const expiring = await this.prisma.document.findMany({
      where: { expiresAt: { lte: in14Days, gte: new Date() } },
      include: { ownerUser: { select: { id: true, fullName: true } } },
    });

    for (const doc of expiring) {
      await this.notifications.notify({
        userIds: [doc.ownerUserId],
        type: 'DOCUMENT_EXPIRING',
        title: `Document expiring soon: ${doc.title}`,
        body: `Your ${doc.type} (${doc.fileName}) expires on ${doc.expiresAt?.toISOString().slice(0, 10)}.`,
        link: '/partner/documents',
        sendEmail: true,
      });
    }

    if (expiring.length > 0) {
      await this.notifications.notifyAdmins({
        type: 'DOCUMENT_EXPIRING',
        title: `${expiring.length} partner document(s) expiring within 14 days`,
        body: 'Review expiring documents in Admin Needs Attention.',
        link: '/admin',
      });
    }
    this.logger.log(`Daily summary check completed (${expiring.length} expiring docs).`);
  }
}

@Module({
  providers: [JobsService],
})
export class JobsModule {}
