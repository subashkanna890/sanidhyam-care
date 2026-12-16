import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountStatus, Role } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';

export interface AccessTokenPayload {
  sub: string;
  email: string;
  role: Role;
  status: AccountStatus;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token =
      req.cookies?.sanidhyam_access ||
      (req.headers.authorization?.startsWith('Bearer ')
        ? req.headers.authorization.slice(7)
        : undefined);

    if (!token) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Authentication required.',
      });
    }

    let payload: AccessTokenPayload;
    try {
      payload = await this.jwtService.verifyAsync<AccessTokenPayload>(token, {
        secret: process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars',
      });
    } catch {
      throw new UnauthorizedException({
        code: 'TOKEN_INVALID',
        message: 'Session expired or invalid.',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        role: true,
        adminSubRole: true,
        status: true,
        rejectionReason: true,
        infoRequestNote: true,
        verifiedAt: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException({
        code: 'USER_NOT_FOUND',
        message: 'Account not found.',
      });
    }

    if (user.status !== AccountStatus.VERIFIED) {
      throw new ForbiddenException({
        code:
          user.status === AccountStatus.REJECTED
            ? 'ACCOUNT_REJECTED'
            : user.status === AccountStatus.SUSPENDED
              ? 'ACCOUNT_SUSPENDED'
              : 'ACCOUNT_NOT_VERIFIED',
        status: user.status,
        rejectionReason: user.rejectionReason,
        infoRequestNote: user.infoRequestNote,
        message: 'Your account is not active.',
      });
    }

    (req as Request & { user: typeof user }).user = user;
    return true;
  }
}
