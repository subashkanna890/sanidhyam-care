import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum PublicSignupRole {
  CARE_REQUESTER = 'CARE_REQUESTER',
  CARE_PARTNER = 'CARE_PARTNER',
}

export class LoginDto {
  @ApiProperty({ example: 'admin@gmail.com' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;

  @ApiProperty({ example: 'admin123' })
  @IsString()
  @MinLength(1, { message: 'Please enter your password.' })
  password!: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class SignupDto {
  @ApiProperty({ example: 'Meera Nair' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2, { message: 'Please enter your full name.' })
  fullName!: string;

  @ApiProperty({ example: 'meera@example.in' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  email!: string;

  @ApiPropertyOptional({ example: '+91 98470 11223' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() || undefined : value))
  @IsOptional()
  @IsString()
  @Matches(/^(?=(?:.*\d){10,15}$)[\d\s+()-]{10,20}$/, {
    message: 'Enter a valid phone number',
  })
  phone?: string;

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters.' })
  password!: string;

  @ApiProperty({ enum: PublicSignupRole })
  @IsEnum(PublicSignupRole)
  role!: PublicSignupRole;

  @ApiPropertyOptional({ example: 'Thiruvananthapuram' })
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional({ example: 'Daughter' })
  @IsOptional()
  @IsString()
  relationshipToElder?: string;

  @ApiPropertyOptional({ example: 'Indira Nair' })
  @IsOptional()
  @IsString()
  elderName?: string;

  @ApiPropertyOptional({ example: 'Mobility & Fall Prevention' })
  @IsOptional()
  @IsString()
  primarySkill?: string;
}

export class RefreshTokenDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  refreshToken?: string;
}

export class ChangePasswordDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @ApiProperty()
  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class UpdatePreferencesDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  fullName?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsBoolean()
  notifEmail?: boolean;

  @IsOptional()
  @IsBoolean()
  notifPush?: boolean;

  @IsOptional()
  @IsString()
  expoPushToken?: string;
}
