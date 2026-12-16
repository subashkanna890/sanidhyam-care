'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  ConfirmDialog,
  ErrorState,
  RequesterShell,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Button, Input, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface RequesterReqDetail {
  id: string;
  title: string;
  status: string;
  city: string;
  scheduleType: string;
  serviceAddress: string;
  serviceTypes: string[];
  endDate?: string | null;
  assignedPartner?: {
    id: string;
    fullName: string;
    phone?: string | null;
    partnerProfile?: { ratingAvg: number; skills: string[] } | null;
  } | null;
  partnerDocs: { id: string; title: string; type: string; signedUrl: string }[];
  shifts: { id: string; date: string; status: string; attendance?: { status: string; checkInAt?: string | null } | null }[];
}

export default function RequesterRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { showToast } = useToast();

  const [req, setReq] = useState<RequesterReqDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [extendDate, setExtendDate] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const d = await apiFetch<RequesterReqDetail>(`/requester/requests/${id}`);
      setReq(d);
      setEditTitle(d.title);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load request.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async (action: 'CANCEL' | 'PAUSE' | 'RESUME' | 'EXTEND', reason?: string) => {
    if (!id) return;
    setBusy(true);
    try {
      await apiFetch(`/requester/requests/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action, reason, extensionEndDate: extendDate || undefined }),
      });
      showToast({ title: 'Request Updated', description: `${action} applied cleanly.`, tone: 'success' });
      setCancelOpen(false);
      load();
    } catch (err) {
      showToast({ title: 'Action Not Allowed', description: err instanceof Error ? err.message : 'Blocked', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      await apiFetch(`/requester/requests/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title: editTitle }),
      });
      showToast({ title: 'Saved', description: 'Title updated.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Edit Blocked', description: err instanceof Error ? err.message : 'Blocked', tone: 'danger' });
    }
  };

  return (
    <RequesterShell>
      <Link href="/requester/requests" className="inline-flex items-center gap-2 text-caption font-semibold text-primary-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Care Requests
      </Link>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !req ? (
        <ErrorState message={error || 'Request not found.'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="border border-neutral-200 bg-white p-6 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-h3 font-light">{req.title}</h1>
                <StatusBadge status={req.status} />
              </div>
              <p className="text-caption text-neutral-600">
                {req.serviceAddress} · {req.scheduleType}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {req.status === 'ACTIVE' && (
                <Button variant="secondary" onClick={() => runAction('PAUSE')} disabled={busy}>
                  Pause Care
                </Button>
              )}
              {req.status === 'PAUSED' && (
                <Button onClick={() => runAction('RESUME')} disabled={busy}>
                  Resume Care
                </Button>
              )}
              {!['COMPLETED', 'CANCELLED', 'REJECTED'].includes(req.status) && (
                <Button variant="danger" onClick={() => setCancelOpen(true)} disabled={busy}>
                  Cancel Request
                </Button>
              )}
            </div>
          </div>

          {(req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW') && (
            <form onSubmit={saveEdit} className="border border-neutral-200 bg-white p-6 flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[240px]">
                <Input label="Edit Request Title (Allowed before assignment)" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
              </div>
              <Button type="submit">Save Edit</Button>
            </form>
          )}

          {req.status === 'ACTIVE' && (
            <div className="border border-neutral-200 bg-white p-6 flex flex-wrap items-end gap-3">
              <Input label="Extend End Date (Available within 7 days of end)" type="date" value={extendDate} onChange={(e) => setExtendDate(e.target.value)} />
              <Button onClick={() => runAction('EXTEND')} disabled={!extendDate || busy}>
                Request Extension
              </Button>
            </div>
          )}

          {req.assignedPartner && (
            <div className="border border-neutral-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-h5 font-semibold">Assigned Care Partner</h2>
              <p className="text-body">
                <strong>{req.assignedPartner.fullName}</strong> · Rating {req.assignedPartner.partnerProfile?.ratingAvg || 0} ★
                {req.assignedPartner.phone ? ` · Phone: ${req.assignedPartner.phone}` : ' (Phone reveals after partner accepts)'}
              </p>
              {req.partnerDocs.length > 0 && (
                <div className="pt-2 flex flex-wrap gap-3">
                  {req.partnerDocs.map((d) => (
                    <a
                      key={d.id}
                      href={d.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-caption font-semibold text-primary-700 hover:underline border border-primary-700 px-3 py-1.5"
                    >
                      {d.title} ({d.type})
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}

          <section className="border border-neutral-200 bg-white p-6 space-y-3">
            <h2 className="font-display text-h5 font-semibold">Scheduled Shifts ({req.shifts.length})</h2>
            <div className="divide-y divide-neutral-200">
              {req.shifts.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-caption">
                  <span>{new Date(s.date).toLocaleDateString()}</span>
                  <StatusBadge status={s.attendance?.status || s.status} />
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Care Request"
        description="Please state why you are cancelling this request."
        confirmLabel="Confirm Cancellation"
        tone="danger"
        requireReason
        loading={busy}
        onCancel={() => setCancelOpen(false)}
        onConfirm={(reason) => runAction('CANCEL', reason)}
      />
    </RequesterShell>
  );
}
