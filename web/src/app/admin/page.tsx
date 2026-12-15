'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  KeyRound,
  LogOut,
  MailCheck,
  Search,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Input,
  Logo,
  Modal,
  StatCard,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiError, AuthUser, apiFetch } from '@/lib/api';

interface OverviewResponse {
  kpis: {
    pendingVerifications: number;
    verifiedPartners: number;
    verifiedRequesters: number;
    rejectedAccounts: number;
    openRequests: number;
    totalRequests: number;
    newEnquiries: number;
    totalEnquiries: number;
  };
  pendingAccounts: VerificationAccount[];
  recentActivity: {
    id: string;
    action: string;
    targetType: string;
    targetId?: string | null;
    createdAt: string;
    actorUser?: { fullName: string; email: string; role: string } | null;
  }[];
}

interface VerificationAccount {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: 'CARE_PARTNER' | 'CARE_REQUESTER';
  status: 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string | null;
  infoRequestNote?: string | null;
  createdAt: string;
  partnerProfile?: {
    city: string;
    experienceYears: number;
    skills: string[];
    languages: string[];
    idProofName?: string | null;
    policeClearanceName?: string | null;
  } | null;
  requesterProfile?: {
    city: string;
    relationshipToElder?: string | null;
    serviceAddress?: string | null;
    idProofName?: string | null;
  } | null;
}

interface EnquiryItem {
  id: string;
  type?: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  serviceInterest?: string | null;
  message: string;
  status: string;
  createdAt: string;
}

interface CareRequestItem {
  id: string;
  title: string;
  city: string;
  scheduleType: string;
  status: string;
  createdAt: string;
  requesterUser: { fullName: string; email: string };
  assignedPartner?: { fullName: string } | null;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [queue, setQueue] = useState<VerificationAccount[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [careRequests, setCareRequests] = useState<CareRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState<'overview' | 'verifications' | 'requests' | 'enquiries' | 'settings'>('overview');
  const [roleFilter, setRoleFilter] = useState<'CARE_PARTNER' | 'CARE_REQUESTER'>('CARE_PARTNER');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  const [rejectTarget, setRejectTarget] = useState<VerificationAccount | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [infoTarget, setInfoTarget] = useState<VerificationAccount | null>(null);
  const [infoNote, setInfoNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const me = await apiFetch<{ user: AuthUser }>('/auth/me');
      if (me.user.role !== 'ADMIN') {
        router.replace('/login');
        return;
      }
      setUser(me.user);

      const params = new URLSearchParams();
      params.set('role', roleFilter);
      if (statusFilter) params.set('status', statusFilter);
      if (searchTerm.trim()) params.set('search', searchTerm.trim());

      const [ov, ver, reqs, enqs] = await Promise.all([
        apiFetch<OverviewResponse>('/admin/overview'),
        apiFetch<VerificationAccount[]>(`/admin/verifications?${params.toString()}`),
        apiFetch<CareRequestItem[]>('/admin/requests'),
        apiFetch<EnquiryItem[]>('/admin/enquiries'),
      ]);
      setOverview(ov);
      setQueue(ver);
      setCareRequests(reqs);
      setEnquiries(enqs);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        router.replace('/login');
        return;
      }
      showToast({
        title: 'Failed to load admin data',
        description: err instanceof Error ? err.message : 'Please retry.',
        tone: 'danger',
      });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, router, searchTerm, showToast, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleVerify = async (account: VerificationAccount) => {
    setActionBusy(true);
    try {
      await apiFetch(`/admin/verifications/${account.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ note: 'Verified by Admin' }),
      });
      showToast({
        title: 'Account Verified',
        description: `${account.fullName} can now access their portal.`,
        tone: 'success',
      });
      await loadAll();
    } catch (err) {
      showToast({
        title: 'Verification failed',
        description: err instanceof Error ? err.message : 'Error verifying user.',
        tone: 'danger',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget || rejectReason.trim().length < 3) return;
    setActionBusy(true);
    try {
      await apiFetch(`/admin/verifications/${rejectTarget.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      showToast({
        title: 'Account Rejected',
        description: `${rejectTarget.fullName} was notified with your reason.`,
        tone: 'warning',
      });
      setRejectTarget(null);
      setRejectReason('');
      await loadAll();
    } catch (err) {
      showToast({
        title: 'Rejection failed',
        description: err instanceof Error ? err.message : 'Could not reject account.',
        tone: 'danger',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleRequestInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!infoTarget || infoNote.trim().length < 3) return;
    setActionBusy(true);
    try {
      await apiFetch(`/admin/verifications/${infoTarget.id}/request-info`, {
        method: 'POST',
        body: JSON.stringify({ note: infoNote.trim() }),
      });
      showToast({
        title: 'Information requested',
        description: `Sent follow-up note to ${infoTarget.fullName}.`,
        tone: 'success',
      });
      setInfoTarget(null);
      setInfoNote('');
      await loadAll();
    } catch (err) {
      showToast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not save note.',
        tone: 'danger',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      showToast({
        title: 'Password updated',
        description: 'Your admin password has been updated cleanly.',
        tone: 'success',
      });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      showToast({
        title: 'Password update failed',
        description: err instanceof Error ? err.message : 'Check your current password.',
        tone: 'danger',
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleLogout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => {});
    router.replace('/login');
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center text-neutral-700 font-display text-h5">
        Loading Sanidhyam Admin Portal...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto max-w-[1440px] px-6 lg:px-12 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Logo variant="full" theme="light" height={44} />
            <Badge tone="info">Admin Portal</Badge>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline text-caption text-neutral-600">{user?.email}</span>
            <Button variant="secondary" size="md" leftIcon={<LogOut className="h-4 w-4" />} onClick={handleLogout}>
              Log Out
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] px-6 lg:px-12 py-8 flex-1 space-y-8">
        <nav aria-label="Admin sections" className="flex flex-wrap gap-2 border-b border-neutral-200 pb-4">
          {[
            { id: 'overview', label: 'Overview', icon: ShieldCheck },
            {
              id: 'verifications',
              label: `Verification Queue (${overview?.kpis.pendingVerifications ?? 0})`,
              icon: Users,
            },
            { id: 'requests', label: `Care Requests (${overview?.kpis.totalRequests ?? 0})`, icon: ClipboardList },
            { id: 'enquiries', label: `Enquiries (${overview?.kpis.totalEnquiries ?? 0})`, icon: MailCheck },
            { id: 'settings', label: 'Password & Settings', icon: KeyRound },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id as typeof activeTab)}
              className={`inline-flex min-h-[44px] items-center gap-2 px-4 py-2 text-body font-medium transition-colors ${
                activeTab === id
                  ? 'bg-primary-700 text-white'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {activeTab === 'overview' && overview && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <StatCard
                label="Pending Verifications"
                value={String(overview.kpis.pendingVerifications)}
                delta="Awaiting admin document approval"
                icon={<Clock3 className="h-5 w-5 text-secondary-600" />}
              />
              <StatCard
                label="Verified Care Partners"
                value={String(overview.kpis.verifiedPartners)}
                delta="Ready for home care assignment"
                icon={<ShieldCheck className="h-5 w-5 text-primary-700" />}
              />
              <StatCard
                label="Verified Care Requesters"
                value={String(overview.kpis.verifiedRequesters)}
                delta="Active family accounts"
                icon={<Users className="h-5 w-5 text-primary-700" />}
              />
              <StatCard
                label="Open Care Requests & Enquiries"
                value={`${overview.kpis.openRequests} / ${overview.kpis.newEnquiries}`}
                delta={`${overview.kpis.totalRequests} requests · ${overview.kpis.totalEnquiries} enquiries`}
                icon={<ClipboardList className="h-5 w-5 text-primary-700" />}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <section className="lg:col-span-7 border border-neutral-200 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-h4 font-normal">Latest Pending Accounts</h2>
                  <Button variant="ghost" size="md" onClick={() => setActiveTab('verifications')}>
                    Open Full Queue →
                  </Button>
                </div>
                {overview.pendingAccounts.length === 0 ? (
                  <p className="text-body text-neutral-500 py-6">All accounts are currently reviewed.</p>
                ) : (
                  <div className="divide-y divide-neutral-200">
                    {overview.pendingAccounts.map((acc) => (
                      <div key={acc.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <p className="text-body font-semibold text-neutral-950">{acc.fullName}</p>
                          <p className="text-caption text-neutral-600">
                            {acc.email} · {acc.role === 'CARE_PARTNER' ? 'Care Partner' : 'Care Requester'} ·{' '}
                            {acc.partnerProfile?.city || acc.requesterProfile?.city || 'India'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="md" onClick={() => handleVerify(acc)} disabled={actionBusy}>
                            Verify
                          </Button>
                          <Button
                            size="md"
                            variant="secondary"
                            onClick={() => {
                              setRoleFilter(acc.role);
                              setActiveTab('verifications');
                            }}
                          >
                            Review
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="lg:col-span-5 border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-h4 font-normal">Recent Activity Feed</h2>
                <div className="divide-y divide-neutral-200">
                  {overview.recentActivity.map((log) => (
                    <div key={log.id} className="py-3 space-y-0.5">
                      <p className="text-caption font-semibold text-primary-700">{log.action}</p>
                      <p className="text-caption text-neutral-600">
                        {log.actorUser?.fullName || 'System'} · {new Date(log.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        {activeTab === 'verifications' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border border-neutral-200 bg-white p-5">
              <div className="flex gap-2">
                <Button
                  variant={roleFilter === 'CARE_PARTNER' ? 'primary' : 'secondary'}
                  size="md"
                  onClick={() => setRoleFilter('CARE_PARTNER')}
                >
                  Care Partners
                </Button>
                <Button
                  variant={roleFilter === 'CARE_REQUESTER' ? 'primary' : 'secondary'}
                  size="md"
                  onClick={() => setRoleFilter('CARE_REQUESTER')}
                >
                  Care Requesters
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by verification status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="min-h-[44px] border border-neutral-300 bg-white px-3 text-body"
                >
                  <option value="">All Statuses</option>
                  <option value="PENDING_VERIFICATION">Pending</option>
                  <option value="VERIFIED">Verified</option>
                  <option value="REJECTED">Rejected</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
                <div className="relative flex items-center">
                  <Search className="h-4 w-4 text-neutral-400 absolute left-3" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name or email..."
                    className="min-h-[44px] border border-neutral-300 bg-white pl-9 pr-3 text-body"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {queue.length === 0 ? (
                <div className="border border-neutral-200 bg-white p-8 text-center text-neutral-500">
                  No accounts match this filter.
                </div>
              ) : (
                queue.map((acc) => (
                  <div
                    key={acc.id}
                    className="border border-neutral-200 bg-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-display text-h5 font-semibold">{acc.fullName}</h3>
                        <Badge
                          tone={
                            acc.status === 'VERIFIED'
                              ? 'success'
                              : acc.status === 'REJECTED' || acc.status === 'SUSPENDED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {acc.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-body text-neutral-600">
                        {acc.email} · {acc.phone || 'No phone'} ·{' '}
                        {acc.partnerProfile?.city || acc.requesterProfile?.city || 'India'}
                      </p>
                      {acc.partnerProfile && (
                        <p className="text-caption text-neutral-500">
                          Experience: {acc.partnerProfile.experienceYears} yrs · Docs: {acc.partnerProfile.idProofName} /{' '}
                          {acc.partnerProfile.policeClearanceName}
                        </p>
                      )}
                      {acc.requesterProfile && (
                        <p className="text-caption text-neutral-500">
                          Relation: {acc.requesterProfile.relationshipToElder} · Doc: {acc.requesterProfile.idProofName}
                        </p>
                      )}
                      {acc.rejectionReason && (
                        <p className="text-caption text-danger-main">Rejection reason: {acc.rejectionReason}</p>
                      )}
                      {acc.infoRequestNote && (
                        <p className="text-caption text-secondary-800">Info note: {acc.infoRequestNote}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {acc.status !== 'VERIFIED' && (
                        <Button
                          size="md"
                          leftIcon={<CheckCircle2 className="h-4 w-4" />}
                          onClick={() => handleVerify(acc)}
                          disabled={actionBusy}
                        >
                          Verify
                        </Button>
                      )}
                      {acc.status !== 'REJECTED' && (
                        <Button
                          size="md"
                          variant="danger"
                          leftIcon={<XCircle className="h-4 w-4" />}
                          onClick={() => {
                            setRejectTarget(acc);
                            setRejectReason('');
                          }}
                          disabled={actionBusy}
                        >
                          Reject
                        </Button>
                      )}
                      <Button
                        size="md"
                        variant="secondary"
                        onClick={() => {
                          setInfoTarget(acc);
                          setInfoNote(acc.infoRequestNote || '');
                        }}
                        disabled={actionBusy}
                      >
                        Request Info
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'requests' && (
          <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
            {careRequests.map((cr) => (
              <div key={cr.id} className="p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-display text-h5 font-semibold">{cr.title}</p>
                  <p className="text-caption text-neutral-600">
                    Requester: {cr.requesterUser.fullName} ({cr.city}) · {cr.scheduleType} · Assigned:{' '}
                    {cr.assignedPartner?.fullName || 'Unassigned'}
                  </p>
                </div>
                <Badge tone="info">{cr.status}</Badge>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'enquiries' && (
          <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
            {enquiries.map((enq) => (
              <div key={enq.id} className="p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-display text-h5 font-semibold">
                      {enq.fullName} ({enq.city})
                    </p>
                    {enq.type === 'CALLBACK' && <Badge tone="warning">CALLBACK</Badge>}
                  </div>
                  <Badge tone="info">{enq.status}</Badge>
                </div>
                <p className="text-caption text-neutral-500">
                  {enq.email ? `${enq.email} · ` : ''}
                  {enq.phone}
                  {enq.serviceInterest ? ` · ${enq.serviceInterest}` : ''}
                </p>
                {enq.message && <p className="text-body text-neutral-700">{enq.message}</p>}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'settings' && (
          <form onSubmit={handleChangePassword} className="max-w-md border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h4 font-normal">Change Admin Password</h2>
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
            <Input
              label="New Password (min 8 chars)"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <Button type="submit" loading={actionBusy}>
              Update Password
            </Button>
          </form>
        )}
      </div>

      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title={`Reject ${rejectTarget?.fullName ?? 'Account'}`}
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <Textarea
            label="Reason for rejection"
            placeholder="Specify which document or detail requires correction..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            required
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={actionBusy}>
              Confirm Rejection
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(infoTarget)}
        onClose={() => setInfoTarget(null)}
        title={`Request More Information from ${infoTarget?.fullName ?? ''}`}
      >
        <form onSubmit={handleRequestInfoSubmit} className="space-y-4">
          <Textarea
            label="Message to applicant"
            placeholder="e.g. Please re-upload police clearance certificate..."
            value={infoNote}
            onChange={(e) => setInfoNote(e.target.value)}
            required
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => setInfoTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={actionBusy}>
              Send Request
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
