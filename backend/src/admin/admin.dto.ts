import { IsOptional, IsString, MinLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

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
