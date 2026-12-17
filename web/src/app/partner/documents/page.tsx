'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Upload } from 'lucide-react';
import { PartnerShell, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface AvailabilityDocsPayload {
  profile: {
    availabilityStatus: string;
    pauseNewOffers: boolean;
    serviceRadiusKm: number;
    skills: string[];
    codeOfConductAcceptedAt?: string | null;
    codeOfConductSignedName?: string | null;
    nurseSignOffAt?: string | null;
    supervisedVisitsCount?: number;
    daylightOnly?: boolean;
  } | null;
  documents: { id: string; type: string; title: string; fileName: string; expiresAt?: string | null; signedUrl: string }[];
}

export default function PartnerDocumentsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AvailabilityDocsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [radiusKm, setRadiusKm] = useState('15');
  const [pauseOffers, setPauseOffers] = useState(false);
  const [availStatus, setAvailStatus] = useState('AVAILABLE');
  const [docType, setDocType] = useState('CERTIFICATE');
  const [docTitle, setDocTitle] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [conductName, setConductName] = useState('');
  const [conductAgreed, setConductAgreed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AvailabilityDocsPayload>('/partner/availability');
      setData(res);
      if (res.profile) {
        setRadiusKm(String(res.profile.serviceRadiusKm));
        setPauseOffers(res.profile.pauseNewOffers);
        setAvailStatus(res.profile.availabilityStatus);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveAvailability = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/partner/availability', {
      method: 'PATCH',
      body: JSON.stringify({
        availabilityStatus: availStatus,
        pauseNewOffers: pauseOffers,
        serviceRadiusKm: Number(radiusKm) || 15,
      }),
    });
    showToast({ title: 'Availability Updated', description: 'Saved cleanly.', tone: 'success' });
    load();
  };

  const signCodeOfConduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conductAgreed || conductName.trim().length < 2) {
      showToast({ title: 'Accept rules and type your full name', tone: 'danger' });
      return;
    }
    await apiFetch('/partner/code-of-conduct/sign', {
      method: 'POST',
      body: JSON.stringify({ signedName: conductName.trim(), acceptedAllRules: conductAgreed }),
    });
    showToast({ title: 'Companion Code of Conduct Signed', tone: 'success' });
    load();
  };

  const uploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('type', docType);
      fd.append('title', docTitle || file.name);
      if (expiresAt) fd.append('expiresAt', expiresAt);

      const res = await fetch(`${API_BASE_URL}/uploads`, {
        method: 'POST',
        credentials: 'include',
        body: fd,
      });
      if (!res.ok) throw new Error('Upload failed. Ensure JPG, PNG, WebP or PDF under 10 MB.');

      if (docType === 'ID_PROOF' || docType === 'POLICE_CLEARANCE') {
        await apiFetch('/partner/documents/replaced', {
          method: 'POST',
          body: JSON.stringify({ type: docType }),
        });
        showToast({
          title: 'Document Uploaded — Re-Verification Triggered',
          description: 'Replacing ID proof or Police Clearance requires admin re-approval.',
          tone: 'warning',
        });
      } else {
        showToast({ title: 'Document Uploaded', description: 'Saved with expiry alert tracking.', tone: 'success' });
      }
      setFile(null);
      setDocTitle('');
      load();
    } catch (err) {
      showToast({ title: 'Upload failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <PartnerShell>
      <div>
        <h1 className="font-display text-h3 font-light">Availability & Documents</h1>
        <p className="text-body text-neutral-600">
          Set service radius and offer preferences, or upload renewed certificates, ID proof, and police clearance.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <form onSubmit={signCodeOfConduct} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Sanidhyam Companion Code of Conduct & Nurse Sign-Off Status</h2>
            <p className="text-caption text-neutral-600">
              Supervised Visits Completed: <strong>{data?.profile?.supervisedVisitsCount ?? 0}/2</strong> · Supervising Nurse Sign-Off:{' '}
              <strong>{data?.profile?.nurseSignOffAt ? `Signed (${new Date(data.profile.nurseSignOffAt).toLocaleDateString('en-IN')})` : 'Pending'}</strong>
            </p>
            <ul className="list-disc pl-5 text-body-sm text-neutral-700 space-y-1">
              <li>Never administer medicines orally or by injection (reminded/observed only, except registered Plan 3 Nurses).</li>
              <li>Never handle family cash, ATM cards, bank OTPs, or PINs under any circumstance.</li>
              <li>Complete GPS check-in within the family geofence, submit Visit Note before checkout, and respect DPDP elder privacy.</li>
            </ul>
            {data?.profile?.codeOfConductAcceptedAt && (
              <p className="text-caption font-semibold text-emerald-700">
                Signed by {data.profile.codeOfConductSignedName} on{' '}
                {new Date(data.profile.codeOfConductAcceptedAt).toLocaleDateString('en-IN')} · Annual renewal due{' '}
                {new Date(new Date(data.profile.codeOfConductAcceptedAt).getTime() + 365 * 86400_000).toLocaleDateString('en-IN')}
                {Date.now() - new Date(data.profile.codeOfConductAcceptedAt).getTime() > 365 * 86400_000 ? ' (RENEWAL OVERDUE)' : ''}.
              </p>
            )}
            {(!data?.profile?.codeOfConductAcceptedAt ||
              Date.now() - new Date(data.profile.codeOfConductAcceptedAt).getTime() > 365 * 86400_000) && (
              <div className="space-y-3 pt-2 border-t border-neutral-200">
                <label className="flex items-center gap-2 text-body-sm cursor-pointer">
                  <input type="checkbox" checked={conductAgreed} onChange={(e) => setConductAgreed(e.target.checked)} className="h-4 w-4 accent-primary-700" />
                  <span>I agree to uphold all Sanidhyam Companion safety, confidentiality, and no-money/medicine rules.</span>
                </label>
                <div className="flex flex-wrap items-end gap-3">
                  <Input label="Type Full Legal Name to Sign" value={conductName} onChange={(e) => setConductName(e.target.value)} required />
                  <Button type="submit">Sign Annual Code of Conduct</Button>
                </div>
              </div>
            )}
          </form>

          <form onSubmit={saveAvailability} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Availability Preferences</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-body font-medium">
                Availability Status
                <select
                  value={availStatus}
                  onChange={(e) => setAvailStatus(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="AVAILABLE">Available</option>
                  <option value="UNAVAILABLE">Temporarily Unavailable</option>
                </select>
              </label>
              <Input label="Max Service Radius (km)" type="number" value={radiusKm} onChange={(e) => setRadiusKm(e.target.value)} />
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input type="checkbox" checked={pauseOffers} onChange={(e) => setPauseOffers(e.target.checked)} className="h-4 w-4 accent-primary-700" />
              <span>Pause receiving new assignment offers</span>
            </label>
            <Button type="submit">Save Availability</Button>
          </form>

          <form onSubmit={uploadDoc} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold">Upload Document or Certificate</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-body font-medium">
                Document Type
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="CERTIFICATE">Training Certificate</option>
                  <option value="POLICE_CLEARANCE">Police Clearance (Re-verifies account)</option>
                  <option value="ID_PROOF">ID Proof (Re-verifies account)</option>
                </select>
              </label>
              <Input label="Document Title" value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="e.g. CPR Certificate 2026" />
              <Input label="Expiry Date (optional)" type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </div>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.webp"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-body"
              required
            />
            <Button type="submit" loading={uploading} leftIcon={<Upload className="h-4 w-4" />}>
              Upload Document
            </Button>

            {data && data.documents.length > 0 && (
              <div className="pt-4 divide-y divide-neutral-200 border-t border-neutral-200">
                {data.documents.map((d) => (
                  <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-caption">
                    <div>
                      <strong>{d.title}</strong> <Badge tone="neutral">{d.type}</Badge>{' '}
                      {d.expiresAt && `· Expires ${new Date(d.expiresAt).toLocaleDateString()}`}
                    </div>
                    <a href={d.signedUrl} target="_blank" rel="noreferrer" className="text-primary-700 font-semibold hover:underline">
                      Download Signed Copy
                    </a>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>
      )}
    </PartnerShell>
  );
}
