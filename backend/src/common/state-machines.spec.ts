import { CareRequestStatus, ComplaintStatus, LeaveStatus, ShiftStatus } from '@prisma/client';
import {
  assertCareRequestTransition,
  assertComplaintTransition,
  assertLeaveTransition,
  assertShiftTransition,
  evaluateCheckInWindow,
  evaluateVitals,
  haversineDistanceMeters,
} from './state-machines';

describe('Sanidhyam State Machines, Geofence & Vitals Unit Tests', () => {
  describe('CareRequest transitions', () => {
    it('allows valid forward lifecycle transitions', () => {
      expect(() => assertCareRequestTransition(CareRequestStatus.SUBMITTED, CareRequestStatus.UNDER_REVIEW)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.UNDER_REVIEW, CareRequestStatus.ASSIGNED)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.ASSIGNED, CareRequestStatus.ACCEPTED)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.ACCEPTED, CareRequestStatus.ACTIVE)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.ACTIVE, CareRequestStatus.PAUSED)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.PAUSED, CareRequestStatus.ACTIVE)).not.toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.ACTIVE, CareRequestStatus.COMPLETED)).not.toThrow();
    });

    it('rejects skipped or invalid backward transitions', () => {
      expect(() => assertCareRequestTransition(CareRequestStatus.SUBMITTED, CareRequestStatus.ACTIVE)).toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.COMPLETED, CareRequestStatus.ACTIVE)).toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.CANCELLED, CareRequestStatus.SUBMITTED)).toThrow();
      expect(() => assertCareRequestTransition(CareRequestStatus.REJECTED, CareRequestStatus.ASSIGNED)).toThrow();
    });
  });

  describe('Shift, Leave, and Complaint transitions', () => {
    it('enforces shift transitions', () => {
      expect(() => assertShiftTransition(ShiftStatus.SCHEDULED, ShiftStatus.IN_PROGRESS)).not.toThrow();
      expect(() => assertShiftTransition(ShiftStatus.IN_PROGRESS, ShiftStatus.COMPLETED)).not.toThrow();
      expect(() => assertShiftTransition(ShiftStatus.COMPLETED, ShiftStatus.SCHEDULED)).toThrow();
      expect(() => assertShiftTransition(ShiftStatus.SCHEDULED, ShiftStatus.COMPLETED)).toThrow();
    });

    it('enforces leave and complaint state rules', () => {
      expect(() => assertLeaveTransition(LeaveStatus.PENDING, LeaveStatus.APPROVED)).not.toThrow();
      expect(() => assertLeaveTransition(LeaveStatus.APPROVED, LeaveStatus.REJECTED)).toThrow();
      expect(() => assertComplaintTransition(ComplaintStatus.OPEN, ComplaintStatus.IN_REVIEW)).not.toThrow();
      expect(() => assertComplaintTransition(ComplaintStatus.RESOLVED, ComplaintStatus.OPEN)).toThrow();
    });
  });

  describe('Haversine Geofence calculation', () => {
    it('returns 0m at identical home coordinates and small radius within 100m', () => {
      expect(haversineDistanceMeters(8.5241, 76.9366, 8.5241, 76.9366)).toBe(0);
      // ~45 meters north in Thiruvananthapuram
      const nearby = haversineDistanceMeters(8.5241, 76.9366, 8.5245, 76.9366);
      expect(nearby).toBeGreaterThan(35);
      expect(nearby).toBeLessThan(65);
    });

    it('measures outside-geofence coordinates accurately (>100m)', () => {
      const far = haversineDistanceMeters(8.5241, 76.9366, 8.528, 76.9366);
      expect(far).toBeGreaterThan(350);
    });
  });

  describe('Check-in window and grace rules', () => {
    const shiftStart = new Date('2026-12-16T09:00:00Z');

    it('blocks check-in earlier than 15 minutes before shift', () => {
      const early = evaluateCheckInWindow(shiftStart, new Date('2026-12-16T08:30:00Z'));
      expect(early.allowed).toBe(false);
    });

    it('marks ON_TIME within open window up to 10-min grace', () => {
      const onTime = evaluateCheckInWindow(shiftStart, new Date('2026-12-16T09:05:00Z'));
      expect(onTime).toEqual({ allowed: true, status: 'ON_TIME', lateMinutes: 0 });
    });

    it('marks LATE after grace period within 60-min window', () => {
      const late = evaluateCheckInWindow(shiftStart, new Date('2026-12-16T09:22:00Z'));
      expect(late).toEqual({ allowed: true, status: 'LATE', lateMinutes: 22 });
    });

    it('blocks check-in after window closes', () => {
      const missed = evaluateCheckInWindow(shiftStart, new Date('2026-12-16T10:15:00Z'));
      expect(missed.allowed).toBe(false);
    });
  });

  describe('Vital anomaly evaluation', () => {
    it('passes normal readings without flags', () => {
      const res = evaluateVitals({ bpSystolic: 120, bpDiastolic: 80, sugarMgDl: 110, spo2Pct: 98, pulseBpm: 74, tempC: 36.7 });
      expect(res.isAbnormal).toBe(false);
      expect(res.abnormalFlags).toHaveLength(0);
    });

    it('detects high BP and low SpO2 anomalies', () => {
      const res = evaluateVitals({ bpSystolic: 175, bpDiastolic: 102, spo2Pct: 88 });
      expect(res.isAbnormal).toBe(true);
      expect(res.abnormalFlags.length).toBeGreaterThanOrEqual(3);
    });
  });
});
