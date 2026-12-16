'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PartnerShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface IncidentReviewData {
  incidents: { id: string; type: string; severity: string; description: string; status: string; createdAt: string }[];
  reviews: { id: string; rating: number; comment?: string | null; reviewMonth: string; requester: { fullName: string }; careRequest: { title: string } }[];
}

export default function PartnerIncidentsPage() {
  const { showToast } = useToast();
  const [clients, setClients] = useState<{ id: string; title: string }[]>([]);
  const [data, setData] = useState<IncidentReviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const [careRequestId, setCareRequestId] = useState('');
  const [type, setType] = useState('FALL');
  const [severity, setSeverity] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [concernSubject, setConcernSubject] = useState('');
  const [concernDetails, setConcernDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, ir] = await Promise.all([
        apiFetch<{ id: string; title: string }[]>('/partner/clients'),
        apiFetch<IncidentReviewData>('/partner/incidents-reviews'),
      ]);
      setClients(c);
      if (c[0] && !careRequestId) setCareRequestId(c[0].id);
      setData(ir);
    } finally {
      setLoading(false);
    }
  }, [careRequestId]);

  useEffect(() => {
    load();
  }, [load]);

  const submitConcern = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/concerns', {
        method: 'POST',
        body: JSON.stringify({
          careRequestId: careRequestId || undefined,
          category: 'SAFETY',
          subject: concernSubject,
          details: concernDetails,
        }),
      });
      setConcernSubject('');
      setConcernDetails('');
      showToast({
        title: 'Confidential Concern Sent',
        description: 'Only the Operations Manager can read this report.',
        tone: 'success',
      });
    } finally {
      setBusy(false);
    }
  };

  const submitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/partner/incidents', {
        method: 'POST',
        body: JSON.stringify({ careRequestId: careRequestId || undefined, type, severity, description }),
      });
      setDescription('');
      showToast({ title: 'Incident Reported', description: 'Admin and family have been notified.', tone: 'warning' });
      load();
    } catch (err) {
      showToast({ title: 'Report failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Incidents & Family Reviews</h1>
        <p className="text-body text-neutral-600">
          Report clinical or home safety incidents immediately and read verified reviews received from families.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <form onSubmit={submitIncident} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Report an Incident</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-body font-medium">
                Client Request
                <select
                  value={careRequestId}
                  onChange={(e) => setCareRequestId(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="">General</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
                </select>
              </label>
              <Input label="Incident Type" value={type} onChange={(e) => setType(e.target.value)} required />
              <label className="block text-body font-medium">
                Severity
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </label>
            </div>
            <Textarea label="Detailed Description" value={description} onChange={(e) => setDescription(e.target.value)} required />
            <Button type="submit" variant="danger" loading={busy}>Submit Incident Alert</Button>
          </form>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">My Reported Incidents ({data?.incidents.length ?? 0})</h2>
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {data?.incidents.map((inc) => (
                <div key={inc.id} className="p-4 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{inc.type}</span>
                    <Badge tone="warning">{inc.severity}</Badge>
                    <StatusBadge status={inc.status} />
                  </div>
                  <p className="text-body text-neutral-700">{inc.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Reviews Received ({data?.reviews.length ?? 0})</h2>
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {data?.reviews.map((r) => (
                <div key={r.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-secondary-700">{r.rating}/10 — {r.requester.fullName}</span>
                    <span className="text-caption text-neutral-500">{r.reviewMonth}</span>
                  </div>
                  <p className="text-body text-neutral-700">{r.comment || 'Positive rating.'}</p>
                </div>
              ))}
            </div>
          </section>

          <form onSubmit={submitConcern} className="border border-neutral-900 bg-neutral-50 p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Private &amp; Confidential Concern (Operations Manager Only)</h2>
            <p className="text-body-sm text-neutral-600">
              Report boundary violations, pressure to handle medicines or cash, or unsafe conditions directly and confidentially to the Operations Manager.
            </p>
            <Input label="Confidential Subject" value={concernSubject} onChange={(e) => setConcernSubject(e.target.value)} required />
            <Textarea label="Confidential Details" value={concernDetails} onChange={(e) => setConcernDetails(e.target.value)} required />
            <Button type="submit" loading={busy}>Send Confidentially to Manager</Button>
          </form>
        </div>
      )}
    </PartnerShell>
  );
}
