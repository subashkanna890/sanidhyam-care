import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminSubRole, Role } from '@prisma/client';
import { Request, Response } from 'express';
import { AdminSubRoles } from '../auth/admin-subroles.decorator';
import { AdminSubRolesGuard } from '../auth/admin-subroles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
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
import { CareOpsService } from './care-ops.service';

@ApiTags('Care Operations, Quality, DPDP & Pilot KPIs')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CareOpsController {
  constructor(private readonly service: CareOpsService) {}

  @Post('admin/care-requests/:id/backup-partner')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  assignBackup(
    @Param('id') id: string,
    @Body() dto: AssignBackupPartnerDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.assignBackupPartner(id, dto, req.user.id);
  }

  @Get('requester/requests/:id/switch-eligibility')
  @Roles(Role.CARE_REQUESTER)
  getSwitchEligibility(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.getSwitchEligibility(id, req.user.id);
  }

  @Post('requester/requests/:id/request-different-companion')
  @Roles(Role.CARE_REQUESTER)
  @HttpCode(HttpStatus.OK)
  requestDifferentCompanion(
    @Param('id') id: string,
    @Body() dto: RequestDifferentCompanionDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.requestDifferentCompanion(id, req.user.id, dto);
  }

  @Get('requester/elders/:elderId/family-members')
  @Roles(Role.CARE_REQUESTER)
  listFamilyMembers(
    @Param('elderId') elderId: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.listFamilyMembers(elderId, req.user.id);
  }

  @Post('requester/elders/:elderId/family-members')
  @Roles(Role.CARE_REQUESTER)
  inviteFamilyMember(
    @Param('elderId') elderId: string,
    @Body() dto: CreateFamilyMemberDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.inviteFamilyMember(elderId, req.user.id, dto);
  }

  @Get('requester/elders/:elderId/checklist')
  @Roles(Role.CARE_REQUESTER, Role.ADMIN)
  listChecklist(@Param('elderId') elderId: string) {
    return this.service.listChecklist(elderId);
  }

  @Post('requester/elders/:elderId/checklist')
  @Roles(Role.CARE_REQUESTER)
  addChecklistItem(
    @Param('elderId') elderId: string,
    @Body() dto: CreateChecklistItemDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.addChecklistItem(elderId, req.user.id, dto);
  }

  @Delete('requester/checklist/:id')
  @Roles(Role.CARE_REQUESTER)
  deleteChecklistItem(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.deleteChecklistItem(id, req.user.id);
  }

  @Get('partner/shifts/:id/checklist')
  @Roles(Role.CARE_PARTNER)
  listShiftChecklist(
    @Param('id') shiftId: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.listPartnerShiftChecklist(shiftId, req.user.id);
  }

  @Post('partner/checklist/:id/complete')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  completeChecklistItem(
    @Param('id') id: string,
    @Body() dto: CompleteChecklistItemDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.completeChecklistItem(id, req.user.id, dto);
  }

  @Post('partner/shifts/:id/leave-visit-safety')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  leaveVisitSafety(
    @Param('id') id: string,
    @Body() dto: LeaveVisitSafetyDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.leaveVisitForSafety(id, req.user.id, dto);
  }

  @Get('admin/weekly-reports')
  @Roles(Role.ADMIN)
  listAdminWeeklyReports() {
    return this.service.listAdminWeeklyReports();
  }

  @Post('admin/weekly-reports')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.SUPERVISING_NURSE)
  createWeeklyReport(
    @Body() dto: CreateWeeklyReportDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createWeeklyReport(dto, req.user.id);
  }

  @Patch('admin/weekly-reports/:id')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.SUPERVISING_NURSE)
  updateWeeklyReport(@Param('id') id: string, @Body() dto: UpdateWeeklyReportDto) {
    return this.service.updateWeeklyReport(id, dto);
  }

  @Post('admin/weekly-reports/:id/publish')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.SUPERVISING_NURSE)
  @HttpCode(HttpStatus.OK)
  publishWeeklyReport(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.publishWeeklyReport(id, req.user.id);
  }

  @Get('requester/weekly-reports')
  @Roles(Role.CARE_REQUESTER)
  listRequesterWeeklyReports(@Req() req: Request & { user: { id: string } }) {
    return this.service.listRequesterWeeklyReports(req.user.id);
  }

  @Get('admin/escalations')
  @Roles(Role.ADMIN)
  listEscalations(@Query('status') status?: string) {
    return this.service.listEscalations(status);
  }

  @Post('admin/escalations')
  @Roles(Role.ADMIN)
  createEscalation(
    @Body() dto: CreateEscalationDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createEscalation(dto, req.user.id);
  }

  @Patch('admin/escalations/:id/acknowledge')
  @Roles(Role.ADMIN)
  acknowledgeEscalation(
    @Param('id') id: string,
    @Body() dto: AcknowledgeEscalationDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.acknowledgeEscalation(id, dto, req.user.id);
  }

  @Patch('admin/escalations/:id/resolve')
  @Roles(Role.ADMIN)
  resolveEscalation(
    @Param('id') id: string,
    @Body() dto: ResolveEscalationDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.resolveEscalation(id, dto, req.user.id);
  }

  @Get('circles')
  listCircles() {
    return this.service.listCircles();
  }

  @Post('admin/circles')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  createCircle(
    @Body() dto: CreateCircleDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createCircle(dto, req.user.id);
  }

  @Patch('admin/circles/:id')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  updateCircle(@Param('id') id: string, @Body() dto: UpdateCircleDto) {
    return this.service.updateCircle(id, dto);
  }

  @Post('requester/circles/:id/rsvp')
  @Roles(Role.CARE_REQUESTER)
  rsvpCircle(
    @Param('id') id: string,
    @Body() dto: CircleRsvpDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.rsvpCircle(id, req.user.id, dto);
  }

  @Get('memory-book/:elderId')
  listMemoryBook(@Param('elderId') elderId: string) {
    return this.service.listMemoryBook(elderId);
  }

  @Post('memory-book')
  addMemoryEntry(
    @Body() dto: CreateMemoryEntryDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.addMemoryEntry(dto, req.user.id);
  }

  @Get('memory-book/:elderId/pdf')
  async downloadMemoryBookPdf(@Param('elderId') elderId: string, @Res() res: Response) {
    const pdf = await this.service.buildMemoryBookPdf(elderId);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sanidhyam-memory-book-${elderId}.pdf"`);
    res.send(pdf);
  }

  @Post('admin/partners/:id/nurse-signoff')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.SUPERVISING_NURSE)
  @HttpCode(HttpStatus.OK)
  nurseSignOff(
    @Param('id') partnerId: string,
    @Body() dto: NurseSignOffDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.nurseSignOffPartner(partnerId, dto, req.user.id);
  }

  @Get('admin/spot-visits')
  @Roles(Role.ADMIN)
  listSpotVisits() {
    return this.service.listSpotVisits();
  }

  @Post('admin/spot-visits')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER, AdminSubRole.SUPERVISING_NURSE)
  createSpotVisit(
    @Body() dto: CreateSpotVisitDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createSpotVisit(dto, req.user.id);
  }

  @Post('concerns')
  @Roles(Role.CARE_PARTNER, Role.CARE_REQUESTER)
  createPrivateConcern(
    @Body() dto: CreatePrivateConcernDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createPrivateConcern(dto, req.user.id);
  }

  @Get('admin/concerns')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  listPrivateConcerns() {
    return this.service.listPrivateConcernsAdmin();
  }

  @Patch('admin/concerns/:id')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  decideConcern(
    @Param('id') id: string,
    @Body() dto: DecideConcernDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.decideConcern(id, dto, req.user.id);
  }

  @Get('requester/consents')
  @Roles(Role.CARE_REQUESTER)
  listRequesterConsents(@Req() req: Request & { user: { id: string } }) {
    return this.service.listRequesterConsents(req.user.id);
  }

  @Get('privacy/consents/:elderId')
  @Roles(Role.CARE_REQUESTER, Role.ADMIN)
  getConsent(
    @Param('elderId') elderId: string,
    @Req() req: Request & { user: { id: string; role: string } },
  ) {
    return this.service.getOrUpdateConsent(elderId, req.user.id, req.user.role);
  }

  @Put('privacy/consents/:elderId')
  @Roles(Role.CARE_REQUESTER, Role.ADMIN)
  updateConsent(
    @Param('elderId') elderId: string,
    @Body() dto: UpdateConsentDto,
    @Req() req: Request & { user: { id: string; role: string } },
  ) {
    return this.service.getOrUpdateConsent(elderId, req.user.id, req.user.role, dto);
  }

  @Get('privacy/export')
  async exportData(
    @Req() req: Request & { user: { id: string } },
    @Res() res: Response,
  ) {
    const data = await this.service.exportPersonalData(req.user.id);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="sanidhyam-personal-data-dpdp.json"');
    res.send(JSON.stringify(data, null, 2));
  }

  @Post('privacy/delete-request')
  requestDelete(
    @Body() dto: DataDeleteRequestDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.requestDataDeletion(req.user.id, dto);
  }

  @Get('admin/pilot-kpis')
  @Roles(Role.ADMIN)
  getPilotKpis() {
    return this.service.getPilotKpis();
  }
}

@ApiTags('Overseas Family Access')
@Controller('public/family-invite')
export class PublicFamilyInviteController {
  constructor(private readonly service: CareOpsService) {}

  @Get(':inviteId')
  getInviteView(@Param('inviteId') inviteId: string) {
    return this.service.getPublicFamilyInviteView(inviteId);
  }

  @Post(':inviteId/checklist')
  addChecklistItem(
    @Param('inviteId') inviteId: string,
    @Body() body: { title: string; category?: string },
  ) {
    return this.service.addPublicFamilyChecklistItem(inviteId, body.title, body.category);
  }
}
