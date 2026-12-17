import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AccountStatus, AdminSubRole, Role } from '@prisma/client';
import * as argon2 from 'argon2';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Sanidhyam Project Report Alignment End-to-End (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminAgent: request.Agent;
  let requesterAgent: request.Agent;
  let partnerAgent: request.Agent;
  let nurseAdminAgent: request.Agent;
  let managerAdminAgent: request.Agent;

  const suffix = Date.now().toString().slice(-6);
  const cleanupUserIds: string[] = [];
  const cleanupRequestIds: string[] = [];
  const cleanupElderIds: string[] = [];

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
    const pwdHash = await argon2.hash('TestPass@123');

    const [nurseUser, managerUser] = await Promise.all([
      prisma.user.create({
        data: {
          fullName: 'E2E Supervising Nurse',
          email: `nurse.e2e.${suffix}@example.in`,
          passwordHash: pwdHash,
          role: Role.ADMIN,
          adminSubRole: AdminSubRole.SUPERVISING_NURSE,
          status: AccountStatus.VERIFIED,
        },
      }),
      prisma.user.create({
        data: {
          fullName: 'E2E Operations Manager',
          email: `manager.e2e.${suffix}@example.in`,
          passwordHash: pwdHash,
          role: Role.ADMIN,
          adminSubRole: AdminSubRole.OPERATIONS_MANAGER,
          status: AccountStatus.VERIFIED,
        },
      }),
    ]);
    cleanupUserIds.push(nurseUser.id, managerUser.id);

    adminAgent = request.agent(app.getHttpServer());
    await adminAgent.post('/api/v1/auth/login').send({ email: 'admin@gmail.com', password: 'admin123' }).expect(200);

    requesterAgent = request.agent(app.getHttpServer());
    await requesterAgent.post('/api/v1/auth/login').send({ email: 'kumar@gmail.com', password: 'Sanidhyam@123' }).expect(200);

    partnerAgent = request.agent(app.getHttpServer());
    await partnerAgent.post('/api/v1/auth/login').send({ email: 'priya@gmail.com', password: 'Sanidhyam@123' }).expect(200);

    nurseAdminAgent = request.agent(app.getHttpServer());
    await nurseAdminAgent
      .post('/api/v1/auth/login')
      .send({ email: nurseUser.email, password: 'TestPass@123' })
      .expect(200);

    managerAdminAgent = request.agent(app.getHttpServer());
    await managerAdminAgent
      .post('/api/v1/auth/login')
      .send({ email: managerUser.email, password: 'TestPass@123' })
      .expect(200);
  });

  afterAll(async () => {
    if (cleanupRequestIds.length > 0) {
      await prisma.escalationRecord.deleteMany({ where: { careRequestId: { in: cleanupRequestIds } } });
      await prisma.privateConcern.deleteMany({ where: { careRequestId: { in: cleanupRequestIds } } });
      await prisma.weeklyReport.deleteMany({ where: { careRequestId: { in: cleanupRequestIds } } });
      await prisma.addonBooking.deleteMany({ where: { careRequestId: { in: cleanupRequestIds } } });
      await prisma.subscription.deleteMany({ where: { careRequestId: { in: cleanupRequestIds } } });
      await prisma.careRequest.deleteMany({ where: { id: { in: cleanupRequestIds } } });
    }
    if (cleanupElderIds.length > 0) {
      await prisma.elderProfile.deleteMany({ where: { id: { in: cleanupElderIds } } });
    }
    if (cleanupUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: cleanupUserIds } } });
    }
    await app.close();
  });

  it('serves honest Thiruvananthapuram Settings placeholders and live DB counts on /public/content & /plans', async () => {
    const pub = await request(app.getHttpServer()).get('/api/v1/public/content').expect(200);
    expect(pub.body.cities).toContain('Thiruvananthapuram');
    expect(typeof pub.body.stats.verifiedCompanions).toBe('number');
    expect(pub.body.companyProfile.domainCom).toBe('sanidhyamcare.com');

    const plansRes = await request(app.getHttpServer()).get('/api/v1/plans').expect(200);
    expect(plansRes.body.plans.length).toBeGreaterThanOrEqual(5);
    expect(plansRes.body.addons.length).toBeGreaterThanOrEqual(7);
  });

  it('enforces Admin Sub-Role matrix (SUPERVISING_NURSE vs OPERATIONS_MANAGER vs SUPER_ADMIN)', async () => {
    // Supervising Nurse cannot view confidential concerns (Operations Manager / Super Admin only)
    await nurseAdminAgent.get('/api/v1/admin/concerns').expect(403);
    await nurseAdminAgent.post('/api/v1/admin/pipeline').send({ requesterUserId: 'invalid' }).expect(403);
    // Supervising Nurse can access weekly-reports & clinical review lists
    await nurseAdminAgent.get('/api/v1/admin/weekly-reports').expect(200);

    // Operations Manager cannot create Weekly Reports (Supervising Nurse only) or create Staff Admin accounts
    await managerAdminAgent.get('/api/v1/admin/pipeline').expect(200);
    await managerAdminAgent.get('/api/v1/admin/concerns').expect(200);
    await managerAdminAgent
      .post('/api/v1/admin/weekly-reports')
      .send({
        careRequestId: 'x',
        elderProfileId: 'y',
        weekStart: new Date().toISOString(),
        weekEnd: new Date().toISOString(),
        summaryText: 'Test summary text',
      })
      .expect(403);
  });

  it('blocks unsigned companion from assignment until Supervising Nurse signs off + enforces 2 supervised visits', async () => {
    const hash = await argon2.hash('TestPass@123');
    const trainee = await prisma.user.create({
      data: {
        fullName: 'Trainee Companion E2E',
        email: `trainee.${suffix}@example.in`,
        passwordHash: hash,
        role: Role.CARE_PARTNER,
        status: AccountStatus.VERIFIED,
        partnerProfile: {
          create: {
            city: 'Thiruvananthapuram',
            skills: ['Companion Visits (Plan 1)'],
            languages: ['Malayalam'],
            latitude: 8.5008,
            longitude: 76.9612,
            supervisedVisitsCount: 1,
          },
        },
      },
    });
    cleanupUserIds.push(trainee.id);

    const kumar = await prisma.user.findUnique({ where: { email: 'kumar@gmail.com' } });
    const reqCreated = await prisma.careRequest.create({
      data: {
        requesterUserId: kumar!.id,
        title: `Gate Test ${suffix}`,
        serviceTypes: ['Companion Visits (Plan 1)'],
        city: 'Thiruvananthapuram',
        scheduleType: 'Companion Visits',
        serviceAddress: 'Kowdiar, Thiruvananthapuram',
        latitude: 8.5008,
        longitude: 76.9612,
        status: 'UNDER_REVIEW',
      },
    });
    cleanupRequestIds.push(reqCreated.id);

    // Cannot grant nurse sign-off with only 1 supervised visit
    await nurseAdminAgent
      .post(`/api/v1/admin/partners/${trainee.id}/nurse-signoff`)
      .send({ supervisedVisitsCount: 1, grantSignOff: true })
      .expect(400);

    // Assigning unsigned companion fails with ASSIGNMENT_CONFLICTS
    await adminAgent
      .post(`/api/v1/admin/care-requests/${reqCreated.id}/assign`)
      .send({ partnerId: trainee.id })
      .expect(400);

    // Grant nurse sign-off with 2 supervised visits, then trainee signs Code of Conduct
    await nurseAdminAgent
      .post(`/api/v1/admin/partners/${trainee.id}/nurse-signoff`)
      .send({ collegeName: 'Govt Nursing College TVM', courseYear: '3rd Yr', supervisedVisitsCount: 2, daylightOnly: true, grantSignOff: true })
      .expect(200);

    const traineeAgent = request.agent(app.getHttpServer());
    await traineeAgent.post('/api/v1/auth/login').send({ email: trainee.email, password: 'TestPass@123' }).expect(200);
    await traineeAgent
      .post('/api/v1/partner/code-of-conduct/sign')
      .send({ signedName: 'Trainee Companion E2E', acceptedAllRules: true })
      .expect(200);

    // Now candidate is eligible
    const cands = await adminAgent.get(`/api/v1/admin/care-requests/${reqCreated.id}/candidates`).expect(200);
    const matched = cands.body.find((c: { partnerId: string }) => c.partnerId === trainee.id);
    expect(matched?.eligible).toBe(true);
  });

  it('enforces Companion Medicine Rule (Plan 1 rejects ADMINISTERED_AS_PRESCRIBED), Pipeline, Agreement E-Sign, Billing Split & DPDP Consent', async () => {
    const elder = await requesterAgent
      .post('/api/v1/requester/elders')
      .send({
        name: `Lakshmi Amma ${suffix}`,
        age: 78,
        gender: 'Female',
        healthSummary: 'Mild arthritis',
        mobilityLevel: 'Independent',
        emergencyContact: '+919847011223',
      })
      .expect(201);
    cleanupElderIds.push(elder.body.id);

    const med = await requesterAgent
      .post(`/api/v1/requester/elders/${elder.body.id}/medicines`)
      .send({ name: 'Calcium D3', dosage: '1 tab', timesOfDay: ['09:00'] })
      .expect(201);

    const cr = await requesterAgent
      .post('/api/v1/requester/requests')
      .send({
        elderProfileId: elder.body.id,
        planCode: 'BASIC_COMPANION',
        title: `Plan 1 Pipeline ${suffix}`,
        serviceTypes: ['Companion Visits (Plan 1)'],
        city: 'Thiruvananthapuram',
        scheduleType: 'Companion Visits (2x/week · 3 hrs)',
        workingDays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        shiftStartTime: '00:00',
        shiftEndTime: '23:59',
        hoursPerDay: 3,
        serviceAddress: 'Vazhuthacaud, Thiruvananthapuram',
        latitude: 8.5008,
        longitude: 76.9612,
      })
      .expect(201);
    cleanupRequestIds.push(cr.body.id);

    // Auto-created Pipeline record exists
    const board = await managerAdminAgent.get('/api/v1/admin/pipeline').expect(200);
    const onboarding = board.body.find((o: { careRequestId?: string }) => o.careRequestId === cr.body.id);
    expect(onboarding).toBeTruthy();

    // First Visit / Matching BEFORE Home Safety Check fails with 400
    await managerAdminAgent
      .patch(`/api/v1/admin/pipeline/${onboarding.id}/stage`)
      .send({ stage: 'FIRST_VISIT_DONE' })
      .expect(400);

    // Home safety check + deny photo/voice consent in DPDP ConsentRecord
    await managerAdminAgent
      .post(`/api/v1/admin/pipeline/${onboarding.id}/home-safety`)
      .send({
        elderProfileId: elder.body.id,
        checklist: {
          flooringNonSlip: true,
          bathroomGrabBars: true,
          adequateLighting: true,
          stairsAndRailingsSafe: true,
          emergencyExitClear: true,
          drinkingWaterAccessible: true,
          electricalAndSharpHazardsClear: true,
        },
        passed: true,
        photoConsentObtained: false,
        voiceNoteConsentObtained: false,
      })
      .expect(201);

    // Generate Agreement, Requester e-signs, PDF downloads cleanly
    const ag = await managerAdminAgent
      .post(`/api/v1/admin/pipeline/${onboarding.id}/agreement`)
      .send({ careRequestId: cr.body.id, planSummary: 'Plan 1: Basic Companion Visits', monthlyFeeInr: 6500 })
      .expect(201);

    await requesterAgent
      .post(`/api/v1/requester/agreements/${ag.body.id}/sign`)
      .send({ signedName: 'Ramesh Kumar' })
      .expect(200);

    await requesterAgent.get(`/api/v1/agreements/${ag.body.id}/pdf`).expect(200);

    // Create Annual subscription with association code & 2 sibling billing splits + pay one split via public token
    const subRes = await requesterAgent
      .post('/api/v1/requester/subscriptions')
      .send({
        careRequestId: cr.body.id,
        planCode: 'BASIC_COMPANION',
        billingCycle: 'ANNUAL',
        discountCode: 'TVM-RWA-10',
      })
      .expect(201);
    expect(subRes.body.subscription.annualFreeMonthApplied).toBe(true);

    const splitsRes = await requesterAgent
      .post(`/api/v1/requester/subscriptions/${subRes.body.subscription.id}/splits`)
      .send({
        splits: [
          { payerName: 'Sibling One', payerEmail: 'sib1@example.in', sharePct: 50 },
          { payerName: 'Sibling Two', payerEmail: 'sib2@example.in', sharePct: 50 },
        ],
      })
      .expect(201);
    expect(splitsRes.body).toHaveLength(2);

    await request(app.getHttpServer())
      .post(`/api/v1/public/billing-split/${splitsRes.body[0].paymentLinkToken}/pay`)
      .send({})
      .expect(200);

    // Add Family Checklist item & assign Priya -> accept -> test Plan 1 Medicine rule -> Nurse Weekly Report consent strip
    const task = await requesterAgent
      .post(`/api/v1/requester/elders/${elder.body.id}/checklist`)
      .send({ title: 'Read Malayalam newspaper aloud' })
      .expect(201);

    await adminAgent
      .post(`/api/v1/admin/care-requests/${cr.body.id}/transition`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    const priya = await prisma.user.findUnique({ where: { email: 'priya@gmail.com' } });
    const offer = await adminAgent
      .post(`/api/v1/admin/care-requests/${cr.body.id}/assign`)
      .send({ partnerId: priya!.id, overrideWarnings: true })
      .expect(200);
    await partnerAgent.post(`/api/v1/partner/offers/${offer.body.assignment.id}/accept`).expect(200);

    const shift = await prisma.shift.findFirst({ where: { careRequestId: cr.body.id }, orderBy: { date: 'asc' } });
    expect(shift).toBeTruthy();

    // Plan 1 companion CANNOT record ADMINISTERED_AS_PRESCRIBED
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/care-log/submit`)
      .send({
        medicines: [{ scheduleId: med.body.id, name: 'Calcium D3', status: 'ADMINISTERED_AS_PRESCRIBED' }],
      })
      .expect(400);

    // Plan 1 companion CANNOT attach photos or voice reference when elder DPDP consent is false
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/care-log/submit`)
      .send({
        photoUrls: ['/uploads/denied-photo.jpg'],
        medicines: [{ scheduleId: med.body.id, name: 'Calcium D3', status: 'REMINDED' }],
      })
      .expect(400);

    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/care-log/submit`)
      .send({
        voiceSummaryUrl: '/uploads/denied-voice.mp3',
        medicines: [{ scheduleId: med.body.id, name: 'Calcium D3', status: 'REMINDED' }],
      })
      .expect(400);

    // Plan 1 companion CAN record REMINDED + complete family checklist item + oneThingSaid
    await partnerAgent
      .post(`/api/v1/partner/checklist/${task.body.id}/complete`)
      .send({ shiftId: shift!.id, partnerNote: 'Read together happily' })
      .expect(200);

    // Overseas Family Invite link works & Booked Clinical Add-On appears in requester dashboard
    const inviteRes = await requesterAgent
      .post(`/api/v1/requester/elders/${elder.body.id}/family-members`)
      .send({
        fullName: 'Deepa Overseas',
        email: `deepa.${suffix}@example.com`,
        relationship: 'Daughter Abroad',
        accessLevel: 'VIEW_AND_CHECKLIST',
      })
      .expect(201);
    const publicInvite = await request(app.getHttpServer())
      .get(`/api/v1/public/family-invite/${inviteRes.body.id}`)
      .expect(200);
    expect(publicInvite.body.elder.id).toBe(elder.body.id);

    await requesterAgent
      .post('/api/v1/requester/addon-bookings')
      .send({
        addonCode: 'DOCTOR_ESCORT',
        elderProfileId: elder.body.id,
        careRequestId: cr.body.id,
        scheduledAt: new Date(Date.now() + 2 * 86400_000).toISOString(),
      })
      .expect(201);
    const reqDash = await requesterAgent.get('/api/v1/requester/dashboard').expect(200);
    expect(Array.isArray(reqDash.body.addonBookings)).toBe(true);
    expect(reqDash.body.addonBookings.length).toBeGreaterThanOrEqual(1);

    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/care-log/submit`)
      .send({
        medicines: [{ scheduleId: med.body.id, name: 'Calcium D3', status: 'REMINDED' }],
        oneThingSaid: 'Talked fondly about Onam recipes',
      })
      .expect(200);

    // Companion zero-penalty safety exit creates HIGH EscalationRecord
    await partnerAgent
      .post(`/api/v1/partner/shifts/${shift!.id}/leave-visit-safety`)
      .send({ reason: 'E2E zero penalty safety exit check' })
      .expect(200);

    // Supervising Nurse writes & publishes Weekly Report -> photo/voice stripped because consent flags were false!
    const wrDraft = await nurseAdminAgent
      .post('/api/v1/admin/weekly-reports')
      .send({
        careRequestId: cr.body.id,
        elderProfileId: elder.body.id,
        weekStart: new Date(Date.now() - 7 * 86400_000).toISOString(),
        weekEnd: new Date().toISOString(),
        summaryText: 'Elder doing well overall',
        oneThingSheSaid: 'Enjoyed evening walk',
        photoUrls: ['/uploads/should-strip.jpg'],
        voiceNoteUrl: '/uploads/should-strip.mp3',
      })
      .expect(201);

    const wrPub = await nurseAdminAgent
      .post(`/api/v1/admin/weekly-reports/${wrDraft.body.id}/publish`)
      .send({})
      .expect(200);
    expect(wrPub.body.photoUrls).toEqual([]);
    expect(wrPub.body.voiceNoteUrl).toBeNull();

    // Private Concern + Pilot KPIs work cleanly
    await partnerAgent
      .post('/api/v1/concerns')
      .send({ careRequestId: cr.body.id, category: 'BOUNDARY', subject: 'E2E confidential test', details: 'Testing private concern flow.' })
      .expect(201);

    const kpiRes = await adminAgent.get('/api/v1/admin/pilot-kpis').expect(200);
    expect(kpiRes.body.breakEvenTargetFamilies).toBe(23);
    expect(kpiRes.body.renewalGoalPct).toBe(70);
    expect(kpiRes.body.onTimeGoalPct).toBe(95);
    expect(kpiRes.body.familyScoreGoalOutOf10).toBe(8);
  });
});
