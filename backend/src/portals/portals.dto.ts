import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';

export class GeoActionDto {
  @IsNumber()
  latitude!: number;

  @IsNumber()
  longitude!: number;

  @IsNumber()
  accuracyM!: number;

  @IsOptional()
  @IsBoolean()
  isMock?: boolean;

  @IsOptional()
  @IsString()
  deviceInfo?: string;

  @IsOptional()
  @IsString()
  selfieUrl?: string;
}

export class DeclineOfferDto {
  @IsString()
  @MinLength(3)
  reason!: string;
}

export class ManualCheckInDto {
  @IsString()
  @MinLength(3)
  reason!: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsNumber()
  accuracyM?: number;
}

export class CareLogPayloadDto {
  @IsOptional()
  @IsObject()
  meals?: Record<string, string>;

  @IsOptional()
  @IsInt()
  @Min(0)
  hydrationMl?: number;

  @IsOptional()
  @IsString()
  mood?: string;

  @IsOptional()
  @IsString()
  mobilityNotes?: string;

  @IsOptional()
  @IsBoolean()
  hygieneCompleted?: boolean;

  @IsOptional()
  @IsString()
  activities?: string;

  @IsOptional()
  @IsObject()
  vitals?: {
    bpSystolic?: number;
    bpDiastolic?: number;
    sugarMgDl?: number;
    tempC?: number;
    pulseBpm?: number;
    spo2Pct?: number;
  };

  @IsOptional()
  @IsArray()
  medicines?: {
    scheduleId: string;
    name: string;
    status: 'REMINDED' | 'OBSERVED' | 'ADMINISTERED_AS_PRESCRIBED' | 'REFUSED';
    note?: string;
  }[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  oneThingSaid?: string;

  @IsOptional()
  @IsString()
  voiceSummaryUrl?: string;

  @IsOptional()
  @IsArray()
  checklistSnapshot?: Record<string, unknown>[];

  @IsOptional()
  @IsArray()
  photoUrls?: string[];
}

export class ReportIncidentDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsString()
  shiftId?: string;

  @IsString()
  type!: string;

  @IsString()
  severity!: string;

  @IsString()
  @MinLength(3)
  description!: string;
}

export class ApplyLeaveDto {
  @IsString()
  leaveTypeId!: string;

  @IsString()
  startDate!: string;

  @IsString()
  endDate!: string;

  @IsString()
  @MinLength(3)
  reason!: string;

  @IsOptional()
  @IsString()
  documentUrl?: string;
}

export class UpdatePartnerAvailabilityDto {
  @IsOptional()
  @IsString()
  availabilityStatus?: string;

  @IsOptional()
  @IsBoolean()
  pauseNewOffers?: boolean;

  @IsOptional()
  @IsNumber()
  serviceRadiusKm?: number;

  @IsOptional()
  @IsArray()
  skills?: string[];

  @IsOptional()
  @IsObject()
  weeklyAvailability?: Record<string, unknown>;
}

export class DocumentReplacedDto {
  @IsString()
  type!: string;
}

export class CreateElderDto {
  @IsString()
  @MinLength(2)
  name!: string;

  @IsInt()
  @Min(50)
  age!: number;

  @IsString()
  gender!: string;

  @IsString()
  @MinLength(3)
  healthSummary!: string;

  @IsString()
  mobilityLevel!: string;

  @IsOptional()
  @IsString()
  medications?: string;

  @IsOptional()
  @IsString()
  allergies?: string;

  @IsOptional()
  @IsString()
  dietNotes?: string;

  @IsOptional()
  @IsString()
  preferredLanguage?: string;

  @IsOptional()
  @IsString()
  doctorName?: string;

  @IsOptional()
  @IsString()
  doctorPhone?: string;

  @IsOptional()
  @IsString()
  hospitalName?: string;

  @IsString()
  emergencyContact!: string;
}

export class UpdateElderDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsInt()
  age?: number;

  @IsOptional()
  @IsString()
  gender?: string;

  @IsOptional()
  @IsString()
  healthSummary?: string;

  @IsOptional()
  @IsString()
  mobilityLevel?: string;

  @IsOptional()
  @IsString()
  medications?: string;

  @IsOptional()
  @IsString()
  allergies?: string;

  @IsOptional()
  @IsString()
  dietNotes?: string;

  @IsOptional()
  @IsString()
  preferredLanguage?: string;

  @IsOptional()
  @IsString()
  doctorName?: string;

  @IsOptional()
  @IsString()
  doctorPhone?: string;

  @IsOptional()
  @IsString()
  hospitalName?: string;

  @IsOptional()
  @IsString()
  emergencyContact?: string;

  @IsOptional()
  @IsBoolean()
  archived?: boolean;
}

export class AddMedicineDto {
  @IsString()
  name!: string;

  @IsString()
  dosage!: string;

  @IsArray()
  timesOfDay!: string[];

  @IsOptional()
  @IsString()
  instructions?: string;
}

export class CreateCareRequestDto {
  @IsOptional()
  @IsString()
  elderProfileId?: string;

  @IsOptional()
  @IsString()
  planCode?: string;

  @IsString()
  @MinLength(3)
  title!: string;

  @IsArray()
  serviceTypes!: string[];

  @IsString()
  city!: string;

  @IsOptional()
  @IsString()
  urgency?: string;

  @IsString()
  scheduleType!: string;

  @IsOptional()
  @IsArray()
  workingDays?: string[];

  @IsOptional()
  @IsString()
  shiftStartTime?: string;

  @IsOptional()
  @IsString()
  shiftEndTime?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  hoursPerDay?: number;

  @IsOptional()
  @IsString()
  startDate?: string;

  @IsOptional()
  @IsString()
  endDate?: string;

  @IsOptional()
  @IsInt()
  budgetInr?: number;

  @IsString()
  serviceAddress!: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  languagePref?: string;

  @IsOptional()
  @IsString()
  genderPref?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;
}

export class EditCareRequestDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsArray()
  serviceTypes?: string[];

  @IsOptional()
  @IsString()
  scheduleType?: string;

  @IsOptional()
  @IsArray()
  workingDays?: string[];

  @IsOptional()
  @IsString()
  shiftStartTime?: string;

  @IsOptional()
  @IsString()
  shiftEndTime?: string;

  @IsOptional()
  @IsString()
  serviceAddress?: string;

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsBoolean()
  isDraft?: boolean;
}

export class RequesterActionDto {
  @IsString()
  action!: 'CANCEL' | 'PAUSE' | 'RESUME' | 'EXTEND';

  @IsOptional()
  @IsString()
  reason?: string;

  @IsOptional()
  @IsString()
  extensionEndDate?: string;
}

export class SubmitReviewDto {
  @IsString()
  careRequestId!: string;

  @IsInt()
  @Min(1)
  @Max(10)
  rating!: number;

  @IsOptional()
  @IsString()
  comment?: string;
}

export class FileComplaintDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsString()
  category!: string;

  @IsString()
  @MinLength(3)
  subject!: string;

  @IsString()
  @MinLength(5)
  description!: string;
}
