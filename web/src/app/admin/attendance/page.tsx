'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, MapPin } from 'lucide-react';
import { AdminShell, ConfirmDialog, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface ShiftAttendanceRow {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  careRequest: { id: string; title: string; city: string; serviceAddress: string };
  partner?: { id: string; fullName: string; phone?: string | null } | null;
  attendance?: {
    id: string;
    status: string;
    checkInAt?: string | null;
    checkOutAt?: string | null;
    checkInLat?: number | null;
    checkInLng?: number | null;
    checkInDistanceM?: number | null;
    checkInAccuracyM?: number | null;
    lateMinutes: number;
    workedMinutes: number;
    manualRequestReason?: string | null;
    regularizationRequested: boolean;
    regularizationReason?: string | null;
    regularizationStatus?: string | null;
  } | null;
}

export default function AdminAttendancePage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<ShiftAttendanceRow[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [decisionTarget, setDecisionTarget] = useState<{ attId: string; decision: 'APPROVE' | 'REJECT' } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : '';
      setRows(await apiFetch<ShiftAttendanceRow[]>(`/admin/attendance${p}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load attendance logs.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecision = async (note: string) => {
    if (!decisionTarget) return;
    try {
      await apiFetch(`/admin/attendance/${decisionTarget.attId}/decide-manual`, {
        method: 'POST',
        body: JSON.stringify({ decision: decisionTarget.decision, note }),
      });
      showToast({ title: 'Attendance Updated', description: `Manual request ${decisionTarget.decision.toLowerCase()}d.`, tone: 'success' });
      setDecisionTarget(null);
      load();
    } catch (err) {
      showToast({ title: 'Action failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Attendance & GPS Logs</h1>
          <p className="text-body text-neutral-600">
            Monitor geofenced check-ins, late/missed flags, manual check-in approvals, and export CSV timesheets.
          </p>
        </div>
        <a
          href={`${API_BASE_URL}/admin/attendance/export.csv`}
          className="inline-flex min-h-[44px] items-center gap-2 border border-neutral-900 bg-white px-4 py-2 text-body font-medium hover:bg-neutral-100"
        >
          <Download className="h-4 w-4" /> Export CSV
        </a>
      </div>

      <div className="border border-neutral-200 bg-white p-4 flex flex-wrap gap-2">
        {['', 'ON_TIME', 'LATE', 'MANUAL_PENDING', 'ABSENT', 'MISSED'].map((st) => (
          <button
            key={st || 'ALL'}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[40px] px-3.5 text-caption font-medium ${
              statusFilter === st ? 'bg-primary-700 text-white' : 'border border-neutral-300 bg-white'
            }`}
          >
            {st ? st.replace('_', ' ') : 'All Shifts'}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState title="No shift attendance records" description="Attendance appears as Sanidhyam Companions check in on scheduled shifts." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {rows.map((s) => {
            const att = s.attendance;
            const pendingManual = att?.status === 'MANUAL_PENDING' || att?.regularizationStatus === 'PENDING';
            return (
              <div key={s.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-h5 font-semibold">{s.careRequest.title}</span>
                    <StatusBadge status={att?.status || s.status} />
                  </div>
                  <p className="text-caption text-neutral-600">
                    {new Date(s.date).toLocaleDateString()} ({new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                    {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}) · Partner:{' '}
                    {s.partner?.fullName || 'Unassigned'}
                  </p>
                  {att && (
                    <p className="text-caption text-neutral-500 flex flex-wrap items-center gap-3">
                      {att.checkInDistanceM !== null && att.checkInDistanceM !== undefined && (
                        <span>Distance: {att.checkInDistanceM} m (Accuracy: {att.checkInAccuracyM} m)</span>
                      )}
                      {att.lateMinutes > 0 && <span className="text-danger-main">Late: {att.lateMinutes}m</span>}
                      {att.workedMinutes > 0 && <span>Worked: {(att.workedMinutes / 60).toFixed(1)}h</span>}
                      {att.checkInLat && att.checkInLng && (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${att.checkInLat}&mlon=${att.checkInLng}#map=17/${att.checkInLat}/${att.checkInLng}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-primary-700 font-semibold hover:underline"
                        >
                          <MapPin className="h-3.5 w-3.5" /> GPS Pin
                        </a>
                      )}
                    </p>
                  )}
                  {(att?.manualRequestReason || att?.regularizationReason) && (
                    <p className="text-caption text-secondary-800">
                      Manual Reason: {att.manualRequestReason || att.regularizationReason}
                    </p>
                  )}
                </div>

                {att && pendingManual && (
                  <div className="flex gap-2">
                    <Button size="md" onClick={() => setDecisionTarget({ attId: att.id, decision: 'APPROVE' })}>
                      Approve Manual
                    </Button>
                    <Button size="md" variant="danger" onClick={() => setDecisionTarget({ attId: att.id, decision: 'REJECT' })}>
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(decisionTarget)}
        title={decisionTarget?.decision === 'APPROVE' ? 'Approve Manual Check-In' : 'Reject Manual Check-In'}
        description="Add a coordinator decision note."
        confirmLabel="Confirm"
        showReason
        onCancel={() => setDecisionTarget(null)}
        onConfirm={handleDecision}
      />
    </AdminShell>
  );
}
