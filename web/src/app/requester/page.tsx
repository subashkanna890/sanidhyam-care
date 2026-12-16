'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CalendarCheck, FileText, MapPin, ShieldCheck, Users } from 'lucide-react';
import {
  EmptyState,
  ErrorState,
  RequesterShell,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { StatCard } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface RequesterDashPayload {
  profile: {
    city: string;
    elders: { id: string; name: string; age: number; mobilityLevel: string }[];
  };
  requests: {
    id: string;
    title: string;
    status: string;
    scheduleType: string;
    city: string;
    assignedPartner?: {
      id: string;
      fullName: string;
      phone?: string | null;
      partnerProfile?: { ratingAvg: number; skills: string[] } | null;
    } | null;
  }[];
  todayShifts: {
    id: string;
    startTime: string;
    status: string;
    careRequest: { title: string };
    partner?: { fullName: string } | null;
    attendance?: { checkInAt?: string | null; checkOutAt?: string | null; status: string; checkInLat?: number | null; checkInLng?: number | null } | null;
  }[];
  latestLogs: {
    id: string;
    mood?: string | null;
    hydrationMl?: number | null;
    notes?: string | null;
    submittedAt?: string | null;
    partner: { fullName: string };
    elderProfile?: { name: string } | null;
  }[];
  openIncidents: { id: string; type: string; severity: string; description: string }[];
}

export default function RequesterDashboardPage() {
  const [data, setData] = useState<RequesterDashPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<RequesterDashPayload>('/requester/dashboard'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const activeReq = data?.requests.find((r) => r.status === 'ACTIVE' || r.status === 'ACCEPTED');

  return (
    <RequesterShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Family Care Overview</h1>
          <p className="text-body text-neutral-600">
            Track daily elder visits, Sanidhyam Companion attendance, vitals reports, and open support requests.
          </p>
        </div>
        <Link
          href="/requester/requests"
          className="inline-flex min-h-[44px] items-center bg-primary-700 px-5 text-body font-medium text-white hover:bg-primary-800"
        >
          + New Care Request
        </Link>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load family portal.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Registered Elders"
              value={String(data.profile.elders.length)}
              delta={data.profile.city}
              icon={<Users className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Active Care Plans"
              value={String(data.requests.filter((r) => r.status === 'ACTIVE').length)}
              delta={`${data.requests.length} total request(s)`}
              icon={<ShieldCheck className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Today's Shifts"
              value={String(data.todayShifts.length)}
              delta="Live attendance tracking"
              icon={<CalendarCheck className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Open Safety Alerts"
              value={String(data.openIncidents.length)}
              delta="Incidents & vitals alerts"
              icon={<AlertTriangle className="h-5 w-5 text-danger-main" />}
            />
          </div>

          {activeReq?.assignedPartner && (
            <section className="border border-neutral-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-caption uppercase tracking-wider text-primary-700 font-semibold">
                  Assigned Verified Sanidhyam Companion
                </p>
                <h2 className="font-display text-h4 font-normal">{activeReq.assignedPartner.fullName}</h2>
                <p className="text-body text-neutral-600">
                  {activeReq.title} · {activeReq.assignedPartner.partnerProfile?.ratingAvg || 0}/10 score
                  {activeReq.assignedPartner.phone ? ` · ${activeReq.assignedPartner.phone}` : ''}
                </p>
              </div>
              <Link
                href={`/requester/requests/${activeReq.id}`}
                className="inline-flex min-h-[44px] items-center border border-primary-700 px-4 text-body font-medium text-primary-700 hover:bg-primary-50"
              >
                View Care Plan & Docs →
              </Link>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="border border-neutral-200 bg-white p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold">Today&apos;s Shift Status</h2>
                <Link href="/requester/attendance" className="text-caption font-semibold text-primary-700 hover:underline">
                  Full Calendar →
                </Link>
              </div>
              {data.todayShifts.length === 0 ? (
                <EmptyState title="No shift scheduled today" description="Upcoming shifts appear automatically once scheduled." />
              ) : (
                data.todayShifts.map((s) => (
                  <div key={s.id} className="border border-neutral-200 p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{s.careRequest.title}</span>
                      <StatusBadge status={s.attendance?.status || s.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      Partner: {s.partner?.fullName || 'Assigning'} · Check-in:{' '}
                      {s.attendance?.checkInAt ? new Date(s.attendance.checkInAt).toLocaleTimeString() : 'Not yet'}
                    </p>
                    {s.attendance?.checkInLat && s.attendance?.checkInLng && (
                      <a
                        href={`https://www.openstreetmap.org/?mlat=${s.attendance.checkInLat}&mlon=${s.attendance.checkInLng}#map=17/${s.attendance.checkInLat}/${s.attendance.checkInLng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-caption font-semibold text-primary-700 hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" /> View Check-in Pin
                      </a>
                    )}
                  </div>
                ))
              )}
            </section>

            <section className="border border-neutral-200 bg-white p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary-700" /> Latest Care Reports
                </h2>
                <Link href="/requester/reports" className="text-caption font-semibold text-primary-700 hover:underline">
                  Reports & PDF →
                </Link>
              </div>
              {data.latestLogs.length === 0 ? (
                <p className="text-body text-neutral-500">Submitted shift logs appear here daily.</p>
              ) : (
                data.latestLogs.map((l) => (
                  <div key={l.id} className="border border-neutral-200 p-4 space-y-1">
                    <div className="flex justify-between text-caption font-semibold">
                      <span>{l.elderProfile?.name || 'Elder'} · By {l.partner.fullName}</span>
                      <span className="text-neutral-500">
                        {l.submittedAt ? new Date(l.submittedAt).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="text-caption text-neutral-600">
                      Mood: {l.mood || 'Calm'} · Hydration: {l.hydrationMl || 0} ml
                    </p>
                    {l.notes && <p className="text-body text-neutral-800">{l.notes}</p>}
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      )}
    </RequesterShell>
  );
}
