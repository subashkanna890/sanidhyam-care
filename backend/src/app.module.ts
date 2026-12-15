import { Controller, Get, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { EnquiriesModule } from './enquiries/enquiries.module';
import { PortalsModule } from './portals/portals.module';
import { PrismaModule } from './prisma/prisma.module';

@Controller('health')
export class HealthController {
  @Get()
  check() {
    return { status: 'ok', service: 'sanidhyam-backend', timestamp: new Date().toISOString() };
  }
}

@Module({
  imports: [PrismaModule, AuthModule, AdminModule, EnquiriesModule, PortalsModule],
  controllers: [HealthController],
})
export class AppModule {}
