'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileSignature, Plus, ShieldCheck } from 'lucide-react';
import { AdminShell, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Modal, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

const STAGES = [
  { key: 'LEAD', label: '1. Enquiry / Lead' },
  { key: 'INTRO_CALL_DONE', label: '2. Intro Call Done' },
  { key: 'HOME_SAFETY_DONE', label: '3. Home Safety Check' },
  { key: 'FIRST_VISIT_DONE', label: '4. First Visit' },
  { key: 'AGREEMENT_SIGNED', label: '5. Agreement Signed' },
  { key: 'FIRST_PAYMENT_RECEIVED', label: '6. First Payment' },
  { key: 'MATCHED', label: '7. Companion Matched' },
  { key: 'ACTIVE', label: '8. Active Service' },
  { key: 'NINETY_DAY_REVIEW_DUE', label: '9. 90-Day Review Due' },
  { key: 'RENEWED', label: 'Renewed' },
  { key: 'CLOSED', label: 'Closed' },
];

interface OnboardingRow {
  id: string;
  stage: string;
  elderName?: string | null;
  introCallNotes?: string | null;
  firstVisitNotes?: string | null;
  ninetyDayDueAt?: string | null;
  requesterUser: { id: string; fullName: string; email: string; phone?: string | null };
  careRequest?: {
    id: string;
    title: string;
    planCode?: string | null;
    status: string;
    elderProfileId?: string | null;
    assignedPartner?: { id: string; fullName: string } | null;
  } | null;
  homeSafetyChecks: { id: string; passed: boolean; completedAt: string }[];
  agreements: { id: string; status: string; planSummary: string; monthlyFeeInr: number }[];
}

export default function AdminPipelinePage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<OnboardingRow[]>([]);
  const [requesters, setRequesters] = useState<{ id: string; fullName: string; email: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState('ALL');

  const [newOpen, setNewOpen] = useState(false);
  const [newReqUserId, setNewReqUserId] = useState('');
  const [newElderName, setNewElderName] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const [safetyTarget, setSafetyTarget] = useState<OnboardingRow | null>(null);
  const [checklist, setChecklist] = useState({
    flooringNonSlip: true,
    bathroomGrabBars: true,
    adequateLighting: true,
    stairsAndRailingsSafe: true,
    emergencyExitClear: true,
    drinkingWaterAccessible: true,
    electricalAndSharpHazardsClear: true,
  });
  const [hazardsFound, setHazardsFound] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [photoConsent, setPhotoConsent] = useState(false);
  const [voiceConsent, setVoiceConsent] = useState(false);
  const [safetyPassed, setSafetyPassed] = useState(true);

  const [agreementTarget, setAgreementTarget] = useState<OnboardingRow | null>(null);
  const [planSummary, setPlanSummary] = useState('Plan 1: Basic Companion Visits (2x/week · 3 hrs)');
  const [monthlyFee, setMonthlyFee] = useState('6500');
  const [firstVisitTarget, setFirstVisitTarget] = useState<OnboardingRow | null>(null);
  const [fvPlanAgreed, setFvPlanAgreed] = useState('Plan 1: Basic Companion Visits (₹6,500/mo)');
  const [fvEmergencyContacts, setFvEmergencyContacts] = useState('');
  const [fvNotes, setFvNotes] = useState('');
  const [fvPhotoConsent, setFvPhotoConsent] = useState(false);
  const [fvVoiceConsent, setFvVoiceConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [board, reqUsers] = await Promise.all([
        apiFetch<OnboardingRow[]>('/admin/pipeline'),
        apiFetch<{ id: string; fullName: string; email: string }[]>('/admin/requesters'),
      ]);
      setItems(board);
      setRequesters(reqUsers);
      if (reqUsers[0] && !newReqUserId) setNewReqUserId(reqUsers[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load pipeline.');
    } finally {
      setLoading(false);
    }
  }, [newReqUserId]);

  useEffect(() => {
    load();
  }, [load]);

  const createEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReqUserId) return;
    setBusy(true);
    try {
      await apiFetch('/admin/pipeline', {
        method: 'POST',
        body: JSON.stringify({ requesterUserId: newReqUserId, elderName: newElderName, notes: newNotes }),
      });
      setNewOpen(false);
      setNewElderName('');
      setNewNotes('');
      showToast({ title: 'Family added to pipeline', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const advanceStage = async (id: string, nextStage: string) => {
    setBusy(true);
    try {
      await apiFetch(`/admin/pipeline/${id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({ stage: nextStage }),
      });
      showToast({ title: 'Pipeline stage updated', description: `Moved to ${nextStage.replace(/_/g, ' ')}`, tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Update failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const submitSafety = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!safetyTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/pipeline/${safetyTarget.id}/home-safety`, {
        method: 'POST',
        body: JSON.stringify({
          elderProfileId: safetyTarget.careRequest?.elderProfileId || undefined,
          careRequestId: safetyTarget.careRequest?.id || undefined,
          checklist,
          hazardsFound,
          recommendations,
          passed: safetyPassed,
          photoConsentObtained: photoConsent,
          voiceNoteConsentObtained: voiceConsent,
        }),
      });
      setSafetyTarget(null);
      showToast({ title: 'Home Safety Check & Consents Saved', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const sendAgreement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!agreementTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/pipeline/${agreementTarget.id}/agreement`, {
        method: 'POST',
        body: JSON.stringify({
          careRequestId: agreementTarget.careRequest?.id || undefined,
          planSummary,
          monthlyFeeInr: Number(monthlyFee) || 6500,
        }),
      });
      setAgreementTarget(null);
      showToast({ title: 'Agreement Generated & Sent', description: 'Family can now sign online.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const submitFirstVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstVisitTarget) return;
    setBusy(true);
    try {
      await apiFetch(`/admin/pipeline/${firstVisitTarget.id}/stage`, {
        method: 'PATCH',
        body: JSON.stringify({
          stage: 'FIRST_VISIT_DONE',
          planAgreed: fvPlanAgreed,
          emergencyContacts: fvEmergencyContacts,
          notes: fvNotes,
          photoConsentObtained: fvPhotoConsent,
          voiceNoteConsentObtained: fvVoiceConsent,
        }),
      });
      setFirstVisitTarget(null);
      setFvNotes('');
      setFvEmergencyContacts('');
      showToast({ title: 'First Visit Details & DPDP Consent Recorded', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'First Visit Blocked', description: err instanceof Error ? err.message : 'Ensure Safety Check is passed first.', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const filtered = stageFilter === 'ALL' ? items : items.filter((i) => i.stage === stageFilter);

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">9-Step Family Joining Pipeline</h1>
          <p className="text-body text-neutral-600">
            Track every family from intro call, home safety check, first visit, signed agreement, payment, matching, to 90-day renewal.
          </p>
        </div>
        <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setNewOpen(true)}>
          Add Family Onboarding
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setStageFilter('ALL')}
          className={`px-3 py-2 text-caption font-semibold border ${stageFilter === 'ALL' ? 'bg-primary-700 text-white border-primary-700' : 'bg-white border-neutral-300'}`}
        >
          All ({items.length})
        </button>
        {STAGES.map((st) => {
          const count = items.filter((i) => i.stage === st.key).length;
          return (
            <button
              key={st.key}
              type="button"
              onClick={() => setStageFilter(st.key)}
              className={`px-3 py-2 text-caption font-semibold border ${stageFilter === st.key ? 'bg-primary-700 text-white border-primary-700' : 'bg-white border-neutral-300'}`}
            >
              {st.label} ({count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : filtered.length === 0 ? (
        <EmptyState title="No families in this pipeline stage" description="Create a new family onboarding record or change the filter." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {filtered.map((item) => (
            <div key={item.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{item.requesterUser.fullName}</span>
                  <StatusBadge status={item.stage} />
                  {item.homeSafetyChecks.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-caption text-emerald-700 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Safety Checked
                    </span>
                  )}
                  {item.agreements[0] && (
                    <span className="text-caption text-primary-700 font-semibold">
                      Agreement: {item.agreements[0].status}
                    </span>
                  )}
                </div>
                <p className="text-caption text-neutral-600">
                  {item.requesterUser.email} {item.requesterUser.phone ? `· ${item.requesterUser.phone}` : ''}
                  {item.elderName ? ` · Elder: ${item.elderName}` : ''}
                  {item.careRequest ? ` · Request: ${item.careRequest.title}` : ''}
                </p>
                {item.ninetyDayDueAt && (
                  <p className="text-caption text-amber-800">
                    90-Day Review Due: {new Date(item.ninetyDayDueAt).toLocaleDateString('en-IN')}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Move pipeline stage"
                  value={item.stage}
                  disabled={busy}
                  onChange={(e) => advanceStage(item.id, e.target.value)}
                  className="min-h-[40px] border border-neutral-300 bg-white px-2.5 text-caption font-semibold"
                >
                  {STAGES.map((st) => (
                    <option key={st.key} value={st.key}>
                      {st.label}
                    </option>
                  ))}
                </select>
                <Button
                  size="md"
                  variant="secondary"
                  leftIcon={<ClipboardCheck className="h-4 w-4" />}
                  onClick={() => setSafetyTarget(item)}
                >
                  Safety Check
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => setFirstVisitTarget(item)}
                >
                  First Visit Form
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  leftIcon={<FileSignature className="h-4 w-4" />}
                  onClick={() => {
                    setAgreementTarget(item);
                    setPlanSummary(item.careRequest?.planCode || 'Plan 1: Basic Companion Visits');
                  }}
                >
                  Send Agreement
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="Add Family to Joining Pipeline">
        <form onSubmit={createEntry} className="space-y-4">
          <label className="block text-body font-medium">
            Care Requester
            <select
              value={newReqUserId}
              onChange={(e) => setNewReqUserId(e.target.value)}
              className="mt-1.5 block w-full min-h-[44px] border border-neutral-300 bg-white px-3 text-body"
            >
              {requesters.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.fullName} ({r.email})
                </option>
              ))}
            </select>
          </label>
          <Input label="Elder Name" value={newElderName} onChange={(e) => setNewElderName(e.target.value)} required />
          <Textarea label="Intro Call Notes" value={newNotes} onChange={(e) => setNewNotes(e.target.value)} />
          <Button type="submit" loading={busy}>Create Onboarding Record</Button>
        </form>
      </Modal>

      <Modal open={Boolean(safetyTarget)} onClose={() => setSafetyTarget(null)} title="Home Safety Checklist & First Visit Consent">
        <form onSubmit={submitSafety} className="space-y-3">
          {[
            ['flooringNonSlip', 'Non-slip mats & clear walkways'],
            ['bathroomGrabBars', 'Bathroom grab bars / safe flooring'],
            ['adequateLighting', 'Adequate night & hallway lighting'],
            ['stairsAndRailingsSafe', 'Stairs & handrails sturdy'],
            ['emergencyExitClear', 'Emergency door/key access unobstructed'],
            ['drinkingWaterAccessible', 'Drinking water within reach'],
            ['electricalAndSharpHazardsClear', 'Cords & sharp corners secured'],
          ].map(([k, label]) => (
            <label key={k} className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input
                type="checkbox"
                checked={checklist[k as keyof typeof checklist]}
                onChange={(e) => setChecklist((prev) => ({ ...prev, [k]: e.target.checked }))}
                className="h-4 w-4 accent-primary-700"
              />
              <span>{label}</span>
            </label>
          ))}
          <div className="border-t border-neutral-200 pt-3 space-y-2">
            <p className="text-caption font-semibold text-primary-700 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4" /> India DPDP Consent Collected During Home Visit
            </p>
            <label className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input type="checkbox" checked={photoConsent} onChange={(e) => setPhotoConsent(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Elder & family consented to optional visit photos in Weekly Reports</span>
            </label>
            <label className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input type="checkbox" checked={voiceConsent} onChange={(e) => setVoiceConsent(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Elder consented to Nurse Weekly Voice Summary sharing</span>
            </label>
            <label className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input type="checkbox" checked={safetyPassed} onChange={(e) => setSafetyPassed(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Mark Home Safety Check PASSED (advances stage)</span>
            </label>
          </div>
          <Textarea label="Hazards Noted" value={hazardsFound} onChange={(e) => setHazardsFound(e.target.value)} />
          <Textarea label="Recommendations" value={recommendations} onChange={(e) => setRecommendations(e.target.value)} />
          <Button type="submit" loading={busy}>Save Safety Check & Consent</Button>
        </form>
      </Modal>

      <Modal open={Boolean(agreementTarget)} onClose={() => setAgreementTarget(null)} title="Generate Family Service Agreement">
        <form onSubmit={sendAgreement} className="space-y-4">
          <Input label="Plan Summary" value={planSummary} onChange={(e) => setPlanSummary(e.target.value)} required />
          <Input label="Monthly Advance Fee (INR)" type="number" value={monthlyFee} onChange={(e) => setMonthlyFee(e.target.value)} required />
          <p className="text-caption text-neutral-600 bg-neutral-50 border border-neutral-200 p-3">
            Includes Sanidhyam Companion No-Medicine / No-Cash / No-OTP Rule, 2-visit companion switch guarantee, 90-day review notice, and DPDP Privacy clause (to be reviewed by lawyer).
          </p>
          <Button type="submit" loading={busy}>Generate & Send for E-Signature</Button>
        </form>
      </Modal>

      <Modal open={Boolean(firstVisitTarget)} onClose={() => setFirstVisitTarget(null)} title="First Visit Form (Plan, Emergency Contacts & Permissions)">
        <form onSubmit={submitFirstVisit} className="space-y-4">
          <Input label="Plan Agreed With Family" value={fvPlanAgreed} onChange={(e) => setFvPlanAgreed(e.target.value)} required />
          <Input label="Verified Emergency Contacts (Doctor / Neighbour / Family)" value={fvEmergencyContacts} onChange={(e) => setFvEmergencyContacts(e.target.value)} required placeholder="e.g. Neighbour Mrs. Latha +91 98470..., Physician Dr. Kurup" />
          <Textarea label="Elder Personality, Language & First Visit Notes" value={fvNotes} onChange={(e) => setFvNotes(e.target.value)} />
          <div className="border-t border-neutral-200 pt-3 space-y-2">
            <label className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input type="checkbox" checked={fvPhotoConsent} onChange={(e) => setFvPhotoConsent(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Elder consented to optional visit photos in Weekly Reports</span>
            </label>
            <label className="flex items-center gap-2 text-body-sm cursor-pointer">
              <input type="checkbox" checked={fvVoiceConsent} onChange={(e) => setFvVoiceConsent(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Elder consented to Nurse Weekly Voice Summary</span>
            </label>
          </div>
          <Button type="submit" loading={busy}>Save First Visit & Advance Stage</Button>
        </form>
      </Modal>
    </AdminShell>
  );
}
