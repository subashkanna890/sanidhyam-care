import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminSubRole, Role } from '@prisma/client';
import { Request, Response } from 'express';
import { AdminSubRoles } from '../auth/admin-subroles.decorator';
import { AdminSubRolesGuard } from '../auth/admin-subroles.guard';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import {
  AdvancePipelineStageDto,
  CreateAgreementDto,
  CreateOnboardingDto,
  SignAgreementDto,
  SignCodeOfConductDto,
  SubmitHomeSafetyCheckDto,
} from './pipeline.dto';
import { PipelineService } from './pipeline.service';

@ApiTags('Pipeline & Agreements')
@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PipelineController {
  constructor(private readonly service: PipelineService) {}

  @Get('admin/pipeline')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER, AdminSubRole.SUPERVISING_NURSE)
  listBoard() {
    return this.service.listPipelineBoard();
  }

  @Post('admin/pipeline')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  createOnboarding(
    @Body() dto: CreateOnboardingDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.createOnboarding(dto, req.user.id);
  }

  @Patch('admin/pipeline/:id/stage')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  advanceStage(
    @Param('id') id: string,
    @Body() dto: AdvancePipelineStageDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.advanceStage(id, dto, req.user.id);
  }

  @Post('admin/pipeline/:id/home-safety')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER, AdminSubRole.SUPERVISING_NURSE)
  submitHomeSafety(
    @Param('id') id: string,
    @Body() dto: SubmitHomeSafetyCheckDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.submitHomeSafetyCheck(id, dto, req.user.id);
  }

  @Post('admin/pipeline/:id/agreement')
  @Roles(Role.ADMIN)
  @UseGuards(AdminSubRolesGuard)
  @AdminSubRoles(AdminSubRole.SUPER_ADMIN, AdminSubRole.OPERATIONS_MANAGER)
  generateAgreement(
    @Param('id') id: string,
    @Body() dto: CreateAgreementDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.generateAgreement(id, dto, req.user.id);
  }

  @Get('admin/agreements')
  @Roles(Role.ADMIN)
  listAdminAgreements() {
    return this.service.listAdminAgreements();
  }

  @Get('requester/agreements')
  @Roles(Role.CARE_REQUESTER)
  listRequesterAgreements(@Req() req: Request & { user: { id: string } }) {
    return this.service.listRequesterAgreements(req.user.id);
  }

  @Post('requester/agreements/:id/sign')
  @Roles(Role.CARE_REQUESTER)
  @HttpCode(HttpStatus.OK)
  signAgreement(
    @Param('id') id: string,
    @Body() dto: SignAgreementDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    const ip = req.ip || req.socket.remoteAddress || 'session-verified';
    return this.service.signAgreement(id, req.user.id, dto, ip);
  }

  @Get('agreements/:id/pdf')
  async downloadAgreementPdf(
    @Param('id') id: string,
    @Req() req: Request & { user: { id: string; role: string } },
    @Res() res: Response,
  ) {
    const pdf = await this.service.buildAgreementPdf(id, req.user);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="sanidhyam-agreement-${id}.pdf"`);
    res.send(pdf);
  }

  @Post('partner/code-of-conduct/sign')
  @Roles(Role.CARE_PARTNER)
  @HttpCode(HttpStatus.OK)
  signCodeOfConduct(
    @Body() dto: SignCodeOfConductDto,
    @Req() req: Request & { user: { id: string } },
  ) {
    return this.service.signPartnerCodeOfConduct(req.user.id, dto);
  }
}
