'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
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

interface OfferItem {
  id: string;
  status: string;
  salaryInr?: number | null;
  expiresAt?: string | null;
  declineReason?: string | null;
  careRequest: {
    id: string;
    title: string;
    city: string;
    scheduleType: string;
    workingDays: string[];
    shiftStartTime: string;
    shiftEndTime: string;
    serviceTypes: string[];
    elderProfile?: { age: number; gender: string; mobilityLevel: string; healthSummary: string } | null;
  };
}

export default function PartnerOffersPage() {
  const { showToast } = useToast();
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [declineTarget, setDeclineTarget] = useState<OfferItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOffers(await apiFetch<OfferItem[]>('/partner/offers'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assignment offers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (offer: OfferItem) => {
    setBusy(true);
    try {
      const res = await apiFetch<{ shiftsGenerated: number }>(`/partner/offers/${offer.id}/accept`, {
        method: 'POST',
        body: '{}',
      });
      showToast({
        title: 'Assignment Accepted',
        description: `${res.shiftsGenerated} shift(s) added to your schedule.`,
        tone: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Accept failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = async (reason: string) => {
    if (!declineTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/partner/offers/${declineTarget.id}/decline`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      });
      showToast({ title: 'Offer Declined', description: 'Admin coordinator was notified cleanly.', tone: 'info' });
      setDeclineTarget(null);
      load();
    } finally {
      setBusy(false);
    }
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Assignment Offers</h1>
        <p className="text-body text-neutral-600">
          Review client care requirements and accept or decline within 24 hours. Accepting automatically generates your shifts.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : offers.length === 0 ? (
        <EmptyState title="No assignment offers yet" description="When an admin coordinator matches you with a family, it appears here." />
      ) : (
        <div className="space-y-4">
          {offers.map((o) => (
            <div key={o.id} className="border border-neutral-200 bg-white p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{o.careRequest.title}</span>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-caption text-neutral-600">
                  {o.careRequest.city} · {o.careRequest.scheduleType} ({o.careRequest.shiftStartTime} –{' '}
                  {o.careRequest.shiftEndTime}) · ₹{o.salaryInr || 18000}/month
                </p>
                <p className="text-caption text-neutral-500">
                  Services: {o.careRequest.serviceTypes.join(', ')} · Days: {o.careRequest.workingDays.join(', ')}
                </p>
                {o.careRequest.elderProfile && (
                  <p className="text-body text-neutral-700">
                    Elder Summary: {o.careRequest.elderProfile.age} yrs ({o.careRequest.elderProfile.gender}) ·{' '}
                    {o.careRequest.elderProfile.mobilityLevel} — {o.careRequest.elderProfile.healthSummary}
                  </p>
                )}
                {o.expiresAt && o.status === 'OFFERED' && (
                  <p className="text-caption text-secondary-800 font-medium">
                    Respond by: {new Date(o.expiresAt).toLocaleString()}
                  </p>
                )}
              </div>

              {o.status === 'OFFERED' && (
                <div className="flex gap-2">
                  <Button leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={() => handleAccept(o)} disabled={busy}>
                    Accept Offer
                  </Button>
                  <Button
                    variant="danger"
                    leftIcon={<XCircle className="h-4 w-4" />}
                    onClick={() => setDeclineTarget(o)}
                    disabled={busy}
                  >
                    Decline
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(declineTarget)}
        title={`Decline Offer: ${declineTarget?.careRequest.title || ''}`}
        description="Please state why you cannot take this assignment. It returns to the admin queue immediately."
        confirmLabel="Decline Offer"
        tone="danger"
        requireReason
        loading={busy}
        onCancel={() => setDeclineTarget(null)}
        onConfirm={handleDecline}
      />
    </PartnerShell>
  );
}
