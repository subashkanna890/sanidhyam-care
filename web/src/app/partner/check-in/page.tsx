'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { MapPin, Navigation } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PartnerShell,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ShiftItem {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  careRequest: {
    id: string;
    title: string;
    serviceAddress: string;
    latitude?: number | null;
    longitude?: number | null;
  };
  attendance?: {
    checkInAt?: string | null;
    checkOutAt?: string | null;
    checkInDistanceM?: number | null;
    status: string;
  } | null;
  careLog?: { isDraft: boolean } | null;
}

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function PartnerCheckInContent() {
  const searchParams = useSearchParams();
  const preferredShiftId = searchParams.get('shiftId');
  const { showToast } = useToast();

  const [shifts, setShifts] = useState<ShiftItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number; accuracyM: number } | null>(null);
  const [locError, setLocError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<ShiftItem[]>('/partner/schedule');
      const active = list.filter((s) => s.status === 'SCHEDULED' || s.status === 'IN_PROGRESS');
      setShifts(active);
      if (preferredShiftId && active.some((s) => s.id === preferredShiftId)) {
        setSelectedId(preferredShiftId);
      } else if (active[0]) {
        setSelectedId(active[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shifts.');
    } finally {
      setLoading(false);
    }
  }, [preferredShiftId]);

  const detectGps = useCallback(() => {
    setLocError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError('Browser GPS geolocation is unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyM: pos.coords.accuracy,
        });
      },
      (err) => {
        setLocError(`Location denied or unavailable (${err.message}).`);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    );
  }, []);

  useEffect(() => {
    load();
    detectGps();
  }, [detectGps, load]);

  const selected = shifts.find((s) => s.id === selectedId) || null;
  const liveDistanceM =
    selected?.careRequest.latitude != null && selected.careRequest.longitude != null && coords
      ? haversineMeters(coords.latitude, coords.longitude, selected.careRequest.latitude, selected.careRequest.longitude)
      : null;

  const handleCheckIn = async () => {
    if (!selected || !coords) {
      setLocError('Acquire GPS coordinates first before checking in.');
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/partner/shifts/${selected.id}/check-in`, {
        method: 'POST',
        body: JSON.stringify(coords),
      });
      showToast({ title: 'Checked In', description: 'Attendance recorded cleanly.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Check-In Blocked', description: err instanceof Error ? err.message : 'Failed', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const handleCheckOut = async () => {
    if (!selected || !coords) {
      setLocError('Acquire GPS coordinates first before checking out.');
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/partner/shifts/${selected.id}/check-out`, {
        method: 'POST',
        body: JSON.stringify(coords),
      });
      showToast({ title: 'Checked Out', description: 'Shift completed and hours logged.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Check-Out Blocked', description: err instanceof Error ? err.message : 'Failed', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const handleSafetyLeave = async (reason: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/partner/shifts/${selected.id}/leave-visit-safety`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      showToast({
        title: 'Safety Exit Logged (Zero Penalty)',
        description: 'Operations Manager has been alerted immediately. Your standing is unaffected.',
        tone: 'warning',
      });
      setSafetyOpen(false);
      load();
    } finally {
      setBusy(false);
    }
  };

  const handleManualRequest = async (reason: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/partner/shifts/${selected.id}/manual-check-in`, {
        method: 'POST',
        body: JSON.stringify({ reason, ...(coords || {}) }),
      });
      showToast({ title: 'Manual Request Sent', description: 'Admin coordinator will review your check-in request.', tone: 'info' });
      setManualOpen(false);
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Geofenced Check-In & Check-Out</h1>
        <p className="text-body text-neutral-600">
          Must be within 100 m of the pinned elder home with GPS accuracy ≤ 100 m. Care log submission is required before check-out.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : shifts.length === 0 ? (
        <EmptyState title="No active or upcoming shifts" description="Check Shift Schedule when your next visit begins." />
      ) : (
        <div className="space-y-6">
          <div className="border border-neutral-200 bg-white p-6 space-y-4">
            <label className="block text-body font-medium">
              Select Shift
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
              >
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {new Date(s.date).toLocaleDateString()} — {s.careRequest.title} ({s.status})
                  </option>
                ))}
              </select>
            </label>

            {selected && (
              <div className="border border-neutral-200 bg-neutral-50 p-4 space-y-2 text-caption">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-neutral-950">{selected.careRequest.serviceAddress}</span>
                  <StatusBadge status={selected.status} />
                </div>
                {coords ? (
                  <p className="text-primary-700 font-medium">
                    Live GPS: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)} (Accuracy: {Math.round(coords.accuracyM)} m)
                    {liveDistanceM !== null && ` · Distance to Home: ${liveDistanceM} m`}
                  </p>
                ) : (
                  <p className="text-secondary-800">{locError || 'Waiting for GPS fix...'}</p>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" leftIcon={<Navigation className="h-4 w-4" />} onClick={detectGps}>
                Refresh GPS
              </Button>
              {selected && !selected.attendance?.checkInAt && (
                <>
                  <Button leftIcon={<MapPin className="h-4 w-4" />} onClick={handleCheckIn} loading={busy}>
                    Check In Now
                  </Button>
                  <Button variant="secondary" onClick={() => setManualOpen(true)} disabled={busy}>
                    Request Manual Check-In
                  </Button>
                </>
              )}
              {selected?.attendance?.checkInAt && !selected.attendance?.checkOutAt && (
                <>
                  {(!selected.careLog || selected.careLog.isDraft) && (
                    <Link
                      href={`/partner/care-log?shiftId=${selected.id}`}
                      className="inline-flex min-h-[48px] items-center bg-secondary-500 px-5 text-body font-semibold text-neutral-950"
                    >
                      Complete Care Log First →
                    </Link>
                  )}
                  <Button onClick={handleCheckOut} loading={busy}>
                    Check Out
                  </Button>
                </>
              )}
              {selected && (
                <Button variant="danger" onClick={() => setSafetyOpen(true)} disabled={busy}>
                  Leave This Visit (Safety Exit)
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={manualOpen}
        title="Request Manual Check-In"
        description="If GPS is inaccurate indoors or you are just outside the geofence, submit your reason for admin review."
        confirmLabel="Submit Manual Request"
        requireReason
        loading={busy}
        onCancel={() => setManualOpen(false)}
        onConfirm={handleManualRequest}
      />

      <ConfirmDialog
        open={safetyOpen}
        title="Leave This Visit Safely (Zero Penalty)"
        description="If you feel unsafe or uncomfortable during a home visit, leave immediately. Operations Manager will be notified and this will never affect your standing."
        confirmLabel="Confirm Safe Exit"
        tone="danger"
        requireReason
        loading={busy}
        onCancel={() => setSafetyOpen(false)}
        onConfirm={handleSafetyLeave}
      />
    </PartnerShell>
  );
}

export default function PartnerCheckInPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={3} />}>
      <PartnerCheckInContent />
    </Suspense>
  );
}
