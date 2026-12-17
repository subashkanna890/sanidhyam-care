'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Save, Send } from 'lucide-react';
import { EmptyState, ErrorState, PartnerShell, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ShiftForLog {
  id: string;
  date: string;
  careRequest: {
    id: string;
    title: string;
    planCode?: string | null;
    serviceTypes?: string[];
    elderProfile?: {
      name: string;
      consentRecord?: { allowPhoto: boolean; allowVoiceNote: boolean } | null;
      medicineSchedules: { id: string; name: string; dosage: string; timesOfDay: string[] }[];
    } | null;
  };
  careLog?: {
    meals?: { breakfast?: string; lunch?: string; dinner?: string };
    hydrationMl?: number;
    mood?: string;
    mobilityNotes?: string;
    hygieneCompleted?: boolean;
    activities?: string;
    vitals?: { bpSystolic?: number; bpDiastolic?: number; sugarMgDl?: number; tempC?: number; pulseBpm?: number; spo2Pct?: number };
    notes?: string;
    oneThingSaid?: string | null;
    voiceSummaryUrl?: string | null;
    photoUrls?: string[];
    isDraft?: boolean;
  } | null;
}

interface ChecklistTask {
  id: string;
  title: string;
  category: string;
  status: string;
  carryOverCount: number;
  partnerNote?: string | null;
}

function PartnerCareLogContent() {
  const searchParams = useSearchParams();
  const preferredId = searchParams.get('shiftId');
  const { showToast } = useToast();

  const [shifts, setShifts] = useState<{ id: string; date: string; careRequest: { title: string } }[]>([]);
  const [shiftId, setShiftId] = useState('');
  const [shiftDetail, setShiftDetail] = useState<ShiftForLog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [breakfast, setBreakfast] = useState('');
  const [lunch, setLunch] = useState('');
  const [hydrationMl, setHydrationMl] = useState('1500');
  const [mood, setMood] = useState('Calm & Responsive');
  const [mobilityNotes, setMobilityNotes] = useState('');
  const [hygieneCompleted, setHygieneCompleted] = useState(true);
  const [activities, setActivities] = useState('');
  const [bpSystolic, setBpSystolic] = useState('120');
  const [bpDiastolic, setBpDiastolic] = useState('80');
  const [sugarMgDl, setSugarMgDl] = useState('');
  const [tempC, setTempC] = useState('36.7');
  const [pulseBpm, setPulseBpm] = useState('76');
  const [spo2Pct, setSpo2Pct] = useState('98');
  const [notes, setNotes] = useState('');
  const [unusualNotes, setUnusualNotes] = useState('');
  const [oneThingSaid, setOneThingSaid] = useState('');
  const [voiceSummaryUrl, setVoiceSummaryUrl] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [checklist, setChecklist] = useState<ChecklistTask[]>([]);
  const [medStatuses, setMedStatuses] = useState<Record<string, 'REMINDED' | 'OBSERVED' | 'ADMINISTERED_AS_PRESCRIBED' | 'REFUSED'>>({});

  useEffect(() => {
    apiFetch<{ id: string; date: string; careRequest: { title: string } }[]>('/partner/schedule')
      .then((list) => {
        setShifts(list);
        if (preferredId && list.some((s) => s.id === preferredId)) setShiftId(preferredId);
        else if (list[0]) setShiftId(list[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load schedule.'))
      .finally(() => setLoading(false));
  }, [preferredId]);

  const loadShiftLog = useCallback(async (id: string) => {
    if (!id) return;
    const [d, cl] = await Promise.all([
      apiFetch<ShiftForLog | null>(`/partner/shifts/${id}/care-log`),
      apiFetch<ChecklistTask[]>(`/partner/shifts/${id}/checklist`).catch(() => []),
    ]);
    setShiftDetail(d);
    setChecklist(cl);
    if (d?.careLog) {
      setBreakfast(d.careLog.meals?.breakfast || '');
      setLunch(d.careLog.meals?.lunch || '');
      setHydrationMl(String(d.careLog.hydrationMl ?? 1500));
      setMood(d.careLog.mood || 'Calm & Responsive');
      setMobilityNotes(d.careLog.mobilityNotes || '');
      setHygieneCompleted(Boolean(d.careLog.hygieneCompleted ?? true));
      setActivities(d.careLog.activities || '');
      setNotes(d.careLog.notes || '');
      setOneThingSaid(d.careLog.oneThingSaid || '');
      setVoiceSummaryUrl(d.careLog.voiceSummaryUrl || '');
      setPhotoUrl(d.careLog.photoUrls?.[0] || '');
      if (d.careLog.vitals) {
        if (d.careLog.vitals.bpSystolic) setBpSystolic(String(d.careLog.vitals.bpSystolic));
        if (d.careLog.vitals.bpDiastolic) setBpDiastolic(String(d.careLog.vitals.bpDiastolic));
        if (d.careLog.vitals.sugarMgDl) setSugarMgDl(String(d.careLog.vitals.sugarMgDl));
        if (d.careLog.vitals.tempC) setTempC(String(d.careLog.vitals.tempC));
        if (d.careLog.vitals.pulseBpm) setPulseBpm(String(d.careLog.vitals.pulseBpm));
        if (d.careLog.vitals.spo2Pct) setSpo2Pct(String(d.careLog.vitals.spo2Pct));
      }
    }
    const initMeds: Record<string, 'REMINDED' | 'OBSERVED' | 'ADMINISTERED_AS_PRESCRIBED' | 'REFUSED'> = {};
    for (const m of d?.careRequest.elderProfile?.medicineSchedules || []) {
      initMeds[m.id] = 'REMINDED';
    }
    setMedStatuses(initMeds);
  }, []);

  useEffect(() => {
    if (shiftId) loadShiftLog(shiftId);
  }, [loadShiftLog, shiftId]);

  const buildPayload = () => ({
    meals: { breakfast, lunch },
    hydrationMl: Number(hydrationMl) || 0,
    mood,
    mobilityNotes,
    hygieneCompleted,
    activities,
    vitals: {
      bpSystolic: bpSystolic ? Number(bpSystolic) : undefined,
      bpDiastolic: bpDiastolic ? Number(bpDiastolic) : undefined,
      sugarMgDl: sugarMgDl ? Number(sugarMgDl) : undefined,
      tempC: tempC ? Number(tempC) : undefined,
      pulseBpm: pulseBpm ? Number(pulseBpm) : undefined,
      spo2Pct: spo2Pct ? Number(spo2Pct) : undefined,
    },
    medicines: (shiftDetail?.careRequest.elderProfile?.medicineSchedules || []).map((m) => ({
      scheduleId: m.id,
      name: m.name,
      status: medStatuses[m.id] || 'REMINDED',
    })),
    notes: [notes.trim(), unusualNotes.trim() ? `Anything Unusual: ${unusualNotes.trim()}` : ''].filter(Boolean).join('\n'),
    oneThingSaid: oneThingSaid.trim() || undefined,
    voiceSummaryUrl: shiftDetail?.careRequest.elderProfile?.consentRecord?.allowVoiceNote ? voiceSummaryUrl.trim() || undefined : undefined,
    photoUrls: shiftDetail?.careRequest.elderProfile?.consentRecord?.allowPhoto && photoUrl.trim() ? [photoUrl.trim()] : [],
    checklistSnapshot: checklist.filter((c) => c.status === 'DONE').map((c) => ({ id: c.id, title: c.title })),
  });

  const isPlan3NurseShift =
    shiftDetail?.careRequest.planCode === 'HOME_NURSE_DAY' ||
    shiftDetail?.careRequest.planCode === 'HOME_NURSE_LIVE_IN' ||
    (shiftDetail?.careRequest.serviceTypes || []).some(
      (s) => s.toLowerCase().includes('nurse assistance') || s.toLowerCase().includes('plan 3'),
    );
  const allowPhoto = Boolean(shiftDetail?.careRequest.elderProfile?.consentRecord?.allowPhoto);
  const allowVoice = Boolean(shiftDetail?.careRequest.elderProfile?.consentRecord?.allowVoiceNote);

  const completeChecklistTask = async (itemId: string) => {
    await apiFetch(`/partner/checklist/${itemId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ shiftId }),
    });
    showToast({ title: 'Family Checklist Item Completed', tone: 'success' });
    loadShiftLog(shiftId);
  };

  const handleSave = async (submit: boolean) => {
    if (!shiftId) return;
    setBusy(true);
    try {
      const endpoint = submit ? `/partner/shifts/${shiftId}/care-log/submit` : `/partner/shifts/${shiftId}/care-log/draft`;
      const method = submit ? 'POST' : 'PUT';
      const res = await apiFetch<{ vitalAlert?: { isAbnormal: boolean; abnormalFlags: string[] } }>(endpoint, {
        method,
        body: JSON.stringify(buildPayload()),
      });
      if (res.vitalAlert?.isAbnormal) {
        showToast({
          title: 'Care Log Submitted + Abnormal Vitals Alert',
          description: res.vitalAlert.abnormalFlags.join('; '),
          tone: 'danger',
        });
      } else {
        showToast({
          title: submit ? 'Care Log Submitted' : 'Draft Saved',
          description: submit ? 'You may now check out on completion.' : 'Autosave stored cleanly.',
          tone: 'success',
        });
      }
      loadShiftLog(shiftId);
    } catch (err) {
      showToast({ title: 'Care Log Error', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Daily Care Log & Vitals</h1>
        <p className="text-body text-neutral-600">
          Record meals, medicine checklist, vitals, hygiene, and notes. Readings outside normal ranges raise automatic safety incidents.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} />
      ) : shifts.length === 0 ? (
        <EmptyState title="No shifts available" description="Care logs become available once shifts are scheduled." />
      ) : (
        <div className="border border-neutral-200 bg-white p-6 space-y-6">
          <label className="block text-body font-medium">
            Shift
            <select
              value={shiftId}
              onChange={(e) => setShiftId(e.target.value)}
              className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
            >
              {shifts.map((s) => (
                <option key={s.id} value={s.id}>
                  {new Date(s.date).toLocaleDateString()} — {s.careRequest.title}
                </option>
              ))}
            </select>
          </label>

          {shiftDetail?.careRequest.elderProfile && (
            <div className="border border-neutral-200 bg-neutral-50 p-4 space-y-3">
              <p className="font-semibold">
                Medicines for {shiftDetail.careRequest.elderProfile.name}
              </p>
              {shiftDetail.careRequest.elderProfile.medicineSchedules.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2">
                  <span className="text-body">
                    <strong>{m.name}</strong> ({m.dosage} · {m.timesOfDay.join(', ')})
                  </span>
                  <select
                    aria-label={`Medicine status ${m.name}`}
                    value={medStatuses[m.id] || 'REMINDED'}
                    onChange={(e) =>
                      setMedStatuses((prev) => ({
                        ...prev,
                        [m.id]: e.target.value as 'REMINDED' | 'OBSERVED' | 'ADMINISTERED_AS_PRESCRIBED' | 'REFUSED',
                      }))
                    }
                    className="min-h-[40px] border border-neutral-300 bg-white px-3 text-caption font-semibold"
                  >
                    <option value="REMINDED">Reminded</option>
                    <option value="OBSERVED">Observed Taken</option>
                    {isPlan3NurseShift && (
                      <option value="ADMINISTERED_AS_PRESCRIBED">Administered as Prescribed (Plan 3 Nurse)</option>
                    )}
                    <option value="REFUSED">Refused</option>
                  </select>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input label="Systolic BP (mmHg)" type="number" value={bpSystolic} onChange={(e) => setBpSystolic(e.target.value)} />
            <Input label="Diastolic BP (mmHg)" type="number" value={bpDiastolic} onChange={(e) => setBpDiastolic(e.target.value)} />
            <Input label="Blood Sugar (mg/dL)" type="number" value={sugarMgDl} onChange={(e) => setSugarMgDl(e.target.value)} />
            <Input label="Temperature (°C)" type="number" step="0.1" value={tempC} onChange={(e) => setTempC(e.target.value)} />
            <Input label="Pulse (bpm)" type="number" value={pulseBpm} onChange={(e) => setPulseBpm(e.target.value)} />
            <Input label="SpO2 (%)" type="number" value={spo2Pct} onChange={(e) => setSpo2Pct(e.target.value)} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Breakfast Summary" value={breakfast} onChange={(e) => setBreakfast(e.target.value)} placeholder="e.g. Idli & warm milk" />
            <Input label="Lunch Summary" value={lunch} onChange={(e) => setLunch(e.target.value)} placeholder="e.g. Rice, dal & vegetables" />
            <Input label="Hydration (ml)" type="number" value={hydrationMl} onChange={(e) => setHydrationMl(e.target.value)} />
            <Input label="Mood" value={mood} onChange={(e) => setMood(e.target.value)} />
          </div>

          <Input label="Mobility & Walking Observations" value={mobilityNotes} onChange={(e) => setMobilityNotes(e.target.value)} />
          <Input label="Activities" value={activities} onChange={(e) => setActivities(e.target.value)} />
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={hygieneCompleted} onChange={(e) => setHygieneCompleted(e.target.checked)} className="h-4 w-4 accent-primary-700" />
            <span>Bathing & Personal Hygiene Completed</span>
          </label>
          {checklist.length > 0 && (
            <div className="border border-neutral-200 bg-neutral-50 p-4 space-y-2.5">
              <p className="font-semibold text-neutral-950">Family Checklist Requests ({checklist.length})</p>
              {checklist.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-2 text-body-sm">
                  <span>
                    <strong>{c.title}</strong> ({c.category}) {c.carryOverCount > 0 ? `· Carried over ${c.carryOverCount}x` : ''}
                  </span>
                  {c.status === 'DONE' ? (
                    <span className="text-caption font-semibold text-emerald-700">✓ Done</span>
                  ) : (
                    <Button type="button" size="md" variant="secondary" onClick={() => completeChecklistTask(c.id)}>
                      Mark Done
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}

          <Input label="One Thing Elder Shared Today (Warm Story for Family)" value={oneThingSaid} onChange={(e) => setOneThingSaid(e.target.value)} placeholder="e.g. Enjoyed listening to old classical songs over evening tea" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-neutral-200 bg-neutral-50 p-4">
            <div>
              <Input
                label="Visit Photo URL (DPDP Consent Gate)"
                value={photoUrl}
                disabled={!allowPhoto}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder={allowPhoto ? 'https://... or /uploads/...' : 'Blocked — elder photo consent not granted'}
              />
              <p className="text-caption text-neutral-500 mt-1">
                Photo Consent: <strong>{allowPhoto ? 'GRANTED' : 'DENIED (locked)'}</strong>
              </p>
            </div>
            <div>
              <Input
                label="Weekly Voice Summary Reference (DPDP Consent Gate)"
                value={voiceSummaryUrl}
                disabled={!allowVoice}
                onChange={(e) => setVoiceSummaryUrl(e.target.value)}
                placeholder={allowVoice ? 'https://... or /uploads/...' : 'Blocked — elder voice consent not granted'}
              />
              <p className="text-caption text-neutral-500 mt-1">
                Voice Consent: <strong>{allowVoice ? 'GRANTED (Summary Only)' : 'DENIED (locked)'}</strong>
              </p>
            </div>
          </div>
          <Input label="Anything Unusual? (Scam call, fall risk, appetite drop, or mood shift)" value={unusualNotes} onChange={(e) => setUnusualNotes(e.target.value)} placeholder="Leave blank if visit was routine; describe any safety concern otherwise" />
          <Textarea label="Clinical & Shift Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />

          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" leftIcon={<Save className="h-4 w-4" />} onClick={() => handleSave(false)} disabled={busy}>
              Save Draft
            </Button>
            <Button leftIcon={<Send className="h-4 w-4" />} onClick={() => handleSave(true)} loading={busy}>
              Submit Care Log
            </Button>
          </div>
          {shiftDetail?.careLog && !shiftDetail.careLog.isDraft && (
            <p className="text-caption text-primary-700 flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4" /> Submitted cleanly (edits allowed within 30 minutes of submission).
            </p>
          )}
        </div>
      )}
    </PartnerShell>
  );
}

export default function PartnerCareLogPage() {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <PartnerCareLogContent />
    </Suspense>
  );
}
