import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AdminSubRole, CareRequestStatus, ComplaintStatus } from '@prisma/client';

export class RejectAccountDto {
  @ApiProperty({ example: 'Police clearance certificate image is illegible.' })
  @IsString()
  @MinLength(3)
  reason!: string;
}

export class RequestInfoDto {
  @ApiProperty({ example: 'Please upload a clearer photo of the back of your Aadhaar card.' })
  @IsString()
  @MinLength(3)
  note!: string;
}

export class VerifyAccountDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  note?: string;
}

export class BulkVerificationDto {
  @IsArray()
  userIds!: string[];

  @IsString()
  action!: 'VERIFY' | 'SUSPEND' | 'REACTIVATE';

  @IsOptional()
  @IsString()
  note?: string;
}

export class TransitionRequestDto {
  @IsEnum(CareRequestStatus)
  status!: CareRequestStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class AssignPartnerDto {
  @IsString()
  partnerId!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  salaryInr?: number;

  @IsOptional()
  @IsBoolean()
  overrideWarnings?: boolean;

  @IsOptional()
  @IsString()
  reason?: string;
}

export class ReplaceShiftPartnerDto {
  @IsString()
  partnerId!: string;
}

export class UpdateEnquiryDto {
  @IsOptional()
  @IsString()
  status?: 'NEW' | 'CONTACTED' | 'CONVERTED' | 'CLOSED';

  @IsOptional()
  @IsString()
  assignedStaffId?: string;

  @IsOptional()
  @IsString()
  note?: string;
}

export class DecideManualAttendanceDto {
  @IsString()
  decision!: 'APPROVE' | 'REJECT';

  @IsOptional()
  @IsString()
  note?: string;
}

export class DecideLeaveDto {
  @IsString()
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  note?: string;
}

export class DecideComplaintDto {
  @IsEnum(ComplaintStatus)
  status!: ComplaintStatus;

  @IsString()
  @MinLength(3)
  adminNote!: string;
}

export class ModerateReviewDto {
  @IsOptional()
  @IsBoolean()
  flagged?: boolean;

  @IsOptional()
  @IsBoolean()
  hidden?: boolean;

  @IsOptional()
  @IsString()
  moderationNote?: string;
}

export class ResolveAlertDto {
  @IsString()
  @MinLength(3)
  resolutionNote!: string;
}

export class ResolveIncidentDto {
  @IsOptional()
  @IsString()
  status?: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

  @IsOptional()
  @IsString()
  followUpUserId?: string;

  @IsOptional()
  @IsString()
  resolutionNote?: string;
}

export class BroadcastMessageDto {
  @IsString()
  targetRole!: 'ALL' | 'CARE_PARTNER' | 'CARE_REQUESTER';

  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(3)
  body!: string;
}

export class UpdatePartnerAdminDto {
  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  experienceYears?: number;

  @IsOptional()
  @IsArray()
  skills?: string[];

  @IsOptional()
  @IsArray()
  languages?: string[];

  @IsOptional()
  @IsNumber()
  serviceRadiusKm?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  monthlyRateInr?: number;

  @IsOptional()
  @IsString()
  availabilityStatus?: string;
}

export class CreateAdminUserDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEnum(AdminSubRole)
  adminSubRole?: AdminSubRole;
}

export class UpdateAdminSubRoleDto {
  @IsEnum(AdminSubRole)
  adminSubRole!: AdminSubRole;
}

export class UpsertBlogDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  slug!: string;

  @IsString()
  title!: string;

  @IsString()
  category!: string;

  @IsString()
  excerpt!: string;

  @IsString()
  content!: string;

  @IsOptional()
  @IsBoolean()
  published?: boolean;
}

export class UpsertFaqDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  question!: string;

  @IsString()
  answer!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

export class UpsertServiceDto {
  @IsOptional()
  @IsString()
  id?: string;

  @IsString()
  slug!: string;

  @IsString()
  title!: string;

  @IsString()
  shortDesc!: string;

  @IsString()
  fullDesc!: string;

  @IsInt()
  startingMonthlyInr!: number;

  @IsInt()
  startingHourlyInr!: number;
}

export class UpsertLeaveTypeDto {
  @IsString()
  code!: string;

  @IsString()
  name!: string;

  @IsInt()
  @Min(1)
  yearlyQuota!: number;

  @IsOptional()
  @IsBoolean()
  isPaid?: boolean;
}

export class CompanyProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsOptional()
  @IsString()
  emergencyPhone?: string;

  @IsOptional()
  @IsString()
  domainCom?: string;

  @IsOptional()
  @IsString()
  domainIn?: string;

  @IsOptional()
  @IsString()
  address?: string;
}

export class UpdatePlatformSettingsDto {
  @IsOptional()
  @IsInt()
  geofenceRadiusMeters?: number;

  @IsOptional()
  @IsInt()
  checkInOpenBeforeMinutes?: number;

  @IsOptional()
  @IsInt()
  checkInCloseAfterMinutes?: number;

  @IsOptional()
  @IsInt()
  graceMinutes?: number;

  @IsOptional()
  @IsInt()
  maxClientsPerPartner?: number;

  @IsOptional()
  @IsBoolean()
  requireCheckInSelfie?: boolean;

  @IsOptional()
  @IsBoolean()
  billingEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  gstEnabled?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0)
  gstRatePct?: number;

  @IsOptional()
  @IsInt()
  @Min(30)
  retentionDays?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  breakEvenFamilies?: number;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  cities?: string[];

  @IsOptional()
  @ValidateNested()
  @Type(() => CompanyProfileDto)
  companyProfile?: CompanyProfileDto;
}
