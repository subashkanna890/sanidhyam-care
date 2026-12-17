'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, Clock, MapPin } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { Badge, StatCard } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ShiftAttendanceRow {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  careRequest: { title: string; serviceAddress: string };
  partner?: { fullName: string } | null;
  attendance?: {
    status: string;
    checkInAt?: string | null;
    checkOutAt?: string | null;
    checkInLat?: number | null;
    checkInLng?: number | null;
    checkInDistanceM?: number | null;
    lateMinutes: number;
    workedMinutes: number;
    overtimeMinutes: number;
  } | null;
}

interface AddonVisitRow {
  id: string;
  scheduledAt: string;
  status: string;
  paymentStatus: string;
  totalInr: number;
  addon: { name: string; unitLabel: string };
  provider?: { fullName: string; specialty: string } | null;
}

export default function RequesterAttendancePage() {
  const [shifts, setShifts] = useState<ShiftAttendanceRow[]>([]);
  const [addonVisits, setAddonVisits] = useState<AddonVisitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, ab] = await Promise.all([
        apiFetch<ShiftAttendanceRow[]>('/requester/attendance'),
        apiFetch<AddonVisitRow[]>('/requester/addon-bookings').catch(() => []),
      ]);
      setShifts(s);
      setAddonVisits(ab);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shift attendance.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const completedCount = shifts.filter((s) => s.status === 'COMPLETED').length;
  const activeCount = shifts.filter((s) => s.status === 'IN_PROGRESS').length;
  const lateCount = shifts.filter((s) => (s.attendance?.lateMinutes || 0) > 0).length;
  const filtered = filterStatus === 'ALL' ? shifts : shifts.filter((s) => s.status === filterStatus);

  return (
    <RequesterShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Shift Attendance & Geo-Verification</h1>
          <p className="text-body text-neutral-600">
            Verify live check-in status, arrival timestamps, and GPS distance at the elder&apos;s home.
          </p>
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="h-10 border border-neutral-300 bg-white px-3 text-body-sm"
        >
          <option value="ALL">All Shifts</option>
          <option value="IN_PROGRESS">Currently Active</option>
          <option value="SCHEDULED">Scheduled</option>
          <option value="COMPLETED">Completed</option>
          <option value="MISSED">Missed</option>
        </select>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Currently Active Shifts" value={String(activeCount)} icon={<Clock className="h-5 w-5 text-primary-700" />} />
            <StatCard label="Completed Visits" value={String(completedCount)} icon={<CalendarCheck className="h-5 w-5 text-emerald-700" />} />
            <StatCard label="Late Arrivals" value={String(lateCount)} icon={<MapPin className="h-5 w-5 text-amber-700" />} />
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No shifts recorded"
              description="Scheduled care visits and GPS-verified attendance logs will appear here once a Sanidhyam Companion accepts your request."
            />
          ) : (
            <div className="border border-neutral-200 bg-white overflow-x-auto">
              <table className="w-full text-left text-body-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-caption uppercase text-neutral-500">
                  <tr>
                    <th className="p-3">Date & Window</th>
                    <th className="p-3">Care Request & Home</th>
                    <th className="p-3">Sanidhyam Companion</th>
                    <th className="p-3">Check-In / Out</th>
                    <th className="p-3">Geofence</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {filtered.map((s) => (
                    <tr key={s.id}>
                      <td className="p-3 whitespace-nowrap">
                        <p className="font-semibold text-neutral-900">{new Date(s.date).toLocaleDateString()}</p>
                        <p className="text-caption text-neutral-500">
                          {s.startTime} – {s.endTime}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-neutral-900">{s.careRequest.title}</p>
                        <p className="text-caption text-neutral-500">{s.careRequest.serviceAddress}</p>
                      </td>
                      <td className="p-3">{s.partner?.fullName || 'Unassigned'}</td>
                      <td className="p-3 whitespace-nowrap">
                        {s.attendance?.checkInAt ? (
                          <div>
                            <p>In: {new Date(s.attendance.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                            {s.attendance.checkOutAt && (
                              <p className="text-caption text-neutral-500">
                                Out: {new Date(s.attendance.checkOutAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({s.attendance.workedMinutes}m)
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-caption text-neutral-400">Not checked in</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {s.attendance?.checkInDistanceM != null ? (
                          <div>
                            <span className="text-caption font-semibold text-neutral-800">
                              {Math.round(s.attendance.checkInDistanceM)}m from home
                            </span>
                            {s.attendance.lateMinutes > 0 && (
                              <p className="text-caption text-amber-700">{s.attendance.lateMinutes}m late</p>
                            )}
                          </div>
                        ) : (
                          <span className="text-caption text-neutral-400">--</span>
                        )}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <Badge
                          tone={
                            s.status === 'COMPLETED'
                              ? 'success'
                              : s.status === 'MISSED'
                                ? 'danger'
                                : s.status === 'IN_PROGRESS'
                                  ? 'warning'
                                  : 'neutral'
                          }
                        >
                          {s.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {addonVisits.length > 0 && (
            <div className="border border-neutral-200 bg-white p-5 space-y-3">
              <h2 className="font-display text-h5 font-semibold">Scheduled Clinical Add-Ons & Escort Visits ({addonVisits.length})</h2>
              <div className="divide-y divide-neutral-200">
                {addonVisits.map((v) => (
                  <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <div>
                      <p className="font-semibold text-neutral-950">{v.addon.name}</p>
                      <p className="text-caption text-neutral-600">
                        {new Date(v.scheduledAt).toLocaleString('en-IN')} · {v.provider ? `${v.provider.fullName} (${v.provider.specialty})` : 'Coordinator assigning provider'}
                      </p>
                    </div>
                    <Badge tone={v.status === 'COMPLETED' ? 'success' : 'neutral'}>{v.status} · {v.paymentStatus}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </RequesterShell>
  );
}
