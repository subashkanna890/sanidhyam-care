import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PartnerService } from './partner.service';
import { PortalsController } from './portals.controller';
import { RequesterService } from './requester.service';

@Module({
  imports: [AuthModule],
  controllers: [PortalsController],
  providers: [PartnerService, RequesterService],
})
export class PortalsModule {}
