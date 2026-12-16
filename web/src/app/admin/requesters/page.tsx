'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { AdminShell, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Modal, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface RequesterRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  status: string;
  requesterProfile?: {
    city: string;
    serviceAddress?: string | null;
    elders: { id: string; name: string; age: number; healthSummary: string }[];
  } | null;
  _count: { careRequests: number; complaintsFiled: number; invoicesAsRequester: number };
}

interface RequesterDetail extends RequesterRow {
  careRequests: { id: string; title: string; status: string; assignedPartner?: { fullName: string } | null }[];
  complaintsFiled: { id: string; subject: string; status: string }[];
}

export default function AdminRequestersPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<RequesterRow[]>([]);
  const [detail, setDetail] = useState<RequesterDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setRows(await apiFetch<RequesterRow[]>('/admin/requesters'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load requesters.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: string) => {
    try {
      setDetail(await apiFetch<RequesterDetail>(`/admin/requesters/${id}`));
    } catch (err) {
      showToast({ title: 'Load failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Care Requesters & Families</h1>
        <p className="text-body text-neutral-600">
          View family profiles, registered elder profiles, submitted Care Requests, and complaints.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : rows.length === 0 ? (
        <EmptyState title="No families registered" description="Care Requester accounts will appear here." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {rows.map((r) => (
            <div key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{r.fullName}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-caption text-neutral-600">
                  {r.email} · {r.phone || 'N/A'} · {r.requesterProfile?.city || 'City N/A'}
                </p>
                <p className="text-caption text-neutral-500">
                  Elders: {r.requesterProfile?.elders.map((e) => `${e.name} (${e.age}y)`).join(', ') || 'None'} ·{' '}
                  {r._count.careRequests} request(s)
                </p>
              </div>
              <Button size="md" variant="secondary" leftIcon={<Eye className="h-4 w-4" />} onClick={() => openDetail(r.id)}>
                Inspect Profile
              </Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.fullName || 'Family Profile'}>
        {detail && (
          <div className="space-y-5">
            <div>
              <h3 className="font-semibold mb-2">Elders ({detail.requesterProfile?.elders.length || 0})</h3>
              {detail.requesterProfile?.elders.map((e) => (
                <div key={e.id} className="border border-neutral-200 p-3 mb-2 text-caption">
                  <p className="font-semibold">{e.name} ({e.age} yrs)</p>
                  <p className="text-neutral-600">{e.healthSummary}</p>
                </div>
              ))}
            </div>
            <div>
              <h3 className="font-semibold mb-2">Care Requests ({detail.careRequests.length})</h3>
              {detail.careRequests.map((cr) => (
                <div key={cr.id} className="border-b border-neutral-100 py-2 flex items-center justify-between text-caption">
                  <span>{cr.title}</span>
                  <StatusBadge status={cr.status} />
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
