'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell, ConfirmDialog, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface LeaveRow {
  id: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  reason: string;
  status: string;
  decisionNote?: string | null;
  partner: { id: string; fullName: string; email: string };
  leaveType: { id: string; name: string; code: string; isPaid: boolean };
}

export default function AdminLeavePage() {
  const { showToast } = useToast();
  const [leaves, setLeaves] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<{ leave: LeaveRow; decision: 'APPROVED' | 'REJECTED' } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ leaves: LeaveRow[] }>('/admin/leaves');
      setLeaves(res.leaves);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leave requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submitDecision = async (note: string) => {
    if (!target) return;
    try {
      await apiFetch(`/admin/leaves/${target.leave.id}/decide`, {
        method: 'POST',
        body: JSON.stringify({ decision: target.decision, note }),
      });
      showToast({
        title: `Leave ${target.decision}`,
        description:
          target.decision === 'APPROVED'
            ? 'Affected shifts marked Needs Replacement & families notified.'
            : 'Partner notified with rejection reason.',
        tone: 'success',
      });
      setTarget(null);
      load();
    } catch (err) {
      showToast({ title: 'Decision failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Leave Management</h1>
        <p className="text-body text-neutral-600">
          Approving leave automatically flags overlapping scheduled shifts as Needs Replacement and notifies families.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : leaves.length === 0 ? (
        <EmptyState title="No leave requests" description="Sanidhyam Companion leave applications appear here." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {leaves.map((l) => (
            <div key={l.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{l.partner.fullName}</span>
                  <StatusBadge status={l.status} />
                  <span className="text-caption font-semibold text-primary-700">{l.leaveType.name}</span>
                </div>
                <p className="text-caption text-neutral-600">
                  {new Date(l.startDate).toLocaleDateString()} to {new Date(l.endDate).toLocaleDateString()} ({l.daysCount} day(s))
                </p>
                <p className="text-body text-neutral-700">{l.reason}</p>
                {l.decisionNote && <p className="text-caption text-neutral-500">Decision Note: {l.decisionNote}</p>}
              </div>

              {l.status === 'PENDING' && (
                <div className="flex gap-2">
                  <Button onClick={() => setTarget({ leave: l, decision: 'APPROVED' })}>Approve</Button>
                  <Button variant="danger" onClick={() => setTarget({ leave: l, decision: 'REJECTED' })}>
                    Reject
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={`${target?.decision === 'APPROVED' ? 'Approve' : 'Reject'} Leave for ${target?.leave.partner.fullName || ''}`}
        description={
          target?.decision === 'APPROVED'
            ? 'Approving deducts balance (if paid) and flags overlapping client shifts for replacement.'
            : 'Provide a clear reason for rejecting this leave request.'
        }
        confirmLabel={target?.decision === 'APPROVED' ? 'Approve Leave' : 'Reject Leave'}
        tone={target?.decision === 'REJECTED' ? 'danger' : 'primary'}
        requireReason={target?.decision === 'REJECTED'}
        showReason={target?.decision === 'APPROVED'}
        onCancel={() => setTarget(null)}
        onConfirm={submitDecision}
      />
    </AdminShell>
  );
}
