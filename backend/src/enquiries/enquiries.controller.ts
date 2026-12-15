import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';

export class CreateEnquiryDto {
  @ApiProperty()
  @IsString()
  @MinLength(2)
  fullName!: string;

  @ApiProperty()
  @IsEmail()
  email!: string;

  @ApiProperty()
  @IsString()
  @MinLength(7)
  phone!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  city!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  serviceInterest?: string;

  @ApiProperty()
  @IsString()
  @MinLength(5)
  message!: string;
}

@ApiTags('Enquiries')
@Controller('enquiries')
export class EnquiriesController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateEnquiryDto) {
    const enquiry = await this.prisma.enquiry.create({
      data: {
        fullName: dto.fullName.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone.trim(),
        city: dto.city.trim(),
        serviceInterest: dto.serviceInterest?.trim() || 'Elderly Care',
        message: dto.message.trim(),
      },
    });
    return {
      enquiry,
      message: 'Enquiry received. Our Sanidhyam coordinator will call you within 2 hours.',
    };
  }
}
