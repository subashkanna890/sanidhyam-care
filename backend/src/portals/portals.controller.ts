import {
  Body,
  Controller,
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
import { Role } from '@prisma/client';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';
import { PartnerService } from './partner.service';
import {
  AddMedicineDto,
  ApplyLeaveDto,
  CareLogPayloadDto,
  CreateCareRequestDto,
  CreateElderDto,
  DeclineOfferDto,
  DocumentReplacedDto,
  EditCareRequestDto,
  FileComplaintDto,
  GeoActionDto,
  ManualCheckInDto,
  ReportIncidentDto,
  RequesterActionDto,
  SubmitReviewDto,
  UpdateElderDto,
  UpdatePartnerAvailabilityDto,
} from './portals.dto';
import { RequesterService } from './requester.service';

@ApiTags('Portals')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PortalsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly partner: PartnerService,
    private readonly requester: RequesterService,
  ) {}

  @Get('partner/dashboard')
  @Roles(Role.CARE_PARTNER)
  async partnerDashboard(@Req() req: Request & { user: { id: string } }) {
    const dash = await this.partner.getDashboard(req.user.id);
    const assignments = await this.partner.listActiveClients(req.user.id);
    return { user: req.user, ...dash, assignments };
  }

  @Get('partner/offers')
  @Roles(Role.CARE_PARTNER)
  partnerOffers(@Req() req: Request & { user: { id: string } }) {
    return this.partner.listOffers(req.user.id);
  }

  @Post('partner/offers/:id/accept')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  acceptOffer(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.partner.respondOffer(id, req.user.id, true);
  }

  @Post('partner/offers/:id/decline')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  declineOffer(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: DeclineOfferDto,
  ) {
    return this.partner.respondOffer(id, req.user.id, false, body.reason);
  }

  @Get('partner/clients')
  @Roles(Role.CARE_PARTNER)
  partnerClients(@Req() req: Request & { user: { id: string } }) {
    return this.partner.listActiveClients(req.user.id);
  }

  @Get('partner/schedule')
  @Roles(Role.CARE_PARTNER)
  partnerSchedule(@Req() req: Request & { user: { id: string } }) {
    return this.partner.listSchedule(req.user.id);
  }

  @Post('partner/shifts/:id/check-in')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  checkIn(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: GeoActionDto,
  ) {
    return this.partner.checkIn(id, req.user.id, dto);
  }

  @Post('partner/shifts/:id/manual-check-in')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  manualCheckIn(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: ManualCheckInDto,
  ) {
    return this.partner.requestManualCheckIn(id, req.user.id, body);
  }

  @Post('partner/shifts/:id/check-out')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  checkOut(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() dto: GeoActionDto,
  ) {
    return this.partner.checkOut(id, req.user.id, dto);
  }

  @Get('partner/shifts/:id/care-log')
  @Roles(Role.CARE_PARTNER)
  async getShiftCareLog(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    const shift = await this.prisma.shift.findUnique({
      where: { id },
      include: {
        careRequest: {
          include: {
            elderProfile: {
              include: { medicineSchedules: { where: { active: true } }, consentRecord: true },
            },
          },
        },
        careLog: true,
      },
    });
    if (!shift || shift.partnerId !== req.user.id) return null;
    return shift;
  }

  @Put('partner/shifts/:id/care-log/draft')
  @Roles(Role.CARE_PARTNER)
  saveCareLogDraft(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: CareLogPayloadDto,
  ) {
    return this.partner.saveOrSubmitCareLog(id, req.user.id, false, body);
  }

  @Post('partner/shifts/:id/care-log/submit')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  submitCareLog(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: CareLogPayloadDto,
  ) {
    return this.partner.saveOrSubmitCareLog(id, req.user.id, true, body);
  }

  @Post('partner/incidents')
  @Roles(Role.CARE_PARTNER)
  reportPartnerIncident(
    @Req() req: Request & { user: { id: string } },
    @Body() body: ReportIncidentDto,
  ) {
    return this.partner.reportIncident(req.user.id, body);
  }

  @Get('partner/incidents-reviews')
  @Roles(Role.CARE_PARTNER)
  async partnerIncidentsAndReviews(@Req() req: Request & { user: { id: string } }) {
    const [incidents, reviews] = await Promise.all([
      this.prisma.incident.findMany({ where: { reportedById: req.user.id }, orderBy: { createdAt: 'desc' } }),
      this.prisma.review.findMany({
        where: { partnerId: req.user.id, hidden: false },
        orderBy: { createdAt: 'desc' },
        include: { requester: { select: { fullName: true } }, careRequest: { select: { title: true } } },
      }),
    ]);
    return { incidents, reviews };
  }

  @Get('partner/attendance')
  @Roles(Role.CARE_PARTNER)
  async partnerAttendance(@Req() req: Request & { user: { id: string } }) {
    return this.prisma.shift.findMany({
      where: { partnerId: req.user.id },
      orderBy: { date: 'desc' },
      take: 60,
      include: {
        careRequest: { select: { title: true, city: true } },
        attendance: true,
      },
    });
  }

  @Get('partner/leaves')
  @Roles(Role.CARE_PARTNER)
  async partnerLeaves(@Req() req: Request & { user: { id: string } }) {
    const [leaveTypes, balances, requests] = await Promise.all([
      this.prisma.leaveType.findMany({ where: { active: true } }),
      this.prisma.leaveBalance.findMany({
        where: { userId: req.user.id, year: new Date().getFullYear() },
        include: { leaveType: true },
      }),
      this.prisma.leaveRequest.findMany({
        where: { partnerId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: { leaveType: true },
      }),
    ]);
    return { leaveTypes, balances, requests };
  }

  @Post('partner/leaves')
  @Roles(Role.CARE_PARTNER)
  applyPartnerLeave(
    @Req() req: Request & { user: { id: string } },
    @Body() body: ApplyLeaveDto,
  ) {
    return this.partner.applyLeave(req.user.id, body);
  }

  @Post('partner/leaves/:id/cancel')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  cancelPartnerLeave(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.partner.cancelLeave(id, req.user.id);
  }

  @Get('partner/availability')
  @Roles(Role.CARE_PARTNER)
  getPartnerAvailability(@Req() req: Request & { user: { id: string } }) {
    return this.partner.getAvailabilityAndDocs(req.user.id);
  }

  @Patch('partner/availability')
  @Roles(Role.CARE_PARTNER)
  updatePartnerAvailability(
    @Req() req: Request & { user: { id: string } },
    @Body() body: UpdatePartnerAvailabilityDto,
  ) {
    return this.partner.updateAvailability(req.user.id, body);
  }

  @Post('partner/documents/replaced')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  notifyDocumentReplaced(
    @Req() req: Request & { user: { id: string } },
    @Body() body: DocumentReplacedDto,
  ) {
    return this.partner.handleSensitiveDocumentReplaced(req.user.id, body.type);
  }

  @Get('requester/dashboard')
  @Roles(Role.CARE_REQUESTER)
  async requesterDashboard(@Req() req: Request & { user: { id: string } }) {
    const dash = await this.requester.getDashboard(req.user.id);
    return { user: req.user, ...dash };
  }

  @Get('requester/elders')
  @Roles(Role.CARE_REQUESTER)
  listElders(@Req() req: Request & { user: { id: string } }) {
    return this.requester.listElders(req.user.id);
  }

  @Post('requester/elders')
  @Roles(Role.CARE_REQUESTER)
  createElder(@Req() req: Request & { user: { id: string } }, @Body() body: CreateElderDto) {
    return this.requester.createElder(req.user.id, body);
  }

  @Patch('requester/elders/:id')
  @Roles(Role.CARE_REQUESTER)
  updateElder(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: UpdateElderDto,
  ) {
    return this.requester.updateElder(id, req.user.id, body);
  }

  @Post('requester/elders/:id/medicines')
  @Roles(Role.CARE_REQUESTER)
  addMedicine(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: AddMedicineDto,
  ) {
    return this.requester.addMedicineSchedule(id, req.user.id, body);
  }

  @Get('requester/requests')
  @Roles(Role.CARE_REQUESTER)
  listRequesterRequests(@Req() req: Request & { user: { id: string } }) {
    return this.prisma.careRequest.findMany({
      where: { requesterUserId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        elderProfile: { select: { id: true, name: true, age: true } },
        assignedPartner: { select: { id: true, fullName: true } },
      },
    });
  }

  @Post('requester/requests')
  @Roles(Role.CARE_REQUESTER)
  createCareRequest(
    @Req() req: Request & { user: { id: string } },
    @Body() dto: CreateCareRequestDto,
  ) {
    return this.requester.createCareRequest(req.user.id, dto);
  }

  @Get('requester/requests/:id')
  @Roles(Role.CARE_REQUESTER)
  getRequesterRequestDetail(@Param('id') id: string, @Req() req: Request & { user: { id: string } }) {
    return this.requester.getRequestDetail(id, req.user.id);
  }

  @Patch('requester/requests/:id')
  @Roles(Role.CARE_REQUESTER)
  editCareRequest(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: EditCareRequestDto,
  ) {
    return this.requester.editCareRequest(id, req.user.id, body);
  }

  @Post('requester/requests/:id/action')
  @Roles(Role.CARE_REQUESTER)
  @HttpCode(HttpStatus.OK)
  requesterRequestAction(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string } },
    @Body() body: RequesterActionDto,
  ) {
    return this.requester.requesterTransition(id, req.user.id, body.action, body.reason, body.extensionEndDate);
  }

  @Get('requester/reports')
  @Roles(Role.CARE_REQUESTER)
  requesterReports(@Req() req: Request & { user: { id: string } }) {
    return this.requester.getReportsAndVitals(req.user.id);
  }

  @Get('requester/reports/export.pdf')
  @Roles(Role.CARE_REQUESTER)
  async exportRequesterReportPdf(
    @Req() req: Request & { user: { id: string } },
    @Query('period') period: 'daily' | 'weekly' | 'monthly' = 'weekly',
    @Res() res: Response,
  ) {
    const buf = await this.requester.exportCareReportPdf(req.user.id, period);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sanidhyam-care-report-${period}.pdf"`);
    res.send(buf);
  }

  @Get('requester/attendance')
  @Roles(Role.CARE_REQUESTER)
  requesterAttendance(@Req() req: Request & { user: { id: string } }) {
    return this.prisma.shift.findMany({
      where: { careRequest: { requesterUserId: req.user.id } },
      orderBy: { date: 'desc' },
      take: 60,
      include: {
        careRequest: { select: { title: true, serviceAddress: true } },
        partner: { select: { fullName: true } },
        attendance: true,
      },
    });
  }

  @Get('requester/incidents-reviews')
  @Roles(Role.CARE_REQUESTER)
  async requesterIncidentsAndReviews(@Req() req: Request & { user: { id: string } }) {
    const [incidents, reviews] = await Promise.all([
      this.prisma.incident.findMany({
        where: { careRequest: { requesterUserId: req.user.id } },
        orderBy: { createdAt: 'desc' },
        include: { careRequest: { select: { title: true } } },
      }),
      this.prisma.review.findMany({
        where: { requesterId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: { partner: { select: { fullName: true } }, careRequest: { select: { title: true } } },
      }),
    ]);
    return { incidents, reviews };
  }

  @Post('requester/reviews')
  @Roles(Role.CARE_REQUESTER)
  submitReview(@Req() req: Request & { user: { id: string } }, @Body() body: SubmitReviewDto) {
    return this.requester.submitReview(req.user.id, body);
  }

  @Get('requester/complaints-docs')
  @Roles(Role.CARE_REQUESTER)
  async requesterComplaintsAndDocs(@Req() req: Request & { user: { id: string } }) {
    const [complaints, docs] = await Promise.all([
      this.prisma.complaint.findMany({
        where: { filedById: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: { careRequest: { select: { title: true } } },
      }),
      this.requester.getDocumentsAndInvoices(req.user.id),
    ]);
    return { complaints, ...docs };
  }

  @Post('requester/complaints')
  @Roles(Role.CARE_REQUESTER)
  fileComplaint(@Req() req: Request & { user: { id: string } }, @Body() body: FileComplaintDto) {
    return this.requester.fileComplaintOrPartnerChange(req.user.id, body);
  }
}
