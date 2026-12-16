import { SetMetadata } from '@nestjs/common';
import { AdminSubRole } from '@prisma/client';

export const ADMIN_SUBROLES_KEY = 'adminSubRoles';
export const AdminSubRoles = (...subRoles: AdminSubRole[]) =>
  SetMetadata(ADMIN_SUBROLES_KEY, subRoles);
