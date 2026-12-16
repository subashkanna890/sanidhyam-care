'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog, EmptyState, ErrorState, PartnerShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ShiftAttendance {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  careRequest: { title: string; city: string };
  attendance?: {
    status: string;
    checkInAt?: string | null;
    checkOutAt?: string | null;
    checkInDistanceM?: number | null;
    lateMinutes: number;
    workedMinutes: number;
    overtimeMinutes: number;
    regularizationStatus?: string | null;
  } | null;
}

export default function PartnerAttendancePage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<ShiftAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [regTarget, setRegTarget] = useState<ShiftAttendance | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await apiFetch<ShiftAttendance[]>('/partner/attendance'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load attendance.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const requestRegularization = async (reason: string) => {
    if (!regTarget) return;
    await apiFetch(`/partner/shifts/${regTarget.id}/manual-check-in`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    showToast({ title: 'Regularization Requested', description: 'Sent to Admin for approval.', tone: 'info' });
    setRegTarget(null);
    load();
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Attendance History</h1>
        <p className="text-body text-neutral-600">
          Review check-in timestamps, geofence distance, worked hours, and request regularization for missed punches.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState title="No attendance history yet" description="Your shift attendance records appear here after check-in." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {rows.map((s) => (
            <div key={s.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{s.careRequest.title}</span>
                  <StatusBadge status={s.attendance?.status || s.status} />
                </div>
                <p className="text-caption text-neutral-600">
                  {new Date(s.date).toLocaleDateString()} · Check-In:{' '}
                  {s.attendance?.checkInAt ? new Date(s.attendance.checkInAt).toLocaleTimeString() : '—'} · Check-Out:{' '}
                  {s.attendance?.checkOutAt ? new Date(s.attendance.checkOutAt).toLocaleTimeString() : '—'} · Worked:{' '}
                  {((s.attendance?.workedMinutes || 0) / 60).toFixed(1)}h
                  {(s.attendance?.overtimeMinutes || 0) > 0 && ` (+${s.attendance?.overtimeMinutes}m OT)`}
                </p>
              </div>
              {(!s.attendance || s.attendance.status === 'ABSENT') && (
                <Button size="md" variant="secondary" onClick={() => setRegTarget(s)}>
                  Request Regularization
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(regTarget)}
        title="Request Attendance Regularization"
        description="Explain why check-in or check-out was missed for admin review."
        confirmLabel="Submit Request"
        requireReason
        onCancel={() => setRegTarget(null)}
        onConfirm={requestRegularization}
      />
    </PartnerShell>
  );
}
