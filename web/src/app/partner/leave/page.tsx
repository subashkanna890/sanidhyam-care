'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { EmptyState, ErrorState, PartnerShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface LeavePayload {
  leaveTypes: { id: string; code: string; name: string; isPaid: boolean }[];
  balances: { id: string; allocated: number; used: number; leaveType: { id: string; name: string } }[];
  requests: {
    id: string;
    startDate: string;
    endDate: string;
    daysCount: number;
    reason: string;
    status: string;
    decisionNote?: string | null;
    leaveType: { name: string };
  }[];
}

export default function PartnerLeavePage() {
  const { showToast } = useToast();
  const [data, setData] = useState<LeavePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<LeavePayload>('/partner/leaves');
      setData(res);
      if (res.leaveTypes[0] && !leaveTypeId) setLeaveTypeId(res.leaveTypes[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leave portal.');
    } finally {
      setLoading(false);
    }
  }, [leaveTypeId]);

  useEffect(() => {
    load();
  }, [load]);

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/partner/leaves', {
        method: 'POST',
        body: JSON.stringify({ leaveTypeId, startDate, endDate, reason }),
      });
      setStartDate('');
      setEndDate('');
      setReason('');
      showToast({ title: 'Leave Applied', description: 'Submitted to Admin for approval.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Leave Blocked', description: err instanceof Error ? err.message : 'Check dates/balance', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const cancelLeave = async (id: string) => {
    await apiFetch(`/partner/leaves/${id}/cancel`, { method: 'POST', body: '{}' });
    showToast({ title: 'Leave Cancelled', description: 'Pending request withdrawn.', tone: 'info' });
    load();
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Leave Balance & Requests</h1>
        <p className="text-body text-neutral-600">
          Apply for paid or unpaid leave, check remaining annual quotas, and track approval status.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load leave data.'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {data.balances.map((b) => (
              <div key={b.id} className="border border-neutral-200 bg-white p-4">
                <p className="text-caption text-neutral-500">{b.leaveType.name}</p>
                <p className="font-display text-h4 font-semibold text-primary-700">
                  {b.allocated - b.used} / {b.allocated} days
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={submitLeave} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Apply for Leave</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-body font-medium">
                Leave Type
                <select
                  value={leaveTypeId}
                  onChange={(e) => setLeaveTypeId(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  {data.leaveTypes.map((lt) => (
                    <option key={lt.id} value={lt.id}>
                      {lt.name} ({lt.isPaid ? 'Paid' : 'Unpaid'})
                    </option>
                  ))}
                </select>
              </label>
              <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
              <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
            <Textarea label="Reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
            <Button type="submit" loading={busy}>Submit Leave Request</Button>
          </form>

          {data.requests.length === 0 ? (
            <EmptyState title="No leave requests" description="Your submitted leave history appears here." />
          ) : (
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {data.requests.map((r) => (
                <div key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{r.leaveType.name}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      {new Date(r.startDate).toLocaleDateString()} to {new Date(r.endDate).toLocaleDateString()} ({r.daysCount}d) — {r.reason}
                    </p>
                    {r.decisionNote && <p className="text-caption text-primary-700">Note: {r.decisionNote}</p>}
                  </div>
                  {r.status === 'PENDING' && (
                    <Button size="md" variant="danger" onClick={() => cancelLeave(r.id)}>
                      Cancel Leave
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </PartnerShell>
  );
}
