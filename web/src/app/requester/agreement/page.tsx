'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileSignature, ShieldCheck } from 'lucide-react';
import { EmptyState, RequesterShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface AgreementRow {
  id: string;
  planSummary: string;
  monthlyFeeInr: number;
  bodyText: string;
  status: string;
  signedName?: string | null;
  signedAt?: string | null;
}

interface ConsentPayload {
  elderId: string;
  elderName: string;
  consent: {
    allowPhoto: boolean;
    allowVoiceNote: boolean;
    allowFamilySharing: boolean;
    allowMemoryBook: boolean;
    allowCircleGallery: boolean;
  };
}

export default function RequesterAgreementPage() {
  const { showToast } = useToast();
  const [agreements, setAgreements] = useState<AgreementRow[]>([]);
  const [consents, setConsents] = useState<ConsentPayload[]>([]);
  const [signNames, setSignNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ag, cs] = await Promise.all([
        apiFetch<AgreementRow[]>('/requester/agreements'),
        apiFetch<ConsentPayload[]>('/requester/consents').catch(() => []),
      ]);
      setAgreements(ag);
      setConsents(cs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sign = async (id: string) => {
    const name = signNames[id]?.trim();
    if (!name || name.length < 2) {
      showToast({ title: 'Type your full legal name to sign', tone: 'danger' });
      return;
    }
    await apiFetch(`/requester/agreements/${id}/sign`, { method: 'POST', body: JSON.stringify({ signedName: name }) });
    showToast({ title: 'Agreement Signed Digitally', tone: 'success' });
    load();
  };

  const toggleConsent = async (elderId: string, patch: Partial<ConsentPayload['consent']>) => {
    const existing = consents.find((c) => c.elderId === elderId);
    if (!existing) return;
    const next = { ...existing.consent, ...patch };
    await apiFetch(`/privacy/consents/${elderId}`, { method: 'PUT', body: JSON.stringify(next) });
    showToast({ title: 'DPDP Privacy Preferences Updated', tone: 'success' });
    load();
  };

  const exportMyData = async () => {
    window.open(`${API_BASE_URL}/privacy/export`, '_blank');
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Service Agreement & DPDP Privacy Controls</h1>
        <p className="text-body text-neutral-600">
          Review and digitally sign your care agreement (including the Companion No-Money / No-Medicine Rule) and manage per-elder permissions.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <section className="space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <FileSignature className="h-5 w-5 text-primary-700" /> Care Service Agreements ({agreements.length})
            </h2>
            {agreements.length === 0 ? (
              <EmptyState title="No agreement generated yet" description="Once Sanidhyam completes the home safety check and first visit, your agreement will appear here for digital signature." />
            ) : (
              agreements.map((ag) => (
                <div key={ag.id} className="border border-neutral-200 bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-neutral-950">{ag.planSummary}</p>
                      <p className="text-caption text-neutral-600">Monthly Fee: ₹{ag.monthlyFeeInr.toLocaleString('en-IN')}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={ag.status} />
                      <a
                        href={`${API_BASE_URL}/agreements/${ag.id}/pdf`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-caption font-semibold text-primary-700 underline"
                      >
                        <Download className="h-4 w-4" /> Download PDF
                      </a>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-body-sm text-neutral-700 bg-neutral-50 border border-neutral-200 p-4">
                    {ag.bodyText}
                  </pre>
                  {ag.status !== 'SIGNED' ? (
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="flex-1 min-w-[240px]">
                        <Input
                          label="Type Your Full Legal Name to E-Sign"
                          value={signNames[ag.id] || ''}
                          onChange={(e) => setSignNames((prev) => ({ ...prev, [ag.id]: e.target.value }))}
                          placeholder="e.g., Kumar Menon"
                        />
                      </div>
                      <Button onClick={() => sign(ag.id)}>Sign & Accept Agreement</Button>
                    </div>
                  ) : (
                    <p className="text-caption text-emerald-700 font-semibold">
                      Digitally signed by {ag.signedName} on {ag.signedAt ? new Date(ag.signedAt).toLocaleString('en-IN') : ''}
                    </p>
                  )}
                </div>
              ))
            )}
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-primary-700" /> India DPDP Consent Preferences
              </h2>
              <Button size="md" variant="secondary" leftIcon={<Download className="h-4 w-4" />} onClick={exportMyData}>
                Export All My Data (JSON)
              </Button>
            </div>
            {consents.length === 0 ? (
              <p className="text-body-sm text-neutral-500">Add an elder profile first to configure per-elder DPDP photo and voice-summary permissions.</p>
            ) : (
              <div className="divide-y divide-neutral-200">
                {consents.map((c) => (
                  <div key={c.elderId} className="py-4 space-y-2">
                    <p className="font-semibold text-neutral-950">{c.elderName}</p>
                    <div className="flex flex-wrap gap-5 text-body-sm">
                      {[
                        ['allowPhoto', 'Allow weekly visit photos'],
                        ['allowVoiceNote', 'Allow nurse weekly voice summaries'],
                        ['allowFamilySharing', 'Share weekly report with invited overseas family'],
                        ['allowMemoryBook', 'Include stories in Yearly Memory Book'],
                        ['allowCircleGallery', 'Include event photos in Sanidhyam Circle'],
                      ].map(([field, label]) => (
                        <label key={field} className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={c.consent[field as keyof ConsentPayload['consent']]}
                            onChange={(e) => toggleConsent(c.elderId, { [field]: e.target.checked })}
                            className="h-4 w-4 accent-primary-700"
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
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
