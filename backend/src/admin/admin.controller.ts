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
import { PrismaService } from '../prisma/prisma.service';
import { PlatformSettings, SettingsService } from '../settings/settings.service';
import { createSignedUrlPath } from '../uploads/uploads.module';
import { AdminOpsService } from './admin-ops.service';
import {
  AssignPartnerDto,
  BroadcastMessageDto,
  BulkVerificationDto,
  CreateAdminUserDto,
  DecideComplaintDto,
  DecideLeaveDto,
  DecideManualAttendanceDto,
  ModerateReviewDto,
  RejectAccountDto,
  ReplaceShiftPartnerDto,
  RequestInfoDto,
  ResolveAlertDto,
  ResolveIncidentDto,
  TransitionRequestDto,
  UpdateEnquiryDto,
  UpdatePartnerAdminDto,
  UpdatePlatformSettingsDto,
  UpdateAdminSubRoleDto,
  UpsertBlogDto,
  UpsertFaqDto,
  UpsertLeaveTypeDto,
  UpsertServiceDto,
  VerifyAccountDto,
} from './admin.dto';
import { AdminService } from './admin.service';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(
    private readonly adminService: AdminService,
    private readonly ops: AdminOpsService,
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
  ) {}

  @Get('overview')
  async overview() {
    const [base, ext] = await Promise.all([
      this.adminService.getOverview(),
      this.ops.getExtendedOverview(),
    ]);
    return { ...base, ...ext };
  }

  @Get('verifications')
  verifications(
    @Query('role') role?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ) {
    return this.adminService.listVerifications(role, status, search);
  }

  @Get('verifications/:id/documents')
  async verificationDocs(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
  ) {
    const docs = await this.prisma.document.findMany({ where: { ownerUserId: id } });
    await this.prisma.auditLog.create({
      data: {
        actorUserId: req.user.id,
        action: 'VIEW_VERIFICATION_DOCUMENTS',
        targetType: 'User',
        targetId: id,
      },
    });
    return docs.map((d) => ({ ...d, signedUrl: createSignedUrlPath(d.id) }));
  }

  @Post('verifications/bulk')
  @HttpCode(HttpStatus.OK)
  bulkVerify(@Req() req: Request & { user: { id: string } }, @Body() dto: BulkVerificationDto) {
    return this.ops.bulkVerifyAction(req.user.id, dto);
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

  @Get('care-requests')
  careRequests(
    @Query('status') status?: string,
    @Query('city') city?: string,
    @Query('urgency') urgency?: string,
    @Query('service') service?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.ops.listRequestsFiltered({
      status,
      city,
      urgency,
      service,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('care-requests/:id')
  careRequestDetail(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.ops.getRequestDetail(id, req.user.id);
  }

  @Post('care-requests/:id/transition')
  @HttpCode(HttpStatus.OK)
  transitionCareRequest(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: TransitionRequestDto,
  ) {
    return this.ops.transitionRequest(id, req.user.id, dto);
  }

  @Get('care-requests/:id/candidates')
  candidatePartners(@Param('id') id: string) {
    return this.ops.getCandidatePartners(id);
  }

  @Post('care-requests/:id/assign')
  @HttpCode(HttpStatus.OK)
  assignPartner(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: AssignPartnerDto,
  ) {
    return this.ops.assignPartner(id, req.user.id, dto, false);
  }

  @Post('care-requests/:id/reassign')
  @HttpCode(HttpStatus.OK)
  reassignPartner(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: AssignPartnerDto,
  ) {
    return this.ops.assignPartner(id, req.user.id, dto, true);
  }

  @Get('assignments')
  assignments() {
    return this.ops.listAssignmentsAndReplacements();
  }

  @Post('shifts/:id/assign-replacement')
  @HttpCode(HttpStatus.OK)
  assignShiftReplacement(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: ReplaceShiftPartnerDto,
  ) {
    return this.ops.assignShiftReplacement(id, dto.partnerId, req.user.id);
  }

  @Get('enquiries')
  enquiries(@Query('status') status?: string, @Query('search') search?: string) {
    return this.ops.listEnquiriesFiltered(status, search);
  }

  @Post('enquiries/:id/update')
  @HttpCode(HttpStatus.OK)
  updateEnquiry(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: UpdateEnquiryDto,
  ) {
    return this.ops.updateEnquiry(id, req.user.id, dto);
  }

  @Post('enquiries/:id/convert')
  @HttpCode(HttpStatus.OK)
  convertEnquiry(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.ops.convertEnquiryToRequest(id, req.user.id);
  }

  @Get('partners')
  partners() {
    return this.ops.listPartnersDetailed();
  }

  @Get('partners/:id')
  partnerDetail(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.ops.getPartnerDetail(id, req.user.id);
  }

  @Patch('partners/:id')
  updatePartner(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: UpdatePartnerAdminDto,
  ) {
    return this.ops.updatePartnerAdmin(id, req.user.id, dto);
  }

  @Get('requesters')
  requesters() {
    return this.ops.listRequestersDetailed();
  }

  @Get('requesters/:id')
  requesterDetail(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.ops.getRequesterDetail(id, req.user.id);
  }

  @Get('attendance')
  attendance(@Query('from') from?: string, @Query('to') to?: string, @Query('status') status?: string) {
    return this.ops.listAttendanceAdmin(from, to, status);
  }

  @Post('attendance/:id/decide-manual')
  @HttpCode(HttpStatus.OK)
  decideManualAttendance(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: DecideManualAttendanceDto,
  ) {
    return this.ops.decideManualAttendance(id, req.user.id, dto);
  }

  @Get('attendance/export.csv')
  async exportAttendanceCsv(@Res() res: Response) {
    const csv = await this.ops.exportAttendanceCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="sanidhyam-attendance.csv"');
    res.send(csv);
  }

  @Get('leaves')
  leaves() {
    return this.ops.listLeavesAdmin();
  }

  @Post('leaves/:id/decide')
  @HttpCode(HttpStatus.OK)
  decideLeave(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: DecideLeaveDto,
  ) {
    return this.ops.decideLeave(id, req.user.id, dto);
  }

  @Get('reports/care-logs')
  careReportsAndIncidents() {
    return this.ops.listCareReportsAndIncidents();
  }

  @Post('incidents/:id/resolve')
  @HttpCode(HttpStatus.OK)
  resolveIncident(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: ResolveIncidentDto,
  ) {
    return this.ops.resolveIncident(id, req.user.id, dto);
  }

  @Get('complaints')
  complaintsAndReviews() {
    return this.ops.listComplaintsAndReviews();
  }

  @Post('complaints/:id/decide')
  @HttpCode(HttpStatus.OK)
  decideComplaint(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: DecideComplaintDto,
  ) {
    return this.ops.decideComplaint(id, req.user.id, dto);
  }

  @Post('reviews/:id/moderate')
  @HttpCode(HttpStatus.OK)
  moderateReview(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: ModerateReviewDto,
  ) {
    return this.ops.moderateReview(id, req.user.id, dto);
  }

  @Get('sos')
  sosAlerts() {
    return this.ops.listSosAlerts();
  }

  @Post('sos/:id/resolve')
  @HttpCode(HttpStatus.OK)
  resolveSos(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: ResolveAlertDto,
  ) {
    return this.ops.resolveSosAlert(id, req.user.id, dto);
  }

  @Post('messages/broadcast')
  @HttpCode(HttpStatus.OK)
  broadcast(@Req() req: Request & { user: { id: string } }, @Body() dto: BroadcastMessageDto) {
    return this.ops.broadcastAnnouncement(req.user.id, dto);
  }

  @Get('analytics')
  analytics() {
    return this.ops.getAnalyticsAndBilling();
  }

  @Post('billing/generate')
  @HttpCode(HttpStatus.OK)
  generateBilling(@Req() req: Request & { user: { id: string } }) {
    return this.ops.generateMonthlyBilling(req.user.id);
  }

  @Post('billing/invoices/:id/mark-paid')
  @HttpCode(HttpStatus.OK)
  markInvoicePaid(@Param('id') id: string) {
    return this.prisma.invoice.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date(), paymentRef: `MANUAL-${Date.now()}` },
    });
  }

  @Post('billing/payouts/:id/mark-paid')
  @HttpCode(HttpStatus.OK)
  markPayoutPaid(@Param('id') id: string) {
    return this.prisma.payout.update({
      where: { id },
      data: { status: 'PAID', paidAt: new Date(), transactionId: `PAYOUT-${Date.now()}` },
    });
  }

  @Get('analytics/export.pdf')
  async exportAnalyticsPdf(@Res() res: Response) {
    const buf = await this.ops.exportAnalyticsPdf();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="sanidhyam-report.pdf"');
    res.send(buf);
  }

  @Get('cms')
  cmsAll() {
    return this.ops.getCmsAll();
  }

  @Post('cms/blog')
  upsertBlog(@Body() body: UpsertBlogDto) {
    if (body.id) {
      return this.prisma.blogPost.update({ where: { id: body.id }, data: body });
    }
    return this.prisma.blogPost.create({ data: body });
  }

  @Delete('cms/blog/:id')
  deleteBlog(@Param('id') id: string) {
    return this.prisma.blogPost.delete({ where: { id } });
  }

  @Post('cms/faq')
  upsertFaq(@Body() body: UpsertFaqDto) {
    if (body.id) {
      return this.prisma.faq.update({ where: { id: body.id }, data: body });
    }
    return this.prisma.faq.create({ data: body });
  }

  @Delete('cms/faq/:id')
  deleteFaq(@Param('id') id: string) {
    return this.prisma.faq.delete({ where: { id } });
  }

  @Post('cms/service-categories')
  upsertService(@Body() body: UpsertServiceDto) {
    return this.prisma.serviceCategory.upsert({
      where: { slug: body.slug },
      update: body,
      create: body,
    });
  }

  @Get('settings')
  getSettings() {
    return this.settings.getAll();
  }

  @Put('settings')
  async updateSettings(
    @Req() req: Request & { user: { id: string } },
    @Body() body: UpdatePlatformSettingsDto,
  ) {
    const updated = await this.settings.updateMany(body as Partial<PlatformSettings>, req.user.id);
    await this.prisma.auditLog.create({
      data: { actorUserId: req.user.id, action: 'SETTINGS_UPDATED', targetType: 'Setting', details: body as object },
    });
    return updated;
  }

  @Get('leave-types')
  leaveTypes() {
    return this.prisma.leaveType.findMany({ orderBy: { code: 'asc' } });
  }

  @Post('leave-types')
  upsertLeaveType(@Body() body: UpsertLeaveTypeDto) {
    return this.prisma.leaveType.upsert({
      where: { code: body.code.toUpperCase() },
      update: { name: body.name, yearlyQuota: body.yearlyQuota, isPaid: body.isPaid ?? true },
      create: { code: body.code.toUpperCase(), name: body.name, yearlyQuota: body.yearlyQuota, isPaid: body.isPaid ?? true },
    });
  }

  @Post('users/admin')
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN)
  createAdmin(@Req() req: Request & { user: { id: string } }, @Body() dto: CreateAdminUserDto) {
    return this.ops.createAdminAccount(req.user.id, dto);
  }

  @Get('users/admin')
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  listAdmins() {
    return this.ops.listAdminAccounts();
  }

  @Patch('users/admin/:id/sub-role')
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN)
  updateAdminSubRole(
    @Param('id') id: string,
    @Body() dto: UpdateAdminSubRoleDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.ops.updateAdminSubRole(id, dto.adminSubRole, req.user.id);
  }

  @Get('audit-logs')
  auditLogs(@Query('action') action?: string, @Query('targetType') targetType?: string) {
    if (!action && !targetType) {
      return this.adminService.listAuditLogs();
    }
    return this.prisma.auditLog.findMany({
      where: {
        ...(action ? { action: { contains: action, mode: 'insensitive' } } : {}),
        ...(targetType ? { targetType } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actorUser: { select: { fullName: true, email: true, role: true } } },
    });
  }
}
