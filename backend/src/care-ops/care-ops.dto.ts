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

export class AssignBackupPartnerDto {
  @IsString()
  backupPartnerId!: string;

  @IsOptional()
  @IsDateString()
  introVisitAt?: string;

  @IsOptional()
  @IsBoolean()
  introCompleted?: boolean;
}

export class RequestDifferentCompanionDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateFamilyMemberDto {
  @IsString()
  @MinLength(2)
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  relationship!: string;

  @IsIn(['VIEW_ONLY', 'VIEW_AND_CHECKLIST', 'BILLING_SPLIT'])
  accessLevel!: 'VIEW_ONLY' | 'VIEW_AND_CHECKLIST' | 'BILLING_SPLIT';
}

export class CreateChecklistItemDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsString()
  @MinLength(2)
  title!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}

export class CompleteChecklistItemDto {
  @IsOptional()
  @IsString()
  shiftId?: string;

  @IsOptional()
  @IsString()
  partnerNote?: string;
}

export class CreateWeeklyReportDto {
  @IsString()
  careRequestId!: string;

  @IsString()
  elderProfileId!: string;

  @IsDateString()
  weekStart!: string;

  @IsDateString()
  weekEnd!: string;

  @IsString()
  @MinLength(5)
  summaryText!: string;

  @IsOptional()
  @IsString()
  oneThingSheSaid?: string;

  @IsOptional()
  @IsString()
  vitalsSummary?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoUrls?: string[];

  @IsOptional()
  @IsString()
  voiceNoteUrl?: string;
}

export class UpdateWeeklyReportDto {
  @IsOptional()
  @IsString()
  summaryText?: string;

  @IsOptional()
  @IsString()
  oneThingSheSaid?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  photoUrls?: string[];

  @IsOptional()
  @IsString()
  voiceNoteUrl?: string;
}

export class CreateEscalationDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsString()
  elderProfileId?: string;

  @IsIn(['INCIDENT', 'SOS', 'COMPLAINT', 'LATE_CHECKOUT', 'SAFETY_ABORT', 'PRIVATE_CONCERN', 'OTHER'])
  sourceType!: string;

  @IsIn(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'])
  severity!: string;

  @IsString()
  @MinLength(3)
  title!: string;

  @IsString()
  @MinLength(3)
  description!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  toldRoles?: string[];
}

export class AcknowledgeEscalationDto {
  @IsString()
  toldPersonName!: string;

  @IsString()
  toldRole!: string;

  @IsString()
  channel!: string;

  @IsOptional()
  @IsString()
  actionNote?: string;
}

export class ResolveEscalationDto {
  @IsString()
  @MinLength(3)
  resolutionNote!: string;
}

export class CreateCircleDto {
  @IsString()
  @MinLength(3)
  title!: string;

  @IsDateString()
  eventDate!: string;

  @IsString()
  venue!: string;

  @IsOptional()
  @IsInt()
  @Min(2)
  @Max(12)
  capacity?: number;

  @IsString()
  description!: string;

  @IsOptional()
  @IsString()
  facilitatorName?: string;
}

export class UpdateCircleDto {
  @IsOptional()
  @IsIn(['UPCOMING', 'COMPLETED', 'CANCELLED'])
  status?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  galleryUrls?: string[];

  @IsOptional()
  @IsBoolean()
  photoConsentAllVerified?: boolean;
}

export class CircleRsvpDto {
  @IsString()
  elderProfileId!: string;

  @IsIn(['CONFIRMED', 'ATTENDED', 'DECLINED'])
  rsvpStatus!: 'CONFIRMED' | 'ATTENDED' | 'DECLINED';

  @IsOptional()
  @IsBoolean()
  transportNeeded?: boolean;
}

export class CreateMemoryEntryDto {
  @IsString()
  elderProfileId!: string;

  @IsString()
  @MinLength(2)
  title!: string;

  @IsString()
  @MinLength(5)
  story!: string;

  @IsOptional()
  @IsString()
  quoteFromElder?: string;

  @IsOptional()
  @IsString()
  photoUrl?: string;

  @IsOptional()
  @IsBoolean()
  approvedByElder?: boolean;
}

export class LeaveVisitSafetyDto {
  @IsString()
  @MinLength(3)
  reason!: string;
}

export class ExamDateDto {
  @IsString()
  title!: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;
}

export class NurseSignOffDto {
  @IsOptional()
  @IsString()
  collegeName?: string;

  @IsOptional()
  @IsString()
  courseYear?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExamDateDto)
  examDates?: ExamDateDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  supervisedVisitsCount?: number;

  @IsOptional()
  @IsBoolean()
  daylightOnly?: boolean;

  @IsOptional()
  @IsBoolean()
  trainingCompleted?: boolean;

  @IsOptional()
  @IsString()
  trainingNotes?: string;

  @IsBoolean()
  grantSignOff!: boolean;
}

export class CreateSpotVisitDto {
  @IsString()
  partnerId!: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsString()
  elderProfileId?: string;

  @IsBoolean()
  cleanlinessOk!: boolean;

  @IsBoolean()
  punctualityOk!: boolean;

  @IsBoolean()
  elderComfortOk!: boolean;

  @IsBoolean()
  medicineRuleOk!: boolean;

  @IsInt()
  @Min(1)
  @Max(10)
  scoreOutOf10!: number;

  @IsString()
  @MinLength(3)
  findings!: string;

  @IsOptional()
  @IsString()
  actionRequired?: string;
}

export class CreatePrivateConcernDto {
  @IsOptional()
  @IsString()
  againstUserId?: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsIn(['SAFETY', 'BOUNDARY', 'HARASSMENT', 'MEDICAL', 'OTHER'])
  category!: string;

  @IsString()
  @MinLength(3)
  subject!: string;

  @IsString()
  @MinLength(5)
  details!: string;
}

export class DecideConcernDto {
  @IsIn(['INVESTIGATING', 'ACTION_TAKEN', 'CLOSED'])
  status!: string;

  @IsOptional()
  @IsString()
  managerNote?: string;

  @IsOptional()
  @IsBoolean()
  suspendSubject?: boolean;
}

export class UpdateConsentDto {
  @IsBoolean()
  allowPhoto!: boolean;

  @IsBoolean()
  allowVoiceNote!: boolean;

  @IsBoolean()
  allowFamilySharing!: boolean;

  @IsBoolean()
  allowMemoryBook!: boolean;

  @IsBoolean()
  allowCircleGallery!: boolean;

  @IsOptional()
  @IsBoolean()
  elderConfirmedVerbally?: boolean;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class DataDeleteRequestDto {
  @IsString()
  @MinLength(5)
  reason!: string;
}
