import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PlansBillingController } from './plans-billing.controller';
import { PlansBillingService } from './plans-billing.service';

@Module({
  imports: [AuthModule],
  controllers: [PlansBillingController],
  providers: [PlansBillingService],
  exports: [PlansBillingService],
})
export class PlansBillingModule {}
