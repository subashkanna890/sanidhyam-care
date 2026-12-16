import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminOpsService } from './admin-ops.service';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [AuthModule],
  controllers: [AdminController],
  providers: [AdminService, AdminOpsService],
})
export class AdminModule {}
