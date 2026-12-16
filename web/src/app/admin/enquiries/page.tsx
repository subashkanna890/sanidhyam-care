'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Phone, Search } from 'lucide-react';
import { AdminShell, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface EnquiryRow {
  id: string;
  type: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  serviceInterest?: string | null;
  message: string;
  status: string;
  notes?: { text: string; at: string }[] | null;
  convertedRequest?: { id: string; title: string; status: string } | null;
  createdAt: string;
}

export default function AdminEnquiriesPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [list, setList] = useState<EnquiryRow[]>([]);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams();
      if (status) p.set('status', status);
      if (search.trim()) p.set('search', search.trim());
      const rows = await apiFetch<EnquiryRow[]>(`/admin/enquiries?${p.toString()}`);
      setList(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, nextStatus?: string, note?: string) => {
    try {
      await apiFetch(`/admin/enquiries/${id}/update`, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus, note }),
      });
      setNoteDrafts((prev) => ({ ...prev, [id]: '' }));
      showToast({ title: 'Enquiry Updated', description: 'Saved cleanly.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Update failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  const convertToRequest = async (id: string) => {
    try {
      const res = await apiFetch<{ careRequest: { id: string; title: string } }>(`/admin/enquiries/${id}/convert`, {
        method: 'POST',
        body: '{}',
      });
      showToast({
        title: 'Converted to Care Request',
        description: `Created draft: ${res.careRequest.title}`,
        tone: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Conversion failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Enquiries & Callback Queue</h1>
        <p className="text-body text-neutral-600">
          Track contact form & phone callback enquiries, log coordinator notes, and convert leads into Care Requests.
        </p>
      </div>

      <div className="border border-neutral-200 bg-white p-4 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {['', 'NEW', 'CONTACTED', 'CONVERTED', 'CLOSED'].map((st) => (
            <button
              key={st || 'ALL'}
              type="button"
              onClick={() => setStatus(st)}
              className={`min-h-[40px] px-3.5 text-caption font-medium ${
                status === st ? 'bg-primary-700 text-white' : 'border border-neutral-300 bg-white'
              }`}
            >
              {st || 'All'}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search enquiries..."
            className="min-h-[40px] border border-neutral-300 pl-9 pr-3 text-body"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : list.length === 0 ? (
        <EmptyState title="No enquiries match filters" description="New enquiries and callback requests appear here automatically." />
      ) : (
        <div className="space-y-4">
          {list.map((enq) => (
            <div key={enq.id} className="border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-h5 font-semibold">{enq.fullName} ({enq.city})</h2>
                    <StatusBadge status={enq.status} />
                    {enq.type === 'CALLBACK' && <Badge tone="warning">CALLBACK</Badge>}
                  </div>
                  <p className="text-caption text-neutral-600 flex flex-wrap items-center gap-3">
                    <a href={`tel:${enq.phone}`} className="inline-flex items-center gap-1 text-primary-700 font-semibold hover:underline">
                      <Phone className="h-3.5 w-3.5" /> {enq.phone}
                    </a>
                    {enq.email && <span>{enq.email}</span>}
                    {enq.serviceInterest && <span>· {enq.serviceInterest}</span>}
                  </p>
                  {enq.message && <p className="text-body text-neutral-800 pt-1">{enq.message}</p>}
                </div>

                <div className="flex flex-wrap gap-2">
                  {enq.status === 'NEW' && (
                    <Button size="md" variant="secondary" onClick={() => updateStatus(enq.id, 'CONTACTED')}>
                      Mark Contacted
                    </Button>
                  )}
                  {enq.status !== 'CONVERTED' && enq.status !== 'CLOSED' && (
                    <Button size="md" onClick={() => convertToRequest(enq.id)}>
                      Convert to Request
                    </Button>
                  )}
                  {enq.status !== 'CLOSED' && enq.status !== 'CONVERTED' && (
                    <Button size="md" variant="secondary" onClick={() => updateStatus(enq.id, 'CLOSED')}>
                      Close
                    </Button>
                  )}
                </div>
              </div>

              {Array.isArray(enq.notes) && enq.notes.length > 0 && (
                <div className="border-t border-neutral-100 pt-3 space-y-1">
                  {enq.notes.map((n, idx) => (
                    <p key={idx} className="text-caption text-neutral-600">
                      • {n.text} <span className="text-neutral-400">({new Date(n.at).toLocaleString()})</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="flex gap-2">
                <Input
                  placeholder="Add coordinator note..."
                  value={noteDrafts[enq.id] || ''}
                  onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [enq.id]: e.target.value }))}
                />
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => updateStatus(enq.id, undefined, noteDrafts[enq.id])}
                  disabled={!noteDrafts[enq.id]?.trim()}
                >
                  Save Note
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
