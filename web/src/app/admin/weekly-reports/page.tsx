'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileCheck2, Mic, Plus, Send, ShieldCheck } from 'lucide-react';
import { AdminShell, EmptyState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface CareRequestOpt {
  id: string;
  title: string;
  elderProfile?: { id: string; name: string } | null;
}

interface WeeklyReportRow {
  id: string;
  weekStart: string;
  weekEnd: string;
  summaryText: string;
  oneThingSheSaid?: string | null;
  vitalsSummary?: string | null;
  photoUrls: string[];
  voiceNoteUrl?: string | null;
  status: string;
  publishedAt?: string | null;
  careRequest: { id: string; title: string };
  authorNurse: { id: string; fullName: string };
  elderProfile: {
    id: string;
    name: string;
    consentRecord?: { allowPhoto: boolean; allowVoiceNote: boolean; allowFamilySharing: boolean } | null;
  };
}

export default function AdminWeeklyReportsPage() {
  const { showToast } = useToast();
  const [reports, setReports] = useState<WeeklyReportRow[]>([]);
  const [requests, setRequests] = useState<CareRequestOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [careRequestId, setCareRequestId] = useState('');
  const [weekStart, setWeekStart] = useState('');
  const [weekEnd, setWeekEnd] = useState('');
  const [summaryText, setSummaryText] = useState('');
  const [oneThingSheSaid, setOneThingSheSaid] = useState('');
  const [vitalsSummary, setVitalsSummary] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [voiceNoteUrl, setVoiceNoteUrl] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [rep, reqs] = await Promise.all([
        apiFetch<WeeklyReportRow[]>('/admin/weekly-reports'),
        apiFetch<{ items: CareRequestOpt[] }>('/admin/care-requests?limit=100').catch(() => ({ items: [] })),
      ]);
      setReports(rep);
      const withElders = (reqs.items || []).filter((r) => Boolean(r.elderProfile?.id));
      setRequests(withElders);
      if (withElders[0] && !careRequestId) setCareRequestId(withElders[0].id);
    } finally {
      setLoading(false);
    }
  }, [careRequestId]);

  useEffect(() => {
    load();
  }, [load]);

  const createDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosen = requests.find((r) => r.id === careRequestId);
    if (!chosen?.elderProfile?.id) {
      showToast({ title: 'Choose a Care Request with a linked Elder Profile', tone: 'danger' });
      return;
    }
    setBusy(true);
    try {
      await apiFetch('/admin/weekly-reports', {
        method: 'POST',
        body: JSON.stringify({
          careRequestId: chosen.id,
          elderProfileId: chosen.elderProfile.id,
          weekStart: new Date(weekStart).toISOString(),
          weekEnd: new Date(weekEnd).toISOString(),
          summaryText,
          oneThingSheSaid: oneThingSheSaid || undefined,
          vitalsSummary: vitalsSummary || undefined,
          photoUrls: photoUrl.trim() ? [photoUrl.trim()] : [],
          voiceNoteUrl: voiceNoteUrl.trim() || undefined,
        }),
      });
      setSummaryText('');
      setOneThingSheSaid('');
      setVitalsSummary('');
      setPhotoUrl('');
      setVoiceNoteUrl('');
      showToast({ title: 'Weekly Report Draft Saved', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Restricted to Supervising Nurse / Super Admin', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const publish = async (id: string) => {
    setBusy(true);
    try {
      await apiFetch(`/admin/weekly-reports/${id}/publish`, { method: 'POST', body: '{}' });
      showToast({
        title: 'Weekly Report Published',
        description: 'DPDP photo/voice consent filters were enforced and family notifications dispatched.',
        tone: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Publish failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Nurse-Written Weekly Family Reports</h1>
        <p className="text-body text-neutral-600">
          Supervising Nurse drafts weekly wellness updates with vitals summary, &ldquo;One thing she said&rdquo;, and consent-gated photos or voice notes.
        </p>
      </div>

      <form onSubmit={createDraft} className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
          <Plus className="h-5 w-5 text-primary-700" /> Compose Weekly Report (Supervising Nurse)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block text-body font-medium">
            Family Care Request
            <select value={careRequestId} onChange={(e) => setCareRequestId(e.target.value)} className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body">
              {requests.map((r) => (
                <option key={r.id} value={r.id}>{r.title} ({r.elderProfile?.name})</option>
              ))}
            </select>
          </label>
          <Input label="Week Start" type="date" value={weekStart} onChange={(e) => setWeekStart(e.target.value)} required />
          <Input label="Week End" type="date" value={weekEnd} onChange={(e) => setWeekEnd(e.target.value)} required />
        </div>
        <Textarea label="Weekly Clinical & Companionship Summary" value={summaryText} onChange={(e) => setSummaryText(e.target.value)} required />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="One Thing Elder Said This Week" value={oneThingSheSaid} onChange={(e) => setOneThingSheSaid(e.target.value)} placeholder="e.g. Enjoyed listening to evening rain with music" />
          <Input label="Vitals Trend Summary" value={vitalsSummary} onChange={(e) => setVitalsSummary(e.target.value)} placeholder="e.g. Avg BP 128/80, FBS 114 mg/dL, good appetite" />
          <Input label="Optional Photo URL (stripped automatically if elder has no DPDP consent)" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} />
          <Input label="Optional Nurse Voice Summary URL (stripped if no voice consent)" value={voiceNoteUrl} onChange={(e) => setVoiceNoteUrl(e.target.value)} />
        </div>
        <Button type="submit" loading={busy} leftIcon={<FileCheck2 className="h-4 w-4" />}>Save Weekly Report Draft</Button>
      </form>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : reports.length === 0 ? (
        <EmptyState title="No weekly reports yet" description="Supervising Nurse weekly reports appear here." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {reports.map((rep) => {
            const c = rep.elderProfile.consentRecord;
            return (
              <div key={rep.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-950">{rep.elderProfile.name} — {rep.careRequest.title}</span>
                      <StatusBadge status={rep.status} />
                    </div>
                    <p className="text-caption text-neutral-500">
                      {new Date(rep.weekStart).toLocaleDateString('en-IN')} – {new Date(rep.weekEnd).toLocaleDateString('en-IN')} · By {rep.authorNurse.fullName}
                    </p>
                  </div>
                  {rep.status === 'DRAFT' && (
                    <Button size="md" loading={busy} leftIcon={<Send className="h-4 w-4" />} onClick={() => publish(rep.id)}>
                      Publish with DPDP Check
                    </Button>
                  )}
                </div>
                <p className="text-body text-neutral-800">{rep.summaryText}</p>
                {rep.oneThingSheSaid && (
                  <p className="text-body-sm italic text-primary-800">&ldquo;{rep.oneThingSheSaid}&rdquo;</p>
                )}
                <div className="flex flex-wrap gap-3 text-caption">
                  <span className="inline-flex items-center gap-1 text-neutral-600">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary-700" />
                    DPDP Photo Consent: <strong>{c?.allowPhoto ? 'Allowed' : 'Denied (photos stripped)'}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-neutral-600">
                    <Mic className="h-3.5 w-3.5 text-primary-700" />
                    DPDP Voice Summary: <strong>{c?.allowVoiceNote ? 'Allowed' : 'Denied (stripped)'}</strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
