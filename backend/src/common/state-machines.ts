import { BadRequestException } from '@nestjs/common';
import {
  CareRequestStatus,
  ComplaintStatus,
  LeaveStatus,
  ShiftStatus,
} from '@prisma/client';

export const CARE_REQUEST_TRANSITIONS: Record<CareRequestStatus, CareRequestStatus[]> = {
  SUBMITTED: [
    CareRequestStatus.UNDER_REVIEW,
    CareRequestStatus.CANCELLED,
    CareRequestStatus.REJECTED,
  ],
  UNDER_REVIEW: [
    CareRequestStatus.ASSIGNED,
    CareRequestStatus.CANCELLED,
    CareRequestStatus.REJECTED,
  ],
  ASSIGNED: [
    CareRequestStatus.ACCEPTED,
    CareRequestStatus.UNDER_REVIEW,
    CareRequestStatus.CANCELLED,
  ],
  ACCEPTED: [
    CareRequestStatus.ACTIVE,
    CareRequestStatus.PAUSED,
    CareRequestStatus.CANCELLED,
  ],
  ACTIVE: [
    CareRequestStatus.PAUSED,
    CareRequestStatus.COMPLETED,
    CareRequestStatus.CANCELLED,
    CareRequestStatus.UNDER_REVIEW,
  ],
  PAUSED: [
    CareRequestStatus.ACTIVE,
    CareRequestStatus.COMPLETED,
    CareRequestStatus.CANCELLED,
  ],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
};

export function assertCareRequestTransition(
  from: CareRequestStatus,
  to: CareRequestStatus,
): void {
  const allowed = CARE_REQUEST_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new BadRequestException({
      code: 'INVALID_REQUEST_TRANSITION',
      message: `Cannot transition care request from ${from} to ${to}. Allowed next statuses: ${allowed.join(', ') || 'none'}.`,
      from,
      to,
      allowed,
    });
  }
}

export const SHIFT_TRANSITIONS: Record<ShiftStatus, ShiftStatus[]> = {
  SCHEDULED: [
    ShiftStatus.IN_PROGRESS,
    ShiftStatus.MISSED,
    ShiftStatus.CANCELLED,
    ShiftStatus.NEEDS_REPLACEMENT,
  ],
  IN_PROGRESS: [ShiftStatus.COMPLETED, ShiftStatus.CANCELLED],
  COMPLETED: [],
  MISSED: [ShiftStatus.COMPLETED, ShiftStatus.CANCELLED],
  CANCELLED: [],
  NEEDS_REPLACEMENT: [
    ShiftStatus.SCHEDULED,
    ShiftStatus.CANCELLED,
  ],
};

export function assertShiftTransition(from: ShiftStatus, to: ShiftStatus): void {
  const allowed = SHIFT_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new BadRequestException({
      code: 'INVALID_SHIFT_TRANSITION',
      message: `Cannot transition shift from ${from} to ${to}. Allowed: ${allowed.join(', ') || 'none'}.`,
      from,
      to,
      allowed,
    });
  }
}

export const LEAVE_TRANSITIONS: Record<LeaveStatus, LeaveStatus[]> = {
  PENDING: [LeaveStatus.APPROVED, LeaveStatus.REJECTED, LeaveStatus.CANCELLED],
  APPROVED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function assertLeaveTransition(from: LeaveStatus, to: LeaveStatus): void {
  const allowed = LEAVE_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new BadRequestException({
      code: 'INVALID_LEAVE_TRANSITION',
      message: `Cannot change leave request from ${from} to ${to}.`,
      from,
      to,
      allowed,
    });
  }
}

export const COMPLAINT_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  OPEN: [ComplaintStatus.IN_REVIEW, ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED],
  IN_REVIEW: [ComplaintStatus.RESOLVED, ComplaintStatus.DISMISSED],
  RESOLVED: [],
  DISMISSED: [],
};

export function assertComplaintTransition(
  from: ComplaintStatus,
  to: ComplaintStatus,
): void {
  const allowed = COMPLAINT_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new BadRequestException({
      code: 'INVALID_COMPLAINT_TRANSITION',
      message: `Cannot transition complaint from ${from} to ${to}.`,
      from,
      to,
      allowed,
    });
  }
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export interface VitalThresholds {
  bpSystolicMin: number;
  bpSystolicMax: number;
  bpDiastolicMin: number;
  bpDiastolicMax: number;
  sugarMin: number;
  sugarMax: number;
  tempMinC: number;
  tempMaxC: number;
  pulseMin: number;
  pulseMax: number;
  spo2Min: number;
}

export const DEFAULT_VITAL_THRESHOLDS: VitalThresholds = {
  bpSystolicMin: 90,
  bpSystolicMax: 150,
  bpDiastolicMin: 60,
  bpDiastolicMax: 95,
  sugarMin: 70,
  sugarMax: 200,
  tempMinC: 35.8,
  tempMaxC: 37.8,
  pulseMin: 55,
  pulseMax: 105,
  spo2Min: 92,
};

export function evaluateVitals(
  vitals: {
    bpSystolic?: number;
    bpDiastolic?: number;
    sugarMgDl?: number;
    tempC?: number;
    pulseBpm?: number;
    spo2Pct?: number;
  },
  thresholds: VitalThresholds = DEFAULT_VITAL_THRESHOLDS,
): { isAbnormal: boolean; abnormalFlags: string[] } {
  const flags: string[] = [];
  if (vitals.bpSystolic !== undefined) {
    if (vitals.bpSystolic < thresholds.bpSystolicMin) flags.push(`Low Systolic BP (${vitals.bpSystolic} mmHg)`);
    if (vitals.bpSystolic > thresholds.bpSystolicMax) flags.push(`High Systolic BP (${vitals.bpSystolic} mmHg)`);
  }
  if (vitals.bpDiastolic !== undefined) {
    if (vitals.bpDiastolic < thresholds.bpDiastolicMin) flags.push(`Low Diastolic BP (${vitals.bpDiastolic} mmHg)`);
    if (vitals.bpDiastolic > thresholds.bpDiastolicMax) flags.push(`High Diastolic BP (${vitals.bpDiastolic} mmHg)`);
  }
  if (vitals.sugarMgDl !== undefined) {
    if (vitals.sugarMgDl < thresholds.sugarMin) flags.push(`Low Blood Sugar (${vitals.sugarMgDl} mg/dL)`);
    if (vitals.sugarMgDl > thresholds.sugarMax) flags.push(`High Blood Sugar (${vitals.sugarMgDl} mg/dL)`);
  }
  if (vitals.tempC !== undefined) {
    if (vitals.tempC < thresholds.tempMinC) flags.push(`Low Temperature (${vitals.tempC}°C)`);
    if (vitals.tempC > thresholds.tempMaxC) flags.push(`Fever / High Temperature (${vitals.tempC}°C)`);
  }
  if (vitals.pulseBpm !== undefined) {
    if (vitals.pulseBpm < thresholds.pulseMin) flags.push(`Low Pulse (${vitals.pulseBpm} bpm)`);
    if (vitals.pulseBpm > thresholds.pulseMax) flags.push(`High Pulse (${vitals.pulseBpm} bpm)`);
  }
  if (vitals.spo2Pct !== undefined && vitals.spo2Pct < thresholds.spo2Min) {
    flags.push(`Low SpO2 (${vitals.spo2Pct}%)`);
  }
  return { isAbnormal: flags.length > 0, abnormalFlags: flags };
}

export function evaluateCheckInWindow(
  shiftStart: Date,
  now: Date,
  openBeforeMinutes = 15,
  closeAfterMinutes = 60,
  graceMinutes = 10,
): { allowed: boolean; reason?: string; status: 'ON_TIME' | 'LATE'; lateMinutes: number } {
  const openAt = new Date(shiftStart.getTime() - openBeforeMinutes * 60_000);
  const closeAt = new Date(shiftStart.getTime() + closeAfterMinutes * 60_000);
  if (now < openAt) {
    const minsLeft = Math.ceil((openAt.getTime() - now.getTime()) / 60_000);
    return {
      allowed: false,
      reason: `Check-in opens ${openBeforeMinutes} minutes before shift start (in ${minsLeft} min).`,
      status: 'ON_TIME',
      lateMinutes: 0,
    };
  }
  if (now > closeAt) {
    return {
      allowed: false,
      reason: `Check-in window closed ${closeAfterMinutes} minutes after shift start. Request regularization from Admin.`,
      status: 'LATE',
      lateMinutes: Math.max(0, Math.floor((now.getTime() - shiftStart.getTime()) / 60_000)),
    };
  }
  const diffMin = Math.floor((now.getTime() - shiftStart.getTime()) / 60_000);
  if (diffMin > graceMinutes) {
    return { allowed: true, status: 'LATE', lateMinutes: diffMin };
  }
  return { allowed: true, status: 'ON_TIME', lateMinutes: 0 };
}
