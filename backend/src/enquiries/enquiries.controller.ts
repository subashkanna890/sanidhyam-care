import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

export class CreateEnquiryDto {
  @ApiPropertyOptional({ enum: ['GENERAL', 'CALLBACK'], default: 'GENERAL' })
  @IsOptional()
  @IsIn(['GENERAL', 'CALLBACK'])
  type?: 'GENERAL' | 'CALLBACK';

  @ApiProperty()
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiPropertyOptional()
  @ValidateIf((o: CreateEnquiryDto) => o.type !== 'CALLBACK')
  @IsEmail()
  email?: string;

  @ApiProperty()
  @IsString()
  @MinLength(7)
  phone!: string;

  @ApiPropertyOptional()
  @ValidateIf((o: CreateEnquiryDto) => o.type !== 'CALLBACK')
  @IsString()
  @MinLength(2)
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceInterest?: string;

  @ApiPropertyOptional()
  @ValidateIf((o: CreateEnquiryDto) => o.type !== 'CALLBACK')
  @IsString()
  @MinLength(5)
  message?: string;
}

@ApiTags('Enquiries')
@Controller('enquiries')
export class EnquiriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateEnquiryDto) {
    const type = dto.type ?? 'GENERAL';
    const rawPhone = dto.phone.trim();
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      throw new BadRequestException({
        message: 'Please enter a valid phone number (10 to 15 digits).',
      });
    }

    const isCallback = type === 'CALLBACK';
    const enquiry = await this.prisma.enquiry.create({
      data: {
        type,
        fullName: dto.fullName.trim(),
        email: dto.email?.trim().toLowerCase() ?? '',
        phone: rawPhone,
        city: dto.city?.trim() || (isCallback ? 'Phone callback' : ''),
        serviceInterest:
          dto.serviceInterest?.trim() ||
          (isCallback ? 'Call Back Request' : 'Elderly Care'),
        message:
          dto.message?.trim() ||
          (isCallback ? 'Requested a call back via the header phone popover.' : ''),
      },
    });
    return {
      enquiry,
      message: isCallback
        ? 'Callback request received. Our care advisor will call you shortly.'
        : 'Enquiry received. Our Sanidhyam coordinator will call you within 2 hours.',
    };
  }
}
