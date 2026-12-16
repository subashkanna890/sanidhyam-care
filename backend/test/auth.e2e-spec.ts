import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Sanidhyam Auth, Verification & Role Guards (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const createdEmails: string[] = [];
  const stamp = Date.now();
  const partnerEmail = `e2e.partner.${stamp}@sanidhyam.in`;
  const requesterEmail = `e2e.requester.${stamp}@sanidhyam.in`;
  const rejectEmail = `e2e.reject.${stamp}@sanidhyam.in`;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    prisma = moduleRef.get(PrismaService);
  });

  afterAll(async () => {
    if (createdEmails.length > 0) {
      await prisma.user.deleteMany({ where: { email: { in: createdEmails } } });
    }
    await app.close();
  });

  it('rejects protected routes without cookie (401)', async () => {
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/overview').expect(401);
  });

  it('rejects admin login with wrong password (401)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@gmail.com', password: 'wrong-password' })
      .expect(401);

    expect(res.body.message).toBe('Invalid email or password');
    expect(res.headers['set-cookie']).toBeUndefined();
  });

  it('signs up a Care Partner as PENDING_VERIFICATION and blocks login until admin approves', async () => {
    createdEmails.push(partnerEmail);
    const signupRes = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'E2E Test Partner',
        email: partnerEmail,
        phone: '+91 98470 99887',
        password: 'Password@123',
        role: 'CARE_PARTNER',
        city: 'Kochi',
      })
      .expect(201);

    expect(signupRes.body.user.status).toBe('PENDING_VERIFICATION');

    const pendingLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: partnerEmail, password: 'Password@123' })
      .expect(403);

    expect(pendingLogin.body.code).toBe('ACCOUNT_NOT_VERIFIED');
    expect(pendingLogin.headers['set-cookie']).toBeUndefined();
  });

  it('logs in seeded admin, verifies Care Partner, prevents non-admin from /admin, and logs out', async () => {
    const adminAgent = request.agent(app.getHttpServer());
    const loginRes = await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL || 'admin@gmail.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
      })
      .expect(200);

    expect(loginRes.body.user.role).toBe('ADMIN');
    expect(loginRes.headers['set-cookie']).toEqual(
      expect.arrayContaining([
        expect.stringContaining('sanidhyam_access='),
        expect.stringContaining('sanidhyam_refresh='),
      ]),
    );

    const overviewRes = await adminAgent.get('/api/v1/admin/overview').expect(200);
    expect(overviewRes.body.kpis.pendingVerifications).toBeGreaterThanOrEqual(1);

    const queueRes = await adminAgent
      .get(`/api/v1/admin/verifications?search=${encodeURIComponent(partnerEmail)}`)
      .expect(200);
    expect(queueRes.body).toHaveLength(1);
    const partnerId = queueRes.body[0].id;

    const verifyRes = await adminAgent
      .post(`/api/v1/admin/verifications/${partnerId}/verify`)
      .send({ note: 'Verified via e2e' })
      .expect(200);
    expect(verifyRes.body.status).toBe('VERIFIED');

    // Now verified partner can log in and access /partner/dashboard, but NOT /admin/overview
    const partnerAgent = request.agent(app.getHttpServer());
    const pLogin = await partnerAgent
      .post('/api/v1/auth/login')
      .send({ email: partnerEmail, password: 'Password@123' })
      .expect(200);
    expect(pLogin.body.user.role).toBe('CARE_PARTNER');

    await partnerAgent.get('/api/v1/partner/dashboard').expect(200);
    await partnerAgent.get('/api/v1/admin/overview').expect(403);

    // Logout clears session
    await adminAgent.post('/api/v1/auth/logout').expect(200);
    await adminAgent.get('/api/v1/auth/me').expect(401);
  });

  it('rejects a pending account with reason and exposes reason on login attempt (403)', async () => {
    createdEmails.push(rejectEmail);
    const signupRes = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'E2E Reject User',
        email: rejectEmail,
        password: 'Password@123',
        role: 'CARE_REQUESTER',
      })
      .expect(201);

    const userId = signupRes.body.user.id;
    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL || 'admin@gmail.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
      })
      .expect(200);

    await adminAgent
      .post(`/api/v1/admin/verifications/${userId}/reject`)
      .send({ reason: 'Blurry Aadhaar scan uploaded' })
      .expect(200);

    const rejectedLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: rejectEmail, password: 'Password@123' })
      .expect(403);

    expect(rejectedLogin.body.code).toBe('ACCOUNT_REJECTED');
    expect(rejectedLogin.body.rejectionReason).toBe('Blurry Aadhaar scan uploaded');
  });

  it('enforces login rate limiting (429 after 5 attempts within a minute)', async () => {
    const rateEmail = `ratelimit.${stamp}@example.com`;
    for (let i = 0; i < 5; i += 1) {
      await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: rateEmail, password: 'bad-password' })
        .expect(401);
    }
    const sixth = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: rateEmail, password: 'bad-password' })
      .expect(429);
    expect(sixth.body.code).toBe('RATE_LIMITED');
  });

  it('validates signup errors: duplicate email (409), invalid phone (400), weak password (400), missing fields (400)', async () => {
    createdEmails.push(requesterEmail);
    const created = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'E2E Care Requester',
        email: requesterEmail,
        phone: '+91 98470 11223',
        password: 'Password@123',
        role: 'CARE_REQUESTER',
      })
      .expect(201);
    expect(created.body.user.role).toBe('CARE_REQUESTER');
    expect(created.body.user.status).toBe('PENDING_VERIFICATION');

    const dupRes = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'E2E Duplicate',
        email: requesterEmail,
        phone: '+91 98470 11223',
        password: 'Password@123',
        role: 'CARE_REQUESTER',
      })
      .expect(409);
    expect(dupRes.body.code).toBe('EMAIL_EXISTS');

    const badPhoneRes = await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'Bad Phone User',
        email: `badphone.${stamp}@sanidhyam.in`,
        phone: '12345',
        password: 'Password@123',
        role: 'CARE_REQUESTER',
      })
      .expect(400);
    expect(badPhoneRes.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('Enter a valid phone number')]),
    );

    await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        fullName: 'Weak Pass User',
        email: `weakpass.${stamp}@sanidhyam.in`,
        phone: '+91 98470 11223',
        password: 'short',
        role: 'CARE_PARTNER',
      })
      .expect(400);

    await request(app.getHttpServer())
      .post('/api/v1/auth/signup')
      .send({
        role: 'CARE_REQUESTER',
      })
      .expect(400);
  });

  it('persists refresh token rotation, rememberMe 30d expiry, and mobile Bearer refresh/logout', async () => {
    const webAgent = request.agent(app.getHttpServer());
    const loginRes = await webAgent
      .post('/api/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL || 'admin@gmail.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
        rememberMe: true,
      })
      .expect(200);

    expect(loginRes.body.expiresInSec).toBeGreaterThan(0);
    const setCookies = loginRes.headers['set-cookie'] as unknown as string[];
    const refreshCookieHeader = setCookies.find((c) => c.startsWith('sanidhyam_refresh='));
    expect(refreshCookieHeader).toBeDefined();
    expect(refreshCookieHeader).toContain('HttpOnly');
    expect(refreshCookieHeader).toContain('SameSite=Lax');
    expect(refreshCookieHeader).toContain('Max-Age=2592000');

    // Rotate refresh token once cleanly; reusing old raw cookie must fail (401 REFRESH_REVOKED)
    const oldRefreshCookie = refreshCookieHeader!.split(';')[0];
    await webAgent.post('/api/v1/auth/refresh').send({}).expect(200);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('Cookie', [oldRefreshCookie])
      .send({})
      .expect(401);

    // Mobile client flow returns accessToken & refreshToken when x-client-type: mobile is set
    const mLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .set('x-client-type', 'mobile')
      .send({
        email: process.env.ADMIN_EMAIL || 'admin@gmail.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
      })
      .expect(200);
    expect(mLogin.body.accessToken).toBeTruthy();
    expect(mLogin.body.refreshToken).toBeTruthy();

    const mRefresh = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('x-client-type', 'mobile')
      .send({ refreshToken: mLogin.body.refreshToken })
      .expect(200);
    expect(mRefresh.body.refreshToken).not.toBe(mLogin.body.refreshToken);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('x-client-type', 'mobile')
      .send({ refreshToken: mRefresh.body.refreshToken })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .set('x-client-type', 'mobile')
      .send({ refreshToken: mRefresh.body.refreshToken })
      .expect(401);
  });

  it('creates a CALLBACK enquiry with phone validation and exposes it in admin enquiries', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/enquiries')
      .send({
        type: 'CALLBACK',
        fullName: 'Callback Too Short',
        phone: '1234567',
      })
      .expect(400);

    const created = await request(app.getHttpServer())
      .post('/api/v1/enquiries')
      .send({
        type: 'CALLBACK',
        fullName: 'E2E Callback Family',
        phone: '+91 98470 54321',
      })
      .expect(201);

    expect(created.body.enquiry.type).toBe('CALLBACK');
    const createdId = created.body.enquiry.id as string;

    const adminAgent = request.agent(app.getHttpServer());
    await adminAgent
      .post('/api/v1/auth/login')
      .send({
        email: process.env.ADMIN_EMAIL || 'admin@gmail.com',
        password: process.env.ADMIN_PASSWORD || 'admin123',
      })
      .expect(200);

    const listRes = await adminAgent.get('/api/v1/admin/enquiries').expect(200);
    expect(listRes.body.some((e: { id: string; type: string }) => e.id === createdId && e.type === 'CALLBACK')).toBe(true);

    await prisma.enquiry.delete({ where: { id: createdId } });
  });
});
