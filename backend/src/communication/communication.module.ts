import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  Module,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsNumber, IsOptional, IsString, MinLength } from 'class-validator';
import { Request } from 'express';
import { AuthModule } from '../auth/auth.module';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from '../notifications/notifications.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { SettingsService } from '../settings/settings.service';

export class CreateConversationDto {
  @IsString()
  recipientId!: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;
}

export class SendMessageDto {
  @IsString()
  @MinLength(1)
  body!: string;

  @IsOptional()
  @IsString()
  attachmentUrl?: string;
}

export class CreateSosDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  locationText?: string;

  @IsOptional()
  @IsString()
  message?: string;
}

export class CreateTicketDto {
  @IsString()
  @MinLength(3)
  subject!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsString()
  @MinLength(5)
  message!: string;
}

@ApiTags('Communication')
@Controller()
export class CommunicationController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly realtime: RealtimeGateway,
    private readonly settings: SettingsService,
  ) {}

  @Get('public/content')
  async publicContent() {
    const [
      services,
      faqs,
      blogs,
      cfg,
      verifiedCompanions,
      activeFamilies,
      completedShifts,
    ] = await Promise.all([
      this.prisma.serviceCategory.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.faq.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: 'desc' } }),
      this.settings.getAll(),
      this.prisma.user.count({ where: { role: Role.CARE_PARTNER, status: 'VERIFIED' } }),
      this.prisma.user.count({ where: { role: Role.CARE_REQUESTER, status: 'VERIFIED' } }),
      this.prisma.shift.count({ where: { status: 'COMPLETED' } }),
    ]);
    return {
      services,
      faqs,
      blogs,
      companyProfile: cfg.companyProfile,
      cities: cfg.cities,
      stats: {
        verifiedCompanions,
        activeFamilies,
        activeCities: cfg.cities.length,
        completedShifts,
      },
    };
  }

  @Get('notifications')
  @UseGuards(JwtAuthGuard)
  async listNotifications(@Req() req: Request & { user: { id: string } }) {
    const [items, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      this.prisma.notification.count({
        where: { userId: req.user.id, readAt: null },
      }),
    ]);
    return { items, unreadCount };
  }

  @Post('notifications/:id/read')
  @UseGuards(JwtAuthGuard)
  async markNotificationRead(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    await this.prisma.notification.updateMany({
      where: { id, userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }

  @Post('notifications/read-all')
  @UseGuards(JwtAuthGuard)
  async markAllRead(@Req() req: Request & { user: { id: string } }) {
    await this.prisma.notification.updateMany({
      where: { userId: req.user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true };
  }

  @Get('conversations')
  @UseGuards(JwtAuthGuard)
  async listConversations(@Req() req: Request & { user: { id: string; role: Role } }) {
    const where =
      req.user.role === Role.ADMIN
        ? {}
        : {
            OR: [{ participantAId: req.user.id }, { participantBId: req.user.id }],
          };
    return this.prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      include: {
        participantA: { select: { id: true, fullName: true, role: true, email: true } },
        participantB: { select: { id: true, fullName: true, role: true, email: true } },
        careRequest: { select: { id: true, title: true, status: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  @Post('conversations')
  @UseGuards(JwtAuthGuard)
  async createOrOpenConversation(
    @Req() req: Request & { user: { id: string; role: Role } },
    @Body() dto: CreateConversationDto,
  ) {
    if (dto.recipientId === req.user.id) {
      throw new BadRequestException('Cannot start a conversation with yourself.');
    }
    const target = await this.prisma.user.findUnique({ where: { id: dto.recipientId } });
    if (!target) throw new NotFoundException('Recipient not found.');

    // Enforce chat privacy rules for Partner <-> Requester conversations
    if (req.user.role !== Role.ADMIN && target.role !== Role.ADMIN) {
      const link = await this.prisma.careRequest.findFirst({
        where: {
          OR: [
            { requesterUserId: req.user.id, assignedPartnerId: target.id },
            { requesterUserId: target.id, assignedPartnerId: req.user.id },
          ],
          status: { in: ['ACCEPTED', 'ACTIVE', 'PAUSED'] },
        },
      });
      if (!link) {
        throw new ForbiddenException(
          'Sanidhyam Companion and Care Requester messaging unlocks only after an assignment is accepted.',
        );
      }
    }

    const [aId, bId] = [req.user.id, target.id].sort();
    const existing = await this.prisma.conversation.findFirst({
      where: {
        participantAId: aId,
        participantBId: bId,
        careRequestId: dto.careRequestId ?? null,
      },
      include: {
        participantA: { select: { id: true, fullName: true, role: true } },
        participantB: { select: { id: true, fullName: true, role: true } },
      },
    });
    if (existing) return existing;

    return this.prisma.conversation.create({
      data: {
        participantAId: aId,
        participantBId: bId,
        careRequestId: dto.careRequestId ?? null,
      },
      include: {
        participantA: { select: { id: true, fullName: true, role: true } },
        participantB: { select: { id: true, fullName: true, role: true } },
      },
    });
  }

  @Get('conversations/:id/messages')
  @UseGuards(JwtAuthGuard)
  async getMessages(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string; role: Role } },
  ) {
    const conv = await this.prisma.conversation.findUnique({ where: { id } });
    if (!conv) throw new NotFoundException('Conversation not found.');
    if (
      req.user.role !== Role.ADMIN &&
      conv.participantAId !== req.user.id &&
      conv.participantBId !== req.user.id
    ) {
      throw new ForbiddenException('You do not have access to this conversation.');
    }

    await this.prisma.message.updateMany({
      where: { conversationId: id, senderId: { not: req.user.id }, readAt: null },
      data: { readAt: new Date() },
    });

    return this.prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: { select: { id: true, fullName: true, role: true } },
      },
    });
  }

  @Post('conversations/:id/messages')
  @UseGuards(JwtAuthGuard)
  async sendMessage(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string; fullName: string; role: Role } },
    @Body() dto: SendMessageDto,
  ) {
    const conv = await this.prisma.conversation.findUnique({ where: { id } });
    if (!conv) throw new NotFoundException('Conversation not found.');
    if (
      req.user.role !== Role.ADMIN &&
      conv.participantAId !== req.user.id &&
      conv.participantBId !== req.user.id
    ) {
      throw new ForbiddenException('Access denied.');
    }

    const msg = await this.prisma.message.create({
      data: {
        conversationId: id,
        senderId: req.user.id,
        body: dto.body.trim(),
        attachmentUrl: dto.attachmentUrl,
      },
      include: { sender: { select: { id: true, fullName: true, role: true } } },
    });

    await this.prisma.conversation.update({
      where: { id },
      data: { lastMessageAt: new Date() },
    });

    const recipientId = conv.participantAId === req.user.id ? conv.participantBId : conv.participantAId;
    this.realtime.emitToUser(recipientId, 'message:new', msg);
    this.realtime.emitToUser(req.user.id, 'message:new', msg);
    await this.notifications.notify({
      userIds: [recipientId],
      type: 'MESSAGE',
      title: `New message from ${req.user.fullName}`,
      body: dto.body.trim().slice(0, 140),
      link: '/messages',
      sendPush: true,
    });
    return msg;
  }

  @Post('sos')
  @UseGuards(JwtAuthGuard)
  async triggerSos(
    @Req() req: Request & { user: { id: string; fullName: string; phone?: string | null; role: Role } },
    @Body() dto: CreateSosDto,
  ) {
    const alert = await this.prisma.sosAlert.create({
      data: {
        raisedById: req.user.id,
        careRequestId: dto.careRequestId ?? null,
        latitude: dto.latitude,
        longitude: dto.longitude,
        locationText: dto.locationText,
        message: dto.message?.trim() || 'Emergency SOS triggered via Sanidhyam portal.',
        status: 'OPEN',
      },
      include: {
        raisedBy: { select: { id: true, fullName: true, phone: true, role: true } },
        careRequest: {
          select: { id: true, title: true, requesterUserId: true, assignedPartnerId: true },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: req.user.id,
        action: 'SOS_TRIGGERED',
        targetType: 'SosAlert',
        targetId: alert.id,
        details: { locationText: dto.locationText, latitude: dto.latitude, longitude: dto.longitude },
      },
    });

    this.realtime.emitToRole(Role.ADMIN, 'sos:alert', alert);
    await this.notifications.notifyAdmins({
      type: 'SOS',
      title: `EMERGENCY SOS: ${req.user.fullName}`,
      body: alert.message || 'Immediate coordinator response required.',
      link: '/admin/sos',
      sendEmail: true,
      sendPush: true,
      metadata: { sosAlertId: alert.id },
    });

    if (alert.careRequest) {
      const otherIds = [
        alert.careRequest.requesterUserId,
        alert.careRequest.assignedPartnerId,
      ].filter((uid): uid is string => Boolean(uid && uid !== req.user.id));
      if (otherIds.length > 0) {
        await this.notifications.notify({
          userIds: otherIds,
          type: 'SOS',
          title: `SOS Alert on ${alert.careRequest.title}`,
          body: `${req.user.fullName} raised an emergency alert. Coordinators notified.`,
          link: '/incidents',
          sendEmail: true,
          sendPush: true,
        });
      }
    }

    return alert;
  }

  @Get('tickets')
  @UseGuards(JwtAuthGuard)
  listMyTickets(@Req() req: Request & { user: { id: string; role: Role } }) {
    if (req.user.role === Role.ADMIN) {
      return this.prisma.supportTicket.findMany({
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, fullName: true, email: true, role: true } } },
      });
    }
    return this.prisma.supportTicket.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Post('tickets')
  @UseGuards(JwtAuthGuard)
  async createTicket(
    @Req() req: Request & { user: { id: string; fullName: string } },
    @Body() dto: CreateTicketDto,
  ) {
    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId: req.user.id,
        subject: dto.subject.trim(),
        category: dto.category || 'GENERAL',
        message: dto.message.trim(),
      },
    });
    await this.notifications.notifyAdmins({
      type: 'SUPPORT_TICKET',
      title: `New support ticket: ${ticket.subject}`,
      body: `${req.user.fullName}: ${ticket.message.slice(0, 120)}`,
      link: '/admin/complaints',
    });
    return ticket;
  }

  @Get('search')
  @UseGuards(JwtAuthGuard)
  async globalSearch(
    @Req() req: Request & { user: { id: string; role: Role } },
    @Query('q') q = '',
  ) {
    const query = q.trim();
    if (query.length < 2) return { results: [] };

    if (req.user.role === Role.ADMIN) {
      const [users, requests, enquiries] = await Promise.all([
        this.prisma.user.findMany({
          where: {
            OR: [
              { fullName: { contains: query, mode: 'insensitive' } },
              { email: { contains: query, mode: 'insensitive' } },
            ],
          },
          take: 5,
          select: { id: true, fullName: true, email: true, role: true },
        }),
        this.prisma.careRequest.findMany({
          where: {
            OR: [
              { title: { contains: query, mode: 'insensitive' } },
              { city: { contains: query, mode: 'insensitive' } },
            ],
          },
          take: 5,
          select: { id: true, title: true, status: true, city: true },
        }),
        this.prisma.enquiry.findMany({
          where: {
            OR: [
              { fullName: { contains: query, mode: 'insensitive' } },
              { city: { contains: query, mode: 'insensitive' } },
            ],
          },
          take: 5,
          select: { id: true, fullName: true, city: true, status: true },
        }),
      ]);
      return {
        results: [
          ...users.map((u) => ({
            type: u.role === 'CARE_PARTNER' ? 'Sanidhyam Companion' : 'User',
            id: u.id,
            title: u.fullName,
            subtitle: `${u.email} · ${u.role}`,
            href: u.role === 'CARE_PARTNER' ? '/admin/partners' : '/admin/requesters',
          })),
          ...requests.map((r) => ({
            type: 'Care Request',
            id: r.id,
            title: r.title,
            subtitle: `${r.city} · ${r.status}`,
            href: `/admin/care-requests/${r.id}`,
          })),
          ...enquiries.map((e) => ({
            type: 'Enquiry',
            id: e.id,
            title: e.fullName,
            subtitle: `${e.city} · ${e.status}`,
            href: '/admin/enquiries',
          })),
        ],
      };
    }

    if (req.user.role === Role.CARE_PARTNER) {
      const shifts = await this.prisma.shift.findMany({
        where: {
          partnerId: req.user.id,
          careRequest: { title: { contains: query, mode: 'insensitive' } },
        },
        take: 6,
        include: { careRequest: { select: { title: true, city: true } } },
      });
      return {
        results: shifts.map((s) => ({
          type: 'Shift',
          id: s.id,
          title: s.careRequest.title,
          subtitle: `${s.careRequest.city} · ${s.status}`,
          href: '/partner/schedule',
        })),
      };
    }

    const requests = await this.prisma.careRequest.findMany({
      where: {
        requesterUserId: req.user.id,
        title: { contains: query, mode: 'insensitive' },
      },
      take: 6,
      select: { id: true, title: true, status: true, city: true },
    });
    return {
      results: requests.map((r) => ({
        type: 'Care Request',
        id: r.id,
        title: r.title,
        subtitle: `${r.city} · ${r.status}`,
        href: `/requester/requests/${r.id}`,
      })),
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [CommunicationController],
})
export class CommunicationModule {}
