'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Repeat } from 'lucide-react';
import { AdminShell, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Modal, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface AssignmentItem {
  id: string;
  status: string;
  salaryInr?: number | null;
  offeredAt: string;
  expiresAt?: string | null;
  careRequest: { id: string; title: string; city: string; status: string };
  partner: { id: string; fullName: string; email: string };
}

interface ReplacementShift {
  id: string;
  date: string;
  startTime: string;
  careRequest: { id: string; title: string; city: string; serviceAddress: string };
  partner?: { fullName: string } | null;
}

interface Candidate {
  partnerId: string;
  fullName: string;
  city: string;
  distanceKm: number | null;
  eligible: boolean;
}

export default function AdminAssignmentsPage() {
  const { showToast } = useToast();
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [replacements, setReplacements] = useState<ReplacementShift[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [replaceShift, setReplaceShift] = useState<ReplacementShift | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ assignments: AssignmentItem[]; replacementShifts: ReplacementShift[] }>(
        '/admin/assignments',
      );
      setAssignments(res.assignments);
      setReplacements(res.replacementShifts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assignments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openReplacementModal = async (shift: ReplacementShift) => {
    setReplaceShift(shift);
    try {
      const list = await apiFetch<Candidate[]>(`/admin/care-requests/${shift.careRequest.id}/candidates`);
      setCandidates(list);
    } catch {
      setCandidates([]);
    }
  };

  const confirmReplacement = async (partnerId: string) => {
    if (!replaceShift) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/shifts/${replaceShift.id}/assign-replacement`, {
        method: 'POST',
        body: JSON.stringify({ partnerId }),
      });
      showToast({ title: 'Replacement Assigned', description: 'Both partner and family were notified.', tone: 'success' });
      setReplaceShift(null);
      load();
    } catch (err) {
      showToast({ title: 'Assignment failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Assignments & Replacements</h1>
        <p className="text-body text-neutral-600">
          Track active assignments, expiring offers, and assign replacement Sanidhyam Companions for approved leave shifts.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">Shifts Needing Replacement ({replacements.length})</h2>
            {replacements.length === 0 ? (
              <EmptyState title="No shifts awaiting replacement" description="Approved partner leaves requiring backup will appear here." />
            ) : (
              <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                {replacements.map((s) => (
                  <div key={s.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-neutral-950">{s.careRequest.title}</p>
                      <p className="text-caption text-neutral-600">
                        {new Date(s.date).toLocaleDateString()} · {s.careRequest.serviceAddress} · On leave:{' '}
                        {s.partner?.fullName || 'N/A'}
                      </p>
                    </div>
                    <Button leftIcon={<Repeat className="h-4 w-4" />} onClick={() => openReplacementModal(s)}>
                      Find Replacement
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold">All Assignment Records ({assignments.length})</h2>
            <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
              {assignments.map((a) => (
                <div key={a.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Link href={`/admin/care-requests/${a.careRequest.id}`} className="font-semibold hover:text-primary-700">
                        {a.careRequest.title}
                      </Link>
                      <StatusBadge status={a.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      Partner: {a.partner.fullName} ({a.partner.email}) · Salary: ₹{a.salaryInr || 0}/mo
                    </p>
                  </div>
                  <Link href={`/admin/care-requests/${a.careRequest.id}`} className="text-caption font-semibold text-primary-700 hover:underline">
                    Manage Request →
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <Modal open={Boolean(replaceShift)} onClose={() => setReplaceShift(null)} title="Select Replacement Sanidhyam Companion">
        <div className="divide-y divide-neutral-200">
          {candidates.filter((c) => c.eligible).map((c) => (
            <div key={c.partnerId} className="py-3 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{c.fullName}</p>
                <p className="text-caption text-neutral-500">
                  {c.city} · {c.distanceKm !== null ? `${c.distanceKm} km away` : 'Same region'}
                </p>
              </div>
              <Button size="md" loading={busy} onClick={() => confirmReplacement(c.partnerId)}>
                Assign Cover
              </Button>
            </div>
          ))}
        </div>
      </Modal>
    </AdminShell>
  );
}
