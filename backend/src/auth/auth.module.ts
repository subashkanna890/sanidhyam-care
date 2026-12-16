import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AdminSubRolesGuard } from './admin-subroles.guard';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, RolesGuard, AdminSubRolesGuard],
  exports: [AuthService, JwtAuthGuard, RolesGuard, AdminSubRolesGuard, JwtModule],
})
export class AuthModule {}
