'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, ShieldCheck, ShieldOff } from 'lucide-react';
import { AdminShell, EmptyState, ErrorState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Modal, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PartnerRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  status: string;
  partnerProfile?: {
    city: string;
    gender?: string;
    experienceYears: number;
    skills: string[];
    languages: string[];
    ratingAvg: number;
    serviceRadiusKm: number;
    monthlyRateInr: number;
    availabilityStatus: string;
    collegeName?: string | null;
    courseYear?: string | null;
    supervisedVisitsCount?: number;
    nurseSignOffAt?: string | null;
    codeOfConductAcceptedAt?: string | null;
    daylightOnly?: boolean;
    trainingNotes?: string | null;
  } | null;
  _count: { assignmentsAsPartner: number; attendances: number; complaintsAgainst: number; leaveRequests: number };
}

interface PartnerDetail extends PartnerRow {
  documentsOwned: { id: string; title: string; type: string; fileName: string; expiresAt?: string | null; signedUrl: string }[];
  assignmentsAsPartner: { id: string; status: string; careRequest: { id: string; title: string } }[];
  reviewsReceived: { id: string; rating: number; comment?: string | null; createdAt: string }[];
}

export default function AdminPartnersPage() {
  const { showToast } = useToast();
  const [partners, setPartners] = useState<PartnerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<PartnerDetail | null>(null);
  const [editCity, setEditCity] = useState('');
  const [editRate, setEditRate] = useState('');
  const [editRadius, setEditRadius] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [courseYear, setCourseYear] = useState('');
  const [supervisedVisits, setSupervisedVisits] = useState('0');
  const [daylightOnly, setDaylightOnly] = useState(true);
  const [trainingNotes, setTrainingNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiFetch<PartnerRow[]>('/admin/partners');
      setPartners(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load partners.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openDetail = async (id: string) => {
    try {
      const d = await apiFetch<PartnerDetail>(`/admin/partners/${id}`);
      setDetail(d);
      setEditCity(d.partnerProfile?.city || '');
      setEditRate(String(d.partnerProfile?.monthlyRateInr || 18000));
      setEditRadius(String(d.partnerProfile?.serviceRadiusKm || 15));
      setCollegeName(d.partnerProfile?.collegeName || '');
      setCourseYear(d.partnerProfile?.courseYear || '');
      setSupervisedVisits(String(d.partnerProfile?.supervisedVisitsCount ?? 0));
      setDaylightOnly(Boolean(d.partnerProfile?.daylightOnly ?? true));
      setTrainingNotes(d.partnerProfile?.trainingNotes || '');
    } catch (err) {
      showToast({ title: 'Could not load profile', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/partners/${detail.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          city: editCity,
          monthlyRateInr: Number(editRate) || 18000,
          serviceRadiusKm: Number(editRadius) || 15,
        }),
      });
      showToast({ title: 'Partner Updated', description: 'Profile saved.', tone: 'success' });
      openDetail(detail.id);
      load();
    } catch (err) {
      showToast({ title: 'Save failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setSaving(false);
    }
  };

  const toggleSuspend = async (p: PartnerRow) => {
    const endpoint = p.status === 'SUSPENDED' ? 'reactivate' : 'suspend';
    await apiFetch(`/admin/verifications/${p.id}/${endpoint}`, { method: 'POST', body: '{}' });
    showToast({ title: 'Updated', description: `Partner ${endpoint}d.`, tone: 'success' });
    setDetail(null);
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Sanidhyam Companions Directory</h1>
        <p className="text-body text-neutral-600">
          Inspect Sanidhyam Companion profiles, expiring documents, service radius, client load, satisfaction scores, and account standing.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : partners.length === 0 ? (
        <EmptyState title="No Sanidhyam Companions registered" description="Signed-up companions appear here." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {partners.map((p) => (
            <div key={p.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-h5 font-semibold">{p.fullName}</span>
                  <StatusBadge status={p.status} />
                </div>
                <p className="text-caption text-neutral-600">
                  {p.partnerProfile?.city || 'Thiruvananthapuram'} · {p.partnerProfile?.experienceYears ?? 0} yrs · Score{' '}
                  {p.partnerProfile?.ratingAvg ?? 0}/10 · ₹{p.partnerProfile?.monthlyRateInr ?? 6500}/mo
                </p>
                <p className="text-caption text-neutral-500">
                  Skills: {p.partnerProfile?.skills.join(', ') || 'None listed'} · Languages:{' '}
                  {p.partnerProfile?.languages.join(', ') || 'N/A'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="md" variant="secondary" leftIcon={<Eye className="h-4 w-4" />} onClick={() => openDetail(p.id)}>
                  Full Profile
                </Button>
                <Button
                  size="md"
                  variant={p.status === 'SUSPENDED' ? 'primary' : 'danger'}
                  leftIcon={p.status === 'SUSPENDED' ? <ShieldCheck className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
                  onClick={() => toggleSuspend(p)}
                >
                  {p.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.fullName || 'Partner Profile'}>
        {detail && (
          <div className="space-y-6">
            <form onSubmit={handleSaveEdit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 border border-neutral-200 bg-neutral-50 p-4">
              <Input label="Base City" value={editCity} onChange={(e) => setEditCity(e.target.value)} />
              <Input label="Monthly Rate (INR)" type="number" value={editRate} onChange={(e) => setEditRate(e.target.value)} />
              <Input label="Service Radius (km)" type="number" value={editRadius} onChange={(e) => setEditRadius(e.target.value)} />
              <div className="sm:col-span-3 flex justify-end">
                <Button type="submit" loading={saving}>Save Changes</Button>
              </div>
            </form>

            <div className="border border-neutral-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-neutral-950">Nursing Training, Supervised Visits & Supervising Nurse Sign-Off</h3>
                <StatusBadge status={detail.partnerProfile?.nurseSignOffAt ? 'VERIFIED' : 'PENDING_VERIFICATION'} />
              </div>
              <p className="text-caption text-neutral-600">
                Code of Conduct: <strong>{detail.partnerProfile?.codeOfConductAcceptedAt ? 'Signed' : 'Pending'}</strong> · Nurse Sign-Off:{' '}
                <strong>{detail.partnerProfile?.nurseSignOffAt ? new Date(detail.partnerProfile.nurseSignOffAt).toLocaleDateString('en-IN') : 'Required before solo assignment'}</strong>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input label="Nursing College" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} placeholder="e.g. Govt. College of Nursing TVM" />
                <Input label="Course / Year" value={courseYear} onChange={(e) => setCourseYear(e.target.value)} placeholder="e.g. B.Sc Nursing 3rd Yr" />
                <Input label="Supervised Visits Done" type="number" min={0} value={supervisedVisits} onChange={(e) => setSupervisedVisits(e.target.value)} />
              </div>
              <Input label="Training & Exam Dates / Notes" value={trainingNotes} onChange={(e) => setTrainingNotes(e.target.value)} />
              <label className="flex items-center gap-2 text-body-sm cursor-pointer">
                <input type="checkbox" checked={daylightOnly} onChange={(e) => setDaylightOnly(e.target.checked)} className="h-4 w-4 accent-primary-700" />
                <span>Enforce daylight-only visits safety rule (under 6 PM finish)</span>
              </label>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  loading={saving}
                  onClick={async () => {
                    await apiFetch(`/admin/partners/${detail.id}/nurse-signoff`, {
                      method: 'POST',
                      body: JSON.stringify({
                        collegeName,
                        courseYear,
                        supervisedVisitsCount: Number(supervisedVisits) || 0,
                        daylightOnly,
                        trainingNotes,
                        trainingCompleted: true,
                        grantSignOff: false,
                      }),
                    });
                    showToast({ title: 'Training Details Updated', tone: 'success' });
                    openDetail(detail.id);
                  }}
                >
                  Save Training Record
                </Button>
                <Button
                  type="button"
                  loading={saving}
                  onClick={async () => {
                    try {
                      await apiFetch(`/admin/partners/${detail.id}/nurse-signoff`, {
                        method: 'POST',
                        body: JSON.stringify({
                          collegeName,
                          courseYear,
                          supervisedVisitsCount: Number(supervisedVisits) || 0,
                          daylightOnly,
                          trainingNotes,
                          trainingCompleted: true,
                          grantSignOff: true,
                        }),
                      });
                      showToast({ title: 'Supervising Nurse Sign-Off Granted', tone: 'success' });
                      openDetail(detail.id);
                      load();
                    } catch (err) {
                      showToast({ title: 'Sign-Off Blocked', description: err instanceof Error ? err.message : 'Requires >= 2 supervised visits and Supervising Nurse role', tone: 'danger' });
                    }
                  }}
                >
                  Grant Nurse Sign-Off (Requires 2 Visits)
                </Button>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Documents ({detail.documentsOwned.length})</h3>
              {detail.documentsOwned.length === 0 ? (
                <p className="text-caption text-neutral-500">No files uploaded yet.</p>
              ) : (
                <div className="border border-neutral-200 divide-y divide-neutral-200">
                  {detail.documentsOwned.map((d) => (
                    <div key={d.id} className="p-3 flex items-center justify-between gap-2 text-caption">
                      <span>
                        {d.title} ({d.type}) {d.expiresAt ? `· Exp: ${new Date(d.expiresAt).toLocaleDateString()}` : ''}
                      </span>
                      <a href={d.signedUrl} target="_blank" rel="noreferrer" className="font-semibold text-primary-700 hover:underline">
                        View File
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h3 className="font-semibold mb-2">Reviews ({detail.reviewsReceived.length})</h3>
              {detail.reviewsReceived.map((r) => (
                <div key={r.id} className="border-b border-neutral-100 py-2 text-caption">
                  <span className="font-semibold text-secondary-700">{r.rating}/10</span> — {r.comment || 'No comment'}
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </AdminShell>
  );
}
