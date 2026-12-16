import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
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
  CreateAddonBookingDto,
  CreateDiscountCodeDto,
  CreateProviderDto,
  CreateRazorpayOrderDto,
  CreateReferralDto,
  CreateSplitsDto,
  CreateSubscriptionDto,
  PaySplitDto,
  PreviewSubscriptionDto,
  RecordManualPaymentDto,
  UpdateAddonBookingAdminDto,
  UpdateAddonDto,
  UpdateDiscountCodeDto,
  UpdatePlanDto,
  UpdateProviderDto,
  VerifyRazorpayPaymentDto,
} from './plans-billing.dto';
import { PlansBillingService } from './plans-billing.service';

@ApiTags('Plans & Billing')
@Controller()
export class PlansBillingController {
  constructor(private readonly service: PlansBillingService) {}

  @Get('plans')
  getPublicCatalog() {
    return this.service.getPublicCatalog();
  }

  @Get('public/billing-split/:token')
  getSplitByToken(@Param('token') token: string) {
    return this.service.getSplitByToken(token);
  }

  @Post('public/billing-split/:token/pay')
  @HttpCode(HttpStatus.OK)
  paySplitByToken(@Param('token') token: string, @Body() body: PaySplitDto) {
    return this.service.paySplitByToken(token, body);
  }

  @Get('admin/plans-billing')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  adminCatalog() {
    return this.service.adminGetCatalogAndConfig();
  }

  @Patch('admin/plans/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN)
  updatePlan(
    @Param('id') id: string,
    @Body() dto: UpdatePlanDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.updatePlan(id, dto, req.user.id);
  }

  @Patch('admin/addons/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  updateAddon(
    @Param('id') id: string,
    @Body() dto: UpdateAddonDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.updateAddon(id, dto, req.user.id);
  }

  @Post('admin/providers')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  createProvider(@Body() dto: CreateProviderDto) {
    return this.service.createProvider(dto);
  }

  @Patch('admin/providers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  updateProvider(@Param('id') id: string, @Body() dto: UpdateProviderDto) {
    return this.service.updateProvider(id, dto);
  }

  @Post('admin/discount-codes')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  createDiscountCode(@Body() dto: CreateDiscountCodeDto) {
    return this.service.createDiscountCode(dto);
  }

  @Patch('admin/discount-codes/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  updateDiscountCode(@Param('id') id: string, @Body() dto: UpdateDiscountCodeDto) {
    return this.service.updateDiscountCode(id, dto);
  }

  @Get('admin/subscriptions')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  listAdminSubscriptions() {
    return this.service.listAdminSubscriptions();
  }

  @Post('admin/payments/manual')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  recordManualPayment(
    @Body() dto: RecordManualPaymentDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.recordManualPayment(dto, req.user.id);
  }

  @Get('admin/addon-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER, AdminSubRole.SUPERVISING_NURSE)
  listAdminAddonBookings() {
    return this.service.listAdminAddonBookings();
  }

  @Patch('admin/addon-bookings/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, AdminSubRolesGuard)
  @Roles(Role.ADMIN)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  updateAddonBookingAdmin(
    @Param('id') id: string,
    @Body() dto: UpdateAddonBookingAdminDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.updateAddonBookingAdmin(id, dto, req.user.id);
  }

  @Post('requester/subscriptions/preview')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  @HttpCode(HttpStatus.OK)
  previewSubscription(
    @Body() dto: PreviewSubscriptionDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.previewSubscription(req.user.id, dto);
  }

  @Post('requester/subscriptions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  createSubscription(
    @Body() dto: CreateSubscriptionDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createSubscription(req.user.id, dto);
  }

  @Get('requester/subscriptions')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  listRequesterSubscriptions(@Req() req: Request & { user: { id: string } }) {
    return this.service.listRequesterSubscriptions(req.user.id);
  }

  @Post('requester/subscriptions/:id/splits')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  createSplits(
    @Param('id') id: string,
    @Body() dto: CreateSplitsDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createBillingSplits(id, req.user.id, dto);
  }

  @Post('requester/payments/razorpay-order')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  createRazorpayOrder(
    @Body() dto: CreateRazorpayOrderDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createRazorpayOrder(req.user.id, dto);
  }

  @Post('requester/payments/verify')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  @HttpCode(HttpStatus.OK)
  verifyRazorpayPayment(
    @Body() dto: VerifyRazorpayPaymentDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.verifyRazorpayPayment(req.user.id, dto);
  }

  @Get('payments/:id/receipt.pdf')
  @UseGuards(JwtAuthGuard)
  async downloadReceiptPdf(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string; role: string } },
    @Res() res: Response,
  ) {
    const pdf = await this.service.buildReceiptPdf(id, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sanidhyam-receipt-${id}.pdf"`);
    res.send(pdf);
  }

  @Get('requester/referrals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  listReferrals(@Req() req: Request & { user: { id: string } }) {
    return this.service.listReferrals(req.user.id);
  }

  @Post('requester/referrals')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  createReferral(
    @Body() dto: CreateReferralDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createReferral(req.user.id, dto);
  }

  @Post('requester/addon-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  createAddonBooking(
    @Body() dto: CreateAddonBookingDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createAddonBooking(req.user.id, dto);
  }

  @Get('requester/addon-bookings')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CARE_REQUESTER)
  listRequesterAddonBookings(@Req() req: Request & { user: { id: string } }) {
    return this.service.listRequesterAddonBookings(req.user.id);
  }
}
