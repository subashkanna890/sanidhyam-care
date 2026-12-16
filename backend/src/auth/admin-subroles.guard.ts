import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminSubRole, Role } from '@prisma/client';
import { ADMIN_SUBROLES_KEY } from './admin-subroles.decorator';

@Injectable()
export class AdminSubRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminSubRole[]>(ADMIN_SUBROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const user = req.user as { role?: Role; adminSubRole?: AdminSubRole | null } | undefined;
    if (!user || user.role !== Role.ADMIN) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_SUBROLE',
        message: 'Admin sub-role authorization required.',
      });
    }

    const effectiveSubRole = user.adminSubRole ?? AdminSubRole.SUPER_ADMIN;
    if (effectiveSubRole === AdminSubRole.SUPER_ADMIN) {
      return true;
    }

    if (!required.includes(effectiveSubRole)) {
      throw new ForbiddenException({
        code: 'FORBIDDEN_ADMIN_SUBROLE',
        required,
        currentSubRole: effectiveSubRole,
        message: `Access restricted to ${required.join(' or ')}.`,
      });
    }

    return true;
  }
}
