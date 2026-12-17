import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { CareOpsController, PublicFamilyInviteController } from './care-ops.controller';
import { CareOpsService } from './care-ops.service';

@Module({
  imports: [AuthModule],
  controllers: [CareOpsController, PublicFamilyInviteController],
  providers: [CareOpsService],
  exports: [CareOpsService],
})
export class CareOpsModule {}
