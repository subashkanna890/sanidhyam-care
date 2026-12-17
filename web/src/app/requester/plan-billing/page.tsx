'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Copy, CreditCard, Download, Gift, Users } from 'lucide-react';
import { RequesterShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface PlanOpt {
  id: string;
  code: string;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  hoursLabel: string;
  includes: string[];
}

interface PreviewRes {
  breakdown: {
    baseAmountInr: number;
    annualFreeMonthApplied: boolean;
    annualSavingsInr: number;
    discountAmountInr: number;
    referralCreditInr: number;
    gstEnabled: boolean;
    gstRatePct: number;
    gstAmountInr: number;
    totalPayableInr: number;
  };
  availableReferralVisits: number;
}

interface SubRow {
  id: string;
  billingCycle: string;
  status: string;
  totalPayableInr: number;
  gstAmountInr: number;
  nextBillingDate?: string | null;
  plan: { name: string };
  billingSplits: { id: string; payerName: string; payerEmail: string; sharePct: number; amountInr: number; status: string; paymentLinkToken: string }[];
  payments: { id: string; receiptNumber: string; amountInr: number; status: string; paidAt?: string | null }[];
}

interface ReferralRow {
  id: string;
  referredEmail: string;
  status: string;
  freeVisitsEarned: number;
}

interface AddonInvoiceRow {
  id: string;
  scheduledAt: string;
  status: string;
  paymentStatus: string;
  totalInr: number;
  addon: { name: string; unitLabel: string };
  provider?: { fullName: string } | null;
}

export default function RequesterPlanBillingPage() {
  const { showToast } = useToast();
  const [plans, setPlans] = useState<PlanOpt[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [addonBookings, setAddonBookings] = useState<AddonInvoiceRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCode, setSelectedCode] = useState('BASIC_COMPANION');
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  const [discountCode, setDiscountCode] = useState('');
  const [applyReferral, setApplyReferral] = useState(false);
  const [preview, setPreview] = useState<PreviewRes | null>(null);
  const [busy, setBusy] = useState(false);

  const [splitTargetId, setSplitTargetId] = useState('');
  const [siblingAName, setSiblingAName] = useState('');
  const [siblingAEmail, setSiblingAEmail] = useState('');
  const [siblingBName, setSiblingBName] = useState('');
  const [siblingBEmail, setSiblingBEmail] = useState('');
  const [shareAPct, setShareAPct] = useState('50');

  const [refEmail, setRefEmail] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cat, s, r, ab] = await Promise.all([
        apiFetch<{ plans: PlanOpt[] }>('/plans'),
        apiFetch<SubRow[]>('/requester/subscriptions'),
        apiFetch<ReferralRow[]>('/requester/referrals'),
        apiFetch<AddonInvoiceRow[]>('/requester/addon-bookings').catch(() => []),
      ]);
      setPlans(cat.plans);
      setSubs(s);
      setReferrals(r);
      setAddonBookings(ab);
      if (s[0] && !splitTargetId) setSplitTargetId(s[0].id);
    } finally {
      setLoading(false);
    }
  }, [splitTargetId]);

  const refreshPreview = useCallback(async () => {
    try {
      const p = await apiFetch<PreviewRes>('/requester/subscriptions/preview', {
        method: 'POST',
        body: JSON.stringify({ planCode: selectedCode, billingCycle, discountCode: discountCode || undefined, applyReferralCredit: applyReferral }),
      });
      setPreview(p);
    } catch {
      // Ignore invalid temporary discount input while typing
    }
  }, [applyReferral, billingCycle, discountCode, selectedCode]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    refreshPreview();
  }, [refreshPreview]);

  const createSubscription = async () => {
    setBusy(true);
    try {
      await apiFetch('/requester/subscriptions', {
        method: 'POST',
        body: JSON.stringify({ planCode: selectedCode, billingCycle, discountCode: discountCode || undefined, applyReferralCredit: applyReferral }),
      });
      showToast({ title: 'Care Plan Saved', description: 'Advance billing statement ready.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Unable to save plan', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const paySubscriptionOnline = async (subId: string) => {
    setBusy(true);
    try {
      const order = await apiFetch<{ paymentRecordId: string; gatewayOrderId: string; amountInr: number }>(
        '/requester/payments/razorpay-order',
        { method: 'POST', body: JSON.stringify({ subscriptionId: subId }) },
      );
      await apiFetch('/requester/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          paymentRecordId: order.paymentRecordId,
          gatewayOrderId: order.gatewayOrderId,
          gatewayPaymentId: `pay_test_${Date.now()}`,
        }),
      });
      showToast({ title: 'Payment Confirmed (Razorpay Test Mode)', description: 'PDF receipt is ready.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Payment error', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const saveSplits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!splitTargetId) return;
    const pctA = Number(shareAPct) || 50;
    const pctB = 100 - pctA;
    if (pctB <= 0 || pctA <= 0) {
      showToast({ title: 'Shares must be between 1% and 99% each', tone: 'danger' });
      return;
    }
    await apiFetch(`/requester/subscriptions/${splitTargetId}/splits`, {
      method: 'POST',
      body: JSON.stringify({
        splits: [
          { payerName: siblingAName, payerEmail: siblingAEmail, sharePct: pctA },
          { payerName: siblingBName, payerEmail: siblingBEmail, sharePct: pctB },
        ],
      }),
    });
    showToast({ title: 'Sibling split links created', tone: 'success' });
    load();
  };

  const addReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/requester/referrals', { method: 'POST', body: JSON.stringify({ referredEmail: refEmail }) });
    setRefEmail('');
    showToast({ title: 'Referral Invite Recorded', description: 'You earn 1 free companion visit once they complete payment.', tone: 'success' });
    load();
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Plans, Advance Billing, Sibling Split & Referrals</h1>
        <p className="text-body text-neutral-600">
          Choose your care plan, toggle yearly 1-month-free prepay, apply association discounts, split bills among siblings abroad, or pay in Razorpay test mode.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-8">
          <section className="border border-neutral-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-h5 font-semibold">Select Care Plan</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedCode(p.code)}
                  className={`text-left border p-4 space-y-2 transition-colors ${
                    selectedCode === p.code ? 'border-primary-700 bg-primary-50/40' : 'border-neutral-200 bg-white'
                  }`}
                >
                  <p className="font-semibold text-neutral-950">{p.name}</p>
                  <p className="font-display text-h4 text-primary-800">₹{p.monthlyPriceInr.toLocaleString('en-IN')}<span className="text-caption font-normal">/mo</span></p>
                  <p className="text-caption text-neutral-600">{p.hoursLabel}</p>
                  <ul className="space-y-1 text-caption text-neutral-700 pt-1">
                    {p.includes.slice(0, 3).map((inc) => (
                      <li key={inc} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-primary-700 shrink-0 mt-0.5" /> {inc}
                      </li>
                    ))}
                  </ul>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-neutral-200">
              <div>
                <p className="text-caption font-semibold text-neutral-700 mb-1">Billing Cycle</p>
                <div className="flex gap-2">
                  <Button type="button" size="md" variant={billingCycle === 'MONTHLY' ? 'primary' : 'secondary'} onClick={() => setBillingCycle('MONTHLY')}>
                    Monthly Advance
                  </Button>
                  <Button type="button" size="md" variant={billingCycle === 'ANNUAL' ? 'primary' : 'secondary'} onClick={() => setBillingCycle('ANNUAL')}>
                    Yearly (1 Mo Free)
                  </Button>
                </div>
              </div>
              <Input
                label="Association Discount Code (e.g. TVM-RWA-10)"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value)}
                placeholder="Optional promo code"
              />
              <div className="flex flex-col justify-end">
                <label className="flex items-center gap-2 text-body-sm cursor-pointer pb-2">
                  <input type="checkbox" checked={applyReferral} onChange={(e) => setApplyReferral(e.target.checked)} className="h-4 w-4 accent-primary-700" />
                  <span>Use Referral Free Visit ({preview?.availableReferralVisits ?? 0} earned)</span>
                </label>
              </div>
            </div>

            {preview && (
              <div className="border border-neutral-200 bg-neutral-50 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 text-body-sm">
                  <p>Base: ₹{preview.breakdown.baseAmountInr.toLocaleString('en-IN')} {preview.breakdown.annualFreeMonthApplied ? `(Saved ₹${preview.breakdown.annualSavingsInr.toLocaleString('en-IN')} — 1 month free!)` : ''}</p>
                  {preview.breakdown.discountAmountInr > 0 && <p className="text-emerald-700">Discount: −₹{preview.breakdown.discountAmountInr.toLocaleString('en-IN')}</p>}
                  {preview.breakdown.referralCreditInr > 0 && <p className="text-emerald-700">Referral Free Visit Credit: −₹{preview.breakdown.referralCreditInr.toLocaleString('en-IN')}</p>}
                  <p className="text-neutral-600">
                    GST: {preview.breakdown.gstEnabled ? `₹${preview.breakdown.gstAmountInr.toLocaleString('en-IN')} (${preview.breakdown.gstRatePct}%)` : 'Not applicable right now'}
                  </p>
                  <p className="font-display text-h5 font-semibold text-neutral-950">Total Payable: ₹{preview.breakdown.totalPayableInr.toLocaleString('en-IN')}</p>
                </div>
                <Button loading={busy} onClick={createSubscription}>Lock Plan & Generate Payment</Button>
              </div>
            )}
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary-700" /> Active Plans & Receipts ({subs.length})
            </h2>
            {subs.map((s) => (
              <div key={s.id} className="border border-neutral-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-neutral-950">{s.plan.name}</span>
                      <StatusBadge status={s.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      {s.billingCycle} · Total: ₹{s.totalPayableInr.toLocaleString('en-IN')} (GST ₹{s.gstAmountInr})
                      {s.nextBillingDate ? ` · Next Due Date: ${new Date(s.nextBillingDate).toLocaleDateString('en-IN')}` : ''}
                    </p>
                  </div>
                  {s.status !== 'ACTIVE' && (
                    <Button loading={busy} onClick={() => paySubscriptionOnline(s.id)}>
                      Pay Now (Razorpay Test)
                    </Button>
                  )}
                </div>

                {s.billingSplits.length > 0 && (
                  <div className="border-t border-neutral-100 pt-2 space-y-1.5">
                    <p className="text-caption font-semibold text-neutral-700">Sibling Bill-Split Links</p>
                    {s.billingSplits.map((sp) => (
                      <div key={sp.id} className="flex flex-wrap items-center justify-between gap-2 text-caption bg-neutral-50 p-2">
                        <span>{sp.payerName} ({sp.sharePct}% — ₹{sp.amountInr.toLocaleString('en-IN')}) · <strong>{sp.status}</strong></span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(`${window.location.origin}/pay-split/${sp.paymentLinkToken}`);
                            showToast({ title: 'Split link copied', tone: 'info' });
                          }}
                          className="inline-flex items-center gap-1 font-semibold text-primary-700 underline"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy Pay Link
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {s.payments.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {s.payments.map((pay) => (
                      <a
                        key={pay.id}
                        href={`${API_BASE_URL}/payments/${pay.id}/receipt.pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 underline"
                      >
                        <Download className="h-3.5 w-3.5" /> Receipt #{pay.receiptNumber} (₹{pay.amountInr.toLocaleString('en-IN')})
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </section>

          {addonBookings.length > 0 && (
            <section className="border border-neutral-200 bg-white p-6 space-y-3">
              <h2 className="font-display text-h5 font-semibold">Clinical Add-Ons, Escorts & Pack Invoices ({addonBookings.length})</h2>
              <div className="divide-y divide-neutral-200">
                {addonBookings.map((b) => (
                  <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                    <div>
                      <p className="font-semibold text-neutral-950">{b.addon.name} — ₹{b.totalInr.toLocaleString('en-IN')}</p>
                      <p className="text-caption text-neutral-600">
                        Scheduled: {new Date(b.scheduledAt).toLocaleString('en-IN')}
                        {b.provider ? ` · Assigned Provider: ${b.provider.fullName}` : ' · Provider assignment pending'}
                      </p>
                    </div>
                    <StatusBadge status={b.paymentStatus} />
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={saveSplits} className="border border-neutral-200 bg-white p-5 space-y-3">
              <h3 className="font-semibold text-neutral-950 flex items-center gap-2">
                <Users className="h-4 w-4 text-primary-700" /> Split Bill Between Two Siblings
              </h3>
              <select value={splitTargetId} onChange={(e) => setSplitTargetId(e.target.value)} className="h-11 w-full border border-neutral-300 bg-white px-3 text-body-sm">
                {subs.map((s) => (
                  <option key={s.id} value={s.id}>{s.plan.name} (₹{s.totalPayableInr})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <Input label="Sibling 1 Name" value={siblingAName} onChange={(e) => setSiblingAName(e.target.value)} required />
                <Input label="Sibling 1 Email" type="email" value={siblingAEmail} onChange={(e) => setSiblingAEmail(e.target.value)} required />
                <Input label="Sibling 2 Name" value={siblingBName} onChange={(e) => setSiblingBName(e.target.value)} required />
                <Input label="Sibling 2 Email" type="email" value={siblingBEmail} onChange={(e) => setSiblingBEmail(e.target.value)} required />
              </div>
              <Input label="Sibling 1 Share % (Remainder auto-assigned to Sibling 2)" type="number" value={shareAPct} onChange={(e) => setShareAPct(e.target.value)} required />
              <Button type="submit" disabled={!splitTargetId}>Generate Sibling Payment Links</Button>
            </form>

            <form onSubmit={addReferral} className="border border-neutral-200 bg-white p-5 space-y-3">
              <h3 className="font-semibold text-neutral-950 flex items-center gap-2">
                <Gift className="h-4 w-4 text-primary-700" /> Refer a Family (Earn 1 Free Visit)
              </h3>
              <Input label="Friend or Neighbour Email" type="email" value={refEmail} onChange={(e) => setRefEmail(e.target.value)} required />
              <Button type="submit">Send Referral</Button>
              <div className="space-y-1 pt-2">
                {referrals.map((r) => (
                  <p key={r.id} className="text-caption text-neutral-600">{r.referredEmail} — <strong>{r.status}</strong></p>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}
    </RequesterShell>
  );
}
