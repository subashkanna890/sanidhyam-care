'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { MapPin, Phone } from 'lucide-react';
import { EmptyState, ErrorState, PartnerShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { apiFetch } from '@/lib/api';

interface ActiveClient {
  id: string;
  title: string;
  city: string;
  serviceAddress: string;
  latitude?: number | null;
  longitude?: number | null;
  scheduleType: string;
  status: string;
  requesterUser: { id: string; fullName: string; phone?: string | null };
  elderProfile?: {
    id: string;
    name: string;
    age: number;
    gender: string;
    healthSummary: string;
    mobilityLevel: string;
    allergies?: string | null;
    dietNotes?: string | null;
    emergencyContact: string;
    medicineSchedules: { id: string; name: string; dosage: string; timesOfDay: string[] }[];
  } | null;
}

export default function PartnerClientsPage() {
  const [clients, setClients] = useState<ActiveClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setClients(await apiFetch<ActiveClient[]>('/partner/clients'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load active clients.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">My Clients & Elder Care Plans</h1>
        <p className="text-body text-neutral-600">
          Full health conditions, allergies, diet, medicine schedules, and home directions for your active assignments.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : clients.length === 0 ? (
        <EmptyState title="No active clients yet" description="Accept an assignment offer to unlock elder care plans." actionLabel="Check Offers" actionHref="/partner/offers" />
      ) : (
        <div className="space-y-6">
          {clients.map((c) => (
            <div key={c.id} className="border border-neutral-200 bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-h5 font-semibold">{c.title}</h2>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-caption text-neutral-600">
                    Family: {c.requesterUser.fullName} · {c.scheduleType}
                  </p>
                  <p className="text-caption text-neutral-500 flex items-center gap-1.5 mt-1">
                    <MapPin className="h-4 w-4 text-primary-700" /> {c.serviceAddress}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {c.latitude && c.longitude && (
                    <a
                      href={`https://www.openstreetmap.org/directions?to=${c.latitude},${c.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[42px] items-center border border-primary-700 px-3.5 text-caption font-semibold text-primary-700 hover:bg-primary-50"
                    >
                      Get Directions →
                    </a>
                  )}
                  {c.requesterUser.phone && (
                    <a
                      href={`tel:${c.requesterUser.phone}`}
                      className="inline-flex min-h-[42px] items-center gap-1.5 border border-neutral-300 px-3.5 text-caption font-semibold hover:bg-neutral-50"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call Family
                    </a>
                  )}
                  <Link
                    href="/partner/incidents"
                    className="inline-flex min-h-[42px] items-center border border-danger-border px-3.5 text-caption font-semibold text-danger-main hover:bg-danger-light/30"
                  >
                    Report Incident
                  </Link>
                </div>
              </div>

              {c.elderProfile && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-body">
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Elder: {c.elderProfile.name} ({c.elderProfile.age} yrs · {c.elderProfile.gender})
                    </p>
                    <p className="text-neutral-700">{c.elderProfile.healthSummary}</p>
                    <p className="text-caption text-neutral-600">Mobility: {c.elderProfile.mobilityLevel}</p>
                    <p className="text-caption text-neutral-600">Allergies: {c.elderProfile.allergies || 'None'}</p>
                    <p className="text-caption text-neutral-600">Diet: {c.elderProfile.dietNotes || 'Standard'}</p>
                    <p className="text-caption text-danger-main font-medium">
                      Emergency Contact: {c.elderProfile.emergencyContact}
                    </p>
                  </div>
                  <div className="border border-neutral-200 bg-neutral-50 p-4 space-y-2">
                    <p className="text-caption font-semibold uppercase tracking-wider text-neutral-600">
                      Medicine Schedule ({c.elderProfile.medicineSchedules.length})
                    </p>
                    {c.elderProfile.medicineSchedules.map((m) => (
                      <div key={m.id} className="text-caption border-b border-neutral-200 pb-1.5">
                        <strong>{m.name}</strong> ({m.dosage}) · Times: {m.timesOfDay.join(', ')}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </PartnerShell>
  );
}
