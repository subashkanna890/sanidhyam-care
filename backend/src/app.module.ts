import { Controller, Get, Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CareOpsModule } from './care-ops/care-ops.module';
import { CommunicationModule } from './communication/communication.module';
import { JobsModule } from './cron/jobs.service';
import { EnquiriesModule } from './enquiries/enquiries.module';
import { NotificationsModule } from './notifications/notifications.module';
import { PipelineModule } from './pipeline/pipeline.module';
import { PlansBillingModule } from './plans-billing/plans-billing.module';
import { PortalsModule } from './portals/portals.module';
import { PrismaModule } from './prisma/prisma.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SettingsModule } from './settings/settings.module';
import { UploadsModule } from './uploads/uploads.module';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'sanidhyam-backend', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [
    ScheduleModule.forRoot(),
    PrismaModule,
    SettingsModule,
    RealtimeModule,
    NotificationsModule,
    AuthModule,
    AdminModule,
    EnquiriesModule,
    PortalsModule,
    PlansBillingModule,
    PipelineModule,
    CareOpsModule,
    UploadsModule,
    CommunicationModule,
    JobsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
