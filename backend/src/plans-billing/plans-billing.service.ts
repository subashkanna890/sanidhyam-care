import { randomBytes, createHmac } from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.module';
import { SettingsService } from '../settings/settings.service';
import { buildSimplePdf } from '../common/pdf.service';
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

export interface PriceBreakdownInput {
  monthlyPriceInr: number;
  perVisitPriceInr?: number | null;
  addonAmountInr?: number;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  discount?: { discountType: string; discountValue: number } | null;
  applyReferralCredit?: boolean;
  availableReferralVisits?: number;
  gstEnabled: boolean;
  gstRatePct: number;
}

export function calculateSubscriptionTotals(input: PriceBreakdownInput) {
  const isAnnual = input.billingCycle === 'ANNUAL';
  const monthsBilled = isAnnual ? 11 : 1; // 1 month free on yearly prepay
  const annualSavingsInr = isAnnual ? input.monthlyPriceInr : 0;
  const baseAmountInr = input.monthlyPriceInr * monthsBilled;
  const addonAmountInr = Math.max(0, input.addonAmountInr || 0);
  const preDiscountSubtotal = baseAmountInr + addonAmountInr;

  let discountAmountInr = 0;
  if (input.discount) {
    if (input.discount.discountType === 'PERCENT') {
      discountAmountInr = Math.round((preDiscountSubtotal * input.discount.discountValue) / 100);
    } else {
      discountAmountInr = input.discount.discountValue;
    }
    discountAmountInr = Math.min(preDiscountSubtotal, Math.max(0, discountAmountInr));
  }

  let referralCreditInr = 0;
  const referralCreditUsed = Boolean(
    input.applyReferralCredit && (input.availableReferralVisits || 0) > 0,
  );
  if (referralCreditUsed) {
    referralCreditInr = Math.min(
      Math.max(0, preDiscountSubtotal - discountAmountInr),
      input.perVisitPriceInr || 750,
    );
  }

  const taxableAmountInr = Math.max(
    0,
    preDiscountSubtotal - discountAmountInr - referralCreditInr,
  );
  const gstAmountInr = input.gstEnabled
    ? Math.round((taxableAmountInr * input.gstRatePct) / 100)
    : 0;
  const totalPayableInr = taxableAmountInr + gstAmountInr;

  return {
    baseAmountInr,
    addonAmountInr,
    preDiscountSubtotal,
    annualFreeMonthApplied: isAnnual,
    annualSavingsInr,
    discountAmountInr,
    referralCreditInr,
    referralCreditUsed,
    taxableAmountInr,
    gstEnabled: input.gstEnabled,
    gstRatePct: input.gstRatePct,
    gstAmountInr,
    totalPayableInr,
  };
}

@Injectable()
export class PlansBillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationsService,
  ) {}

  private nextReceiptNo() {
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const suffix = randomBytes(3).toString('hex').toUpperCase();
    return `SND-RCP-${d}-${suffix}`;
  }

  async getPublicCatalog() {
    const [plans, addons, cfg] = await Promise.all([
      this.prisma.plan.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      this.prisma.planAddon.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
      this.settings.getAll(),
    ]);
    return {
      plans,
      addons,
      gstEnabled: cfg.gstEnabled,
      gstRatePct: cfg.gstRatePct,
      note: 'Plan 2 clinical add-on rates are provisional and editable in Admin Settings once finalised with doctors.',
    };
  }

  async adminGetCatalogAndConfig() {
    const [plans, addons, providers, discountCodes, cfg] = await Promise.all([
      this.prisma.plan.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.planAddon.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.provider.findMany({ orderBy: [{ specialty: 'asc' }, { fullName: 'asc' }] }),
      this.prisma.discountCode.findMany({ orderBy: { createdAt: 'desc' } }),
      this.settings.getAll(),
    ]);
    return { plans, addons, providers, discountCodes, settings: cfg };
  }

  async updatePlan(id: string, dto: UpdatePlanDto, adminId: string) {
    const existing = await this.prisma.plan.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Plan not found.');
    const updated = await this.prisma.plan.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.tagline !== undefined ? { tagline: dto.tagline } : {}),
        ...(dto.monthlyPriceInr !== undefined ? { monthlyPriceInr: dto.monthlyPriceInr } : {}),
        ...(dto.perVisitPriceInr !== undefined ? { perVisitPriceInr: dto.perVisitPriceInr } : {}),
        ...(dto.visitsPerWeek !== undefined ? { visitsPerWeek: dto.visitsPerWeek } : {}),
        ...(dto.directCostInr !== undefined ? { directCostInr: dto.directCostInr } : {}),
        ...(dto.hoursLabel !== undefined ? { hoursLabel: dto.hoursLabel } : {}),
        ...(dto.includes !== undefined ? { includes: dto.includes } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        updatedById: adminId,
      },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'PLAN_UPDATED', targetType: 'Plan', targetId: id, details: dto as object },
    });
    return updated;
  }

  async updateAddon(id: string, dto: UpdateAddonDto, adminId: string) {
    const existing = await this.prisma.planAddon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Add-on not found.');
    const updated = await this.prisma.planAddon.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.minPriceInr !== undefined ? { minPriceInr: dto.minPriceInr } : {}),
        ...(dto.maxPriceInr !== undefined ? { maxPriceInr: dto.maxPriceInr } : {}),
        ...(dto.defaultPriceInr !== undefined ? { defaultPriceInr: dto.defaultPriceInr } : {}),
        ...(dto.unitLabel !== undefined ? { unitLabel: dto.unitLabel } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
    });
    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'ADDON_UPDATED', targetType: 'PlanAddon', targetId: id, details: dto as object },
    });
    return updated;
  }

  async createProvider(dto: CreateProviderDto) {
    return this.prisma.provider.create({
      data: {
        fullName: dto.fullName.trim(),
        specialty: dto.specialty,
        phone: dto.phone.trim(),
        email: dto.email?.trim() || null,
        city: dto.city?.trim() || 'Thiruvananthapuram',
        registrationNo: dto.registrationNo?.trim() || null,
        rateInr: dto.rateInr,
      },
    });
  }

  async updateProvider(id: string, dto: UpdateProviderDto) {
    const p = await this.prisma.provider.findUnique({ where: { id } });
    if (!p) throw new NotFoundException('Provider not found.');
    return this.prisma.provider.update({
      where: { id },
      data: dto,
    });
  }

  async createDiscountCode(dto: CreateDiscountCodeDto) {
    return this.prisma.discountCode.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        label: dto.label.trim(),
        partnerOrg: dto.partnerOrg?.trim() || null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async updateDiscountCode(id: string, dto: UpdateDiscountCodeDto) {
    return this.prisma.discountCode.update({ where: { id }, data: dto });
  }

  async previewSubscription(userId: string, dto: PreviewSubscriptionDto) {
    const plan = await this.prisma.plan.findUnique({ where: { code: dto.planCode } });
    if (!plan || !plan.active) throw new NotFoundException('Selected plan not found.');

    let discount: { code: string; label: string; discountType: string; discountValue: number } | null = null;
    if (dto.discountCode?.trim()) {
      const code = dto.discountCode.trim().toUpperCase();
      const found = await this.prisma.discountCode.findFirst({
        where: {
          code,
          active: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      });
      if (!found) throw new BadRequestException('Invalid or expired discount code.');
      discount = found;
    }

    const [cfg, earnedReferrals] = await Promise.all([
      this.settings.getAll(),
      this.prisma.referralReward.count({ where: { referrerUserId: userId, status: 'EARNED' } }),
    ]);

    const breakdown = calculateSubscriptionTotals({
      monthlyPriceInr: plan.monthlyPriceInr,
      perVisitPriceInr: plan.perVisitPriceInr,
      addonAmountInr: dto.addonAmountInr || 0,
      billingCycle: dto.billingCycle,
      discount,
      applyReferralCredit: dto.applyReferralCredit,
      availableReferralVisits: earnedReferrals,
      gstEnabled: cfg.gstEnabled,
      gstRatePct: cfg.gstRatePct,
    });

    return {
      plan,
      discountApplied: discount ? { code: discount.code, label: discount.label } : null,
      availableReferralVisits: earnedReferrals,
      breakdown,
    };
  }

  async createSubscription(userId: string, dto: CreateSubscriptionDto) {
    const preview = await this.previewSubscription(userId, dto);
    if (dto.careRequestId) {
      const req = await this.prisma.careRequest.findUnique({ where: { id: dto.careRequestId } });
      if (!req || req.requesterUserId !== userId) {
        throw new ForbiddenException('Care Request not accessible.');
      }
      await this.prisma.careRequest.update({
        where: { id: dto.careRequestId },
        data: { planCode: dto.planCode, budgetInr: preview.plan.monthlyPriceInr },
      });
    }

    const sub = await this.prisma.$transaction(async (tx) => {
      const created = dto.careRequestId
        ? await tx.subscription.upsert({
            where: { careRequestId: dto.careRequestId },
            update: {
              planId: preview.plan.id,
              billingCycle: dto.billingCycle,
              baseAmountInr: preview.breakdown.baseAmountInr,
              addonAmountInr: preview.breakdown.addonAmountInr,
              discountCode: preview.discountApplied?.code || null,
              discountAmountInr:
                preview.breakdown.discountAmountInr + preview.breakdown.referralCreditInr,
              annualFreeMonthApplied: preview.breakdown.annualFreeMonthApplied,
              gstEnabled: preview.breakdown.gstEnabled,
              gstRatePct: preview.breakdown.gstRatePct,
              gstAmountInr: preview.breakdown.gstAmountInr,
              totalPayableInr: preview.breakdown.totalPayableInr,
              referralCreditUsed: preview.breakdown.referralCreditUsed,
            },
            create: {
              careRequestId: dto.careRequestId,
              requesterUserId: userId,
              planId: preview.plan.id,
              billingCycle: dto.billingCycle,
              baseAmountInr: preview.breakdown.baseAmountInr,
              addonAmountInr: preview.breakdown.addonAmountInr,
              discountCode: preview.discountApplied?.code || null,
              discountAmountInr:
                preview.breakdown.discountAmountInr + preview.breakdown.referralCreditInr,
              annualFreeMonthApplied: preview.breakdown.annualFreeMonthApplied,
              gstEnabled: preview.breakdown.gstEnabled,
              gstRatePct: preview.breakdown.gstRatePct,
              gstAmountInr: preview.breakdown.gstAmountInr,
              totalPayableInr: preview.breakdown.totalPayableInr,
              referralCreditUsed: preview.breakdown.referralCreditUsed,
            },
            include: { plan: true },
          })
        : await tx.subscription.create({
            data: {
              requesterUserId: userId,
              planId: preview.plan.id,
              billingCycle: dto.billingCycle,
              baseAmountInr: preview.breakdown.baseAmountInr,
              addonAmountInr: preview.breakdown.addonAmountInr,
              discountCode: preview.discountApplied?.code || null,
              discountAmountInr:
                preview.breakdown.discountAmountInr + preview.breakdown.referralCreditInr,
              annualFreeMonthApplied: preview.breakdown.annualFreeMonthApplied,
              gstEnabled: preview.breakdown.gstEnabled,
              gstRatePct: preview.breakdown.gstRatePct,
              gstAmountInr: preview.breakdown.gstAmountInr,
              totalPayableInr: preview.breakdown.totalPayableInr,
              referralCreditUsed: preview.breakdown.referralCreditUsed,
            },
            include: { plan: true },
          });

      if (preview.breakdown.referralCreditUsed) {
        const ref = await tx.referralReward.findFirst({
          where: { referrerUserId: userId, status: 'EARNED' },
          orderBy: { createdAt: 'asc' },
        });
        if (ref) {
          await tx.referralReward.update({
            where: { id: ref.id },
            data: { status: 'REDEEMED', redeemedAt: new Date() },
          });
        }
      }

      return created;
    });

    return { subscription: sub, breakdown: preview.breakdown };
  }

  async listRequesterSubscriptions(userId: string) {
    return this.prisma.subscription.findMany({
      where: { requesterUserId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
        careRequest: { select: { id: true, title: true, status: true } },
        billingSplits: true,
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });
  }

  async listAdminSubscriptions() {
    return this.prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        plan: true,
        requesterUser: { select: { id: true, fullName: true, email: true, phone: true } },
        careRequest: { select: { id: true, title: true, status: true } },
        billingSplits: true,
        payments: { orderBy: { createdAt: 'desc' } },
      },
    });
  }

  async createBillingSplits(subscriptionId: string, userId: string, dto: CreateSplitsDto) {
    const sub = await this.prisma.subscription.findUnique({ where: { id: subscriptionId } });
    if (!sub || sub.requesterUserId !== userId) throw new NotFoundException('Subscription not found.');

    const pctSum = dto.splits.reduce((acc, s) => acc + s.sharePct, 0);
    if (pctSum !== 100) {
      throw new BadRequestException('Sibling share percentages must total exactly 100%.');
    }

    await this.prisma.billingSplit.deleteMany({
      where: { subscriptionId, status: 'PENDING' },
    });

    let runningInr = 0;
    const rows = [];
    for (let i = 0; i < dto.splits.length; i += 1) {
      const s = dto.splits[i];
      const shareInr =
        i === dto.splits.length - 1
          ? Math.max(0, sub.totalPayableInr - runningInr)
          : Math.round((sub.totalPayableInr * s.sharePct) / 100);
      runningInr += shareInr;
      const created = await this.prisma.billingSplit.create({
        data: {
          subscriptionId,
          payerName: s.payerName.trim(),
          payerEmail: s.payerEmail.trim().toLowerCase(),
          payerPhone: s.payerPhone?.trim() || null,
          sharePct: s.sharePct,
          amountInr: shareInr,
          paymentLinkToken: randomBytes(16).toString('hex'),
        },
      });
      rows.push(created);
    }
    return rows;
  }

  async getSplitByToken(token: string) {
    const split = await this.prisma.billingSplit.findUnique({
      where: { paymentLinkToken: token },
      include: {
        subscription: {
          include: {
            plan: true,
            requesterUser: { select: { fullName: true } },
          },
        },
      },
    });
    if (!split) throw new NotFoundException('Sibling payment link not found.');
    return split;
  }

  async paySplitByToken(token: string, dto: PaySplitDto) {
    const split = await this.prisma.billingSplit.findUnique({
      where: { paymentLinkToken: token },
      include: { subscription: true },
    });
    if (!split) throw new NotFoundException('Sibling payment link not found.');
    if (split.status === 'PAID') throw new BadRequestException('This split share is already paid.');

    const payRef = dto.gatewayPaymentId || `pay_split_${randomBytes(6).toString('hex')}`;
    const result = await this.prisma.$transaction(async (tx) => {
      const updatedSplit = await tx.billingSplit.update({
        where: { id: split.id },
        data: { status: 'PAID', paidAt: new Date(), paymentRef: payRef },
      });

      const receipt = await tx.paymentRecord.create({
        data: {
          subscriptionId: split.subscriptionId,
          billingSplitId: split.id,
          requesterUserId: split.subscription.requesterUserId,
          amountInr: split.amountInr,
          provider: 'RAZORPAY_TEST',
          gatewayPaymentId: payRef,
          status: 'CAPTURED',
          receiptNumber: this.nextReceiptNo(),
          paidAt: new Date(),
          notes: `Sibling split share (${split.sharePct}%) paid by ${split.payerName}`,
        },
      });

      const pendingCount = await tx.billingSplit.count({
        where: { subscriptionId: split.subscriptionId, status: { not: 'PAID' } },
      });

      if (pendingCount === 0) {
        const nextBillingDate = new Date();
        nextBillingDate.setMonth(
          nextBillingDate.getMonth() + (split.subscription.billingCycle === 'ANNUAL' ? 12 : 1),
        );
        await tx.subscription.update({
          where: { id: split.subscriptionId },
          data: { status: 'ACTIVE', lastPaidAt: new Date(), nextBillingDate },
        });
      }

      return { split: updatedSplit, payment: receipt, allSplitsSettled: pendingCount === 0 };
    });

    if (result.allSplitsSettled) {
      await this.markOnboardingFirstPayment(split.subscription.requesterUserId, split.subscription.careRequestId);
    }

    return result;
  }

  async createRazorpayOrder(userId: string, dto: CreateRazorpayOrderDto) {
    let amountInr = 0;
    let gstAmountInr = 0;
    let subscriptionId: string | undefined;

    if (dto.subscriptionId) {
      const sub = await this.prisma.subscription.findUnique({ where: { id: dto.subscriptionId } });
      if (!sub || sub.requesterUserId !== userId) throw new NotFoundException('Subscription not found.');
      amountInr = sub.totalPayableInr;
      gstAmountInr = sub.gstAmountInr;
      subscriptionId = sub.id;
    } else if (dto.addonBookingId) {
      const booking = await this.prisma.addonBooking.findUnique({ where: { id: dto.addonBookingId } });
      if (!booking || booking.requesterUserId !== userId) throw new NotFoundException('Booking not found.');
      amountInr = booking.totalInr;
      gstAmountInr = booking.gstAmountInr;
      subscriptionId = booking.subscriptionId ?? undefined;
    } else {
      throw new BadRequestException('Provide subscriptionId or addonBookingId.');
    }

    const receiptNumber = this.nextReceiptNo();
    let gatewayOrderId = `order_test_${randomBytes(6).toString('hex')}`;
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    let gatewayMode = 'TEST_SIMULATED';

    if (keyId && keySecret && !keyId.includes('placeholder')) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const resp = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: amountInr * 100,
            currency: 'INR',
            receipt: receiptNumber,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { id?: string };
          if (data.id) {
            gatewayOrderId = data.id;
            gatewayMode = 'RAZORPAY_TEST_API';
          }
        }
      } catch {
        // Fallback to local test order cleanly when network/sandbox credentials are unavailable
      }
    }

    const payment = await this.prisma.paymentRecord.create({
      data: {
        subscriptionId: subscriptionId ?? null,
        requesterUserId: userId,
        amountInr,
        gstAmountInr,
        provider: 'RAZORPAY_TEST',
        gatewayOrderId,
        status: 'CREATED',
        receiptNumber,
        notes: dto.addonBookingId ? `ADDON_BOOKING:${dto.addonBookingId}` : 'Monthly advance plan payment',
      },
    });

    return {
      paymentRecordId: payment.id,
      receiptNumber: payment.receiptNumber,
      gatewayOrderId,
      amountPaise: amountInr * 100,
      amountInr,
      currency: 'INR',
      razorpayKeyId: keyId || 'rzp_test_sanidhyam_demo',
      gatewayMode,
    };
  }

  async verifyRazorpayPayment(userId: string, dto: VerifyRazorpayPaymentDto) {
    const rec = await this.prisma.paymentRecord.findUnique({ where: { id: dto.paymentRecordId } });
    if (!rec || rec.requesterUserId !== userId) throw new NotFoundException('Payment record not found.');
    if (rec.status === 'CAPTURED') return rec;

    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    if (secret && !secret.includes('placeholder') && !dto.gatewayOrderId.startsWith('order_test_') && dto.gatewaySignature) {
      const expected = createHmac('sha256', secret)
        .update(`${dto.gatewayOrderId}|${dto.gatewayPaymentId}`)
        .digest('hex');
      if (expected !== dto.gatewaySignature) {
        throw new BadRequestException('Invalid Razorpay signature.');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const pay = await tx.paymentRecord.update({
        where: { id: rec.id },
        data: {
          status: 'CAPTURED',
          gatewayPaymentId: dto.gatewayPaymentId,
          paidAt: new Date(),
        },
      });

      if (rec.subscriptionId) {
        const sub = await tx.subscription.findUnique({ where: { id: rec.subscriptionId } });
        if (sub) {
          const nextBillingDate = new Date();
          nextBillingDate.setMonth(nextBillingDate.getMonth() + (sub.billingCycle === 'ANNUAL' ? 12 : 1));
          await tx.subscription.update({
            where: { id: sub.id },
            data: { status: 'ACTIVE', lastPaidAt: new Date(), nextBillingDate },
          });
          await this.markOnboardingFirstPayment(rec.requesterUserId, sub.careRequestId);
        }
      }

      if (rec.notes?.startsWith('ADDON_BOOKING:')) {
        const bookingId = rec.notes.replace('ADDON_BOOKING:', '').trim();
        await tx.addonBooking.update({
          where: { id: bookingId },
          data: { paymentStatus: 'PAID' },
        });
      }

      return pay;
    });

    await this.notifications.notify({
      userIds: [userId],
      type: 'PAYMENT_RECEIPT',
      title: 'Payment Received — Receipt Ready',
      body: `₹${updated.amountInr.toLocaleString('en-IN')} confirmed. Receipt #${updated.receiptNumber}.`,
      link: '/requester/plan-billing',
      sendEmail: true,
    });

    return updated;
  }

  async recordManualPayment(dto: RecordManualPaymentDto, adminId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { id: dto.subscriptionId } });
    if (!sub) throw new NotFoundException('Subscription not found.');

    const nextBillingDate = new Date();
    nextBillingDate.setMonth(nextBillingDate.getMonth() + (sub.billingCycle === 'ANNUAL' ? 12 : 1));

    const rec = await this.prisma.$transaction(async (tx) => {
      const payment = await tx.paymentRecord.create({
        data: {
          subscriptionId: sub.id,
          requesterUserId: sub.requesterUserId,
          amountInr: dto.amountInr,
          gstAmountInr: sub.gstAmountInr,
          provider: 'ADMIN_MANUAL',
          gatewayPaymentId: dto.paymentRef.trim(),
          status: 'CAPTURED',
          receiptNumber: this.nextReceiptNo(),
          recordedById: adminId,
          notes: dto.notes?.trim() || 'Recorded offline payment by Sanidhyam Coordinator',
          paidAt: new Date(),
        },
      });
      await tx.subscription.update({
        where: { id: sub.id },
        data: { status: 'ACTIVE', lastPaidAt: new Date(), nextBillingDate },
      });
      return payment;
    });

    await this.markOnboardingFirstPayment(sub.requesterUserId, sub.careRequestId);
    await this.prisma.auditLog.create({
      data: {
        actorUserId: adminId,
        action: 'MANUAL_PAYMENT_RECORDED',
        targetType: 'PaymentRecord',
        targetId: rec.id,
        details: { amountInr: dto.amountInr, paymentRef: dto.paymentRef },
      },
    });
    return rec;
  }

  private async markOnboardingFirstPayment(requesterUserId: string, careRequestId?: string | null) {
    const onboarding = await this.prisma.familyOnboarding.findFirst({
      where: careRequestId ? { careRequestId } : { requesterUserId },
      orderBy: { createdAt: 'desc' },
    });
    if (onboarding && ['LEAD', 'INTRO_CALL_DONE', 'HOME_SAFETY_DONE', 'FIRST_VISIT_DONE', 'AGREEMENT_SIGNED'].includes(onboarding.stage)) {
      const history = Array.isArray(onboarding.stageHistory) ? onboarding.stageHistory : [];
      await this.prisma.familyOnboarding.update({
        where: { id: onboarding.id },
        data: {
          stage: 'FIRST_PAYMENT_RECEIVED',
          stageHistory: [...history, { stage: 'FIRST_PAYMENT_RECEIVED', at: new Date().toISOString(), note: 'Payment captured' }],
        },
      });
    }

    // Credit any pending referral when referred email matches requester
    const reqUser = await this.prisma.user.findUnique({ where: { id: requesterUserId }, select: { email: true } });
    if (reqUser) {
      await this.prisma.referralReward.updateMany({
        where: { referredEmail: reqUser.email.toLowerCase(), status: 'PENDING' },
        data: { status: 'EARNED', referredUserId: requesterUserId },
      });
    }
  }

  async buildReceiptPdf(paymentId: string, user: { id: string; role: string }) {
    const rec = await this.prisma.paymentRecord.findUnique({
      where: { id: paymentId },
      include: { subscription: { include: { plan: true } } },
    });
    if (!rec) throw new NotFoundException('Payment receipt not found.');
    if (user.role !== 'ADMIN' && rec.requesterUserId !== user.id) {
      throw new ForbiddenException('Access denied to receipt.');
    }
    const requester = await this.prisma.user.findUnique({
      where: { id: rec.requesterUserId },
      select: { fullName: true, email: true },
    });
    const taxable = Math.max(0, rec.amountInr - rec.gstAmountInr);
    return buildSimplePdf(
      `Payment Receipt #${rec.receiptNumber}`,
      `Date: ${(rec.paidAt || rec.createdAt).toISOString().slice(0, 10)} · Provider: ${rec.provider}`,
      [
        {
          heading: 'Family & Plan Summary',
          lines: [
            `Care Requester: ${requester?.fullName || 'Family'} (${requester?.email || ''})`,
            `Plan / Item: ${rec.subscription?.plan?.name || rec.notes || 'Sanidhyam Care Service'}`,
            `Payment Reference: ${rec.gatewayPaymentId || rec.receiptNumber}`,
            `Status: ${rec.status}`,
          ],
        },
        {
          heading: 'Amount Breakdown (INR)',
          lines: [
            `Taxable Fee: INR ${taxable.toLocaleString('en-IN')}`,
            `GST: ${rec.gstAmountInr > 0 ? `INR ${rec.gstAmountInr.toLocaleString('en-IN')}` : 'INR 0 (Not Charged / Threshold Exempt)'}`,
            `Total Paid: INR ${rec.amountInr.toLocaleString('en-IN')}`,
          ],
        },
      ],
    );
  }

  async listReferrals(userId: string) {
    return this.prisma.referralReward.findMany({
      where: { referrerUserId: userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createReferral(userId: string, dto: CreateReferralDto) {
    const email = dto.referredEmail.trim().toLowerCase();
    const existing = await this.prisma.referralReward.findFirst({
      where: { referrerUserId: userId, referredEmail: email },
    });
    if (existing) throw new BadRequestException('You have already referred this email.');
    return this.prisma.referralReward.create({
      data: {
        referrerUserId: userId,
        referredEmail: email,
        freeVisitsEarned: 1,
        status: 'PENDING',
      },
    });
  }

  async createAddonBooking(userId: string, dto: CreateAddonBookingDto) {
    const addon = await this.prisma.planAddon.findUnique({ where: { code: dto.addonCode } });
    if (!addon || !addon.active) throw new NotFoundException('Requested add-on not found.');

    const cfg = await this.settings.getAll();
    const priceInr = addon.defaultPriceInr;
    const gstAmountInr = cfg.gstEnabled ? Math.round((priceInr * cfg.gstRatePct) / 100) : 0;
    const totalInr = priceInr + gstAmountInr;

    const booking = await this.prisma.addonBooking.create({
      data: {
        subscriptionId: dto.subscriptionId || null,
        careRequestId: dto.careRequestId || null,
        elderProfileId: dto.elderProfileId || null,
        requesterUserId: userId,
        addonId: addon.id,
        scheduledAt: new Date(dto.scheduledAt),
        priceInr,
        gstAmountInr,
        totalInr,
        notes: dto.notes?.trim() || null,
      },
      include: { addon: true },
    });

    await this.notifications.notifyAdmins({
      type: 'ADDON_BOOKED',
      title: `New Add-On Booking: ${addon.name}`,
      body: `Scheduled for ${new Date(dto.scheduledAt).toLocaleDateString('en-IN')} · INR ${totalInr}. Assign a provider.`,
      link: '/admin/plans-billing',
    });

    return booking;
  }

  async listRequesterAddonBookings(userId: string) {
    return this.prisma.addonBooking.findMany({
      where: { requesterUserId: userId },
      orderBy: { scheduledAt: 'desc' },
      include: { addon: true, provider: true, elderProfile: { select: { name: true } } },
    });
  }

  async listAdminAddonBookings() {
    return this.prisma.addonBooking.findMany({
      orderBy: { scheduledAt: 'desc' },
      include: {
        addon: true,
        provider: true,
        requesterUser: { select: { fullName: true, email: true, phone: true } },
        elderProfile: { select: { name: true } },
      },
    });
  }

  async updateAddonBookingAdmin(id: string, dto: UpdateAddonBookingAdminDto, adminId: string) {
    const existing = await this.prisma.addonBooking.findUnique({
      where: { id },
      include: { addon: true },
    });
    if (!existing) throw new NotFoundException('Add-on booking not found.');

    let priceInr = existing.priceInr;
    let gstAmountInr = existing.gstAmountInr;
    let totalInr = existing.totalInr;

    if (dto.overridePriceInr !== undefined) {
      const cfg = await this.settings.getAll();
      priceInr = dto.overridePriceInr;
      gstAmountInr = cfg.gstEnabled ? Math.round((priceInr * cfg.gstRatePct) / 100) : 0;
      totalInr = priceInr + gstAmountInr;
    }

    const updated = await this.prisma.addonBooking.update({
      where: { id },
      data: {
        ...(dto.providerId !== undefined ? { providerId: dto.providerId || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.paymentStatus !== undefined ? { paymentStatus: dto.paymentStatus } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        priceInr,
        gstAmountInr,
        totalInr,
      },
      include: { addon: true, provider: true },
    });

    await this.notifications.notify({
      userIds: [existing.requesterUserId],
      type: 'ADDON_UPDATED',
      title: `Add-On Updated: ${existing.addon.name}`,
      body: `Status: ${updated.status}${updated.provider ? ` · Provider: ${updated.provider.fullName}` : ''}`,
      link: '/requester/addons',
    });

    await this.prisma.auditLog.create({
      data: { actorUserId: adminId, action: 'ADDON_BOOKING_UPDATED', targetType: 'AddonBooking', targetId: id, details: dto as object },
    });

    return updated;
  }
}
