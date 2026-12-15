import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { RejectAccountDto, RequestInfoDto, VerifyAccountDto } from './admin.dto';
import { AdminService } from './admin.service';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  overview() {
    return this.adminService.getOverview();
  }

  @Get('verifications')
  verifications(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listVerifications(role, status, search);
  }

  @Post('verifications/:id/verify')
  @HttpCode(HttpStatus.OK)
  verify(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: VerifyAccountDto,
  ) {
    return this.adminService.verifyAccount(id, req.user.id, dto);
  }

  @Post('verifications/:id/reject')
  @HttpCode(HttpStatus.OK)
  reject(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: RejectAccountDto,
  ) {
    return this.adminService.rejectAccount(id, req.user.id, dto);
  }

  @Post('verifications/:id/request-info')
  @HttpCode(HttpStatus.OK)
  requestInfo(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: RequestInfoDto,
  ) {
    return this.adminService.requestMoreInfo(id, req.user.id, dto);
  }

  @Post('verifications/:id/suspend')
  @HttpCode(HttpStatus.OK)
  suspend(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.adminService.suspendAccount(id, req.user.id);
  }

  @Post('verifications/:id/reactivate')
  @HttpCode(HttpStatus.OK)
  reactivate(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.adminService.reactivateAccount(id, req.user.id);
  }

  @Get('requests')
  requests() {
    return this.adminService.listCareRequests();
  }

  @Get('enquiries')
  enquiries() {
    return this.adminService.listEnquiries();
  }

  @Get('audit-logs')
  auditLogs() {
    return this.adminService.listAuditLogs();
  }
}
