import 'dotenv/config';
import { AccountStatus, CareRequestStatus, PrismaClient, Role } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@gmail.com').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  const demoPasswordHash = await argon2.hash('Sanidhyam@123');
  const adminPasswordHash = await argon2.hash(adminPassword);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: 'Sanidhyam Platform Admin',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
      status: AccountStatus.VERIFIED,
      verifiedAt: new Date(),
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
          skills: ['Elderly Companionship', 'Dementia & Alzheimer Care', 'Medication Reminders'],
          languages: ['Malayalam', 'English'],
          bio: 'Certified geriatric nursing assistant with 7 years of in-home senior support.',
          idProofName: 'lakshmi-aadhaar.pdf',
          policeClearanceName: 'lakshmi-pcc-2026.pdf',
          certificateNames: ['Geriatric-Care-Diploma.pdf'],
          ratingAvg: 4.9,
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

  const existingRequests = await prisma.careRequest.count();
  if (existingRequests === 0) {
    await prisma.careRequest.createMany({
      data: [
        {
          requesterUserId: verifiedRequester.id,
          assignedPartnerId: verifiedPartner.id,
          elderProfileId: verifiedRequester.requesterProfile?.elders?.[0]?.id ?? null,
          title: 'Daytime Mobility & Medication Care for Mathew Kurian',
          serviceTypes: ['Mobility & Fall Prevention', 'Medication Reminders', 'Elderly Companionship'],
          city: 'Thiruvananthapuram',
          scheduleType: 'Full-Time Day Shift (8 AM – 6 PM)',
          hoursPerDay: 10,
          serviceAddress: 'TC 14/892, Vazhuthacaud, Thiruvananthapuram 695014',
          latitude: 8.5008,
          longitude: 76.9612,
          languagePref: 'Malayalam',
          status: CareRequestStatus.ACTIVE,
          notes: 'Prefer morning walk at 8:30 AM and BP check before lunch.',
        },
        {
          requesterUserId: verifiedRequester.id,
          elderProfileId: verifiedRequester.requesterProfile?.elders?.[0]?.id ?? null,
          title: 'Evening Companionship Backup Slot',
          serviceTypes: ['Elderly Companionship'],
          city: 'Thiruvananthapuram',
          scheduleType: 'Part-Time Evening (5 PM – 9 PM)',
          hoursPerDay: 4,
          serviceAddress: 'TC 14/892, Vazhuthacaud, Thiruvananthapuram 695014',
          latitude: 8.5008,
          longitude: 76.9612,
          status: CareRequestStatus.SUBMITTED,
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
          city: 'Kochi',
          serviceInterest: 'Dementia & Alzheimer Care',
          message: 'Looking for a Malayalam-speaking day companion for my 81-year-old mother in Panampilly Nagar.',
        },
        {
          fullName: 'Ananya Rao',
          email: 'ananya.rao@example.in',
          phone: '+91 99001 66778',
          city: 'Bengaluru',
          serviceInterest: 'Post-Surgery Recovery Care',
          message: 'Need a trained nurse after my father is discharged following hip replacement next week.',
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
