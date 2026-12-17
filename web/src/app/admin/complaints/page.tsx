'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AdminShell, ConfirmDialog, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ComplaintItem {
  id: string;
  category: string;
  subject: string;
  description: string;
  status: string;
  adminNote?: string | null;
  filedBy: { fullName: string; role: string };
  againstUser?: { fullName: string } | null;
  createdAt: string;
}

interface ReviewItem {
  id: string;
  rating: number;
  comment?: string | null;
  reviewMonth: string;
  flagged: boolean;
  hidden: boolean;
  requester: { fullName: string };
  partner: { fullName: string };
}

export default function AdminComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<ComplaintItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [target, setTarget] = useState<{ item: ComplaintItem; status: 'RESOLVED' | 'DISMISSED' } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ complaints: ComplaintItem[]; reviews: ReviewItem[] }>('/admin/complaints');
      setComplaints(res.complaints);
      setReviews(res.reviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaints.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (adminNote: string) => {
    if (!target) return;
    await apiFetch(`/admin/complaints/${target.item.id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ status: target.status, adminNote }),
    });
    showToast({ title: 'Complaint Updated', description: `Marked ${target.status}.`, tone: 'success' });
    setTarget(null);
    load();
  };

  const toggleHideReview = async (r: ReviewItem) => {
    await apiFetch(`/admin/reviews/${r.id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ hidden: !r.hidden, flagged: !r.hidden }),
    });
    showToast({ title: 'Review Updated', description: r.hidden ? 'Restored to public' : 'Hidden from display', tone: 'info' });
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Complaints & Review Moderation</h1>
        <p className="text-body text-neutral-600">
          Investigate and close family or partner complaints and moderate low-rating or flagged reviews.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Complaints ({complaints.length})</h2>
            {complaints.length === 0 ? (
              <EmptyState title="No complaints" description="Submitted complaints appear here." />
            ) : (
              <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                {complaints.map((c) => (
                  <div key={c.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{c.subject}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="text-caption text-neutral-600">
                        By {c.filedBy.fullName} ({c.filedBy.role}){c.againstUser ? ` · Against: ${c.againstUser.fullName}` : ''}
                      </p>
                      <p className="text-body text-neutral-800">{c.description}</p>
                      {c.adminNote && <p className="text-caption text-primary-700">Admin Note: {c.adminNote}</p>}
                    </div>
                    {(c.status === 'OPEN' || c.status === 'IN_REVIEW') && (
                      <div className="flex gap-2">
                        <Button onClick={() => setTarget({ item: c, status: 'RESOLVED' })}>Resolve</Button>
                        <Button variant="secondary" onClick={() => setTarget({ item: c, status: 'DISMISSED' })}>
                          Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Family Reviews ({reviews.length})</h2>
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {reviews.map((r) => (
                <div key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{r.rating}/10</span>
                      <span className="text-caption text-neutral-600">
                        {r.requester.fullName} → {r.partner.fullName} ({r.reviewMonth})
                      </span>
                      {r.hidden && <Badge tone="danger">Hidden</Badge>}
                    </div>
                    <p className="text-body text-neutral-700">{r.comment || 'No comment'}</p>
                  </div>
                  <Button variant="secondary" size="md" onClick={() => toggleHideReview(r)}>
                    {r.hidden ? 'Unhide Review' : 'Hide / Flag'}
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(target)}
        title={`${target?.status === 'RESOLVED' ? 'Resolve' : 'Dismiss'} Complaint`}
        description="Enter resolution notes sent to the user."
        confirmLabel="Submit Decision"
        requireReason
        reasonLabel="Admin Note"
        onCancel={() => setTarget(null)}
        onConfirm={decide}
      />
    </AdminShell>
  );
}
