'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, UserCheck } from 'lucide-react';
import {
  AdminShell,
  ConfirmDialog,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Badge, Button, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface Candidate {
  partnerId: string;
  fullName: string;
  city: string;
  gender?: string;
  skills: string[];
  languages: string[];
  ratingAvg: number;
  activeClients: number;
  distanceKm: number | null;
  eligible: boolean;
  conflicts: string[];
  warnings: string[];
}

interface RequestDetail {
  id: string;
  title: string;
  status: string;
  urgency: string;
  city: string;
  scheduleType: string;
  workingDays: string[];
  shiftStartTime: string;
  shiftEndTime: string;
  serviceAddress: string;
  latitude?: number | null;
  longitude?: number | null;
  serviceTypes: string[];
  languagePref?: string | null;
  genderPref?: string | null;
  notes?: string | null;
  budgetInr?: number | null;
  requesterUser: { fullName: string; email: string; phone?: string | null };
  assignedPartner?: { id: string; fullName: string; phone?: string | null } | null;
  backupPartner?: { id: string; fullName: string; phone?: string | null } | null;
  backupIntroVisitAt?: string | null;
  elderProfile?: {
    name: string;
    age: number;
    gender: string;
    healthSummary: string;
    mobilityLevel: string;
    allergies?: string | null;
    dietNotes?: string | null;
    emergencyContact: string;
  } | null;
  assignments: {
    id: string;
    status: string;
    salaryInr?: number | null;
    declineReason?: string | null;
    offeredAt: string;
    partner: { fullName: string };
  }[];
  shifts: { id: string; date: string; status: string }[];
  statusHistory?: { status: string; at: string; reason?: string }[];
}

export default function AdminCareRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { showToast } = useToast();

  const [req, setReq] = useState<RequestDetail | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [reasonModal, setReasonModal] = useState<{ status: 'REJECTED' | 'CANCELLED' | 'PAUSED'; title: string } | null>(null);
  const [assignWarningTarget, setAssignWarningTarget] = useState<Candidate | null>(null);
  const [backupPartnerId, setBackupPartnerId] = useState('');
  const [backupIntroAt, setBackupIntroAt] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [detail, cands] = await Promise.all([
        apiFetch<RequestDetail>(`/admin/care-requests/${id}`),
        apiFetch<Candidate[]>(`/admin/care-requests/${id}/candidates`),
      ]);
      setReq(detail);
      setCandidates(cands);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load care request details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleTransition = async (nextStatus: string, reason?: string) => {
    if (!id) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/care-requests/${id}/transition`, {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus, reason }),
      });
      showToast({ title: 'Status Updated', description: `Request moved to ${nextStatus}.`, tone: 'success' });
      setReasonModal(null);
      load();
    } catch (err) {
      showToast({ title: 'Transition Blocked', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const handleAssign = async (cand: Candidate, overrideWarnings = false) => {
    if (!id || !req) return;
    if (cand.warnings.length > 0 && !overrideWarnings) {
      setAssignWarningTarget(cand);
      return;
    }
    setBusy(true);
    try {
      const endpoint = req.assignedPartner ? 'reassign' : 'assign';
      await apiFetch(`/admin/care-requests/${id}/${endpoint}`, {
        method: 'POST',
        body: JSON.stringify({
          partnerId: cand.partnerId,
          salaryInr: req.budgetInr || 22000,
          overrideWarnings,
        }),
      });
      setAssignWarningTarget(null);
      showToast({ title: 'Offer Sent', description: `${cand.fullName} has been assigned & notified.`, tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Assignment Blocked', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <Link href="/admin/care-requests" className="inline-flex items-center gap-2 text-caption font-semibold text-primary-700 hover:underline">
        <ArrowLeft className="h-4 w-4" /> Back to Care Requests
      </Link>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error || !req ? (
        <ErrorState message={error || 'Care request not found.'} onRetry={load} />
      ) : (
        <div className="space-y-6">
          <div className="border border-neutral-200 bg-white p-6 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="font-display text-h3 font-light">{req.title}</h1>
                <StatusBadge status={req.status} />
              </div>
              <p className="text-body text-neutral-600">
                Requester: {req.requesterUser.fullName} ({req.requesterUser.phone || req.requesterUser.email})
              </p>
              <p className="text-caption text-neutral-500 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-primary-700" />
                {req.serviceAddress}
                {req.latitude && req.longitude && (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${req.latitude}&mlon=${req.longitude}#map=16/${req.latitude}/${req.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary-700 font-semibold hover:underline ml-2"
                  >
                    Open Map ({req.latitude.toFixed(4)}, {req.longitude.toFixed(4)})
                  </a>
                )}
              </p>
            </div>

            {/* State-Machine Action Buttons (only valid transitions shown) */}
            <div className="flex flex-wrap gap-2">
              {req.status === 'SUBMITTED' && (
                <Button onClick={() => handleTransition('UNDER_REVIEW')} disabled={busy}>
                  Start Review
                </Button>
              )}
              {(req.status === 'ACTIVE' || req.status === 'PAUSED') && (
                <Button onClick={() => handleTransition('COMPLETED')} disabled={busy}>
                  Mark Completed
                </Button>
              )}
              {req.status === 'ACTIVE' && (
                <Button variant="secondary" onClick={() => setReasonModal({ status: 'PAUSED', title: 'Pause Care Request' })} disabled={busy}>
                  Pause
                </Button>
              )}
              {req.status === 'PAUSED' && (
                <Button onClick={() => handleTransition('ACTIVE')} disabled={busy}>
                  Resume
                </Button>
              )}
              {(req.status === 'SUBMITTED' || req.status === 'UNDER_REVIEW') && (
                <Button variant="danger" onClick={() => setReasonModal({ status: 'REJECTED', title: 'Reject Care Request' })} disabled={busy}>
                  Reject
                </Button>
              )}
              {!['COMPLETED', 'CANCELLED', 'REJECTED'].includes(req.status) && (
                <Button variant="danger" onClick={() => setReasonModal({ status: 'CANCELLED', title: 'Cancel Care Request' })} disabled={busy}>
                  Cancel Request
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Elder & Schedule Summary */}
            <section className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-h5 font-semibold">Elder Profile & Schedule</h2>
              {req.elderProfile && (
                <div className="space-y-1.5 text-body border-b border-neutral-200 pb-4">
                  <p className="font-semibold">
                    {req.elderProfile.name} ({req.elderProfile.age} yrs · {req.elderProfile.gender})
                  </p>
                  <p className="text-neutral-700">{req.elderProfile.healthSummary}</p>
                  <p className="text-caption text-neutral-600">Mobility: {req.elderProfile.mobilityLevel}</p>
                  <p className="text-caption text-neutral-600">Allergies: {req.elderProfile.allergies || 'None'}</p>
                  <p className="text-caption text-neutral-600">Diet: {req.elderProfile.dietNotes || 'Standard'}</p>
                  <p className="text-caption text-neutral-600">Emergency Contact: {req.elderProfile.emergencyContact}</p>
                </div>
              )}
              <div className="space-y-1.5 text-caption text-neutral-700">
                <p><strong>Services:</strong> {req.serviceTypes.join(', ')}</p>
                <p><strong>Schedule:</strong> {req.scheduleType} ({req.shiftStartTime} – {req.shiftEndTime})</p>
                <p><strong>Working Days:</strong> {req.workingDays.join(', ')}</p>
                <p><strong>Preferences:</strong> {req.languagePref || 'Any language'} · {req.genderPref || 'Any gender'}</p>
                {req.notes && <p><strong>Notes:</strong> {req.notes}</p>}
              </div>

              {req.assignments.length > 0 && (
                <div className="pt-4 border-t border-neutral-200 space-y-2">
                  <h3 className="font-semibold text-caption uppercase tracking-wider text-neutral-500">Assignment History</h3>
                  {req.assignments.map((a) => (
                    <div key={a.id} className="text-caption flex items-center justify-between gap-2">
                      <span>{a.partner.fullName}</span>
                      <StatusBadge status={a.status} />
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Candidate Ranker & Assign / Reassign Panel */}
            <section className="lg:col-span-7 border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-primary-700" />
                  {req.assignedPartner ? 'Reassign / Suggested Sanidhyam Companions' : 'Assign Sanidhyam Companion (Ranked)'}
                </h2>
                <span className="text-caption text-neutral-500">{candidates.length} verified companions evaluated</span>
              </div>

              <div className="divide-y divide-neutral-200">
                {candidates.map((cand) => {
                  const canAssign = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'ACCEPTED', 'ACTIVE'].includes(req.status);
                  return (
                    <div key={cand.partnerId} className="py-4 flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-neutral-950">{cand.fullName}</span>
                          <Badge tone={cand.eligible ? 'success' : 'danger'}>
                            {cand.eligible ? 'Eligible' : 'Conflict'}
                          </Badge>
                          <span className="text-caption text-neutral-500">
                            {cand.city} · {cand.distanceKm !== null ? `${cand.distanceKm} km away` : 'Distance N/A'} ·{' '}
                            {cand.ratingAvg}/10 · Clients: {cand.activeClients}
                          </span>
                        </div>
                        <p className="text-caption text-neutral-600">
                          Skills: {cand.skills.join(', ')} · Languages: {cand.languages.join(', ')}
                        </p>
                        {cand.conflicts.map((c) => (
                          <p key={c} className="text-caption text-danger-main font-medium">
                            ✕ {c}
                          </p>
                        ))}
                        {cand.warnings.map((w) => (
                          <p key={w} className="text-caption text-secondary-800 flex items-center gap-1">
                            <AlertTriangle className="h-3.5 w-3.5" /> {w}
                          </p>
                        ))}
                      </div>

                      {canAssign && (
                        <Button
                          size="md"
                          disabled={!cand.eligible || busy || req.assignedPartner?.id === cand.partnerId}
                          leftIcon={<CheckCircle2 className="h-4 w-4" />}
                          onClick={() => handleAssign(cand, false)}
                        >
                          {req.assignedPartner?.id === cand.partnerId
                            ? 'Assigned'
                            : req.assignedPartner
                              ? 'Reassign'
                              : 'Assign Offer'}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-neutral-200 pt-4 space-y-3">
                <h3 className="font-semibold text-neutral-950">Backup Companion Assignment & Intro Visit</h3>
                {req.backupPartner && (
                  <p className="text-caption text-emerald-700 font-semibold">
                    Current Backup Companion: {req.backupPartner.fullName}
                    {req.backupIntroVisitAt ? ` · Intro visit ${new Date(req.backupIntroVisitAt).toLocaleString('en-IN')}` : ''}
                  </p>
                )}
                <div className="flex flex-wrap items-end gap-3">
                  <select
                    aria-label="Backup Companion"
                    value={backupPartnerId}
                    onChange={(e) => setBackupPartnerId(e.target.value)}
                    className="min-h-[42px] border border-neutral-300 bg-white px-3 text-body-sm"
                  >
                    <option value="">Select Backup Companion...</option>
                    {candidates
                      .filter((c) => c.partnerId !== req.assignedPartner?.id)
                      .map((c) => (
                        <option key={c.partnerId} value={c.partnerId}>
                          {c.fullName} ({c.eligible ? 'Eligible' : 'Conflicts'})
                        </option>
                      ))}
                  </select>
                  <input
                    type="datetime-local"
                    value={backupIntroAt}
                    onChange={(e) => setBackupIntroAt(e.target.value)}
                    className="min-h-[42px] border border-neutral-300 bg-white px-3 text-caption"
                  />
                  <Button
                    size="md"
                    variant="secondary"
                    disabled={!backupPartnerId || busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await apiFetch(`/admin/care-requests/${req.id}/backup-partner`, {
                          method: 'POST',
                          body: JSON.stringify({
                            backupPartnerId,
                            introVisitAt: backupIntroAt ? new Date(backupIntroAt).toISOString() : undefined,
                          }),
                        });
                        showToast({ title: 'Backup Companion Set', tone: 'success' });
                        load();
                      } catch (err) {
                        showToast({ title: 'Backup Assignment Blocked', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    Save Backup Companion
                  </Button>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(reasonModal)}
        title={reasonModal?.title || 'Confirm'}
        description="Confirm this status change and provide a reason for the audit log and family."
        confirmLabel="Confirm"
        tone="danger"
        requireReason={reasonModal?.status !== 'PAUSED'}
        showReason={reasonModal?.status === 'PAUSED'}
        loading={busy}
        onCancel={() => setReasonModal(null)}
        onConfirm={async (reason) => {
          if (reasonModal) await handleTransition(reasonModal.status, reason);
        }}
      />

      <ConfirmDialog
        open={Boolean(assignWarningTarget)}
        title={`Preference Warnings for ${assignWarningTarget?.fullName || ''}`}
        description={`Warnings: ${assignWarningTarget?.warnings.join('; ')}. Do you want to proceed with assigning this Sanidhyam Companion?`}
        confirmLabel="Assign Anyway"
        loading={busy}
        onCancel={() => setAssignWarningTarget(null)}
        onConfirm={async () => {
          if (assignWarningTarget) await handleAssign(assignWarningTarget, true);
        }}
      />
    </AdminShell>
  );
}
