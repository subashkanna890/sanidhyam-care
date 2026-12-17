export type UserRole = 'ADMIN' | 'CARE_PARTNER' | 'CARE_REQUESTER';

export type ServiceCategorySlug =
  | 'companion-visits'
  | 'customisable-care'
  | 'home-nurse-assistance'
  | 'emergency-hospital-escort'
  | 'doctor-appointment-escort'
  | 'festival-birthday-visit'
  | 'sanidhyam-circle'
  | 'yearly-memory-book'
  | 'hospital-to-home-pack';

export interface ServiceCategory {
  id: string;
  slug: ServiceCategorySlug;
  title: string;
  shortDesc: string;
  fullDesc: string;
  imageUrl: string;
  imageAlt?: string;
  startingMonthlyInr: number;
  startingHourlyInr: number;
  includedDuties: string[];
  partnerCount: number;
}

export interface CarePartnerProfile {
  id: string;
  name: string;
  avatarUrl: string;
  city: string;
  area: string;
  gender: 'Female' | 'Male';
  age: number;
  experienceYears: number;
  rating: number;
  reviewCount: number;
  verified: boolean;
  verificationStatus: 'APPROVED' | 'PENDING' | 'REJECTED';
  rejectionReason?: string;
  policeVerified: boolean;
  available: boolean;
  primaryService: ServiceCategorySlug;
  skills: string[];
  certifications: { name: string; issuer: string; year: number }[];
  languages: string[];
  expectedMonthlySalaryInr: number;
  expectedHourlyRateInr: number;
  preferredSchedules: ('Day Shift' | 'Night Shift' | 'Live-in' | 'Part-time')[];
  bio: string;
  completedAssignments: number;
  profileCompleteness: number;
  badges: string[];
}

export interface ElderProfile {
  id: string;
  name: string;
  age: number;
  gender: 'Female' | 'Male';
  relationship: string;
  photoUrl: string;
  medicalConditions: string[];
  allergies: string[];
  medications: { name: string; dosage: string; schedule: string }[];
  mobilityLevel: 'Independent' | 'Assisted Walking' | 'Wheelchair' | 'Bedridden';
  dietaryNeeds: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  notes?: string;
}

export type CareRequestStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'ACCEPTED'
  | 'ACTIVE'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface CareRequest {
  id: string;
  title: string;
  serviceSlugs: ServiceCategorySlug[];
  elderId: string;
  elderName: string;
  elderAge: number;
  requesterName: string;
  city: string;
  area: string;
  address: string;
  latitude: number;
  longitude: number;
  scheduleType: 'Day Shift' | 'Night Shift' | 'Live-in' | 'Part-time';
  workingDays: string[];
  hoursPerDay: number;
  workingHours: string;
  startDate: string;
  durationLabel: string;
  duties: string[];
  languagesNeeded: string[];
  genderPreference: 'Any' | 'Female' | 'Male';
  status: CareRequestStatus;
  assignedPartnerId?: string;
  assignedPartnerName?: string;
  createdAt: string;
  notes: string;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  status: 'ON_TIME' | 'LATE' | 'ABSENT' | 'LEAVE' | 'UPCOMING';
  checkInTime?: string;
  checkOutTime?: string;
  distanceMeters?: number;
  accuracyMeters?: number;
  locationVerified?: boolean;
  workedHours?: number;
  notes?: string;
}

export interface CareLogEntry {
  id: string;
  date: string;
  time: string;
  partnerName: string;
  elderName: string;
  mood: 'Cheerful' | 'Calm' | 'Tired' | 'Restless';
  mobility: string;
  hygieneCompleted: boolean;
  meals: string;
  medicinesGiven: { name: string; time: string; reminded?: boolean; observed?: boolean; given: boolean }[];
  vitals?: { bp?: string; sugar?: string; temp?: string; spo2?: string };
  activities: string[];
  notes: string;
  photoUrl?: string;
  isIncident?: boolean;
}

export interface Review {
  id: string;
  authorName: string;
  authorCity: string;
  partnerId: string;
  partnerName: string;
  rating: number;
  comment: string;
  createdAt: string;
  tags: string[];
}

export interface Testimonial {
  id: string;
  quote: string;
  personName: string;
  roleLabel: string;
  city: string;
  avatarUrl?: string;
  category: 'Family Story' | 'Companion Story';
}

export interface BlogPost {
  id: string;
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  content: string[];
  coverImageUrl: string;
  imageAlt?: string;
  authorName: string;
  authorRole: string;
  publishedAt: string;
  readTimeMin: number;
}

export interface FaqItem {
  id: string;
  category: 'Care Requesters' | 'Sanidhyam Companions' | 'Safety & Verification' | 'Attendance & Care Logs';
  question: string;
  answer: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: 'REQUEST' | 'ASSIGNMENT' | 'ATTENDANCE' | 'LEAVE' | 'SOS' | 'VERIFICATION';
  timestamp: string;
  read: boolean;
  actionHref?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  isOwn: boolean;
  text: string;
  timestamp: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface ChatThread {
  id: string;
  participantName: string;
  participantRole: string;
  participantAvatar: string;
  requestTitle: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  online: boolean;
  messages: ChatMessage[];
}

export interface SosAlert {
  id: string;
  triggeredBy: string;
  elderName: string;
  city: string;
  timestamp: string;
  status: 'ACTIVE' | 'RESOLVED';
  notes: string;
}
