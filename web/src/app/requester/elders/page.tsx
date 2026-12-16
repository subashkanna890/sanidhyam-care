'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Pill, PlusCircle, Trash2 } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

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

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setElders(await apiFetch<ElderRow[]>('/requester/elders'));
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
    showToast({ title: 'Medicine Added', description: 'Care Partners will see this in their shift checklist.', tone: 'success' });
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
              </div>
            );
          })}
        </div>
      )}
    </RequesterShell>
  );
}
