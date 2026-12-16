'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

const SERVICE_OPTIONS = [
  'Elderly Companionship',
  'Personal Care & Hygiene',
  'Mobility & Fall Prevention',
  'Medication Reminders',
  'Home Nursing Support',
  'Dementia & Alzheimer Care',
  'Post-Surgery Recovery Care',
  'Night Attendant',
  'Physiotherapy Assistance',
  'Meal Preparation & Feeding Help',
  'Palliative & Comfort Care',
];

interface ElderOpt {
  id: string;
  name: string;
  age: number;
}

interface ReqItem {
  id: string;
  title: string;
  city: string;
  scheduleType: string;
  status: string;
  isDraft: boolean;
  serviceTypes: string[];
  elderProfile?: { name: string } | null;
  assignedPartner?: { fullName: string } | null;
}

export default function RequesterRequestsPage() {
  const { showToast } = useToast();
  const [elders, setElders] = useState<ElderOpt[]>([]);
  const [requests, setRequests] = useState<ReqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [elderProfileId, setElderProfileId] = useState('');
  const [title, setTitle] = useState('');
  const [services, setServices] = useState<string[]>(['Elderly Companionship']);
  const [city, setCity] = useState('Thiruvananthapuram');
  const [urgency, setUrgency] = useState('NORMAL');
  const [scheduleType, setScheduleType] = useState('Full-Time Day Shift (9 AM – 6 PM)');
  const [shiftStartTime, setShiftStartTime] = useState('09:00');
  const [shiftEndTime, setShiftEndTime] = useState('18:00');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [latitude, setLatitude] = useState('8.5008');
  const [longitude, setLongitude] = useState('76.9612');
  const [languagePref, setLanguagePref] = useState('Malayalam');
  const [genderPref, setGenderPref] = useState('Female');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [e, r] = await Promise.all([
        apiFetch<ElderOpt[]>('/requester/elders'),
        apiFetch<ReqItem[]>('/requester/requests'),
      ]);
      setElders(e);
      if (e[0] && !elderProfileId) setElderProfileId(e[0].id);
      setRequests(r);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load care requests.');
    } finally {
      setLoading(false);
    }
  }, [elderProfileId]);

  useEffect(() => {
    load();
  }, [load]);

  const pinCurrentGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude.toFixed(5));
      setLongitude(pos.coords.longitude.toFixed(5));
      showToast({ title: 'Home Coordinates Pinned', description: 'GPS geofence center updated.', tone: 'success' });
    });
  };

  const submitWizard = async (isDraft: boolean) => {
    setBusy(true);
    try {
      await apiFetch('/requester/requests', {
        method: 'POST',
        body: JSON.stringify({
          elderProfileId: elderProfileId || undefined,
          title,
          serviceTypes: services,
          city,
          urgency,
          scheduleType,
          shiftStartTime,
          shiftEndTime,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
          serviceAddress,
          latitude: Number(latitude) || undefined,
          longitude: Number(longitude) || undefined,
          languagePref,
          genderPref,
          notes,
          isDraft,
        }),
      });
      setTitle('');
      setNotes('');
      setStep(1);
      showToast({
        title: isDraft ? 'Saved as Draft' : 'Care Request Submitted',
        description: isDraft ? 'Finish anytime.' : 'Admin coordinator will match a verified Care Partner.',
        tone: 'success',
      });
      load();
    } catch (err) {
      showToast({ title: 'Submission failed', description: err instanceof Error ? err.message : 'Check fields', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Care Requests & Wizard</h1>
        <p className="text-body text-neutral-600">
          Submit a new elder care requirement with pinned home GPS geofence or manage your active care plans.
        </p>
      </div>

      {/* Multi-step Wizard */}
      <div className="border border-neutral-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 pb-4">
          <h2 className="font-display text-h5 font-semibold">New Care Request — Step {step} of 3</h2>
          <div className="flex gap-2">
            {[1, 2, 3].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setStep(n as 1 | 2 | 3)}
                className={`h-9 px-3 text-caption font-semibold ${
                  step === n ? 'bg-primary-700 text-white' : 'border border-neutral-300'
                }`}
              >
                {n === 1 ? '1. Elder & Services' : n === 2 ? '2. Schedule' : '3. Address & Preferences'}
              </button>
            ))}
          </div>
        </div>

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Request Title" placeholder="e.g. Daytime Mobility Support for Amma" value={title} onChange={(e) => setTitle(e.target.value)} required />
              <label className="block text-body font-medium">
                Elder
                <select
                  value={elderProfileId}
                  onChange={(e) => setElderProfileId(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="">Select Elder...</option>
                  {elders.map((e) => (
                    <option key={e.id} value={e.id}>{e.name} ({e.age} yrs)</option>
                  ))}
                </select>
              </label>
            </div>
            <div>
              <p className="text-body font-medium mb-2">Old-Age Services Needed</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {SERVICE_OPTIONS.map((svc) => {
                  const selected = services.includes(svc);
                  return (
                    <label key={svc} className="flex items-center gap-2 border border-neutral-200 p-2.5 cursor-pointer hover:bg-neutral-50 text-caption">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={() =>
                          setServices((prev) =>
                            prev.includes(svc) ? prev.filter((x) => x !== svc) : [...prev, svc],
                          )
                        }
                        className="h-4 w-4 accent-primary-700"
                      />
                      <span>{svc}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={() => setStep(2)}>Next: Schedule →</Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input label="Schedule Label" value={scheduleType} onChange={(e) => setScheduleType(e.target.value)} />
              <Input label="Shift Start Time" type="time" value={shiftStartTime} onChange={(e) => setShiftStartTime(e.target.value)} />
              <Input label="Shift End Time" type="time" value={shiftEndTime} onChange={(e) => setShiftEndTime(e.target.value)} />
              <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <label className="block text-body font-medium">
                Urgency
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="URGENT">Urgent</option>
                </select>
              </label>
            </div>
            <div className="flex justify-between">
              <Button variant="secondary" onClick={() => setStep(1)}>← Back</Button>
              <Button onClick={() => setStep(3)}>Next: Address & Submit →</Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
              <Input label="Home Service Address" value={serviceAddress} onChange={(e) => setServiceAddress(e.target.value)} placeholder="House / Street / Landmark" required />
              <Input label="Home Latitude (Geofence Center)" value={latitude} onChange={(e) => setLatitude(e.target.value)} />
              <Input label="Home Longitude (Geofence Center)" value={longitude} onChange={(e) => setLongitude(e.target.value)} />
              <Input label="Language Preference" value={languagePref} onChange={(e) => setLanguagePref(e.target.value)} />
              <Input label="Gender Preference" value={genderPref} onChange={(e) => setGenderPref(e.target.value)} />
            </div>
            <Button type="button" variant="secondary" leftIcon={<MapPin className="h-4 w-4" />} onClick={pinCurrentGps}>
              Use My Current Location as Home Pin
            </Button>
            <Textarea label="Care Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div className="flex flex-wrap justify-between gap-3">
              <Button variant="secondary" onClick={() => setStep(2)}>← Back</Button>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => submitWizard(true)} disabled={busy}>
                  Save Draft
                </Button>
                <Button onClick={() => submitWizard(false)} loading={busy}>
                  Submit Care Request
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Existing Requests */}
      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : requests.length === 0 ? (
        <EmptyState title="No Care Requests yet" description="Complete the wizard above to request verified senior care." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {requests.map((r) => (
            <div key={r.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/requester/requests/${r.id}`} className="font-display text-h5 font-semibold hover:text-primary-700">
                    {r.title}
                  </Link>
                  <StatusBadge status={r.status} />
                  {r.isDraft && <Badge tone="neutral">DRAFT</Badge>}
                </div>
                <p className="text-caption text-neutral-600">
                  {r.city} · {r.scheduleType} · Care Partner: {r.assignedPartner?.fullName || 'Pending Coordinator Match'}
                </p>
              </div>
              <Link
                href={`/requester/requests/${r.id}`}
                className="inline-flex min-h-[42px] items-center gap-1.5 border border-primary-700 px-4 text-caption font-semibold text-primary-700 hover:bg-primary-50"
              >
                Manage Request <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </RequesterShell>
  );
}
