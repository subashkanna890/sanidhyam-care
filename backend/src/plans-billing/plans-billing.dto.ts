import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class UpdatePlanDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  perVisitPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  visitsPerWeek?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  directCostInr?: number;

  @IsOptional()
  @IsString()
  hoursLabel?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  includes?: string[];

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class UpdateAddonDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  minPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxPriceInr?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  defaultPriceInr?: number;

  @IsOptional()
  @IsString()
  unitLabel?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class CreateProviderDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsIn(['DOCTOR', 'NURSE', 'NUTRITIONIST', 'YOGA_PHYSIO'])
  specialty!: 'DOCTOR' | 'NURSE' | 'NUTRITIONIST' | 'YOGA_PHYSIO';

  @IsString()
  @MinLength(5)
  phone!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  registrationNo?: string;

  @IsInt()
  @Min(0)
  rateInr!: number;
}

export class UpdateProviderDto {
  @IsOptional()
  @IsString()
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  rateInr?: number;

  @IsOptional()
  @IsBoolean()
  active?: boolean;
}

export class CreateDiscountCodeDto {
  @IsString()
  @MinLength(3)
  code!: string;

  @IsString()
  @MinLength(3)
  label!: string;

  @IsOptional()
  @IsString()
  partnerOrg?: string;

  @IsIn(['PERCENT', 'FIXED_INR'])
  discountType!: 'PERCENT' | 'FIXED_INR';

  @IsInt()
  @Min(1)
  discountValue!: number;

  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class UpdateDiscountCodeDto {
  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  discountValue?: number;
}

export class PreviewSubscriptionDto {
  @IsString()
  planCode!: string;

  @IsIn(['MONTHLY', 'ANNUAL'])
  billingCycle!: 'MONTHLY' | 'ANNUAL';

  @IsOptional()
  @IsString()
  discountCode?: string;

  @IsOptional()
  @IsBoolean()
  applyReferralCredit?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  addonAmountInr?: number;
}

export class CreateSubscriptionDto extends PreviewSubscriptionDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;
}

export class SplitShareDto {
  @IsString()
  @MinLength(2)
  payerName!: string;

  @IsEmail()
  payerEmail!: string;

  @IsOptional()
  @IsString()
  payerPhone?: string;

  @IsInt()
  @Min(1)
  @Max(100)
  sharePct!: number;
}

export class CreateSplitsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SplitShareDto)
  splits!: SplitShareDto[];
}

export class CreateRazorpayOrderDto {
  @IsOptional()
  @IsString()
  subscriptionId?: string;

  @IsOptional()
  @IsString()
  addonBookingId?: string;
}

export class VerifyRazorpayPaymentDto {
  @IsString()
  paymentRecordId!: string;

  @IsString()
  gatewayOrderId!: string;

  @IsString()
  gatewayPaymentId!: string;

  @IsOptional()
  @IsString()
  gatewaySignature?: string;
}

export class PaySplitDto {
  @IsOptional()
  @IsString()
  gatewayPaymentId?: string;
}

export class RecordManualPaymentDto {
  @IsString()
  subscriptionId!: string;

  @IsInt()
  @Min(1)
  amountInr!: number;

  @IsString()
  @MinLength(2)
  paymentRef!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateReferralDto {
  @IsEmail()
  referredEmail!: string;
}

export class CreateAddonBookingDto {
  @IsString()
  addonCode!: string;

  @IsOptional()
  @IsString()
  subscriptionId?: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsString()
  elderProfileId?: string;

  @IsDateString()
  scheduledAt!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateAddonBookingAdminDto {
  @IsOptional()
  @IsString()
  providerId?: string;

  @IsOptional()
  @IsIn(['REQUESTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'])
  status?: 'REQUESTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

  @IsOptional()
  @IsIn(['UNPAID', 'PAID'])
  paymentStatus?: 'UNPAID' | 'PAID';

  @IsOptional()
  @IsInt()
  @Min(0)
  overridePriceInr?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}
