'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pill, PlusCircle, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface ChecklistRow {
  id: string;
  title: string;
  category: string;
  status: string;
  carryOverCount: number;
}

interface FamilyInviteRow {
  id: string;
  fullName: string;
  email: string;
  relationship: string;
  accessLevel: string;
}

interface ConsentPayload {
  allowPhoto: boolean;
  allowVoiceNote: boolean;
  allowFamilySharing: boolean;
  allowMemoryBook: boolean;
  allowCircleGallery: boolean;
  history?: { at: string; source?: string; allowPhoto?: boolean; allowVoiceNote?: boolean; allowFamilySharing?: boolean }[] | null;
}

interface ElderRow {
  id: string;
  name: string;
  age: number;
  gender: string;
  healthSummary: string;
  mobilityLevel: string;
  allergies?: string | null;
  dietNotes?: string | null;
  preferredLanguage?: string | null;
  doctorName?: string | null;
  hospitalName?: string | null;
  emergencyContact: string;
  medicineSchedules: { id: string; name: string; dosage: string; timesOfDay: string[]; instructions?: string | null }[];
}

export default function RequesterEldersPage() {
  const { showToast } = useToast();
  const [elders, setElders] = useState<ElderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [age, setAge] = useState('76');
  const [gender, setGender] = useState('Female');
  const [healthSummary, setHealthSummary] = useState('');
  const [mobilityLevel, setMobilityLevel] = useState('Walker Assisted');
  const [allergies, setAllergies] = useState('');
  const [dietNotes, setDietNotes] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [busy, setBusy] = useState(false);

  const [medDrafts, setMedDrafts] = useState<Record<string, { name: string; dosage: string; time: string }>>({});
  const [checklistsByElder, setChecklistsByElder] = useState<Record<string, ChecklistRow[]>>({});
  const [invitesByElder, setInvitesByElder] = useState<Record<string, FamilyInviteRow[]>>({});
  const [consentsByElder, setConsentsByElder] = useState<Record<string, ConsentPayload>>({});
  const [taskDrafts, setTaskDrafts] = useState<Record<string, string>>({});
  const [inviteDrafts, setInviteDrafts] = useState<
    Record<string, { fullName: string; email: string; relationship: string; accessLevel: 'VIEW_ONLY' | 'VIEW_AND_CHECKLIST' | 'BILLING_SPLIT' }>
  >({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<ElderRow[]>('/requester/elders');
      setElders(list);
      const clMap: Record<string, ChecklistRow[]> = {};
      const invMap: Record<string, FamilyInviteRow[]> = {};
      const conMap: Record<string, ConsentPayload> = {};
      await Promise.all(
        list.map(async (el) => {
          const [cl, inv, con] = await Promise.all([
            apiFetch<ChecklistRow[]>(`/requester/elders/${el.id}/checklist`).catch(() => []),
            apiFetch<FamilyInviteRow[]>(`/requester/elders/${el.id}/family-members`).catch(() => []),
            apiFetch<ConsentPayload>(`/privacy/consents/${el.id}`).catch(() => ({
              allowPhoto: false,
              allowVoiceNote: false,
              allowFamilySharing: true,
              allowMemoryBook: false,
              allowCircleGallery: false,
              history: [],
            })),
          ]);
          clMap[el.id] = cl;
          invMap[el.id] = inv;
          conMap[el.id] = con;
        }),
      );
      setChecklistsByElder(clMap);
      setInvitesByElder(invMap);
      setConsentsByElder(conMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load elder profiles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const addElder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch('/requester/elders', {
        method: 'POST',
        body: JSON.stringify({
          name,
          age: Number(age) || 75,
          gender,
          healthSummary,
          mobilityLevel,
          allergies,
          dietNotes,
          emergencyContact,
        }),
      });
      setName('');
      setHealthSummary('');
      setAllergies('');
      setDietNotes('');
      setEmergencyContact('');
      showToast({ title: 'Elder Profile Saved', description: 'Ready to attach to Care Requests.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Save failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const addMedicine = async (elderId: string) => {
    const draft = medDrafts[elderId];
    if (!draft?.name || !draft?.dosage) return;
    await apiFetch(`/requester/elders/${elderId}/medicines`, {
      method: 'POST',
      body: JSON.stringify({
        name: draft.name,
        dosage: draft.dosage,
        timesOfDay: [draft.time || '08:30'],
      }),
    });
    setMedDrafts((prev) => ({ ...prev, [elderId]: { name: '', dosage: '', time: '08:30' } }));
    showToast({ title: 'Medicine Added', description: 'Sanidhyam Companions will see reminder times in their shift checklist.', tone: 'success' });
    load();
  };

  const addChecklistTask = async (elderId: string) => {
    const title = (taskDrafts[elderId] || '').trim();
    if (title.length < 2) return;
    await apiFetch(`/requester/elders/${elderId}/checklist`, {
      method: 'POST',
      body: JSON.stringify({ title, category: 'FAMILY_TASK' }),
    });
    setTaskDrafts((p) => ({ ...p, [elderId]: '' }));
    showToast({ title: 'Family Checklist Task Added', description: 'Companion will see this during the next visit.', tone: 'success' });
    load();
  };

  const deleteChecklistTask = async (id: string) => {
    await apiFetch(`/requester/checklist/${id}`, { method: 'DELETE' });
    load();
  };

  const inviteFamily = async (elderId: string) => {
    const d = inviteDrafts[elderId];
    if (!d?.fullName || !d?.email) return;
    await apiFetch(`/requester/elders/${elderId}/family-members`, {
      method: 'POST',
      body: JSON.stringify(d),
    });
    setInviteDrafts((p) => ({ ...p, [elderId]: { fullName: '', email: '', relationship: 'Son / Daughter Abroad', accessLevel: 'VIEW_AND_CHECKLIST' } }));
    showToast({ title: 'Overseas Family Member Invited', tone: 'success' });
    load();
  };

  const toggleConsent = async (elderId: string, field: keyof Omit<ConsentPayload, 'history'>, value: boolean) => {
    const current = consentsByElder[elderId] || {
      allowPhoto: false,
      allowVoiceNote: false,
      allowFamilySharing: true,
      allowMemoryBook: false,
      allowCircleGallery: false,
    };
    const next = { ...current, [field]: value };
    await apiFetch(`/privacy/consents/${elderId}`, {
      method: 'PUT',
      body: JSON.stringify({
        allowPhoto: next.allowPhoto,
        allowVoiceNote: next.allowVoiceNote,
        allowFamilySharing: next.allowFamilySharing,
        allowMemoryBook: next.allowMemoryBook,
        allowCircleGallery: next.allowCircleGallery,
        elderConfirmedVerbally: true,
      }),
    });
    showToast({ title: 'DPDP Privacy Consent Saved', tone: 'success' });
    load();
  };

  const archiveElder = async (id: string) => {
    await apiFetch(`/requester/elders/${id}`, { method: 'PATCH', body: JSON.stringify({ archived: true }) });
    showToast({ title: 'Elder Archived', description: 'Removed from active profiles.', tone: 'info' });
    load();
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Elder Profiles & Medicine Schedules</h1>
        <p className="text-body text-neutral-600">
          Maintain accurate medical conditions, mobility needs, allergies, diet instructions, and daily medication times.
        </p>
      </div>

      <form onSubmit={addElder} className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-primary-700" /> Add Elder Profile
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Elder Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Age (50+)" type="number" min={50} value={age} onChange={(e) => setAge(e.target.value)} required />
          <label className="block text-body font-medium">
            Gender
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input label="Mobility Level" value={mobilityLevel} onChange={(e) => setMobilityLevel(e.target.value)} required />
          <Input label="Emergency Contact Phone" value={emergencyContact} onChange={(e) => setEmergencyContact(e.target.value)} required />
          <Input label="Allergies" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="e.g. Penicillin, peanuts" />
          <Input label="Dietary Notes" value={dietNotes} onChange={(e) => setDietNotes(e.target.value)} placeholder="e.g. Low-salt diabetic soft meals" />
        </div>
        <Textarea label="Health Conditions Summary" value={healthSummary} onChange={(e) => setHealthSummary(e.target.value)} required />
        <Button type="submit" loading={busy}>Save Elder Profile</Button>
      </form>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : elders.length === 0 ? (
        <EmptyState title="No elder profiles yet" description="Add your parent or elder above before submitting a Care Request." />
      ) : (
        <div className="space-y-6">
          {elders.map((elder) => {
            const draft = medDrafts[elder.id] || { name: '', dosage: '', time: '08:30' };
            return (
              <div key={elder.id} className="border border-neutral-200 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-4">
                  <div className="space-y-1">
                    <h3 className="font-display text-h5 font-semibold">
                      {elder.name} ({elder.age} yrs · {elder.gender})
                    </h3>
                    <p className="text-body text-neutral-700">{elder.healthSummary}</p>
                    <p className="text-caption text-neutral-600">
                      Mobility: {elder.mobilityLevel} · Allergies: {elder.allergies || 'None'} · Diet:{' '}
                      {elder.dietNotes || 'Standard'} · Emergency: {elder.emergencyContact}
                    </p>
                  </div>
                  <Button size="md" variant="danger" leftIcon={<Trash2 className="h-4 w-4" />} onClick={() => archiveElder(elder.id)}>
                    Archive
                  </Button>
                </div>

                <div className="space-y-3">
                  <p className="font-semibold text-caption uppercase tracking-wider text-neutral-600 flex items-center gap-1.5">
                    <Pill className="h-4 w-4 text-primary-700" /> Medicine Schedule ({elder.medicineSchedules.length})
                  </p>
                  <div className="divide-y divide-neutral-100">
                    {elder.medicineSchedules.map((m) => (
                      <div key={m.id} className="py-2 text-caption flex justify-between">
                        <span><strong>{m.name}</strong> — {m.dosage}</span>
                        <span className="text-primary-700 font-semibold">{m.timesOfDay.join(', ')}</span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                    <Input
                      placeholder="Medicine name"
                      value={draft.name}
                      onChange={(e) =>
                        setMedDrafts((p) => ({ ...p, [elder.id]: { ...draft, name: e.target.value } }))
                      }
                    />
                    <Input
                      placeholder="Dosage (e.g. 1 tab)"
                      value={draft.dosage}
                      onChange={(e) =>
                        setMedDrafts((p) => ({ ...p, [elder.id]: { ...draft, dosage: e.target.value } }))
                      }
                    />
                    <Input
                      type="time"
                      value={draft.time}
                      onChange={(e) =>
                        setMedDrafts((p) => ({ ...p, [elder.id]: { ...draft, time: e.target.value } }))
                      }
                    />
                    <Button type="button" variant="secondary" onClick={() => addMedicine(elder.id)}>
                      + Add Medicine
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-neutral-200 pt-4">
                  <p className="font-semibold text-caption uppercase tracking-wider text-neutral-600">
                    Family Checklist for Companion Visits ({(checklistsByElder[elder.id] || []).length})
                  </p>
                  <div className="divide-y divide-neutral-100">
                    {(checklistsByElder[elder.id] || []).map((t) => (
                      <div key={t.id} className="py-2 flex items-center justify-between gap-2 text-caption">
                        <span>
                          <strong>{t.title}</strong> · <span className={t.status === 'DONE' ? 'text-emerald-700 font-semibold' : 'text-amber-700'}>{t.status}</span>
                          {t.carryOverCount > 0 ? ` (Carried over ${t.carryOverCount}x)` : ''}
                        </span>
                        <button type="button" onClick={() => deleteChecklistTask(t.id)} className="text-danger-main hover:underline">
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add small task (e.g. Check bathroom grab bar, organise photo album)"
                      value={taskDrafts[elder.id] || ''}
                      onChange={(e) => setTaskDrafts((p) => ({ ...p, [elder.id]: e.target.value }))}
                    />
                    <Button type="button" variant="secondary" onClick={() => addChecklistTask(elder.id)}>
                      + Add Task
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-neutral-200 pt-4">
                  <p className="font-semibold text-caption uppercase tracking-wider text-neutral-600">
                    Overseas Family Access ({(invitesByElder[elder.id] || []).length})
                  </p>
                  <div className="flex flex-wrap gap-2 text-caption">
                    {(invitesByElder[elder.id] || []).map((inv) => (
                      <div key={inv.id} className="border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 flex items-center gap-2">
                        <span>{inv.fullName} ({inv.relationship}) · {inv.accessLevel}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`${window.location.origin}/family/${inv.id}`);
                            showToast({ title: 'Overseas Family Link Copied', description: `/family/${inv.id}`, tone: 'info' });
                          }}
                          className="font-semibold text-primary-700 underline"
                        >
                          Copy Link
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                    <Input
                      placeholder="Sibling / Child Name"
                      value={inviteDrafts[elder.id]?.fullName || ''}
                      onChange={(e) =>
                        setInviteDrafts((p) => ({
                          ...p,
                          [elder.id]: {
                            fullName: e.target.value,
                            email: p[elder.id]?.email || '',
                            relationship: p[elder.id]?.relationship || 'Child Abroad',
                            accessLevel: p[elder.id]?.accessLevel || 'VIEW_AND_CHECKLIST',
                          },
                        }))
                      }
                    />
                    <Input
                      type="email"
                      placeholder="Email"
                      value={inviteDrafts[elder.id]?.email || ''}
                      onChange={(e) =>
                        setInviteDrafts((p) => ({
                          ...p,
                          [elder.id]: {
                            fullName: p[elder.id]?.fullName || '',
                            email: e.target.value,
                            relationship: p[elder.id]?.relationship || 'Child Abroad',
                            accessLevel: p[elder.id]?.accessLevel || 'VIEW_AND_CHECKLIST',
                          },
                        }))
                      }
                    />
                    <select
                      value={inviteDrafts[elder.id]?.accessLevel || 'VIEW_AND_CHECKLIST'}
                      onChange={(e) =>
                        setInviteDrafts((p) => ({
                          ...p,
                          [elder.id]: {
                            fullName: p[elder.id]?.fullName || '',
                            email: p[elder.id]?.email || '',
                            relationship: p[elder.id]?.relationship || 'Child Abroad',
                            accessLevel: e.target.value as 'VIEW_ONLY' | 'VIEW_AND_CHECKLIST' | 'BILLING_SPLIT',
                          },
                        }))
                      }
                      className="min-h-[42px] border border-neutral-300 bg-white px-2 text-caption"
                    >
                      <option value="VIEW_AND_CHECKLIST">View + Add Checklist</option>
                      <option value="VIEW_ONLY">View Reports Only</option>
                      <option value="BILLING_SPLIT">Sibling Billing Split</option>
                    </select>
                    <Button type="button" variant="secondary" onClick={() => inviteFamily(elder.id)}>
                      Invite Family Member
                    </Button>
                  </div>
                </div>

                <div className="space-y-3 border-t border-neutral-200 pt-4">
                  <p className="font-semibold text-caption uppercase tracking-wider text-neutral-600">
                    India DPDP Act Consent & Audit Trail (Draft — To Be Reviewed by Lawyer)
                  </p>
                  {(() => {
                    const con = consentsByElder[elder.id];
                    if (!con) return null;
                    return (
                      <div className="space-y-2 text-body-sm">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {(
                            [
                              ['allowPhoto', 'Weekly Visit Photos'],
                              ['allowVoiceNote', 'Short Voice Summary'],
                              ['allowFamilySharing', 'Share With Named Overseas Family'],
                              ['allowMemoryBook', 'Yearly Memory Book Stories'],
                              ['allowCircleGallery', 'Sanidhyam Circle Photos'],
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key} className="flex items-center gap-2 border border-neutral-200 bg-neutral-50 px-3 py-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(con[key])}
                                onChange={(e) => toggleConsent(elder.id, key, e.target.checked)}
                                className="h-4 w-4 accent-primary-700"
                              />
                              <span className="text-caption font-medium">{label}</span>
                            </label>
                          ))}
                        </div>
                        {Array.isArray(con.history) && con.history.length > 0 && (
                          <p className="text-caption text-neutral-500">
                            Latest consent record: {new Date(con.history[con.history.length - 1].at).toLocaleString('en-IN')} ({con.history.length} revision{con.history.length > 1 ? 's' : ''})
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </RequesterShell>
  );
}
