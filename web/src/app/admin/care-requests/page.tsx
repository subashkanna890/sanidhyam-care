'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import {
  AdminShell,
  EmptyState,
  ErrorState,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Badge } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface CareRequestListItem {
  id: string;
  title: string;
  city: string;
  urgency: string;
  status: string;
  scheduleType: string;
  serviceTypes: string[];
  createdAt: string;
  requesterUser: { fullName: string; email: string };
  assignedPartner?: { fullName: string } | null;
  elderProfile?: { name: string; age: number } | null;
}

export default function AdminCareRequestsPage() {
  const [status, setStatus] = useState('');
  const [urgency, setUrgency] = useState('');
  const [city, setCity] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<{ items: CareRequestListItem[]; total: number; totalPages: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = new URLSearchParams({ page: String(page), limit: '15' });
      if (status) p.set('status', status);
      if (urgency) p.set('urgency', urgency);
      if (city.trim()) p.set('city', city.trim());
      if (search.trim()) p.set('search', search.trim());
      const res = await apiFetch<{ items: CareRequestListItem[]; total: number; totalPages: number }>(
        `/admin/care-requests?${p.toString()}`,
      );
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load care requests.');
    } finally {
      setLoading(false);
    }
  }, [city, page, search, status, urgency]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Care Requests</h1>
        <p className="text-body text-neutral-600">
          Review family care plans, check companion eligibility, assign Sanidhyam Companions, and manage lifecycle transitions.
        </p>
      </div>

      <div className="border border-neutral-200 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            placeholder="Search title or family..."
            className="w-full min-h-[42px] border border-neutral-300 pl-9 pr-3 text-body"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setPage(1);
            setStatus(e.target.value);
          }}
          aria-label="Filter status"
          className="min-h-[42px] border border-neutral-300 bg-white px-3 text-body"
        >
          <option value="">All Statuses</option>
          {['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'ACCEPTED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED', 'REJECTED'].map(
            (st) => (
              <option key={st} value={st}>
                {st.replace(/_/g, ' ')}
              </option>
            ),
          )}
        </select>
        <select
          value={urgency}
          onChange={(e) => {
            setPage(1);
            setUrgency(e.target.value);
          }}
          aria-label="Filter urgency"
          className="min-h-[42px] border border-neutral-300 bg-white px-3 text-body"
        >
          <option value="">All Urgency</option>
          <option value="NORMAL">Normal</option>
          <option value="URGENT">Urgent</option>
        </select>
        <input
          type="text"
          value={city}
          onChange={(e) => {
            setPage(1);
            setCity(e.target.value);
          }}
          placeholder="Filter by city..."
          className="min-h-[42px] border border-neutral-300 px-3 text-body"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : !data || data.items.length === 0 ? (
        <EmptyState title="No care requests found" description="No requests match your active filters." />
      ) : (
        <div className="space-y-4">
          <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
            {data.items.map((req) => (
              <div key={req.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/care-requests/${req.id}`} className="font-display text-h5 font-semibold hover:text-primary-700">
                      {req.title}
                    </Link>
                    <StatusBadge status={req.status} />
                    {req.urgency === 'URGENT' && <Badge tone="danger">URGENT</Badge>}
                  </div>
                  <p className="text-caption text-neutral-600">
                    Requester: {req.requesterUser.fullName} · {req.city} · {req.scheduleType} · Partner:{' '}
                    {req.assignedPartner?.fullName || 'Unassigned'}
                  </p>
                  <p className="text-caption text-neutral-500">{req.serviceTypes.join(', ')}</p>
                </div>
                <Link
                  href={`/admin/care-requests/${req.id}`}
                  className="inline-flex min-h-[42px] items-center gap-2 border border-primary-700 px-4 py-2 text-body font-medium text-primary-700 hover:bg-primary-50"
                >
                  Open & Assign <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
          <PaginationBar page={page} totalPages={data.totalPages} totalItems={data.total} onPageChange={setPage} />
        </div>
      )}
    </AdminShell>
  );
}
