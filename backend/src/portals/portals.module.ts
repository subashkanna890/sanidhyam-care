import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PortalsController } from './portals.controller';

@Module({
  imports: [AuthModule],
  controllers: [PortalsController],
})
export class PortalsModule {}
