'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { EmptyState, ErrorState, PartnerShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { apiFetch } from '@/lib/api';

interface ShiftRow {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
  careRequest: {
    id: string;
    title: string;
    serviceAddress: string;
    elderProfile?: { name: string } | null;
  };
  attendance?: { checkInAt?: string | null; checkOutAt?: string | null; status: string } | null;
  careLog?: { isDraft: boolean } | null;
}

export default function PartnerSchedulePage() {
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setShifts(await apiFetch<ShiftRow[]>('/partner/schedule'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load shift schedule.');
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
        <h1 className="font-display text-h3 font-light">Shift Schedule</h1>
        <p className="text-body text-neutral-600">
          All scheduled, in-progress, and completed shifts across your active assignments.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : shifts.length === 0 ? (
        <EmptyState title="No shifts scheduled" description="Shifts generate automatically when you accept an assignment offer." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {shifts.map((s) => (
            <div key={s.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{s.careRequest.title}</span>
                  <StatusBadge status={s.status} />
                  {s.attendance && <StatusBadge status={s.attendance.status} />}
                </div>
                <p className="text-caption text-neutral-600">
                  {new Date(s.date).toLocaleDateString()} ·{' '}
                  {new Date(s.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                  {new Date(s.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                  {s.careRequest.serviceAddress}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {s.status === 'SCHEDULED' && (
                  <Link
                    href={`/partner/check-in?shiftId=${s.id}`}
                    className="inline-flex min-h-[42px] items-center bg-primary-700 px-4 text-caption font-semibold text-white hover:bg-primary-800"
                  >
                    Check In
                  </Link>
                )}
                {s.status === 'IN_PROGRESS' && (
                  <>
                    <Link
                      href={`/partner/care-log?shiftId=${s.id}`}
                      className="inline-flex min-h-[42px] items-center bg-secondary-500 px-4 text-caption font-semibold text-neutral-950"
                    >
                      Daily Care Log
                    </Link>
                    <Link
                      href={`/partner/check-in?shiftId=${s.id}`}
                      className="inline-flex min-h-[42px] items-center border border-neutral-900 px-4 text-caption font-semibold"
                    >
                      Check Out
                    </Link>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PartnerShell>
  );
}
