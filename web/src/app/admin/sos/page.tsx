'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, MapPin } from 'lucide-react';
import { AdminShell, ConfirmDialog, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface SosItem {
  id: string;
  message?: string | null;
  locationText?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status: string;
  resolutionNote?: string | null;
  createdAt: string;
  raisedBy: { fullName: string; phone?: string | null; role: string };
  careRequest?: { title: string; serviceAddress: string } | null;
}

export default function AdminSosPage() {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<SosItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolveTarget, setResolveTarget] = useState<SosItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setAlerts(await apiFetch<SosItem[]>('/admin/sos'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load SOS alerts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleResolve = async (resolutionNote: string) => {
    if (!resolveTarget) return;
    await apiFetch(`/admin/sos/${resolveTarget.id}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ resolutionNote }),
    });
    showToast({ title: 'SOS Resolved', description: 'Marked resolved with audit note.', tone: 'success' });
    setResolveTarget(null);
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light flex items-center gap-2">
          <AlertTriangle className="h-7 w-7 text-danger-main" /> SOS & Emergency Alerts
        </h1>
        <p className="text-body text-neutral-600">
          Active SOS triggers stay highlighted here in realtime until a coordinator verifies safety and enters a resolution note.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : alerts.length === 0 ? (
        <EmptyState title="No SOS alerts" description="Any emergency alert from families or Sanidhyam Companions appears here immediately." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {alerts.map((a) => (
            <div key={a.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{a.raisedBy.fullName}</span>
                  <StatusBadge status={a.status} />
                </div>
                <p className="text-caption text-neutral-600">
                  {a.raisedBy.role} · {a.raisedBy.phone || 'No phone'} · {new Date(a.createdAt).toLocaleString()}
                </p>
                <p className="text-body text-neutral-900">{a.message}</p>
                {a.latitude && a.longitude && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=16/${a.latitude}/${a.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-caption font-semibold text-primary-700 hover:underline"
                  >
                    <MapPin className="h-4 w-4" /> Location ({a.latitude.toFixed(4)}, {a.longitude.toFixed(4)})
                  </a>
                )}
                {a.resolutionNote && <p className="text-caption text-primary-700">Resolved Note: {a.resolutionNote}</p>}
              </div>
              {a.status === 'OPEN' && (
                <Button variant="danger" onClick={() => setResolveTarget(a)}>
                  Resolve SOS
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(resolveTarget)}
        title="Resolve SOS Alert"
        description="Confirm emergency contact or medical follow-up has been completed."
        confirmLabel="Mark Resolved"
        requireReason
        reasonLabel="Resolution Note"
        onCancel={() => setResolveTarget(null)}
        onConfirm={handleResolve}
      />
    </AdminShell>
  );
}
