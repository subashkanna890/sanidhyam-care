'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { CalendarCheck, Clock3, FileText, MapPin, ShieldCheck } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  PartnerShell,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Button, StatCard } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PartnerDashPayload {
  profile?: { city: string; skills: string[]; availabilityStatus: string; ratingAvg: number } | null;
  settings: { geofenceRadiusMeters: number };
  todayShifts: {
    id: string;
    startTime: string;
    endTime: string;
    status: string;
    careRequest: { id: string; title: string; serviceAddress: string };
    attendance?: { checkInAt?: string | null; checkOutAt?: string | null; status: string } | null;
    careLog?: { isDraft: boolean } | null;
    checkInWindow: { allowed: boolean; reason?: string; status: string };
  }[];
  nextShifts: { id: string; date: string; startTime: string; careRequest: { title: string; serviceAddress: string } }[];
  pendingOffers: { id: string; careRequest: { title: string; city: string } }[];
  leaveBalances: { id: string; allocated: number; used: number; leaveType: { name: string } }[];
  monthlySummary: { onTime: number; late: number; absent: number; workedHours: number };
}

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<PartnerDashPayload>('/partner/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Sanidhyam Companion Dashboard</h1>
        <p className="text-body text-neutral-600">
          {data?.profile?.city || 'Thiruvananthapuram'} · Geofence Limit: {data?.settings.geofenceRadiusMeters ?? 100} m · Availability:{' '}
          {data?.profile?.availabilityStatus || 'AVAILABLE'}
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load portal.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Monthly Worked Hours"
              value={`${data.monthlySummary.workedHours}h`}
              delta={`${data.monthlySummary.onTime} on-time · ${data.monthlySummary.late} late`}
              icon={<Clock3 className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Pending Offers"
              value={String(data.pendingOffers.length)}
              delta="Respond within 24 hours"
              icon={<ShieldCheck className="h-5 w-5 text-secondary-600" />}
            />
            <StatCard
              label="Today's Shifts"
              value={String(data.todayShifts.length)}
              delta="GPS check-in active"
              icon={<CalendarCheck className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Care Rating"
              value={`${data.profile?.ratingAvg ?? 0}/10`}
              delta="Verified Sanidhyam Companion"
              icon={<FileText className="h-5 w-5 text-primary-700" />}
            />
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-h4 font-normal">Today&apos;s Scheduled Visits</h2>
            {data.todayShifts.length === 0 ? (
              <EmptyState
                title="No shifts scheduled today"
                description="Check Assignment Offers or your full Shift Schedule for upcoming visits."
                actionLabel="View Shift Schedule"
                actionHref="/partner/schedule"
              />
            ) : (
              <div className="space-y-4">
                {data.todayShifts.map((shift) => {
                  const checkedIn = Boolean(shift.attendance?.checkInAt);
                  const checkedOut = Boolean(shift.attendance?.checkOutAt);
                  const logSubmitted = Boolean(shift.careLog && !shift.careLog.isDraft);
                  return (
                    <div key={shift.id} className="border border-neutral-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-h5 font-semibold">{shift.careRequest.title}</span>
                          <StatusBadge status={shift.status} />
                        </div>
                        <p className="text-caption text-neutral-600 flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-primary-700" />
                          {shift.careRequest.serviceAddress} ·{' '}
                          {new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {new Date(shift.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        {!checkedIn && !shift.checkInWindow.allowed && (
                          <p className="text-caption text-secondary-800">{shift.checkInWindow.reason}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {!checkedIn && (
                          <Link
                            href={`/partner/check-in?shiftId=${shift.id}`}
                            className="inline-flex min-h-[48px] items-center bg-primary-700 px-5 py-2.5 text-body font-medium text-white hover:bg-primary-800"
                          >
                            Go to Check In →
                          </Link>
                        )}
                        {checkedIn && !logSubmitted && (
                          <Link
                            href={`/partner/care-log?shiftId=${shift.id}`}
                            className="inline-flex min-h-[48px] items-center bg-secondary-500 px-5 py-2.5 text-body font-semibold text-neutral-950 hover:bg-secondary-600"
                          >
                            Fill Care Log →
                          </Link>
                        )}
                        {checkedIn && !checkedOut && (
                          <Link
                            href={`/partner/check-in?shiftId=${shift.id}`}
                            className="inline-flex min-h-[48px] items-center border border-neutral-900 px-5 py-2.5 text-body font-medium hover:bg-neutral-100"
                          >
                            Check Out →
                          </Link>
                        )}
                        {checkedOut && <Button disabled variant="secondary">Shift Completed</Button>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="border border-neutral-200 bg-white p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold">Pending Assignment Offers</h2>
                <Link href="/partner/offers" className="text-caption font-semibold text-primary-700 hover:underline">
                  View All →
                </Link>
              </div>
              {data.pendingOffers.length === 0 ? (
                <p className="text-body text-neutral-500">No pending assignment offers.</p>
              ) : (
                data.pendingOffers.map((o) => (
                  <div key={o.id} className="border border-neutral-200 p-4 flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{o.careRequest.title}</p>
                      <p className="text-caption text-neutral-500">{o.careRequest.city}</p>
                    </div>
                    <Link href="/partner/offers" className="text-caption font-semibold text-primary-700 hover:underline">
                      Respond →
                    </Link>
                  </div>
                ))
              )}
            </section>

            <section className="border border-neutral-200 bg-white p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold">Leave Balance</h2>
                <Link href="/partner/leave" className="text-caption font-semibold text-primary-700 hover:underline">
                  Apply Leave →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {data.leaveBalances.map((lb) => (
                  <div key={lb.id} className="border border-neutral-200 p-3">
                    <p className="text-caption text-neutral-500">{lb.leaveType.name}</p>
                    <p className="font-display text-h5 font-semibold">
                      {lb.allocated - lb.used} / {lb.allocated} days
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </PartnerShell>
  );
}
