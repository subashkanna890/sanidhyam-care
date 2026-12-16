'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Clock3,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminShell,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Button, StatCard, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface OverviewPayload {
  kpis: {
    pendingVerifications: number;
    verifiedPartners: number;
    verifiedRequesters: number;
    openRequests: number;
    totalRequests: number;
    newEnquiries: number;
    totalEnquiries: number;
  };
  extraKpis: {
    partnersOnDutyToday: number;
    shiftsMissedToday: number;
    activeAssignments: number;
    openComplaints: number;
    openSosAlerts: number;
    attendanceRatePct: number;
    averageRating: number;
    totalReviews: number;
  };
  charts: {
    requestsPerWeek: { week: string; count: number }[];
    attendanceBreakdown: { onTime: number; late: number; absent: number };
  };
  needsAttention: {
    unassignedOldRequests: { id: string; title: string; city: string; createdAt: string }[];
    expiringOffers: { id: string; careRequest: { id: string; title: string }; partner: { fullName: string } }[];
    replacementShifts: { id: string; date: string; careRequest: { id: string; title: string }; partner?: { fullName: string } | null }[];
    expiringDocs: { id: string; title: string; expiresAt: string; ownerUser: { id: string; fullName: string } }[];
  };
  pendingAccounts: {
    id: string;
    fullName: string;
    email: string;
    role: string;
    createdAt: string;
  }[];
  recentActivity: {
    id: string;
    action: string;
    targetType: string;
    createdAt: string;
    actorUser?: { fullName: string } | null;
  }[];
}

function AdminOverviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Support legacy ?tab= links cleanly so existing bookmarks/tests keep working
  const tab = searchParams.get('tab');
  useEffect(() => {
    if (tab === 'verifications') router.replace('/admin/verifications');
    else if (tab === 'enquiries') router.replace('/admin/enquiries');
    else if (tab === 'requests') router.replace('/admin/care-requests');
    else if (tab === 'settings') router.replace('/admin/settings');
  }, [router, tab]);

  const loadOverview = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch<OverviewPayload>('/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const quickVerify = async (id: string, name: string) => {
    try {
      await apiFetch(`/admin/verifications/${id}/verify`, { method: 'POST', body: '{}' });
      showToast({ title: 'Verified', description: `${name} can now access their portal.`, tone: 'success' });
      loadOverview();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Operations Overview</h1>
          <p className="text-body text-neutral-600">
            Live verification queues, assignments, shift attendance, and safety alerts across Sanidhyam.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/care-requests" className="inline-flex min-h-[44px] items-center gap-2 bg-primary-700 px-4 py-2 text-body font-medium text-white hover:bg-primary-800">
            Manage Care Requests <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load dashboard.'} onRetry={loadOverview} />
      ) : (
        <div className="space-y-8">
          {/* 8 Live KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Pending Verifications"
              value={String(data.kpis.pendingVerifications)}
              delta={`${data.kpis.verifiedPartners} partners · ${data.kpis.verifiedRequesters} families verified`}
              icon={<Clock3 className="h-5 w-5 text-secondary-600" />}
            />
            <StatCard
              label="New Care Requests"
              value={String(data.kpis.openRequests)}
              delta={`${data.kpis.totalRequests} total requests`}
              icon={<ClipboardList className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Active Assignments"
              value={String(data.extraKpis.activeAssignments)}
              delta={`${data.extraKpis.partnersOnDutyToday} partner(s) on duty today`}
              icon={<ShieldCheck className="h-5 w-5 text-primary-700" />}
            />
            <StatCard
              label="Open SOS / Complaints"
              value={`${data.extraKpis.openSosAlerts} / ${data.extraKpis.openComplaints}`}
              delta={`${data.extraKpis.shiftsMissedToday} missed shift(s) today · ${data.kpis.newEnquiries} new enquiries`}
              icon={<AlertTriangle className="h-5 w-5 text-danger-main" />}
            />
          </div>

          {/* Analytics Bars */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 border border-neutral-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-h5 font-semibold">Care Requests Per Week</h2>
              <div className="grid grid-cols-6 gap-3 items-end h-40 pt-4">
                {data.charts.requestsPerWeek.map((bar) => {
                  const max = Math.max(1, ...data.charts.requestsPerWeek.map((b) => b.count));
                  const pct = Math.max(10, Math.round((bar.count / max) * 100));
                  return (
                    <div key={bar.week} className="flex flex-col items-center gap-1.5 h-full justify-end">
                      <span className="text-caption font-semibold text-neutral-900">{bar.count}</span>
                      <div className="w-full bg-primary-700" style={{ height: `${pct}%` }} />
                      <span className="text-[11px] text-neutral-500 text-center">{bar.week.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-h5 font-semibold">Attendance & Quality</h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-neutral-200 p-4">
                  <p className="text-caption text-neutral-500">Attendance Rate</p>
                  <p className="font-display text-h3 font-semibold text-primary-700">
                    {data.extraKpis.attendanceRatePct}%
                  </p>
                  <p className="text-caption text-neutral-600">
                    {data.charts.attendanceBreakdown.onTime} on-time · {data.charts.attendanceBreakdown.late} late ·{' '}
                    {data.charts.attendanceBreakdown.absent} absent
                  </p>
                </div>
                <div className="border border-neutral-200 p-4">
                  <p className="text-caption text-neutral-500">Average Rating</p>
                  <p className="font-display text-h3 font-semibold text-secondary-700">
                    {data.extraKpis.averageRating} ★
                  </p>
                  <p className="text-caption text-neutral-600">{data.extraKpis.totalReviews} family review(s)</p>
                </div>
              </div>
            </section>
          </div>

          {/* Needs Attention + Latest Pending Verifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-6 border border-neutral-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-h5 font-semibold">Needs Attention</h2>
              <div className="divide-y divide-neutral-200">
                {data.needsAttention.replacementShifts.map((s) => (
                  <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-body font-medium">Shift needs replacement: {s.careRequest.title}</p>
                      <p className="text-caption text-neutral-500">
                        {new Date(s.date).toLocaleDateString()} · Partner: {s.partner?.fullName || 'Unassigned'}
                      </p>
                    </div>
                    <Link href="/admin/assignments" className="text-caption font-semibold text-primary-700 hover:underline shrink-0">
                      Find Replacement →
                    </Link>
                  </div>
                ))}
                {data.needsAttention.expiringOffers.map((o) => (
                  <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-body font-medium">Offer expiring soon: {o.careRequest.title}</p>
                      <p className="text-caption text-neutral-500">Partner: {o.partner.fullName}</p>
                    </div>
                    <Link href={`/admin/care-requests/${o.careRequest.id}`} className="text-caption font-semibold text-primary-700 hover:underline shrink-0">
                      Review →
                    </Link>
                  </div>
                ))}
                {data.needsAttention.expiringDocs.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-body font-medium">Expiring doc: {d.title}</p>
                      <p className="text-caption text-neutral-500">
                        {d.ownerUser.fullName} · Expires {new Date(d.expiresAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Link href="/admin/partners" className="text-caption font-semibold text-primary-700 hover:underline shrink-0">
                      View Partner →
                    </Link>
                  </div>
                ))}
                {data.needsAttention.unassignedOldRequests.map((r) => (
                  <div key={r.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-body font-medium">Unassigned &gt;24h: {r.title}</p>
                      <p className="text-caption text-neutral-500">{r.city}</p>
                    </div>
                    <Link href={`/admin/care-requests/${r.id}`} className="text-caption font-semibold text-primary-700 hover:underline shrink-0">
                      Assign →
                    </Link>
                  </div>
                ))}
                {data.needsAttention.replacementShifts.length === 0 &&
                  data.needsAttention.expiringOffers.length === 0 &&
                  data.needsAttention.expiringDocs.length === 0 &&
                  data.needsAttention.unassignedOldRequests.length === 0 && (
                    <p className="py-6 text-body text-neutral-500">No urgent bottlenecks right now.</p>
                  )}
              </div>
            </section>

            <section className="lg:col-span-6 border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold">Pending Account Verifications</h2>
                <Link href="/admin/verifications" className="text-caption font-semibold text-primary-700 hover:underline">
                  Open Full Queue →
                </Link>
              </div>
              {data.pendingAccounts.length === 0 ? (
                <p className="py-6 text-body text-neutral-500">All signups have been reviewed.</p>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {data.pendingAccounts.map((acc) => (
                    <div key={acc.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-neutral-950">{acc.fullName}</p>
                        <p className="text-caption text-neutral-500">
                          {acc.email} · {acc.role.replace('_', ' ')}
                        </p>
                      </div>
                      <Button
                        size="md"
                        leftIcon={<CheckCircle2 className="h-4 w-4" />}
                        onClick={() => quickVerify(acc.id, acc.fullName)}
                      >
                        Verify
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Recent Activity */}
          <section className="border border-neutral-200 bg-white p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-h5 font-semibold">Recent Activity</h2>
              <Link href="/admin/settings" className="text-caption font-semibold text-primary-700 hover:underline">
                Full Audit Log →
              </Link>
            </div>
            <div className="divide-y divide-neutral-100">
              {data.recentActivity.map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-caption">
                  <div className="flex items-center gap-2">
                    <StatusBadge status={log.targetType} />
                    <span className="font-medium text-neutral-900">{log.action.replace(/_/g, ' ')}</span>
                    <span className="text-neutral-500">by {log.actorUser?.fullName || 'System'}</span>
                  </div>
                  <span className="text-neutral-500">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={5} />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
