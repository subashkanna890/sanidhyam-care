'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell, ConfirmDialog, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface CareLogItem {
  id: string;
  hydrationMl?: number | null;
  mood?: string | null;
  notes?: string | null;
  submittedAt: string;
  vitals?: { bpSystolic?: number; bpDiastolic?: number; sugarMgDl?: number; spo2Pct?: number } | null;
  careRequest: { title: string; city: string };
  elderProfile?: { name: string } | null;
  partner: { fullName: string };
}

interface IncidentItem {
  id: string;
  type: string;
  severity: string;
  description: string;
  status: string;
  resolutionNote?: string | null;
  createdAt: string;
  reportedBy: { fullName: string; role: string };
  careRequest?: { title: string } | null;
}

export default function AdminReportsPage() {
  const { showToast } = useToast();
  const [careLogs, setCareLogs] = useState<CareLogItem[]>([]);
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolveTarget, setResolveTarget] = useState<IncidentItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ careLogs: CareLogItem[]; incidents: IncidentItem[] }>('/admin/reports/care-logs');
      setCareLogs(res.careLogs);
      setIncidents(res.incidents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load care reports & incidents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resolveIncident = async (note: string) => {
    if (!resolveTarget) return;
    await apiFetch(`/admin/incidents/${resolveTarget.id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ status: 'RESOLVED', resolutionNote: note }),
    });
    showToast({ title: 'Incident Resolved', description: 'Follow-up saved cleanly.', tone: 'success' });
    setResolveTarget(null);
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Care Logs & Incidents</h1>
        <p className="text-body text-neutral-600">
          Review daily Sanidhyam Companion visit logs, elder vitals, and abnormal-vitals / fall incident escalations.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Incidents & Abnormal Vitals Alerts ({incidents.length})</h2>
            {incidents.length === 0 ? (
              <EmptyState title="No incidents reported" description="Abnormal vital alerts and incident reports appear here automatically." />
            ) : (
              <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                {incidents.map((inc) => (
                  <div key={inc.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{inc.type.replace(/_/g, ' ')}</span>
                        <Badge tone={inc.severity === 'CRITICAL' || inc.severity === 'HIGH' ? 'danger' : 'warning'}>
                          {inc.severity}
                        </Badge>
                        <StatusBadge status={inc.status} />
                      </div>
                      <p className="text-body text-neutral-800">{inc.description}</p>
                      <p className="text-caption text-neutral-500">
                        Reported by {inc.reportedBy.fullName} · {new Date(inc.createdAt).toLocaleString()}
                      </p>
                      {inc.resolutionNote && <p className="text-caption text-primary-700">Resolution: {inc.resolutionNote}</p>}
                    </div>
                    {inc.status !== 'RESOLVED' && (
                      <Button onClick={() => setResolveTarget(inc)}>Mark Resolved</Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Submitted Daily Care Logs ({careLogs.length})</h2>
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {careLogs.map((log) => (
                <div key={log.id} className="p-5 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold">
                      {log.elderProfile?.name || 'Elder'} — {log.careRequest.title}
                    </span>
                    <span className="text-caption text-neutral-500">
                      {log.partner.fullName} · {new Date(log.submittedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-caption text-neutral-600">
                    Mood: {log.mood || 'Calm'} · Hydration: {log.hydrationMl || 0} ml · BP:{' '}
                    {log.vitals?.bpSystolic || '--'}/{log.vitals?.bpDiastolic || '--'} · Sugar:{' '}
                    {log.vitals?.sugarMgDl || '--'} mg/dL · SpO2: {log.vitals?.spo2Pct || '--'}%
                  </p>
                  {log.notes && <p className="text-body text-neutral-700">{log.notes}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(resolveTarget)}
        title="Resolve Incident"
        description="Document clinical/coordinator follow-up taken."
        confirmLabel="Resolve"
        requireReason
        reasonLabel="Resolution Note"
        onCancel={() => setResolveTarget(null)}
        onConfirm={resolveIncident}
      />
    </AdminShell>
  );
}
