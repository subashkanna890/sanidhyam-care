'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { ShieldAlert, Star } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { Badge, Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface IncidentsReviewsPayload {
  incidents: {
    id: string;
    type: string;
    severity: string;
    description: string;
    status: string;
    resolutionNote?: string | null;
    createdAt: string;
    careRequest?: { title: string } | null;
  }[];
  reviews: {
    id: string;
    rating: number;
    comment?: string | null;
    reviewMonth: string;
    partner: { fullName: string };
    careRequest: { title: string };
  }[];
}

interface CareRequestSummary {
  id: string;
  title: string;
  status: string;
  assignedPartner?: { id: string; fullName: string } | null;
}

export default function RequesterIncidentsReviewsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<IncidentsReviewsPayload | null>(null);
  const [requests, setRequests] = useState<CareRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [rating, setRating] = useState(8);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ir, reqs] = await Promise.all([
        apiFetch<IncidentsReviewsPayload>('/requester/incidents-reviews'),
        apiFetch<CareRequestSummary[]>('/requester/requests'),
      ]);
      setData(ir);
      const assigned = reqs.filter((r) => Boolean(r.assignedPartner));
      setRequests(assigned);
      if (assigned.length > 0 && !selectedRequestId) {
        setSelectedRequestId(assigned[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load incidents and reviews.');
    } finally {
      setLoading(false);
    }
  }, [selectedRequestId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequestId) return;
    setSubmitting(true);
    try {
      await apiFetch('/requester/reviews', {
        method: 'POST',
        body: JSON.stringify({
          careRequestId: selectedRequestId,
          rating,
          comment: comment.trim() || undefined,
        }),
      });
      showToast({ title: 'Monthly review submitted', tone: 'success' });
      setComment('');
      await load();
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : 'Unable to submit review',
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Incidents & Monthly Partner Reviews</h1>
        <p className="text-body text-neutral-600">
          Review vital anomalies or care incidents, and submit monthly feedback after completed shifts.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load data.'} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-700" /> Recorded Incidents ({data.incidents.length})
            </h2>
            {data.incidents.length === 0 ? (
              <EmptyState title="No incidents reported" description="All recorded vitals and care sessions are within normal limits." />
            ) : (
              data.incidents.map((inc) => (
                <div key={inc.id} className="border border-neutral-200 bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone={inc.severity === 'HIGH' ? 'danger' : 'warning'}>{inc.severity}</Badge>
                      <span className="font-semibold text-neutral-900">{inc.type}</span>
                    </div>
                    <Badge tone={inc.status === 'RESOLVED' ? 'success' : 'neutral'}>{inc.status}</Badge>
                  </div>
                  <p className="text-body-sm text-neutral-700">{inc.description}</p>
                  <p className="text-caption text-neutral-500">
                    {inc.careRequest?.title || 'Care Visit'} · {new Date(inc.createdAt).toLocaleString()}
                  </p>
                  {inc.resolutionNote && (
                    <p className="border-t border-neutral-100 pt-2 text-caption text-emerald-800">
                      Resolution: {inc.resolutionNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="space-y-6">
            <form onSubmit={handleReviewSubmit} className="border border-neutral-200 bg-white p-5 space-y-4">
              <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" /> Score Your Sanidhyam Companion (Monthly, 1–10)
              </h2>
              {requests.length === 0 ? (
                <p className="text-body-sm text-neutral-500">
                  Monthly scores unlock after a Sanidhyam Companion is assigned and completes at least one shift.
                </p>
              ) : (
                <>
                  <div>
                    <label className="block text-caption font-semibold text-neutral-700 mb-1">Care Request & Companion</label>
                    <select
                      value={selectedRequestId}
                      onChange={(e) => setSelectedRequestId(e.target.value)}
                      className="h-11 w-full border border-neutral-300 bg-white px-3 text-body-sm"
                    >
                      {requests.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} — {r.assignedPartner?.fullName} ({r.status})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-caption font-semibold text-neutral-700 mb-1">
                      Family Satisfaction Score (1–10 scale · Pilot goal 8+/10)
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                        <button
                          key={score}
                          type="button"
                          onClick={() => setRating(score)}
                          className={`flex h-10 w-10 items-center justify-center border text-caption font-semibold ${
                            rating === score
                              ? 'border-primary-700 bg-primary-700 text-white'
                              : rating > score
                                ? 'border-amber-500 bg-amber-50 text-amber-800'
                                : 'border-neutral-200 bg-white text-neutral-600'
                          }`}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-caption font-semibold text-neutral-700 mb-1">Comments</label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={3}
                      placeholder="Share punctuality, care quality, and communication feedback..."
                      className="w-full border border-neutral-300 p-3 text-body-sm"
                    />
                  </div>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Monthly Review'}
                  </Button>
                </>
              )}
            </form>

            <div className="space-y-3">
              <h3 className="font-semibold text-neutral-900">Your Past Reviews ({data.reviews.length})</h3>
              {data.reviews.length === 0 ? (
                <p className="text-body-sm text-neutral-500">No reviews submitted yet.</p>
              ) : (
                data.reviews.map((rev) => (
                  <div key={rev.id} className="border border-neutral-200 bg-white p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-neutral-900">{rev.partner.fullName}</span>
                      <Badge tone={rev.rating >= 8 ? 'success' : rev.rating <= 6 ? 'danger' : 'warning'}>
                        {rev.rating}/10 · {rev.reviewMonth}
                      </Badge>
                    </div>
                    <p className="text-caption text-neutral-500">{rev.careRequest.title}</p>
                    {rev.comment && <p className="text-body-sm text-neutral-700">{rev.comment}</p>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </RequesterShell>
  );
}
