'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, IndianRupee } from 'lucide-react';
import { Button, Footer, Navbar, useToast } from '@/components/ui';
import { API_BASE_URL } from '@/lib/api';

interface SplitView {
  id: string;
  payerName: string;
  payerEmail: string;
  sharePct: number;
  amountInr: number;
  status: string;
  paidAt?: string | null;
  subscription: {
    plan: { name: string };
    requesterUser: { fullName: string };
  };
}

export default function PublicSplitPayPage() {
  const params = useParams<{ token: string }>();
  const { showToast } = useToast();
  const [split, setSplit] = useState<SplitView | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/billing-split/${params.token}`);
      if (res.ok) setSplit(await res.json());
    } finally {
      setLoading(false);
    }
  }, [params.token]);

  useEffect(() => {
    load();
  }, [load]);

  const payNow = async () => {
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/public/billing-split/${params.token}/pay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gatewayPaymentId: `pay_split_${Date.now()}` }),
      });
      if (!res.ok) throw new Error('Payment could not be completed');
      showToast({ title: 'Sibling Share Paid', description: 'Thank you! Receipt sent to family account.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Payment error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50">
      <Navbar />
      <main data-nav-theme="light" className="flex-1 pt-[calc(var(--header-h)+48px)] pb-16 flex items-center">
        <div className="site-container flex justify-center">
          <div className="w-full max-w-lg border border-neutral-200 bg-white p-8 space-y-5">
            {loading ? (
              <p className="text-body text-neutral-600">Loading family billing share...</p>
            ) : !split ? (
              <p className="text-body text-danger-main">This sibling billing link was not found.</p>
            ) : (
              <>
                <h1 className="font-display text-h3 font-light">Sanidhyam Sibling Care Contribution</h1>
                <p className="text-body text-neutral-600">
                  Care Plan for <strong>{split.subscription.requesterUser.fullName}</strong>: {split.subscription.plan.name}
                </p>
                <div className="border border-neutral-200 bg-neutral-50 p-4 space-y-1 text-body-sm">
                  <p>Payer: <strong>{split.payerName}</strong> ({split.payerEmail})</p>
                  <p>Share: <strong>{split.sharePct}%</strong></p>
                  <p className="font-display text-h4 text-primary-800 flex items-center gap-1 pt-1">
                    <IndianRupee className="h-5 w-5" /> {split.amountInr.toLocaleString('en-IN')}
                  </p>
                </div>
                {split.status === 'PAID' ? (
                  <p className="flex items-center gap-2 text-emerald-700 font-semibold">
                    <CheckCircle2 className="h-5 w-5" /> Paid on {split.paidAt ? new Date(split.paidAt).toLocaleString('en-IN') : 'recorded'}.
                  </p>
                ) : (
                  <Button loading={busy} onClick={payNow}>Pay Your {split.sharePct}% Share (Razorpay Test)</Button>
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
