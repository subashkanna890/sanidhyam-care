import { Global, Injectable, Logger, Module } from '@nestjs/common';
import { AccountStatus, Prisma, Role } from '@prisma/client';
import * as nodemailer from 'nodemailer';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

export interface NotifyOptions {
  userIds: string[];
  type?: string;
  title: string;
  body: string;
  link?: string;
  metadata?: Record<string, unknown>;
  sendEmail?: boolean;
  sendPush?: boolean;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
    } else {
      this.transporter = nodemailer.createTransport({ jsonTransport: true });
    }
  }

  async notify(opts: NotifyOptions): Promise<void> {
    const uniqueIds = Array.from(new Set(opts.userIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;

    const users = await this.prisma.user.findMany({
      where: { id: { in: uniqueIds }, deletedAt: null },
      select: { id: true, email: true, fullName: true, notifEmail: true, notifPush: true, expoPushToken: true },
    });

    if (users.length === 0) return;

    const created = await Promise.all(
      users.map((u) =>
        this.prisma.notification.create({
          data: {
            userId: u.id,
            type: opts.type || 'SYSTEM',
            title: opts.title,
            body: opts.body,
            link: opts.link,
            metadata: opts.metadata as Prisma.InputJsonValue | undefined,
          },
        }),
      ),
    );

    for (const notif of created) {
      this.realtime.emitToUser(notif.userId, 'notification:new', notif);
    }

    if (opts.sendEmail) {
      for (const u of users) {
        if (!u.notifEmail || !u.email) continue;
        this.transporter
          .sendMail({
            from: process.env.MAIL_FROM || 'Sanidhyam <care@sanidhyamcare.com>',
            to: u.email,
            subject: `[Sanidhyam] ${opts.title}`,
            text: `Hello ${u.fullName},\n\n${opts.body}\n\n— Sanidhyam Team`,
          })
          .catch((err) => this.logger.warn(`Email dispatch skipped: ${String(err)}`));
      }
    }

    if (opts.sendPush) {
      const pushTargets = users.filter((u) => u.notifPush && u.expoPushToken?.startsWith('ExponentPushToken'));
      if (pushTargets.length > 0) {
        fetch('https://exp.host/--/api/v2/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(
            pushTargets.map((u) => ({
              to: u.expoPushToken,
              sound: 'default',
              title: opts.title,
              body: opts.body,
              data: { link: opts.link, ...(opts.metadata || {}) },
            })),
          ),
        }).catch((err) => this.logger.warn(`Expo push failed: ${String(err)}`));
      }
    }
  }

  async sendExternalEmail(toEmail: string, toName: string, title: string, body: string): Promise<void> {
    if (!toEmail) return;
    await this.transporter
      .sendMail({
        from: process.env.MAIL_FROM || 'Sanidhyam <care@sanidhyamcare.com>',
        to: toEmail,
        subject: `[Sanidhyam] ${title}`,
        text: `Hello ${toName || 'Family Member'},\n\n${body}\n\n— Sanidhyam Team`,
      })
      .catch((err) => this.logger.warn(`External email skipped: ${String(err)}`));
  }

  async notifyAdmins(opts: Omit<NotifyOptions, 'userIds'>): Promise<void> {
    const admins = await this.prisma.user.findMany({
      where: { role: Role.ADMIN, status: AccountStatus.VERIFIED, deletedAt: null },
      select: { id: true },
    });
    await this.notify({
      ...opts,
      userIds: admins.map((a) => a.id),
    });
  }
}

@Global()
@Module({
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule {}
