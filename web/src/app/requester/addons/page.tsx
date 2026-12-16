'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, Stethoscope } from 'lucide-react';
import { EmptyState, RequesterShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface AddonItem {
  id: string;
  code: string;
  name: string;
  category: string;
  defaultPriceInr: number;
  unitLabel: string;
  description: string;
}

interface BookingRow {
  id: string;
  scheduledAt: string;
  totalInr: number;
  status: string;
  paymentStatus: string;
  notes?: string | null;
  addon: { name: string };
  provider?: { fullName: string; phone: string } | null;
}

export default function RequesterAddonsPage() {
  const { showToast } = useToast();
  const [addons, setAddons] = useState<AddonItem[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCode, setSelectedCode] = useState('DOCTOR_VISIT');
  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cat, b] = await Promise.all([
        apiFetch<{ addons: AddonItem[] }>('/plans'),
        apiFetch<BookingRow[]>('/requester/addon-bookings'),
      ]);
      setAddons(cat.addons);
      setBookings(b);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledAt) return;
    setBusy(true);
    try {
      await apiFetch('/requester/addon-bookings', {
        method: 'POST',
        body: JSON.stringify({ addonCode: selectedCode, scheduledAt: new Date(scheduledAt).toISOString(), notes }),
      });
      setNotes('');
      showToast({ title: 'Add-on Visit Requested', description: 'Coordinator will assign your specialist.', tone: 'success' });
      load();
    } finally {
      setBusy(false);
    }
  };

  const payBooking = async (bookingId: string) => {
    const order = await apiFetch<{ paymentRecordId: string; gatewayOrderId: string }>('/requester/payments/razorpay-order', {
      method: 'POST',
      body: JSON.stringify({ addonBookingId: bookingId }),
    });
    await apiFetch('/requester/payments/verify', {
      method: 'POST',
      body: JSON.stringify({
        paymentRecordId: order.paymentRecordId,
        gatewayOrderId: order.gatewayOrderId,
        gatewayPaymentId: `pay_addon_${Date.now()}`,
      }),
    });
    showToast({ title: 'Add-on Payment Confirmed', tone: 'success' });
    load();
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Book Clinical Add-Ons & Escort Visits</h1>
        <p className="text-body text-neutral-600">
          Schedule home visits from Doctors, Nurses, Dietitians, Yoga/Physio therapists, Hospital Escorts, Doctor Escorts, or Festival Visits.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <form onSubmit={submit} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary-700" /> Schedule a Single Visit or Escort
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block text-body font-medium">
                Select Service
                <select value={selectedCode} onChange={(e) => setSelectedCode(e.target.value)} className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body">
                  {addons.map((a) => (
                    <option key={a.id} value={a.code}>
                      {a.name} — ₹{a.defaultPriceInr} ({a.unitLabel})
                    </option>
                  ))}
                </select>
              </label>
              <Input label="Preferred Date & Time" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} required />
            </div>
            <Textarea label="Visit Instructions / Doctor Name / Hospital" value={notes} onChange={(e) => setNotes(e.target.value)} />
            <Button type="submit" loading={busy}>Book Add-On Visit</Button>
          </form>

          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary-700" /> Your Bookings ({bookings.length})
            </h2>
            {bookings.length === 0 ? (
              <EmptyState title="No add-on bookings yet" description="Book a doctor, nurse, nutritionist, or hospital escort above." />
            ) : (
              <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                {bookings.map((b) => (
                  <div key={b.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-neutral-950">{b.addon.name}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <p className="text-caption text-neutral-600">
                        {new Date(b.scheduledAt).toLocaleString('en-IN')} · ₹{b.totalInr} · Payment: {b.paymentStatus}
                        {b.provider ? ` · Specialist: ${b.provider.fullName}` : ''}
                      </p>
                    </div>
                    {b.paymentStatus !== 'PAID' && (
                      <Button size="md" onClick={() => payBooking(b.id)}>Pay ₹{b.totalInr} (Razorpay Test)</Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </RequesterShell>
  );
}
