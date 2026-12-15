import {
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum PublicSignupRole {
  CARE_REQUESTER = 'CARE_REQUESTER',
  CARE_PARTNER = 'CARE_PARTNER',
}

export class LoginDto {
  @ApiProperty({ example: 'admin@gmail.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'admin123' })
  @IsString()
  @MinLength(1)
  password!: string;
}

export class SignupDto {
  @ApiProperty({ example: 'Meera Nair' })
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty({ example: 'meera@example.in' })
  @IsEmail()
  email!: string;

  @ApiPropertyOptional({ example: '+91 98470 11223' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'StrongPass@123' })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ enum: PublicSignupRole })
  @IsEnum(PublicSignupRole)
  role!: PublicSignupRole;

  @ApiPropertyOptional({ example: 'Kochi' })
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
