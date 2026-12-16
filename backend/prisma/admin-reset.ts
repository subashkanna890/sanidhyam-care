import 'dotenv/config';
import { AccountStatus, PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!password) {
    console.error('ADMIN_PASSWORD environment variable is required.');
    process.exit(1);
  }
  if (
    process.env.NODE_ENV === 'production' &&
    (password === 'admin123' || password.length < 16)
  ) {
    console.error('Production ADMIN_PASSWORD must be at least 16 characters and not default.');
    process.exit(1);
  }

  const passwordHash = await argon2.hash(password);
  const existing = await prisma.user.findUnique({ where: { email } });

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      role: Role.ADMIN,
      status: AccountStatus.VERIFIED,
      verifiedAt: existing?.verifiedAt || new Date(),
    },
    create: {
      fullName: 'Sanidhyam Platform Admin',
      email,
      phone: '+91 471 245 8900',
      passwordHash,
      role: Role.ADMIN,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
    },
  });

  if (existing) {
    await prisma.refreshToken.updateMany({
      where: { userId: admin.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  console.log('Admin ready');
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : 'Admin reset failed');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
