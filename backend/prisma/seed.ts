import 'dotenv/config';
import {
  AccountStatus,
  AssignmentStatus,
  CareRequestStatus,
  ComplaintStatus,
  LeaveStatus,
  PrismaClient,
  Role,
  ShiftStatus,
} from '@prisma/client';
import * as argon2 from 'argon2';
import { DEFAULT_PLATFORM_SETTINGS } from '../src/settings/settings.service';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.ADMIN_PASSWORD || adminPassword === 'admin123' || adminPassword.length < 12)
  ) {
    throw new Error('Production seed refuses default or short ADMIN_PASSWORD.');
  }

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  const needsPasswordUpdate =
    !existingAdmin || !(await argon2.verify(existingAdmin.passwordHash, adminPassword));
  const adminPasswordHash = needsPasswordUpdate
    ? await argon2.hash(adminPassword)
    : existingAdmin.passwordHash;

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: 'Sanidhyam Platform Admin',
      ...(needsPasswordUpdate ? { passwordHash: adminPasswordHash } : {}),
      role: Role.ADMIN,
      status: AccountStatus.VERIFIED,
      verifiedAt: existingAdmin?.verifiedAt || new Date(),
    },
    create: {
      fullName: 'Sanidhyam Platform Admin',
      email: adminEmail,
      phone: '+91 471 245 8900',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
    },
  });

  // Base platform settings
  for (const [key, value] of Object.entries(DEFAULT_PLATFORM_SETTINGS)) {
    await prisma.setting.upsert({
      where: { key },
      update: {},
      create: { key, value: value as object, updatedById: admin.id },
    });
  }

  // Base leave types
  const leaveTypesData = [
    { code: 'ANNUAL', name: 'Annual Paid Leave', yearlyQuota: 12, isPaid: true },
    { code: 'SICK', name: 'Sick / Medical Leave', yearlyQuota: 8, isPaid: true },
    { code: 'CASUAL', name: 'Casual Leave', yearlyQuota: 6, isPaid: true },
    { code: 'UNPAID', name: 'Unpaid Leave', yearlyQuota: 30, isPaid: false },
  ];
  const leaveTypes = [];
  for (const lt of leaveTypesData) {
    const row = await prisma.leaveType.upsert({
      where: { code: lt.code },
      update: {},
      create: lt,
    });
    leaveTypes.push(row);
  }

  // Base Service Categories aligned with Sanidhyam Project Report v1.2
  const officialServices = [
    ['companion-visits', 'Companion Visits (Plan 1)', 6500, 750],
    ['customisable-care', 'Customisable Care (Plan 2)', 9000, 600],
    ['home-nurse-assistance', 'Home Nurse Assistance (Plan 3)', 28000, 1200],
    ['emergency-hospital-escort', 'Emergency Hospital Escort', 1200, 1200],
    ['doctor-appointment-escort', 'Doctor Appointment Escort', 600, 600],
    ['festival-birthday-visit', 'Festival or Birthday Visit', 750, 750],
    ['sanidhyam-circle', 'Sanidhyam Circle', 0, 0],
    ['yearly-memory-book', 'Yearly Memory Book', 0, 0],
    ['hospital-to-home-pack', 'Hospital-to-Home Pack', 10000, 700],
  ] as const;

  for (let idx = 0; idx < officialServices.length; idx++) {
    const [slug, title, monthly, hourly] = officialServices[idx];
    await prisma.serviceCategory.upsert({
      where: { slug },
      update: {
        title,
        startingMonthlyInr: monthly,
        startingHourlyInr: hourly,
        active: true,
        sortOrder: idx + 1,
      },
      create: {
        slug,
        title,
        shortDesc: `${title} supervised for senior citizens in ${DEFAULT_PLATFORM_SETTINGS.cities[0]}.`,
        fullDesc: `${title} delivered under Sanidhyam's supervised pilot standards with GPS check-ins, written visit notes, and weekly nurse updates.`,
        startingMonthlyInr: monthly,
        startingHourlyInr: hourly,
        includedDuties: ['GPS check-in & check-out', 'Written visit note', 'Weekly family update'],
        sortOrder: idx + 1,
      },
    });
  }
  await prisma.serviceCategory.updateMany({
    where: { slug: { notIn: officialServices.map(([slug]) => slug) } },
    data: { active: false },
  });

  if ((await prisma.faq.count()) === 0) {
    await prisma.faq.createMany({
      data: [
        {
          question: 'How are Sanidhyam Companions verified?',
          answer: 'Every Sanidhyam Companion undergoes Aadhaar/ID verification, police clearance validation, and Supervising Nurse training and sign-off before solo visits.',
          category: 'Trust & Safety',
          sortOrder: 1,
        },
        {
          question: 'How does geofenced check-in work?',
          answer: 'Companions must be within 100 metres of the pinned family home GPS coordinates and within the check-in window.',
          category: 'Attendance',
          sortOrder: 2,
        },
        {
          question: 'What happens if my Sanidhyam Companion requests leave?',
          answer: 'Every family has a backup companion assigned from day one, and affected shifts automatically appear in the replacement queue.',
          category: 'Scheduling',
          sortOrder: 3,
        },
      ],
    });
  }

  if ((await prisma.blogPost.count()) === 0) {
    await prisma.blogPost.createMany({
      data: [
        {
          slug: 'preparing-your-home-for-senior-safety',
          title: 'Preparing Your Home for Senior Fall Safety',
          category: 'Elder Safety',
          excerpt: 'Simple grab-bar, lighting, and non-slip rug changes that help prevent home falls.',
          content: 'Practical checklist for families welcoming an in-home Sanidhyam Companion in Thiruvananthapuram.',
          readTime: '4 min read',
        },
        {
          slug: 'how-weekly-nurse-updates-keep-nri-families-informed',
          title: 'How Weekly Nurse Updates Keep Families Connected',
          category: 'Family Care',
          excerpt: 'How calm routines, consent-governed summaries, and weekly nurse notes bridge distances for families.',
          content: 'Routine-led companionship and clinical oversight tips practised by Sanidhyam Companions.',
          readTime: '5 min read',
        },
      ],
    });
  }

  // Upsert default report-aligned Plans, Clinical Add-Ons & Pilot Discount (needed in production)
  const reportPlans = [
    {
      code: 'BASIC_COMPANION',
      name: 'Plan 1: Basic Companion Visits',
      tagline: 'Warm scheduled companionship visits (2x/week, ~3 hours each)',
      monthlyPriceInr: 6500,
      perVisitPriceInr: 750,
      visitsPerWeek: 2,
      directCostInr: 3900,
      hoursLabel: '2 visits/week (~3 hrs/visit)',
      includes: [
        'Police-verified & nurse-trained Sanidhyam Companion',
        'Backup companion assigned from day one',
        'Nurse-written weekly care report + optional photo/voice summary',
        'Monthly Supervising Nurse check-in & Monthly Sanidhyam Circle',
        'Yearly Memory Book + Request-different-companion after 2 visits',
      ],
      sortOrder: 1,
    },
    {
      code: 'CUSTOMISABLE_CARE',
      name: 'Plan 2: Customisable Care',
      tagline: 'Companion visits plus scheduled Doctor, Nurse, Nutrition or Yoga/Physio visits',
      monthlyPriceInr: 6500,
      perVisitPriceInr: 750,
      visitsPerWeek: 2,
      directCostInr: 5775,
      hoursLabel: 'Plan 1 base + selected clinical add-ons',
      includes: [
        'All Plan 1 Companion benefits & weekly nurse report',
        'Flexible Doctor, Home Nurse, Dietitian & Yoga/Physio add-on visits',
        'Unified family checklist synced across visits',
      ],
      sortOrder: 2,
    },
    {
      code: 'HOME_NURSE_DAY',
      name: 'Plan 3A: Home Nurse Assistance (Day Shift)',
      tagline: 'Dedicated daytime nursing support (8–12 hrs/day) for post-illness & frail elders',
      monthlyPriceInr: 28000,
      perVisitPriceInr: null,
      visitsPerWeek: 6,
      directCostInr: 21500,
      hoursLabel: '8–12 hours/day (Day Shift)',
      includes: [
        'Registered nursing support with vital charting',
        'Authorised medicine administration as prescribed',
        'Weekly Supervising Nurse review & backup nurse cover',
      ],
      sortOrder: 3,
    },
    {
      code: 'HOME_NURSE_LIVE_IN',
      name: 'Plan 3B: Home Nurse Assistance (24-Hour Live-In)',
      tagline: 'Round-the-clock live-in nursing support with supervised clinical escalation',
      monthlyPriceInr: 38000,
      perVisitPriceInr: null,
      visitsPerWeek: 7,
      directCostInr: 29000,
      hoursLabel: '24-hour Live-In Care',
      includes: [
        '24/7 clinical observation & prescribed medication administration',
        'Escalation protocol & Supervising Nurse oversight',
        'Monthly wellness summary & Yearly Memory Book',
      ],
      sortOrder: 4,
    },
    {
      code: 'HOSPITAL_TO_HOME',
      name: 'Hospital-to-Home Transition Pack (14 Days)',
      tagline: 'Fixed 14-day transition pack combining companion check-ins and Supervising Nurse review',
      monthlyPriceInr: 10000,
      perVisitPriceInr: null,
      visitsPerWeek: 4,
      directCostInr: 6500,
      hoursLabel: '14-day recovery transition package',
      includes: [
        'Post-discharge home safety re-check',
        'Companion support visits + Supervising Nurse clinical review',
        'Doctor appointment escort credit (1 visit)',
      ],
      sortOrder: 5,
    },
  ];

  for (const plan of reportPlans) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {},
      create: plan,
    });
  }

  const reportAddons = [
    {
      code: 'DOCTOR_VISIT',
      name: 'Home Doctor Visit',
      category: 'CLINICAL_ADDON',
      minPriceInr: 1000,
      maxPriceInr: 1500,
      defaultPriceInr: 1250,
      unitLabel: 'per home visit (provisional)',
      description: 'In-home geriatric physician consultation. Final fees editable in Admin Settings.',
      sortOrder: 1,
    },
    {
      code: 'NURSE_VISIT',
      name: 'Home Nurse Visit',
      category: 'CLINICAL_ADDON',
      minPriceInr: 600,
      maxPriceInr: 800,
      defaultPriceInr: 700,
      unitLabel: 'per visit (provisional)',
      description: 'Focused vitals, dressing, or clinical check by a registered nurse.',
      sortOrder: 2,
    },
    {
      code: 'NUTRITION_VISIT',
      name: 'Nutrition Consultation',
      category: 'CLINICAL_ADDON',
      minPriceInr: 500,
      maxPriceInr: 500,
      defaultPriceInr: 500,
      unitLabel: 'per session',
      description: 'Senior dietary plan for diabetes, renal health, or post-illness recovery.',
      sortOrder: 3,
    },
    {
      code: 'YOGA_PHYSIO_VISIT',
      name: 'Yoga / Physiotherapy Visit',
      category: 'CLINICAL_ADDON',
      minPriceInr: 600,
      maxPriceInr: 800,
      defaultPriceInr: 700,
      unitLabel: 'per session',
      description: 'Gentle mobility exercises, balance training, and fall-prevention routines.',
      sortOrder: 4,
    },
    {
      code: 'EMERGENCY_ESCORT',
      name: 'Emergency Hospital Escort',
      category: 'ESCORT_SPECIAL',
      minPriceInr: 1200,
      maxPriceInr: 1200,
      defaultPriceInr: 1200,
      unitLabel: 'per day',
      description: 'On-call trained companion accompanying senior during hospital emergency admissions.',
      sortOrder: 5,
    },
    {
      code: 'DOCTOR_ESCORT',
      name: 'Doctor Appointment Escort',
      category: 'ESCORT_SPECIAL',
      minPriceInr: 600,
      maxPriceInr: 600,
      defaultPriceInr: 600,
      unitLabel: 'per visit (up to 3 hrs)',
      description: 'Door-to-clinic companion escort for scheduled doctor visits.',
      sortOrder: 6,
    },
    {
      code: 'FESTIVAL_VISIT',
      name: 'Festival or Birthday Companion Visit',
      category: 'ESCORT_SPECIAL',
      minPriceInr: 750,
      maxPriceInr: 750,
      defaultPriceInr: 750,
      unitLabel: 'per celebration visit',
      description: 'Warm festive visit with video-call setup for overseas family & Memory Book photo.',
      sortOrder: 7,
    },
    {
      code: 'HOSPITAL_TO_HOME_PACK',
      name: 'Hospital-to-Home Transition Pack (14 Days)',
      category: 'TRANSITION_PACK',
      minPriceInr: 10000,
      maxPriceInr: 10000,
      defaultPriceInr: 10000,
      unitLabel: '14-day pack (daily visits + nurse review)',
      description: 'Post-discharge 14-day transition pack with daily companion visits and a Supervising Nurse clinical review.',
      sortOrder: 8,
    },
  ];

  for (const addon of reportAddons) {
    await prisma.planAddon.upsert({
      where: { code: addon.code },
      update: {},
      create: addon,
    });
  }

  await prisma.discountCode.upsert({
    where: { code: 'TVM-RWA-10' },
    update: {},
    create: {
      code: 'TVM-RWA-10',
      label: 'Thiruvananthapuram Residents Association 10% Pilot Discount',
      partnerOrg: 'Kowdiar & Vazhuthacaud Residents Association',
      discountType: 'PERCENT',
      discountValue: 10,
      active: true,
    },
  });

  const seedDemoData =
    process.env.SEED_DEMO_DATA === 'true' ||
    (process.env.NODE_ENV !== 'production' && process.env.SEED_DEMO_DATA !== 'false');

  if (!seedDemoData) {
    console.log('Base seed completed (production mode: demo users skipped). Admin ready.');
    return;
  }

  const demoPasswordHash = await argon2.hash('Sanidhyam@123');

  const verifiedPartner = await prisma.user.upsert({
    where: { email: 'lakshmi.partner@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Lakshmi Nair',
      email: 'lakshmi.partner@sanidhyam.in',
      phone: '+91 98470 22110',
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
      partnerProfile: {
        create: {
          city: 'Thiruvananthapuram',
          gender: 'Female',
          experienceYears: 7,
          skills: [
            'Elderly Companionship',
            'Dementia & Alzheimer Care',
            'Medication Reminders',
            'Mobility & Fall Prevention',
          ],
          languages: ['Malayalam', 'English'],
          latitude: 8.5015,
          longitude: 76.9601,
          serviceRadiusKm: 18,
          bio: 'Certified geriatric nursing assistant with 7 years of in-home senior support.',
          idProofName: 'lakshmi-aadhaar.pdf',
          policeClearanceName: 'lakshmi-pcc-2026.pdf',
          certificateNames: ['Geriatric-Care-Diploma.pdf'],
          ratingAvg: 4.9,
        },
      },
    },
  });

  const priyaPartner = await prisma.user.upsert({
    where: { email: 'priya@gmail.com' },
    update: {
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
    },
    create: {
      fullName: 'Priya Menon',
      email: 'priya@gmail.com',
      phone: '+91 98470 44556',
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
      partnerProfile: {
        create: {
          city: 'Kochi',
          gender: 'Female',
          experienceYears: 6,
          skills: [
            'Elderly Companionship',
            'Home Nursing Support',
            'Medication Reminders',
            'Post-Surgery Recovery Care',
            'Physiotherapy Assistance',
          ],
          languages: ['Malayalam', 'English', 'Hindi'],
          latitude: 9.9675,
          longitude: 76.2998,
          serviceRadiusKm: 20,
          bio: 'BSc Nursing caregiver experienced in post-operative elder rehabilitation and daily vitals monitoring.',
          idProofName: 'priya-aadhaar.pdf',
          policeClearanceName: 'priya-pcc-2026.pdf',
          certificateNames: ['Registered-Nurse-Cert.pdf'],
          ratingAvg: 4.8,
        },
      },
    },
  });

  const meeraPartner = await prisma.user.upsert({
    where: { email: 'meera.partner@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Meera Krishnan',
      email: 'meera.partner@sanidhyam.in',
      phone: '+91 98470 66778',
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
      partnerProfile: {
        create: {
          city: 'Thiruvananthapuram',
          gender: 'Female',
          experienceYears: 5,
          skills: [
            'Personal Care & Hygiene',
            'Meal Preparation & Feeding Help',
            'Night Attendant',
            'Elderly Companionship',
          ],
          languages: ['Malayalam', 'Tamil', 'English'],
          latitude: 8.512,
          longitude: 76.955,
          serviceRadiusKm: 15,
          bio: 'Compassionate overnight and personal hygiene caregiver for seniors.',
          idProofName: 'meera-aadhaar.pdf',
          policeClearanceName: 'meera-pcc-2026.pdf',
          certificateNames: ['Elder-Hygiene-Cert.pdf'],
          ratingAvg: 4.7,
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'arjun.partner@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Arjun Menon',
      email: 'arjun.partner@sanidhyam.in',
      phone: '+91 98470 33445',
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.PENDING_VERIFICATION,
      partnerProfile: {
        create: {
          city: 'Kochi',
          gender: 'Male',
          experienceYears: 5,
          skills: ['Mobility & Fall Prevention', 'Physiotherapy Assistance'],
          languages: ['Malayalam', 'English', 'Hindi'],
          bio: 'Physiotherapy aide experienced with post-stroke senior mobility exercises.',
          idProofName: 'arjun-aadhaar.pdf',
          policeClearanceName: 'arjun-pcc-pending.pdf',
          certificateNames: ['Physio-Assistant-Cert.pdf'],
        },
      },
    },
  });

  await prisma.user.upsert({
    where: { email: 'kavita.partner@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Kavita Krishnan',
      email: 'kavita.partner@sanidhyam.in',
      phone: '+91 94471 88990',
      passwordHash: demoPasswordHash,
      role: Role.CARE_PARTNER,
      status: AccountStatus.PENDING_VERIFICATION,
      partnerProfile: {
        create: {
          city: 'Bengaluru',
          gender: 'Female',
          experienceYears: 4,
          skills: ['Home Nursing Support', 'Post-Surgery Recovery Care'],
          languages: ['Malayalam', 'Kannada', 'English'],
          bio: 'Registered home nurse for vitals monitoring and wound dressing.',
          idProofName: 'kavita-id.pdf',
          policeClearanceName: 'kavita-pcc.pdf',
          certificateNames: ['RN-License-2026.pdf'],
        },
      },
    },
  });

  const verifiedRequester = await prisma.user.upsert({
    where: { email: 'siddharth.family@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Siddharth Kurian',
      email: 'siddharth.family@sanidhyam.in',
      phone: '+91 98470 55442',
      passwordHash: demoPasswordHash,
      role: Role.CARE_REQUESTER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
      requesterProfile: {
        create: {
          city: 'Thiruvananthapuram',
          relationshipToElder: 'Son',
          serviceAddress: 'TC 14/892, Vazhuthacaud, Thiruvananthapuram 695014',
          latitude: 8.5008,
          longitude: 76.9612,
          idProofName: 'siddharth-id.pdf',
          elders: {
            create: {
              name: 'Mathew Kurian',
              age: 79,
              gender: 'Male',
              healthSummary: 'Mild Parkinson tremors and controlled hypertension.',
              mobilityLevel: 'Walker Assisted',
              medications: 'Levopa 110mg morning/evening, Telmisartan 40mg',
              allergies: 'None reported',
              dietNotes: 'Low-salt Kerala vegetarian diet',
              emergencyContact: '+91 98470 55442',
            },
          },
        },
      },
    },
    include: { requesterProfile: { include: { elders: true } } },
  });

  await prisma.user.upsert({
    where: { email: 'rekha.family@sanidhyam.in' },
    update: {},
    create: {
      fullName: 'Rekha Venkataraman',
      email: 'rekha.family@sanidhyam.in',
      phone: '+91 98401 77661',
      passwordHash: demoPasswordHash,
      role: Role.CARE_REQUESTER,
      status: AccountStatus.PENDING_VERIFICATION,
      requesterProfile: {
        create: {
          city: 'Chennai',
          relationshipToElder: 'Daughter',
          serviceAddress: '42 Besant Nagar, 4th Avenue, Chennai 600090',
          latitude: 13.0002,
          longitude: 80.2667,
          idProofName: 'rekha-aadhaar.pdf',
          elders: {
            create: {
              name: 'Sarada Venkataraman',
              age: 82,
              gender: 'Female',
              healthSummary: 'Early-stage memory forgetfulness and knee arthritis.',
              mobilityLevel: 'Short walks with support',
              medications: 'Donepezil 5mg bedtime, Calcium + Vitamin D3',
              emergencyContact: '+91 98401 77661',
            },
          },
        },
      },
    },
  });

  const kumarRequester = await prisma.user.upsert({
    where: { email: 'kumar@gmail.com' },
    update: {
      passwordHash: demoPasswordHash,
      role: Role.CARE_REQUESTER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
    },
    create: {
      fullName: 'Ramesh Kumar',
      email: 'kumar@gmail.com',
      phone: '+91 98471 99001',
      passwordHash: demoPasswordHash,
      role: Role.CARE_REQUESTER,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
      verifiedById: admin.id,
      requesterProfile: {
        create: {
          city: 'Kochi',
          relationshipToElder: 'Son',
          serviceAddress: '18B Panampilly Nagar Main Avenue, Kochi 682036',
          latitude: 9.9672,
          longitude: 76.2995,
          emergencyContactName: 'Latha Kumar',
          emergencyContactPhone: '+91 98471 99002',
          idProofName: 'kumar-aadhaar.pdf',
          elders: {
            create: {
              name: 'Kamala Devi',
              age: 81,
              gender: 'Female',
              healthSummary: 'Post hip replacement recovery and mild type-2 diabetes.',
              mobilityLevel: 'Walker Assisted',
              medications: 'Metformin 500mg morning/night, Calcium + Vitamin D3',
              allergies: 'Penicillin',
              dietNotes: 'Soft warm meals, low sugar, evening warm milk',
              preferredLanguage: 'Malayalam',
              doctorName: 'Dr. Harish Verma',
              doctorPhone: '+91 484 234 5500',
              hospitalName: 'Lakeshore Hospital Kochi',
              emergencyContact: '+91 98471 99001',
            },
          },
        },
      },
    },
    include: { requesterProfile: { include: { elders: true } } },
  });

  const currentYear = new Date().getFullYear();
  for (const partner of [verifiedPartner, priyaPartner, meeraPartner]) {
    for (const lt of leaveTypes) {
      await prisma.leaveBalance.upsert({
        where: {
          userId_leaveTypeId_year: {
            userId: partner.id,
            leaveTypeId: lt.id,
            year: currentYear,
          },
        },
        update: {},
        create: {
          userId: partner.id,
          leaveTypeId: lt.id,
          year: currentYear,
          allocated: lt.yearlyQuota,
          used: 0,
        },
      });
    }
    await prisma.partnerProfile.updateMany({
      where: { userId: partner.id, nurseSignOffAt: null },
      data: {
        trainingCompletedAt: new Date(),
        supervisedVisitsCount: 2,
        nurseSignOffById: admin.id,
        nurseSignOffAt: new Date(),
        codeOfConductAcceptedAt: new Date(),
        codeOfConductSignedName: partner.fullName,
      },
    });
  }

  // Medicine schedules for seeded elders
  const mathewElder = verifiedRequester.requesterProfile?.elders?.[0];
  const kamalaElder = kumarRequester.requesterProfile?.elders?.[0];
  if (mathewElder && (await prisma.medicineSchedule.count({ where: { elderProfileId: mathewElder.id } })) === 0) {
    await prisma.medicineSchedule.createMany({
      data: [
        { elderProfileId: mathewElder.id, name: 'Telmisartan 40mg', dosage: '1 tablet', timesOfDay: ['08:30'], instructions: 'Before breakfast' },
        { elderProfileId: mathewElder.id, name: 'Levopa 110mg', dosage: '1 tablet', timesOfDay: ['09:00', '20:00'], instructions: 'After meals with water' },
      ],
    });
  }
  if (kamalaElder && (await prisma.medicineSchedule.count({ where: { elderProfileId: kamalaElder.id } })) === 0) {
    await prisma.medicineSchedule.createMany({
      data: [
        { elderProfileId: kamalaElder.id, name: 'Metformin 500mg', dosage: '1 tablet', timesOfDay: ['08:30', '20:30'], instructions: 'After breakfast and dinner' },
        { elderProfileId: kamalaElder.id, name: 'Calcium + D3', dosage: '1 tablet', timesOfDay: ['13:00'], instructions: 'After lunch' },
      ],
    });
  }

  const existingRequests = await prisma.careRequest.count();
  if (existingRequests <= 2) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const in10Days = new Date(today);
    in10Days.setDate(in10Days.getDate() + 10);

    // Ensure Kumar & Siddharth have realistic multi-status requests, shifts, attendance, care logs, leave, complaints & reviews
    const kumarActiveReq = await prisma.careRequest.create({
      data: {
        requesterUserId: kumarRequester.id,
        assignedPartnerId: priyaPartner.id,
        elderProfileId: kamalaElder?.id ?? null,
        title: 'Post-Hip Replacement Home Nursing for Kamala Devi',
        serviceTypes: ['Home Nursing Support', 'Post-Surgery Recovery Care', 'Medication Reminders'],
        city: 'Kochi',
        urgency: 'URGENT',
        scheduleType: 'Full-Time Day Shift (9 AM – 6 PM)',
        workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
        shiftStartTime: '09:00',
        shiftEndTime: '18:00',
        hoursPerDay: 9,
        startDate: yesterday,
        endDate: in10Days,
        budgetInr: 28000,
        serviceAddress: '18B Panampilly Nagar Main Avenue, Kochi 682036',
        latitude: 9.9672,
        longitude: 76.2995,
        languagePref: 'Malayalam',
        genderPref: 'Female',
        status: CareRequestStatus.ACTIVE,
        statusHistory: [{ status: 'SUBMITTED', at: yesterday.toISOString(), by: kumarRequester.id }],
        notes: 'Check blood sugar before breakfast and supervise walker exercises.',
      },
    });

    const assignmentPriya = await prisma.assignment.create({
      data: {
        careRequestId: kumarActiveReq.id,
        partnerId: priyaPartner.id,
        assignedById: admin.id,
        status: AssignmentStatus.ACTIVE,
        salaryInr: 28000,
        offeredAt: yesterday,
        respondedAt: yesterday,
      },
    });

    const shiftYesterdayStart = new Date(yesterday);
    shiftYesterdayStart.setHours(9, 0, 0, 0);
    const shiftYesterdayEnd = new Date(yesterday);
    shiftYesterdayEnd.setHours(18, 0, 0, 0);
    const completedShift = await prisma.shift.create({
      data: {
        careRequestId: kumarActiveReq.id,
        assignmentId: assignmentPriya.id,
        partnerId: priyaPartner.id,
        date: yesterday,
        startTime: shiftYesterdayStart,
        endTime: shiftYesterdayEnd,
        status: ShiftStatus.COMPLETED,
      },
    });

    await prisma.attendance.create({
      data: {
        shiftId: completedShift.id,
        partnerId: priyaPartner.id,
        checkInAt: shiftYesterdayStart,
        checkInLat: 9.96725,
        checkInLng: 76.29952,
        checkInAccuracyM: 12,
        checkInDistanceM: 6,
        checkOutAt: shiftYesterdayEnd,
        checkOutLat: 9.9672,
        checkOutLng: 76.2995,
        checkOutAccuracyM: 14,
        checkOutDistanceM: 4,
        status: 'ON_TIME',
        workedMinutes: 540,
      },
    });

    await prisma.careLog.create({
      data: {
        shiftId: completedShift.id,
        careRequestId: kumarActiveReq.id,
        elderProfileId: kamalaElder?.id ?? null,
        partnerId: priyaPartner.id,
        meals: { breakfast: 'Idli & sambar', lunch: 'Soft rice & rasam', dinner: 'Kanji' },
        hydrationMl: 1650,
        mood: 'Cheerful',
        mobilityNotes: 'Walked 2 rounds in hallway with walker support.',
        hygieneCompleted: true,
        activities: 'Breathing exercises and evening reading',
        vitals: { bpSystolic: 124, bpDiastolic: 78, sugarMgDl: 132, tempC: 36.7, pulseBpm: 74, spo2Pct: 98 },
        notes: 'Recovering well; zero swelling at incision site.',
        isDraft: false,
        submittedAt: shiftYesterdayEnd,
      },
    });

    if (kamalaElder) {
      await prisma.vitalRecord.create({
        data: {
          elderProfileId: kamalaElder.id,
          shiftId: completedShift.id,
          partnerId: priyaPartner.id,
          bpSystolic: 124,
          bpDiastolic: 78,
          sugarMgDl: 132,
          tempC: 36.7,
          pulseBpm: 74,
          spo2Pct: 98,
          isAbnormal: false,
          abnormalFlags: [],
        },
      });
    }

    // Today's scheduled shift ready for demo check-in!
    const nowHour = Math.max(8, Math.min(20, new Date().getHours()));
    const shiftTodayStart = new Date(today);
    shiftTodayStart.setHours(nowHour, 0, 0, 0);
    const shiftTodayEnd = new Date(today);
    shiftTodayEnd.setHours(Math.min(23, nowHour + 4), 0, 0, 0);

    await prisma.shift.create({
      data: {
        careRequestId: kumarActiveReq.id,
        assignmentId: assignmentPriya.id,
        partnerId: priyaPartner.id,
        date: today,
        startTime: shiftTodayStart,
        endTime: shiftTodayEnd,
        status: ShiftStatus.SCHEDULED,
      },
    });

    // Review for yesterday's completed shift
    const reviewMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    await prisma.review.create({
      data: {
        careRequestId: kumarActiveReq.id,
        assignmentId: assignmentPriya.id,
        requesterId: kumarRequester.id,
        partnerId: priyaPartner.id,
        rating: 5,
        comment: 'Very gentle with Amma and punctual with medication timings.',
        reviewMonth,
      },
    });

    // Offered / Under Review / Paused / Cancelled requests for complete status coverage
    const offeredReq = await prisma.careRequest.create({
      data: {
        requesterUserId: kumarRequester.id,
        assignedPartnerId: meeraPartner.id,
        elderProfileId: kamalaElder?.id ?? null,
        title: 'Weekend Night Attendant Support',
        serviceTypes: ['Night Attendant', 'Elderly Companionship'],
        city: 'Kochi',
        scheduleType: 'Night Shift (9 PM – 7 AM)',
        workingDays: ['Sat', 'Sun'],
        shiftStartTime: '21:00',
        shiftEndTime: '07:00',
        hoursPerDay: 10,
        startDate: new Date(today.getTime() + 2 * 86400_000),
        serviceAddress: '18B Panampilly Nagar Main Avenue, Kochi 682036',
        latitude: 9.9672,
        longitude: 76.2995,
        status: CareRequestStatus.ASSIGNED,
      },
    });
    await prisma.assignment.create({
      data: {
        careRequestId: offeredReq.id,
        partnerId: meeraPartner.id,
        assignedById: admin.id,
        status: AssignmentStatus.OFFERED,
        salaryInr: 12000,
        expiresAt: new Date(Date.now() + 20 * 3600_000),
      },
    });

    await prisma.careRequest.create({
      data: {
        requesterUserId: verifiedRequester.id,
        elderProfileId: mathewElder?.id ?? null,
        title: 'Afternoon Physiotherapy Companion',
        serviceTypes: ['Physiotherapy Assistance', 'Mobility & Fall Prevention'],
        city: 'Thiruvananthapuram',
        scheduleType: 'Part-Time Afternoon (3 PM – 6 PM)',
        hoursPerDay: 3,
        serviceAddress: 'TC 14/892, Vazhuthacaud, Thiruvananthapuram 695014',
        latitude: 8.5008,
        longitude: 76.9612,
        status: CareRequestStatus.UNDER_REVIEW,
      },
    });

    // Leave Request (Pending)
    const sickType = leaveTypes.find((l) => l.code === 'SICK') || leaveTypes[0];
    if (sickType && (await prisma.leaveRequest.count()) === 0) {
      await prisma.leaveRequest.create({
        data: {
          partnerId: meeraPartner.id,
          leaveTypeId: sickType.id,
          startDate: new Date(today.getTime() + 5 * 86400_000),
          endDate: new Date(today.getTime() + 6 * 86400_000),
          daysCount: 2,
          reason: 'Routine dental follow-up appointment in Kollam.',
          status: LeaveStatus.PENDING,
        },
      });
    }

    // Complaint (Open)
    if ((await prisma.complaint.count()) === 0) {
      await prisma.complaint.create({
        data: {
          careRequestId: kumarActiveReq.id,
          filedById: kumarRequester.id,
          againstUserId: priyaPartner.id,
          category: 'COMMUNICATION',
          subject: 'Request earlier evening vitals photo summary',
          description: 'Would appreciate receiving the evening glucometer reading before 6 PM.',
          status: ComplaintStatus.IN_REVIEW,
        },
      });
    }

    // Documents (one expiring soon for Needs Attention widget)
    if ((await prisma.document.count()) === 0) {
      await prisma.document.createMany({
        data: [
          {
            ownerUserId: priyaPartner.id,
            type: 'POLICE_CLEARANCE',
            title: 'Kerala Police Clearance Certificate',
            fileName: 'priya-pcc-2026.pdf',
            storageKey: 'seed-priya-pcc.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 245760,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60_000),
            verified: true,
            verifiedById: admin.id,
            verifiedAt: new Date(),
          },
          {
            ownerUserId: verifiedPartner.id,
            type: 'ID_PROOF',
            title: 'Aadhaar Identity Verification',
            fileName: 'lakshmi-aadhaar.pdf',
            storageKey: 'seed-lakshmi-aadhaar.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 184320,
            expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60_000),
            verified: true,
            verifiedById: admin.id,
            verifiedAt: new Date(),
          },
        ],
      });
    }

    // Conversation + initial message between Kumar & Priya
    if ((await prisma.conversation.count()) === 0) {
      const [aId, bId] = [kumarRequester.id, priyaPartner.id].sort();
      const conv = await prisma.conversation.create({
        data: {
          participantAId: aId,
          participantBId: bId,
          careRequestId: kumarActiveReq.id,
        },
      });
      await prisma.message.createMany({
        data: [
          {
            conversationId: conv.id,
            senderId: kumarRequester.id,
            body: 'Good morning Priya, Amma took her morning tea cleanly.',
          },
          {
            conversationId: conv.id,
            senderId: priyaPartner.id,
            body: 'Thank you sir, I will reach Panampilly Nagar before 9 AM.',
          },
        ],
      });
    }
  }

  console.log('Seed completed cleanly. Admin ID:', admin.id, '| Partner Priya:', priyaPartner.id, '| Requester Kumar:', kumarRequester.id);

  if ((await prisma.provider.count()) === 0) {
    await prisma.provider.createMany({
      data: [
        {
          fullName: 'Dr. Aravind Kurup (MD Geriatrics)',
          specialty: 'DOCTOR',
          phone: '[provider phone]',
          city: 'Thiruvananthapuram',
          registrationNo: 'TCMC-41892',
          rateInr: 1250,
        },
        {
          fullName: 'Sr. Bindu Mathew (RN)',
          specialty: 'NURSE',
          phone: '[provider phone]',
          city: 'Thiruvananthapuram',
          registrationNo: 'KNMC-88412',
          rateInr: 700,
        },
        {
          fullName: 'Meenakshi Pillai (Clinical Dietitian)',
          specialty: 'NUTRITIONIST',
          phone: '[provider phone]',
          city: 'Thiruvananthapuram',
          registrationNo: 'IDA-KL-2091',
          rateInr: 500,
        },
        {
          fullName: 'Harikrishnan V (Senior Physio)',
          specialty: 'YOGA_PHYSIO',
          phone: '[provider phone]',
          city: 'Thiruvananthapuram',
          registrationNo: 'KAPC-11402',
          rateInr: 700,
        },
      ],
    });
  }

  const existingEnquiries = await prisma.enquiry.count();
  if (existingEnquiries === 0) {
    await prisma.enquiry.createMany({
      data: [
        {
          fullName: 'Deepak Nambiar',
          email: 'deepak.nambiar@example.in',
          phone: '+91 98471 12345',
          city: 'Thiruvananthapuram',
          serviceInterest: 'Companion Visits (Plan 1)',
          message: 'Looking for a Malayalam-speaking Sanidhyam Companion for my 81-year-old mother in Kowdiar.',
        },
        {
          fullName: 'Ananya Nair',
          email: 'ananya.nair@example.in',
          phone: '+91 98472 66778',
          city: 'Thiruvananthapuram',
          serviceInterest: 'Home Nurse Assistance (Plan 3)',
          message: 'Need day-shift home nurse assistance for my father in Vazhuthacaud.',
        },
      ],
    });
  }

  const auditCount = await prisma.auditLog.count();
  if (auditCount === 0) {
    await prisma.auditLog.create({
      data: {
        actorUserId: admin.id,
        action: 'SYSTEM_SEED_COMPLETED',
        targetType: 'User',
        targetId: admin.id,
        details: { seededAdmin: adminEmail },
      },
    });
  }

  console.log('Seed completed cleanly. Admin ID:', admin.id);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
