import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export const PIPELINE_STAGES = [
  'LEAD',
  'INTRO_CALL_DONE',
  'HOME_SAFETY_DONE',
  'FIRST_VISIT_DONE',
  'AGREEMENT_SIGNED',
  'FIRST_PAYMENT_RECEIVED',
  'MATCHED',
  'ACTIVE',
  'NINETY_DAY_REVIEW_DUE',
  'RENEWED',
  'CLOSED',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export class CreateOnboardingDto {
  @IsString()
  requesterUserId!: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsOptional()
  @IsString()
  enquiryId?: string;

  @IsOptional()
  @IsString()
  elderName?: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class AdvancePipelineStageDto {
  @IsIn(PIPELINE_STAGES)
  stage!: PipelineStage;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  closedReason?: string;

  @IsOptional()
  @IsString()
  planAgreed?: string;

  @IsOptional()
  @IsString()
  emergencyContacts?: string;

  @IsOptional()
  @IsBoolean()
  photoConsentObtained?: boolean;

  @IsOptional()
  @IsBoolean()
  voiceNoteConsentObtained?: boolean;
}

export class HomeSafetyChecklistItemsDto {
  @IsBoolean()
  flooringNonSlip!: boolean;

  @IsBoolean()
  bathroomGrabBars!: boolean;

  @IsBoolean()
  adequateLighting!: boolean;

  @IsBoolean()
  stairsAndRailingsSafe!: boolean;

  @IsBoolean()
  emergencyExitClear!: boolean;

  @IsBoolean()
  drinkingWaterAccessible!: boolean;

  @IsBoolean()
  electricalAndSharpHazardsClear!: boolean;
}

export class SubmitHomeSafetyCheckDto {
  @IsOptional()
  @IsString()
  elderProfileId?: string;

  @IsOptional()
  @IsString()
  careRequestId?: string;

  @ValidateNested()
  @Type(() => HomeSafetyChecklistItemsDto)
  checklist!: HomeSafetyChecklistItemsDto;

  @IsOptional()
  @IsString()
  hazardsFound?: string;

  @IsOptional()
  @IsString()
  recommendations?: string;

  @IsBoolean()
  passed!: boolean;

  @IsOptional()
  @IsBoolean()
  photoConsentObtained?: boolean;

  @IsOptional()
  @IsBoolean()
  voiceNoteConsentObtained?: boolean;
}

export class CreateAgreementDto {
  @IsOptional()
  @IsString()
  careRequestId?: string;

  @IsString()
  planSummary!: string;

  @IsInt()
  @Min(0)
  monthlyFeeInr!: number;
}

export class SignAgreementDto {
  @IsString()
  @MinLength(2)
  signedName!: string;
}

export class SignCodeOfConductDto {
  @IsString()
  @MinLength(2)
  signedName!: string;

  @IsBoolean()
  acceptedAllRules!: boolean;
}
