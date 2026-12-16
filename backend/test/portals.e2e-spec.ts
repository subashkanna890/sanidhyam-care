import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Sanidhyam Portals Workflows, State Machines & Privacy (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminAgent: request.Agent;
  let requesterAgent: request.Agent;
  let partnerAgent: request.Agent;

  const createdRequestIds: string[] = [];
  const createdElderIds: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    await app.init();

    prisma = moduleRef.get(PrismaService);

    adminAgent = request.agent(app.getHttpServer());
    await adminAgent.post('/api/v1/auth/login').send({ email: 'admin@gmail.com', password: 'admin123' }).expect(200);

    requesterAgent = request.agent(app.getHttpServer());
    await requesterAgent
      .post('/api/v1/auth/login')
      .send({ email: 'kumar@gmail.com', password: 'Sanidhyam@123' })
      .expect(200);

    partnerAgent = request.agent(app.getHttpServer());
    await partnerAgent
      .post('/api/v1/auth/login')
      .send({ email: 'priya@gmail.com', password: 'Sanidhyam@123' })
      .expect(200);
  });

  afterAll(async () => {
    if (createdRequestIds.length > 0) {
      await prisma.careRequest.deleteMany({ where: { id: { in: createdRequestIds } } });
    }
    if (createdElderIds.length > 0) {
      await prisma.elderProfile.deleteMany({ where: { id: { in: createdElderIds } } });
    }
    await app.close();
  });

  it('enforces strict role isolation across Admin, Partner, and Requester routes (403)', async () => {
    await requesterAgent.get('/api/v1/admin/overview').expect(403);
    await requesterAgent.get('/api/v1/partner/dashboard').expect(403);
    await partnerAgent.get('/api/v1/admin/overview').expect(403);
    await partnerAgent.get('/api/v1/requester/dashboard').expect(403);
    await adminAgent.get('/api/v1/requester/dashboard').expect(403);
  });

  it('enforces state machine, geofence, care-log checkout requirement, abnormal vitals incident, and monthly review rule', async () => {
    // 1. Requester creates an Elder profile & Care Request at fixed coordinates
    const elderRes = await requesterAgent
      .post('/api/v1/requester/elders')
      .send({
        name: 'E2E Elder Meenakshi',
        age: 79,
        gender: 'FEMALE',
        healthSummary: 'Managed hypertension and post-surgery support',
        mobilityLevel: 'Guided Walk',
        emergencyContact: '+919847011122',
      })
      .expect(201);
    createdElderIds.push(elderRes.body.id);

    const todayIso = new Date().toISOString().slice(0, 10);
    const nextWeekIso = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    const reqRes = await requesterAgent
      .post('/api/v1/requester/requests')
      .send({
        elderProfileId: elderRes.body.id,
        title: 'E2E Daytime Companion Care',
        serviceTypes: ['Companion Visits (Plan 1)'],
        city: 'Thiruvananthapuram',
        scheduleType: 'Companion Visits (2x/week · 3 hrs)',
        workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        shiftStartTime: '00:00',
        shiftEndTime: '23:59',
        hoursPerDay: 8,
        startDate: todayIso,
        endDate: nextWeekIso,
        serviceAddress: '12 Panampilly Nagar, Kochi',
        latitude: 9.9675,
        longitude: 76.2998,
      })
      .expect(201);
    const careRequestId = reqRes.body.id;
    createdRequestIds.push(careRequestId);

    // 2. Blocked transition: SUBMITTED cannot skip directly to COMPLETED
    await adminAgent
      .post(`/api/v1/admin/care-requests/${careRequestId}/transition`)
      .send({ status: 'COMPLETED' })
      .expect(400);

    // 3. Admin transitions SUBMITTED -> UNDER_REVIEW -> assigns priya@gmail.com
    await adminAgent
      .post(`/api/v1/admin/care-requests/${careRequestId}/transition`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);

    const priyaUser = await prisma.user.findUnique({ where: { email: 'priya@gmail.com' } });
    expect(priyaUser).toBeTruthy();

    const assignRes = await adminAgent
      .post(`/api/v1/admin/care-requests/${careRequestId}/assign`)
      .send({ partnerId: priyaUser!.id, overrideWarnings: true, reason: 'E2E automated assignment' })
      .expect(200);

    // 4. Partner accepts assignment -> becomes ACTIVE and generates shifts
    await partnerAgent.post(`/api/v1/partner/offers/${assignRes.body.assignment.id}/accept`).expect(200);

    // Locate today's generated shift
    const shift = await prisma.shift.findFirst({
      where: { careRequestId },
      orderBy: { date: 'asc' },
    });
    expect(shift).toBeTruthy();

    // Update shift window around now so check-in timing is inside window during any run hour
    const now = new Date();
    await prisma.shift.update({
      where: { id: shift!.id },
      data: {
        date: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
        startTime: new Date(now.getTime() - 2 * 60_000),
        endTime: new Date(now.getTime() + 8 * 3600_000),
      },
    });

    // 5. Reject mock location or low accuracy or outside geofence check-in
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/check-in`)
      .send({ latitude: 9.9675, longitude: 76.2998, accuracyM: 10, isMock: true })
      .expect(400);

    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/check-in`)
      .send({ latitude: 10.02, longitude: 76.35, accuracyM: 10, isMock: false })
      .expect(400);

    // 6. Valid check-in inside 100m geofence
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/check-in`)
      .send({ latitude: 9.9675, longitude: 76.2998, accuracyM: 12, isMock: false })
      .expect(200);

    // 7. Reject check-out before Care Log submitted
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/check-out`)
      .send({ latitude: 9.9675, longitude: 76.2998, accuracyM: 12, isMock: false })
      .expect(400);

    // 8. Submit Care Log with abnormal BP (176/104) -> automatically creates Incident
    const logRes = await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/care-log/submit`)
      .send({
        vitals: { bpSystolic: 176, bpDiastolic: 104, sugarMgDl: 118, spo2Pct: 97 },
        mood: 'Calm',
        hydrationMl: 900,
        notes: 'High BP observed during evening round.',
      })
      .expect(200);
    expect(logRes.body.vitalAlert?.isAbnormal).toBe(true);

    // Requester sees Incident and Care Report
    const irRes = await requesterAgent.get('/api/v1/requester/incidents-reviews').expect(200);
    expect(irRes.body.incidents.some((i: { careRequestId?: string }) => i.careRequestId === careRequestId)).toBe(true);

    // 9. Valid Check-Out now succeeds -> COMPLETED
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/check-out`)
      .send({ latitude: 9.9675, longitude: 76.2998, accuracyM: 12, isMock: false })
      .expect(200);

    // 10. Monthly review allowed once; second attempt same month returns 409 Conflict
    await requesterAgent
      .post('/api/v1/requester/reviews')
      .send({ careRequestId, rating: 9, comment: 'Excellent respectful care.' })
      .expect(201);

    await requesterAgent
      .post('/api/v1/requester/reviews')
      .send({ careRequestId, rating: 8, comment: 'Duplicate same month' })
      .expect(409);
  });

  it('rejects leave overlapping or exceeding available balance', async () => {
    const start = new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 10);
    const end = new Date(Date.now() + 30 * 86400_000).toISOString().slice(0, 10);
    const casualType = await prisma.leaveType.findUnique({ where: { code: 'CASUAL' } });
    expect(casualType).toBeTruthy();

    await partnerAgent
      .post('/api/v1/partner/leaves')
      .send({
        leaveTypeId: casualType!.id,
        startDate: start,
        endDate: end,
        reason: 'Too many days exceeding casual balance',
      })
      .expect(400);
  });
});
