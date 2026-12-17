import {
  AttendanceRecord,
  BlogPost,
  CareLogEntry,
  CarePartnerProfile,
  CareRequest,
  ChatThread,
  ElderProfile,
  FaqItem,
  NotificationItem,
  Review,
  ServiceCategory,
  SosAlert,
  Testimonial,
} from './types';

// Baseline stats match pilot reality; live UI reads real database counts via /public/content
export const platformStats = [
  { label: 'Pilot Families (Jan 2027 Cohort)', value: 15, suffix: '' },
  { label: 'Launch City (Thiruvananthapuram)', value: 1, suffix: '' },
  { label: 'Visits / Week (Plan 1)', value: 2, suffix: '' },
  { label: 'On-Time Visit Target', value: 95, suffix: '%' },
];

export const serviceCategories: ServiceCategory[] = [
  {
    id: 'svc-1',
    slug: 'companion-visits',
    title: 'Companion Visits (Plan 1)',
    shortDesc: 'Two scheduled 75-minute visits every week from the same trained, police-verified companion.',
    fullDesc:
      'The heart of Sanidhyam: ₹750 a visit, twice a week at fixed days and times (₹6,500/month). Includes tea and conversation, shared hobbies, hydration & medicine reminders, a weekly family photo & voice update, monthly Sanidhyam Circle, and a yearly memory book.',
    imageUrl: '/images/companion-visits.webp',
    imageAlt: 'Smiling South Indian grandfather wearing glasses with a younger companion smiling with his arm around him outdoors',
    startingMonthlyInr: 6500,
    startingHourlyInr: 750,
    includedDuties: [
      'Same Sanidhyam Companion every week + assigned backup companion',
      'Greeting, tea, shared story, cooking or photo sorting activity',
      'Medicine reminders & eating/sleeping observation (never handling meds or cash)',
      'Nurse-reviewed weekly update with consent-approved photo, voice note & quote',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-2',
    slug: 'customisable-care',
    title: 'Customisable Care (Plan 2)',
    shortDesc: 'Plan 1 companionship plus scheduled doctor, nurse, nutrition, or yoga/physiotherapy home visits.',
    fullDesc:
      'Starts with everything in Plan 1 (₹6,500/month) and adds on-demand specialist home visits: Doctor home visit (₹1,000–₹1,500), Nurse visit (₹600–₹800), Nutrition consultation (₹500), and Yoga or Physiotherapy (₹600–₹800). Rates finalised with local practitioners prior to launch.',
    imageUrl: '/images/customisable-care.webp',
    imageAlt: 'South Indian nurse tending to an older man in white mundu while a family member in a saree sits nearby indoors',
    startingMonthlyInr: 9000,
    startingHourlyInr: 600,
    includedDuties: [
      'All twice-weekly Plan 1 Sanidhyam Companion visits included',
      'Doctor home review (₹1,000–₹1,500) & clinical nurse visit (₹600–₹800)',
      'Nutritionist meal consultation (₹500) for appetite or diabetes guidance',
      'Yoga or physiotherapy balance & mobility sessions (₹600–₹800)',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-3',
    slug: 'home-nurse-assistance',
    title: 'Home Nurse Assistance (Plan 3)',
    shortDesc: 'Day shift (from ₹28,000/mo) and 24-hour live-in (from ₹38,000/mo) supervised care.',
    fullDesc:
      'For parents needing daily hands-on personal care and prescribed medicine administration supervised by our Supervising Nurse, with guaranteed backup cover when a caregiver takes leave.',
    imageUrl: '/images/home-nurse-assistance.webp',
    imageAlt: 'Neutral illustration of a home nurse steadily guiding an older adult walking across a peaceful Kerala verandah',
    startingMonthlyInr: 28000,
    startingHourlyInr: 1200,
    includedDuties: [
      'Trained caregiver 8–12 hr Day Shift (from ₹28,000/mo) or 24-hr Live-in (from ₹38,000/mo)',
      'Personal hygiene, meals, mobility support & medicines as prescribed by doctor',
      'Supervising Nurse oversight & guaranteed leave replacement cover',
      'GPS check-in/out accountability & weekly nurse report for family abroad',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-4',
    slug: 'emergency-hospital-escort',
    title: 'Emergency Hospital Escort',
    shortDesc: 'A Sanidhyam Companion or nurse stays with your parent at the hospital while updating you by phone.',
    fullDesc:
      'At ₹1,200/day, a trusted Sanidhyam Companion or nurse accompanies your parent to the hospital, stays by their side, and keeps family abroad updated by phone throughout admission.',
    imageUrl: '/images/emergency-hospital-escort.webp',
    imageAlt: 'Ananthapuri Hospitals entrance in Thiruvananthapuram with Malayalam and English Accident and Emergency Care sign',
    startingMonthlyInr: 1200,
    startingHourlyInr: 1200,
    includedDuties: [
      'Dedicated companion or nurse bedside presence at hospital (₹1,200/day)',
      'Direct phone coordination with children abroad',
      'Support with registration & safe comfort watch without handling OTPs or cash',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-5',
    slug: 'doctor-appointment-escort',
    title: 'Doctor Appointment Escort',
    shortDesc: 'Accompanied check-ups, lab tests, and planned clinic visits for up to 3 hours (₹600).',
    fullDesc:
      'Scheduled clinic, lab, and planned follow-up escorts (₹600 up to 3 hours) arranged in advance with the family so parents never travel to appointments alone.',
    imageUrl: '/images/doctor-appointment-escort.webp',
    imageAlt: 'Neutral illustration of a companion assisting an older parent with a walker between a car and a clinic entrance ramp',
    startingMonthlyInr: 600,
    startingHourlyInr: 600,
    includedDuties: [
      'Up to 3 hours of accompanied clinic or diagnostic visit (₹600)',
      'Mobility assistance from home doorstep to consultation room',
      'Visit summary logged in the Sanidhyam app for the family',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-6',
    slug: 'festival-birthday-visit',
    title: 'Festival or Birthday Visit',
    shortDesc: 'Special Onam, Vishu, Christmas, Eid, or birthday visit (₹750) with video call to family abroad.',
    fullDesc:
      'Make milestones less lonely for ₹750 per special visit: festive tea or payasam, warm celebration company, and a coordinated video call with children and grandchildren abroad.',
    imageUrl: '/images/festival-birthday-visit.webp',
    imageAlt: 'Traditional circular Kerala Onam pookalam arranged with fresh yellow, magenta, and white flower petals',
    startingMonthlyInr: 750,
    startingHourlyInr: 750,
    includedDuties: [
      'Scheduled festival or birthday celebration visit (₹750)',
      'Live video call setup with children and grandchildren abroad',
      'Consent-approved celebration photo & quote shared with family',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-7',
    slug: 'sanidhyam-circle',
    title: 'Sanidhyam Circle',
    shortDesc: 'Included free monthly neighborhood meet-up for 4 to 6 seniors over tea and conversation.',
    fullDesc:
      'Included at zero extra charge on all plans: a small monthly neighborhood gathering in Thiruvananthapuram where four to six local seniors share tea, songs, and peer friendship.',
    imageUrl: '/images/sanidhyam-circle.webp',
    imageAlt: 'Sunny traditional Kerala tiled-roof courtyard home with small groups conversing beneath coconut palms',
    startingMonthlyInr: 0,
    startingHourlyInr: 0,
    includedDuties: [
      'Monthly 4–6 senior neighborhood circle over tea & old film songs',
      'Hosted and coordinated by the Sanidhyam Operations Manager',
      'Group photos shared strictly with each senior’s explicit consent',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-8',
    slug: 'yearly-memory-book',
    title: 'Yearly Memory Book',
    shortDesc: 'Included free printed recipe book and life-story anthology of what your parent chooses to share.',
    fullDesc:
      'Included free each year: stories, family memories, and traditional recipes collected gently during companion visits—compiled only from what your parent chooses to share, exportable as PDF and printable as a keepsake.',
    imageUrl: '/images/yearly-memory-book.webp',
    imageAlt: 'Neutral illustration of an open bound Sanidhyam Yearly Memory Book showing family courtyard photos and recipe pages',
    startingMonthlyInr: 0,
    startingHourlyInr: 0,
    includedDuties: [
      'Curated recipes and life stories recorded with parent permission',
      'PDF download for family abroad and annual printed keepsake',
      'Full parent control over what is included or omitted',
    ],
    partnerCount: 0,
  },
  {
    id: 'svc-9',
    slug: 'hospital-to-home-pack',
    title: 'Hospital-to-Home Pack',
    shortDesc: 'Planned Year-1 transition pack: two weeks of daily companion visits plus a nurse check (~₹10,000).',
    fullDesc:
      'Designed for post-discharge settling back at home (~₹10,000): two weeks of daily Sanidhyam Companion visits paired with a Supervising Nurse home check to establish safe routines.',
    imageUrl: '/images/hospital-to-home-pack.webp',
    imageAlt: 'Neutral illustration of an older parent resting comfortably in a home armchair beside a visiting nurse',
    startingMonthlyInr: 10000,
    startingHourlyInr: 700,
    includedDuties: [
      '14 consecutive days of structured home transition companion visits',
      'Included Supervising Nurse post-discharge home review',
      'Home hazard check and smooth transition into a monthly plan',
    ],
    partnerCount: 0,
  },
];

export const carePartners: CarePartnerProfile[] = [];
export const elderProfiles: ElderProfile[] = [];
export const careRequests: CareRequest[] = [];

export const attendanceRecords: AttendanceRecord[] = [];
export const careLogs: CareLogEntry[] = [];
export const reviews: Review[] = [];

// Honest Pilot Principles & Design Highlights (replacing synthetic multi-city testimonials)
export const testimonials: Testimonial[] = [
  {
    id: 'pilot-1',
    quote:
      'The same Sanidhyam Companion visits twice every week at the exact same day and time, backed by one familiar backup companion so your parent never wakes up to a stranger.',
    personName: 'Continuity of Care Promise',
    roleLabel: 'Same Companion + Backup Rule',
    city: 'Thiruvananthapuram Pilot',
    category: 'Family Story',
  },
  {
    id: 'pilot-2',
    quote:
      'Our companions are trained nursing students checked through police clearance and signed off by our Supervising Nurse—and they strictly never touch OTPs, PINs, cash, or medicines.',
    personName: 'Money & Medicine Boundary',
    roleLabel: 'Strict Safety Rule',
    city: 'Thiruvananthapuram Pilot',
    category: 'Companion Story',
  },
  {
    id: 'pilot-3',
    quote:
      'Every week our Supervising Nurse reviews visit notes and shares a warm update with a consent-approved photo, short voice summary, and one thing your parent shared.',
    personName: 'Weekly Nurse Update',
    roleLabel: 'Transparent Reporting',
    city: 'Thiruvananthapuram Pilot',
    category: 'Family Story',
  },
];

export const blogPosts: BlogPost[] = [
  {
    id: 'blog-1',
    slug: 'preparing-your-home-for-senior-safety',
    category: 'Home Safety Check',
    title: 'Home Safety Checklist: Simple Changes That Prevent Senior Falls',
    excerpt:
      'Why Sanidhyam inspects bathroom grab bars, hallway lighting, and loose rugs before any companion visits alone.',
    content: [
      'Most preventable home injuries among older parents happen between the bedroom and bathroom after dusk.',
      'During Step 3 of joining Sanidhyam, our Operations Manager conducts a full Home Safety Check covering non-slip mats, night lighting, gas cylinder safety, and trip hazards before visits begin.',
    ],
    coverImageUrl: '/images/blog-home-safety-kerala.webp',
    imageAlt: 'Neutral architectural illustration of a brightly lit Kerala home hallway, grab bar rail, and slip-resistant threshold',
    authorName: 'Sanidhyam Nursing Team',
    authorRole: 'Thiruvananthapuram Pilot Desk',
    publishedAt: '2026-12-04',
    readTimeMin: 4,
  },
  {
    id: 'blog-2',
    slug: 'why-companionship-matters-for-lonely-parents',
    category: 'Companionship',
    title: 'Why Twice-Weekly Human Presence Beats Phone Check-Ins',
    excerpt:
      'Moving beyond "I am fine, mone" on weekly video calls—how consistent companion visits rebuild appetite and confidence.',
    content: [
      'When children work in Dubai, London, or Canada, parents routinely say everything is fine even when skipping meals or feeling isolated.',
      'A Sanidhyam Companion arrives like a caring grandchild—sharing tea, cooking familiar recipes, reminding gently on hydration and medicines, and helping set up warm video calls.',
    ],
    coverImageUrl: '/images/blog-companionship-tea.webp',
    imageAlt: 'Smiling older South Indian man wearing a white shirt standing indoors beside a bright window',
    authorName: 'Sanidhyam Operations',
    authorRole: 'Thiruvananthapuram Pilot Desk',
    publishedAt: '2026-12-08',
    readTimeMin: 4,
  },
  {
    id: 'blog-3',
    slug: 'protecting-seniors-from-otp-and-money-risks',
    category: 'Safety & Boundaries',
    title: 'Our Strict Boundary Rule: Zero Medicines, Cash, OTPs or PINs',
    excerpt:
      'How written boundaries, signed family agreements, and Supervising Nurse spot checks protect seniors and companions alike.',
    content: [
      'Trust is the foundation of in-home elder care. Every Sanidhyam Companion signs our Code of Conduct agreeing never to handle bank cards, UPI, OTPs, PINs, cash, or medication dosing.',
      'Only qualified nurses under Plan 3 administer medicines as prescribed, while companions focus on safe warmth, observation, and weekly nurse-supervised reporting.',
    ],
    coverImageUrl: '/images/blog-boundaries-trust.webp',
    imageAlt: 'Smiling senior woman in Kerala wearing a traditional white cotton neriyathu shawl outdoors among green foliage',
    authorName: 'Sanidhyam Supervising Nurse',
    authorRole: 'Clinical Oversight',
    publishedAt: '2026-12-12',
    readTimeMin: 5,
  },
];

export const faqs: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'Safety & Verification',
    question: 'How is every Sanidhyam Companion verified and trained before visiting?',
    answer:
      'Our companions are mostly nursing students checked through Aadhaar ID verification and Police Clearance, trained for three days on our SOP, and evaluated across two supervised trial visits with a mandatory Supervising Nurse sign-off before ever visiting alone.',
  },
  {
    id: 'faq-2',
    category: 'Care Requesters',
    question: 'Where does Sanidhyam operate right now, and how do families join?',
    answer:
      'Our 15-family pilot launches in Thiruvananthapuram from mid-January 2027. Joining follows our 9-step personal onboarding: video call with our Operations Manager, Home Safety Check, proposed companion first visit with consent capture, signed Service Agreement & Money Rule, matching, regular GPS-checked visits, weekly nurse reports, and a 90-day review.',
  },
  {
    id: 'faq-3',
    category: 'Attendance & Care Logs',
    question: 'Do companions handle medicines, cash, OTPs, or PINs?',
    answer:
      'No—never. Companions on Plan 1 and Plan 2 only give gentle reminders and observe; they never touch OTPs, PINs, cash, or handle medicines. Only qualified Plan 3 home nurses record medicines administered as prescribed.',
  },
  {
    id: 'faq-4',
    category: 'Care Requesters',
    question: 'Can we switch our companion if my parent is not comfortable?',
    answer:
      'Yes. Every parent is matched with both a primary and backup Sanidhyam Companion. Families can request a different companion after two completed visits with no reason required.',
  },
];

export const notifications: NotificationItem[] = [];
export const chatThreads: ChatThread[] = [];
export const sosAlerts: SosAlert[] = [];
