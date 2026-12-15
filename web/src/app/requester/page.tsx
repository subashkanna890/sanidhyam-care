'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, PlusCircle, ShieldCheck } from 'lucide-react';
import { Badge, Button, Input, Logo, Textarea, useToast } from '@/components/ui';
import { ApiError, AuthUser, apiFetch } from '@/lib/api';

interface RequesterDashboardData {
  user: AuthUser;
  profile: {
    city: string;
    serviceAddress?: string | null;
    elders: { id: string; name: string; age: number; healthSummary: string; mobilityLevel: string }[];
  } | null;
  requests: {
    id: string;
    title: string;
    city: string;
    scheduleType: string;
    status: string;
    assignedPartner?: { fullName: string; phone?: string | null } | null;
  }[];
  notifications: { id: string; title: string; body: string }[];
}

export default function RequesterPortalPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [data, setData] = useState<RequesterDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [serviceAddress, setServiceAddress] = useState('');
  const [scheduleType, setScheduleType] = useState('Day Shift (8 AM – 6 PM)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(() => {
    apiFetch<RequesterDashboardData>('/requester/dashboard')
      .then(setData)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          router.replace('/login');
          return;
        }
        showToast({
          title: 'Failed to load Care Requester portal',
          description: err instanceof Error ? err.message : 'Please try again.',
          tone: 'danger',
        });
      })
      .finally(() => setLoading(false));
  }, [router, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/requester/requests', {
        method: 'POST',
        body: JSON.stringify({
          title,
          serviceTypes: ['Elderly Companionship'],
          city: data?.profile?.city || 'Thiruvananthapuram',
          scheduleType,
          serviceAddress: serviceAddress || data?.profile?.serviceAddress || 'Thiruvananthapuram',
          notes,
        }),
      });
      setTitle('');
      setNotes('');
      showToast({ title: 'Care Request submitted', description: 'Admin coordinator notified.', tone: 'success' });
      loadData();
    } catch (err) {
      showToast({
        title: 'Submission failed',
        description: err instanceof Error ? err.message : 'Check fields and retry.',
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center font-display text-h5">
        Loading Care Requester Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-[1320px] px-6 lg:px-12 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo variant="full" theme="light" height={44} />
            <Badge tone="info">Care Requester Portal</Badge>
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
            <p className="text-caption uppercase tracking-widest text-primary-700 font-semibold">Verified Family</p>
            <h1 className="font-display text-h2 font-light">Welcome, {data?.user.fullName}</h1>
          </div>
          <span className="inline-flex items-center gap-2 border border-primary-700 px-4 py-2 text-caption font-semibold text-primary-700">
            <ShieldCheck className="h-4 w-4" /> Status: {data?.user.status}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <section className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-h4 font-normal">My Care Requests ({data?.requests.length ?? 0})</h2>
            {data?.requests.length === 0 ? (
              <div className="border border-neutral-200 bg-white p-8 text-neutral-500">
                No care requests submitted yet. Use the form on the right to request a Care Partner.
              </div>
            ) : (
              <div className="space-y-4">
                {data?.requests.map((req) => (
                  <div key={req.id} className="border border-neutral-200 bg-white p-6 space-y-2">
                    <div className="flex items-center justify-between gap-4">
                      <h3 className="font-display text-h5 font-semibold">{req.title}</h3>
                      <Badge tone="info">{req.status}</Badge>
                    </div>
                    <p className="text-body text-neutral-600">
                      {req.city} · {req.scheduleType}
                    </p>
                    <p className="text-caption text-neutral-500">
                      Assigned Care Partner: {req.assignedPartner?.fullName || 'Pending coordinator assignment'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <form
            onSubmit={handleSubmitRequest}
            className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4 h-fit"
          >
            <h2 className="font-display text-h4 font-normal flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-primary-700" /> New Care Request
            </h2>
            <Input
              label="Care Request Title"
              placeholder="Morning companionship & medication support"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <Input
              label="Schedule"
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value)}
              required
            />
            <Input
              label="Home Address"
              placeholder="House / Street / Landmark"
              value={serviceAddress}
              onChange={(e) => setServiceAddress(e.target.value)}
              required
            />
            <Textarea
              label="Care Notes"
              placeholder="Specific medical needs, languages, or daily timings"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button type="submit" loading={submitting} className="w-full">
              Submit Request
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
}
