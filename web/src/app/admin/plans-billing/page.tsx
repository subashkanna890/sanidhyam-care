'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, IndianRupee, Plus, Stethoscope, Tag } from 'lucide-react';
import { AdminShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface PlanRow {
  id: string;
  code: string;
  name: string;
  monthlyPriceInr: number;
  perVisitPriceInr?: number | null;
  directCostInr?: number | null;
  hoursLabel: string;
  active: boolean;
}

interface AddonRow {
  id: string;
  code: string;
  name: string;
  category: string;
  minPriceInr: number;
  maxPriceInr: number;
  defaultPriceInr: number;
  unitLabel: string;
}

interface ProviderRow {
  id: string;
  fullName: string;
  specialty: string;
  phone: string;
  rateInr: number;
  active: boolean;
}

interface DiscountRow {
  id: string;
  code: string;
  label: string;
  partnerOrg?: string | null;
  discountType: string;
  discountValue: number;
  active: boolean;
}

interface SubscriptionRow {
  id: string;
  billingCycle: string;
  status: string;
  totalPayableInr: number;
  gstAmountInr: number;
  plan: { name: string };
  requesterUser: { fullName: string; email: string };
  payments: { id: string; receiptNumber: string; amountInr: number; provider: string; status: string }[];
}

interface AddonBookingRow {
  id: string;
  scheduledAt: string;
  status: string;
  paymentStatus: string;
  totalInr: number;
  addon: { name: string };
  requesterUser: { fullName: string };
  provider?: { id: string; fullName: string } | null;
}

export default function AdminPlansBillingPage() {
  const { showToast } = useToast();
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [addons, setAddons] = useState<AddonRow[]>([]);
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [discounts, setDiscounts] = useState<DiscountRow[]>([]);
  const [subs, setSubs] = useState<SubscriptionRow[]>([]);
  const [bookings, setBookings] = useState<AddonBookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [manualSub, setManualSub] = useState<SubscriptionRow | null>(null);
  const [manualAmt, setManualAmt] = useState('');
  const [manualRef, setManualRef] = useState('');
  const [provModal, setProvModal] = useState(false);
  const [provName, setProvName] = useState('');
  const [provSpec, setProvSpec] = useState('DOCTOR');
  const [provPhone, setProvPhone] = useState('');
  const [provRate, setProvRate] = useState('1250');

  const [codeModal, setCodeModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newVal, setNewVal] = useState('10');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cfg, subList, bookList] = await Promise.all([
        apiFetch<{ plans: PlanRow[]; addons: AddonRow[]; providers: ProviderRow[]; discountCodes: DiscountRow[] }>('/admin/plans-billing'),
        apiFetch<SubscriptionRow[]>('/admin/subscriptions'),
        apiFetch<AddonBookingRow[]>('/admin/addon-bookings'),
      ]);
      setPlans(cfg.plans);
      setAddons(cfg.addons);
      setProviders(cfg.providers);
      setDiscounts(cfg.discountCodes);
      setSubs(subList);
      setBookings(bookList);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const savePlanPrice = async (p: PlanRow) => {
    await apiFetch(`/admin/plans/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ monthlyPriceInr: Number(p.monthlyPriceInr), directCostInr: Number(p.directCostInr || 0) }),
    });
    showToast({ title: `${p.name} pricing updated`, tone: 'success' });
    load();
  };

  const saveAddonPrice = async (a: AddonRow) => {
    await apiFetch(`/admin/addons/${a.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ defaultPriceInr: Number(a.defaultPriceInr) }),
    });
    showToast({ title: `${a.name} rate saved`, tone: 'success' });
    load();
  };

  const recordManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualSub) return;
    await apiFetch('/admin/payments/manual', {
      method: 'POST',
      body: JSON.stringify({
        subscriptionId: manualSub.id,
        amountInr: Number(manualAmt) || manualSub.totalPayableInr,
        paymentRef: manualRef,
      }),
    });
    setManualSub(null);
    setManualRef('');
    showToast({ title: 'Manual payment captured & receipt generated', tone: 'success' });
    load();
  };

  const createProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/providers', {
      method: 'POST',
      body: JSON.stringify({ fullName: provName, specialty: provSpec, phone: provPhone, rateInr: Number(provRate) || 1000 }),
    });
    setProvModal(false);
    setProvName('');
    setProvPhone('');
    showToast({ title: 'Provider added', tone: 'success' });
    load();
  };

  const createDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/discount-codes', {
      method: 'POST',
      body: JSON.stringify({ code: newCode, label: newLabel, partnerOrg: newOrg, discountType: 'PERCENT', discountValue: Number(newVal) || 10 }),
    });
    setCodeModal(false);
    setNewCode('');
    setNewLabel('');
    showToast({ title: 'Discount code created', tone: 'success' });
    load();
  };

  const assignProviderBooking = async (bookingId: string, providerId: string, status: string) => {
    await apiFetch(`/admin/addon-bookings/${bookingId}`, {
      method: 'PATCH',
      body: JSON.stringify({ providerId: providerId || undefined, status }),
    });
    showToast({ title: 'Add-on booking updated', tone: 'success' });
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Plans, Add-On Rates, Discounts & Advance Billing</h1>
        <p className="text-body text-neutral-600">
          Edit plan & provisional clinical add-on prices, manage community association codes, assign doctors/nurses, and record advance payments.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-8">
          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <IndianRupee className="h-5 w-5 text-primary-700" /> Monthly Plan Pricing (Editable)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="border border-neutral-200 p-4 space-y-3">
                  <div>
                    <p className="font-semibold text-neutral-950">{p.name}</p>
                    <p className="text-caption text-neutral-500">{p.hoursLabel}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Monthly Rate (INR)"
                      type="number"
                      value={String(p.monthlyPriceInr)}
                      onChange={(e) =>
                        setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, monthlyPriceInr: Number(e.target.value) } : x)))
                      }
                    />
                    <Input
                      label="Direct Cost Baseline"
                      type="number"
                      value={String(p.directCostInr || 0)}
                      onChange={(e) =>
                        setPlans((prev) => prev.map((x) => (x.id === p.id ? { ...x, directCostInr: Number(e.target.value) } : x)))
                      }
                    />
                  </div>
                  <Button size="md" onClick={() => savePlanPrice(p)}>Save {p.code}</Button>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Clinical Add-Ons & Escort Fees (Provisional Until Finalised)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {addons.map((a) => (
                <div key={a.id} className="border border-neutral-200 p-4 space-y-2">
                  <p className="font-semibold text-neutral-950">{a.name}</p>
                  <p className="text-caption text-neutral-500">{a.unitLabel} (Range: ₹{a.minPriceInr}–₹{a.maxPriceInr})</p>
                  <div className="flex items-end gap-2">
                    <Input
                      label="Active Rate (INR)"
                      type="number"
                      value={String(a.defaultPriceInr)}
                      onChange={(e) =>
                        setAddons((prev) => prev.map((x) => (x.id === a.id ? { ...x, defaultPriceInr: Number(e.target.value) } : x)))
                      }
                    />
                    <Button size="md" onClick={() => saveAddonPrice(a)}>Save</Button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                <Tag className="h-5 w-5 text-primary-700" /> Community Association Discount Codes ({discounts.length})
              </h2>
              <Button size="md" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCodeModal(true)}>New Discount Code</Button>
            </div>
            <div className="divide-y divide-neutral-200">
              {discounts.map((d) => (
                <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                  <span>
                    <strong className="font-mono text-primary-800">{d.code}</strong> — {d.label} ({d.discountValue}% off)
                  </span>
                  <StatusBadge status={d.active ? 'ACTIVE' : 'PAUSED'} />
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                <Stethoscope className="h-5 w-5 text-primary-700" /> Add-On Bookings & Clinical Providers ({bookings.length})
              </h2>
              <Button size="md" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setProvModal(true)}>Add External Provider</Button>
            </div>
            <div className="divide-y divide-neutral-200">
              {bookings.map((b) => (
                <div key={b.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold">{b.addon.name} · {b.requesterUser.fullName}</p>
                    <p className="text-caption text-neutral-600">
                      {new Date(b.scheduledAt).toLocaleString('en-IN')} · ₹{b.totalInr} · {b.paymentStatus}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <select
                      aria-label="Assign clinical provider"
                      defaultValue={b.provider?.id || ''}
                      onChange={(e) => assignProviderBooking(b.id, e.target.value, 'CONFIRMED')}
                      className="min-h-[40px] border border-neutral-300 bg-white px-2 text-caption"
                    >
                      <option value="">Select Provider...</option>
                      {providers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.fullName} ({p.specialty})
                        </option>
                      ))}
                    </select>
                    <Button size="md" variant="secondary" onClick={() => assignProviderBooking(b.id, b.provider?.id || '', 'COMPLETED')}>
                      Mark Completed
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Family Subscriptions & Manual Payment Entry ({subs.length})</h2>
            <div className="divide-y divide-neutral-200">
              {subs.map((s) => (
                <div key={s.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{s.requesterUser.fullName}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      {s.plan.name} ({s.billingCycle}) · Payable: ₹{s.totalPayableInr.toLocaleString('en-IN')} (GST ₹{s.gstAmountInr})
                    </p>
                    {s.payments[0] && (
                      <a
                        href={`${API_BASE_URL}/payments/${s.payments[0].id}/receipt.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-caption font-semibold text-primary-700 underline mt-1"
                      >
                        <Download className="h-3.5 w-3.5" /> Latest Receipt #{s.payments[0].receiptNumber}
                      </a>
                    )}
                  </div>
                  <Button
                    size="md"
                    variant="secondary"
                    onClick={() => {
                      setManualSub(s);
                      setManualAmt(String(s.totalPayableInr));
                    }}
                  >
                    Record Offline Payment
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <Modal open={Boolean(manualSub)} onClose={() => setManualSub(null)} title="Record Advance / Offline Payment">
        <form onSubmit={recordManual} className="space-y-4">
          <Input label="Amount Received (INR)" type="number" value={manualAmt} onChange={(e) => setManualAmt(e.target.value)} required />
          <Input label="NEFT / UPI / Cash Reference" value={manualRef} onChange={(e) => setManualRef(e.target.value)} required />
          <Button type="submit">Confirm Payment & Activate</Button>
        </form>
      </Modal>

      <Modal open={provModal} onClose={() => setProvModal(false)} title="Add Doctor / Nurse / Nutritionist / Yoga Provider">
        <form onSubmit={createProvider} className="space-y-4">
          <Input label="Full Name & Credentials" value={provName} onChange={(e) => setProvName(e.target.value)} required />
          <label className="block text-body font-medium">
            Specialty
            <select value={provSpec} onChange={(e) => setProvSpec(e.target.value)} className="mt-1.5 block w-full min-h-[44px] border border-neutral-300 bg-white px-3">
              <option value="DOCTOR">Doctor</option>
              <option value="NURSE">Registered Nurse</option>
              <option value="NUTRITIONIST">Nutritionist</option>
              <option value="YOGA_PHYSIO">Yoga / Physio</option>
            </select>
          </label>
          <Input label="Phone" value={provPhone} onChange={(e) => setProvPhone(e.target.value)} required />
          <Input label="Visit Fee (INR)" type="number" value={provRate} onChange={(e) => setProvRate(e.target.value)} required />
          <Button type="submit">Save Provider</Button>
        </form>
      </Modal>

      <Modal open={codeModal} onClose={() => setCodeModal(false)} title="Create Community Association Discount Code">
        <form onSubmit={createDiscount} className="space-y-4">
          <Input label="Code (e.g. KOWDIAR-10)" value={newCode} onChange={(e) => setNewCode(e.target.value)} required />
          <Input label="Label" value={newLabel} onChange={(e) => setNewLabel(e.target.value)} required />
          <Input label="Association Name" value={newOrg} onChange={(e) => setNewOrg(e.target.value)} />
          <Input label="Percent Discount (%)" type="number" value={newVal} onChange={(e) => setNewVal(e.target.value)} required />
          <Button type="submit">Create Code</Button>
        </form>
      </Modal>
    </AdminShell>
  );
}
