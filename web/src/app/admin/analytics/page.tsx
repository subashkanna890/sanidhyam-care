'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, IndianRupee } from 'lucide-react';
import { AdminShell, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, StatCard, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface AnalyticsPayload {
  billingEnabled: boolean;
  delivery: { totalShifts: number; completedShifts: number; missedShifts: number };
  partnerPerformance: {
    id: string;
    fullName: string;
    partnerProfile?: { city: string; ratingAvg: number } | null;
    _count: { shiftsAsPartner: number; attendances: number; reviewsReceived: number };
  }[];
  invoices: {
    id: string;
    billingMonth: string;
    completedShifts: number;
    amountInr: number;
    status: string;
    requesterUser: { fullName: string };
    careRequest: { title: string };
  }[];
  payouts: {
    id: string;
    periodMonth: string;
    workedHours: number;
    amountInr: number;
    status: string;
    partner: { fullName: string };
  }[];
}

export default function AdminAnalyticsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<AnalyticsPayload>('/admin/analytics'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const generateBilling = async () => {
    const res = await apiFetch<{ month: string; generatedCount: number }>('/admin/billing/generate', {
      method: 'POST',
      body: '{}',
    });
    showToast({
      title: 'Monthly Billing Updated',
      description: `${res.generatedCount} assignment(s) billed for ${res.month}.`,
      tone: 'success',
    });
    load();
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Analytics, Reports & Billing</h1>
          <p className="text-body text-neutral-600">
            Service delivery performance, PDF/CSV exports, and optional monthly invoice/payout generation.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`${API_BASE_URL}/admin/analytics/export.pdf`}
            className="inline-flex min-h-[44px] items-center gap-2 border border-neutral-900 bg-white px-4 py-2 text-body font-medium hover:bg-neutral-100"
          >
            <Download className="h-4 w-4" /> Download Report PDF
          </a>
          <a
            href={`${API_BASE_URL}/admin/attendance/export.csv`}
            className="inline-flex min-h-[44px] items-center gap-2 border border-neutral-300 bg-white px-4 py-2 text-body font-medium hover:bg-neutral-100"
          >
            Attendance CSV
          </a>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load analytics.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label="Total Shifts" value={String(data.delivery.totalShifts)} />
            <StatCard label="Completed Shifts" value={String(data.delivery.completedShifts)} />
            <StatCard label="Missed Shifts" value={String(data.delivery.missedShifts)} />
          </div>

          <section className="border border-neutral-200 bg-white p-6 space-y-3">
            <h2 className="font-display text-h5 font-semibold">Sanidhyam Companion Performance</h2>
            <div className="divide-y divide-neutral-200">
              {data.partnerPerformance.map((p) => (
                <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-body">
                  <span>
                    <strong>{p.fullName}</strong> ({p.partnerProfile?.city || 'Thiruvananthapuram'})
                  </span>
                  <span className="text-caption text-neutral-600">
                    {p.partnerProfile?.ratingAvg || 0}/10 · {p._count.shiftsAsPartner} shifts · {p._count.reviewsReceived}{' '}
                    reviews
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                  <IndianRupee className="h-5 w-5 text-primary-700" /> Monthly Invoices & Partner Payouts
                </h2>
                <p className="text-caption text-neutral-500">
                  Billing mode is currently {data.billingEnabled ? 'ENABLED' : 'OFF (Optional toggle in Settings)'}.
                </p>
              </div>
              <Button onClick={generateBilling}>Generate This Month Invoices & Payouts</Button>
            </div>

            {data.invoices.length > 0 && (
              <div className="divide-y divide-neutral-200 border border-neutral-200">
                {data.invoices.map((inv) => (
                  <div key={inv.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-caption">
                    <div>
                      <p className="font-semibold text-neutral-950">
                        {inv.requesterUser.fullName} · {inv.careRequest.title}
                      </p>
                      <p className="text-neutral-500">
                        Month: {inv.billingMonth} · Completed Shifts: {inv.completedShifts} · ₹{inv.amountInr}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={inv.status} />
                      {inv.status !== 'PAID' && (
                        <Button
                          size="md"
                          variant="secondary"
                          onClick={async () => {
                            await apiFetch(`/admin/billing/invoices/${inv.id}/mark-paid`, { method: 'POST', body: '{}' });
                            load();
                          }}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AdminShell>
  );
}
