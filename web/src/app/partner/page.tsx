'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, ShieldCheck } from 'lucide-react';
import { Badge, Button, Logo, useToast } from '@/components/ui';
import { ApiError, AuthUser, apiFetch } from '@/lib/api';

interface PartnerDashboardData {
  user: AuthUser;
  profile: {
    city: string;
    experienceYears: number;
    skills: string[];
    languages: string[];
    availabilityStatus: string;
  } | null;
  assignments: {
    id: string;
    title: string;
    city: string;
    scheduleType: string;
    serviceAddress: string;
    status: string;
    requesterUser: { fullName: string; phone?: string | null };
    elderProfile?: { name: string; age: number; healthSummary: string; mobilityLevel: string } | null;
  }[];
  notifications: { id: string; title: string; body: string; createdAt: string }[];
}

export default function PartnerPortalPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<PartnerDashboardData>('/partner/dashboard')
      .then(setData)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          router.replace('/login');
          return;
        }
        showToast({
          title: 'Failed to load Care Partner portal',
          description: err instanceof Error ? err.message : 'Please try again.',
          tone: 'danger',
        });
      })
      .finally(() => setLoading(false));
  }, [router, showToast]);

  const handleLogout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center font-display text-h5">
        Loading Care Partner Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo variant="full" theme="light" height={44} />
            <Badge tone="success">Care Partner Portal</Badge>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-caption text-neutral-600">{data?.user.email}</span>
            <Button variant="secondary" size="md" leftIcon={<LogOut className="h-4 w-4" />} onClick={handleLogout}>
              Log Out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-6 lg:px-12 py-10 space-y-8">
        <div className="border border-neutral-200 bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-caption uppercase tracking-widest text-primary-700 font-semibold">
              Verified Care Partner
            </p>
            <h1 className="font-display text-h2 font-light">Welcome, {data?.user.fullName}</h1>
            <p className="text-body text-neutral-600">
              {data?.profile?.city} · {data?.profile?.skills.join(', ')}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 border border-primary-700 px-4 py-2 text-caption font-semibold text-primary-700">
            <ShieldCheck className="h-4 w-4" /> Status: {data?.user.status}
          </span>
        </div>

        <section className="space-y-4">
          <h2 className="font-display text-h4 font-normal">Assigned Care Visits ({data?.assignments.length ?? 0})</h2>
          {data?.assignments.length === 0 ? (
            <div className="border border-neutral-200 bg-white p-8 text-neutral-500">
              No visits assigned yet. An admin coordinator will notify you once matched with a family.
            </div>
          ) : (
            <div className="grid gap-4">
              {data?.assignments.map((item) => (
                <div key={item.id} className="border border-neutral-200 bg-white p-6 space-y-2">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-h5 font-semibold">{item.title}</h3>
                    <Badge tone="info">{item.status}</Badge>
                  </div>
                  <p className="text-body text-neutral-600">
                    {item.serviceAddress} · {item.scheduleType}
                  </p>
                  {item.elderProfile && (
                    <p className="text-caption text-neutral-500">
                      Elder: {item.elderProfile.name} ({item.elderProfile.age} yrs, {item.elderProfile.mobilityLevel}) —{' '}
                      {item.elderProfile.healthSummary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
