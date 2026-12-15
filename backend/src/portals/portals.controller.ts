import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsArray, IsInt, IsOptional, IsString, Min, MinLength } from 'class-validator';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

export class CreateCareRequestDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsArray()
  serviceTypes!: string[];

  @IsString()
  city!: string;

  @IsString()
  scheduleType!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  hoursPerDay?: number;

  @IsString()
  serviceAddress!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

@ApiTags('Portals')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PortalsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('partner/dashboard')
  @Roles(Role.CARE_PARTNER)
  async partnerDashboard(@Req() req: Request & { user: { id: string } }) {
    const [profile, assignments, notifications] = await Promise.all([
      this.prisma.partnerProfile.findUnique({ where: { userId: req.user.id } }),
      this.prisma.careRequest.findMany({
        where: { assignedPartnerId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          requesterUser: { select: { fullName: true, phone: true } },
          elderProfile: true,
        },
      }),
      this.prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    return {
      user: req.user,
      profile,
      assignments,
      notifications,
    };
  }

  @Get('requester/dashboard')
  @Roles(Role.CARE_REQUESTER)
  async requesterDashboard(@Req() req: Request & { user: { id: string } }) {
    const [profile, requests, notifications] = await Promise.all([
      this.prisma.requesterProfile.findUnique({
        where: { userId: req.user.id },
        include: { elders: true },
      }),
      this.prisma.careRequest.findMany({
        where: { requesterUserId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          assignedPartner: {
            select: {
              fullName: true,
              phone: true,
              partnerProfile: { select: { city: true, skills: true, ratingAvg: true } },
            },
          },
          elderProfile: true,
        },
      }),
      this.prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);

    return {
      user: req.user,
      profile,
      requests,
      notifications,
    };
  }

  @Post('requester/requests')
  @Roles(Role.CARE_REQUESTER)
  async createCareRequest(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: CreateCareRequestDto,
  ) {
    const reqProfile = await this.prisma.requesterProfile.findUnique({
      where: { userId: req.user.id },
      include: { elders: true },
    });
    const careRequest = await this.prisma.careRequest.create({
      data: {
        requesterUserId: req.user.id,
        elderProfileId: reqProfile?.elders?.[0]?.id ?? null,
        title: dto.title.trim(),
        serviceTypes: dto.serviceTypes,
        city: dto.city.trim(),
        scheduleType: dto.scheduleType.trim(),
        hoursPerDay: dto.hoursPerDay ?? 8,
        serviceAddress: dto.serviceAddress.trim(),
        notes: dto.notes?.trim() || null,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: req.user.id,
        action: 'CARE_REQUEST_CREATED',
        targetType: 'CareRequest',
        targetId: careRequest.id,
      },
    });
    return careRequest;
  }
}
