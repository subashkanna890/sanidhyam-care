'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, HeartPulse, Pill } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { StatCard } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface ReportsPayload {
  adherencePct: number;
  totalMedicineLogs: number;
  logs: {
    id: string;
    hydrationMl?: number | null;
    mood?: string | null;
    notes?: string | null;
    submittedAt: string;
    vitals?: { bpSystolic?: number; bpDiastolic?: number; sugarMgDl?: number; spo2Pct?: number } | null;
    partner: { fullName: string };
    elderProfile?: { name: string } | null;
  }[];
  vitals: {
    id: string;
    bpSystolic?: number | null;
    bpDiastolic?: number | null;
    sugarMgDl?: number | null;
    spo2Pct?: number | null;
    isAbnormal: boolean;
    abnormalFlags: string[];
    recordedAt: string;
    elderProfile: { name: string };
  }[];
}

export default function RequesterReportsPage() {
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<ReportsPayload>('/requester/reports'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <RequesterShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Daily Care Reports & Vitals</h1>
          <p className="text-body text-neutral-600">
            Track daily elder vitals trends, medicine adherence, meals, mood, and download PDF reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['daily', 'weekly', 'monthly'] as const).map((period) => (
            <a
              key={period}
              href={`${API_BASE_URL}/requester/reports/export.pdf?period=${period}`}
              className="inline-flex min-h-[42px] items-center gap-1.5 border border-neutral-900 bg-white px-3.5 text-caption font-semibold hover:bg-neutral-100"
            >
              <Download className="h-3.5 w-3.5" /> {period.toUpperCase()} PDF
            </a>
          ))}
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load reports.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard
              label="Medicine Adherence"
              value={`${data.adherencePct}%`}
              delta={`${data.totalMedicineLogs} medicine checklist entries`}
              icon={<Pill className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Vitals Readings Recorded"
              value={String(data.vitals.length)}
              delta={`${data.vitals.filter((v) => v.isAbnormal).length} flagged outside normal range`}
              icon={<HeartPulse className="h-5 w-5 text-danger-main" />}
            />
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Vitals Trend History</h2>
            {data.vitals.length === 0 ? (
              <EmptyState title="No vitals recorded yet" description="BP, blood sugar, pulse, and SpO2 readings appear after Care Partner logs." />
            ) : (
              <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                {data.vitals.map((v) => (
                  <div key={v.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-caption">
                    <div>
                      <strong>{v.elderProfile.name}</strong> · BP {v.bpSystolic || '--'}/{v.bpDiastolic || '--'} mmHg · Sugar{' '}
                      {v.sugarMgDl || '--'} mg/dL · SpO2 {v.spo2Pct || '--'}%
                      {v.isAbnormal && (
                        <p className="text-danger-main font-semibold mt-1">Alert: {v.abnormalFlags.join(', ')}</p>
                      )}
                    </div>
                    <span className="text-neutral-500">{new Date(v.recordedAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Daily Care Log Feed ({data.logs.length})</h2>
            {data.logs.map((l) => (
              <div key={l.id} className="border border-neutral-200 bg-white p-5 space-y-1">
                <div className="flex justify-between text-caption font-semibold">
                  <span>{l.elderProfile?.name || 'Elder'} — Logged by {l.partner.fullName}</span>
                  <span className="text-neutral-500">{new Date(l.submittedAt).toLocaleString()}</span>
                </div>
                <p className="text-caption text-neutral-600">
                  Mood: {l.mood || 'Calm'} · Hydration: {l.hydrationMl || 0} ml
                </p>
                {l.notes && <p className="text-body text-neutral-800">{l.notes}</p>}
              </div>
            ))}
          </section>
        </div>
      )}
    </RequesterShell>
  );
}
