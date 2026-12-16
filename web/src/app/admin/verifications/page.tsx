'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, FileText, Search, ShieldOff, XCircle } from 'lucide-react';
import {
  AdminShell,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  StatusBadge,
  TableSkeleton,
} from '@/components/portal';
import { Button, Modal, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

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

interface DocItem {
  id: string;
  type: string;
  title: string;
  fileName: string;
  signedUrl: string;
  expiresAt?: string | null;
}

export default function AdminVerificationsPage() {
  const { showToast } = useToast();
  const [roleFilter, setRoleFilter] = useState<'CARE_PARTNER' | 'CARE_REQUESTER'>('CARE_PARTNER');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [accounts, setAccounts] = useState<VerificationAccount[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<VerificationAccount | null>(null);
  const [infoTarget, setInfoTarget] = useState<VerificationAccount | null>(null);
  const [docsTarget, setDocsTarget] = useState<{ account: VerificationAccount; docs: DocItem[] } | null>(null);

  const loadQueue = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const p = new URLSearchParams({ role: roleFilter });
      if (statusFilter) p.set('status', statusFilter);
      if (search.trim()) p.set('search', search.trim());
      const list = await apiFetch<VerificationAccount[]>(`/admin/verifications?${p.toString()}`);
      setAccounts(list);
      setSelectedIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load verification queue.');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, statusFilter]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleAction = async (
    id: string,
    endpoint: 'verify' | 'suspend' | 'reactivate',
    label: string,
  ) => {
    setBusy(true);
    try {
      await apiFetch(`/admin/verifications/${id}/${endpoint}`, { method: 'POST', body: '{}' });
      showToast({ title: label, description: 'Account updated & user notified.', tone: 'success' });
      loadQueue();
    } catch (err) {
      showToast({ title: 'Action failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const handleBulkVerify = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ updatedCount: number }>('/admin/verifications/bulk', {
        method: 'POST',
        body: JSON.stringify({ userIds: selectedIds, action: 'VERIFY' }),
      });
      showToast({ title: 'Bulk verified', description: `${res.updatedCount} account(s) verified.`, tone: 'success' });
      loadQueue();
    } catch (err) {
      showToast({ title: 'Bulk verify failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  const openDocuments = async (account: VerificationAccount) => {
    try {
      const docs = await apiFetch<DocItem[]>(`/admin/verifications/${account.id}/documents`);
      setDocsTarget({ account, docs });
    } catch (err) {
      showToast({ title: 'Could not load documents', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-h3 font-light">Verification Queue</h1>
          <p className="text-body text-neutral-600">
            Review Sanidhyam Companion & Care Requester identity proofs, police clearance, and portal approvals.
          </p>
        </div>
        {selectedIds.length > 0 && (
          <Button onClick={handleBulkVerify} loading={busy} leftIcon={<CheckCircle2 className="h-4 w-4" />}>
            Verify Selected ({selectedIds.length})
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-white p-4">
        <div className="flex gap-2">
          {(['CARE_PARTNER', 'CARE_REQUESTER'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`min-h-[42px] px-4 py-2 text-body font-medium ${
                roleFilter === r ? 'bg-primary-700 text-white' : 'border border-neutral-300 bg-white hover:bg-neutral-50'
              }`}
            >
              {r === 'CARE_PARTNER' ? 'Sanidhyam Companions' : 'Care Requesters'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className="min-h-[42px] border border-neutral-300 bg-white px-3 text-body"
          >
            <option value="">All Statuses</option>
            <option value="PENDING_VERIFICATION">Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="REJECTED">Rejected</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-neutral-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email..."
              className="min-h-[42px] border border-neutral-300 pl-9 pr-3 text-body"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadQueue} />
      ) : accounts.length === 0 ? (
        <EmptyState title="No accounts match filters" description="Try switching role tab or clearing your search." />
      ) : (
        <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
          {accounts.map((acc) => {
            const checked = selectedIds.includes(acc.id);
            return (
              <div key={acc.id} className="p-5 flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedIds((prev) =>
                        prev.includes(acc.id) ? prev.filter((x) => x !== acc.id) : [...prev, acc.id],
                      )
                    }
                    aria-label={`Select ${acc.fullName}`}
                    className="mt-1.5 h-4 w-4 accent-primary-700"
                  />
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-h5 font-semibold">{acc.fullName}</span>
                      <StatusBadge status={acc.status} />
                    </div>
                    <p className="text-caption text-neutral-600">
                      {acc.email} · {acc.phone || 'No phone'} ·{' '}
                      {acc.partnerProfile?.city || acc.requesterProfile?.city || 'City N/A'}
                    </p>
                    {acc.partnerProfile && (
                      <p className="text-caption text-neutral-500">
                        {acc.partnerProfile.experienceYears} yrs · Skills: {acc.partnerProfile.skills.join(', ')} · Docs:{' '}
                        {acc.partnerProfile.idProofName} / {acc.partnerProfile.policeClearanceName}
                      </p>
                    )}
                    {acc.requesterProfile && (
                      <p className="text-caption text-neutral-500">
                        Relation: {acc.requesterProfile.relationshipToElder} · Doc: {acc.requesterProfile.idProofName}
                      </p>
                    )}
                    {acc.rejectionReason && (
                      <p className="text-caption text-danger-main">Rejection: {acc.rejectionReason}</p>
                    )}
                    {acc.infoRequestNote && (
                      <p className="text-caption text-secondary-800">Info Requested: {acc.infoRequestNote}</p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button size="md" variant="secondary" leftIcon={<FileText className="h-4 w-4" />} onClick={() => openDocuments(acc)}>
                    Documents
                  </Button>
                  {acc.status !== 'VERIFIED' && (
                    <Button
                      size="md"
                      leftIcon={<CheckCircle2 className="h-4 w-4" />}
                      onClick={() => handleAction(acc.id, 'verify', 'Account Verified')}
                      disabled={busy}
                    >
                      Verify
                    </Button>
                  )}
                  {acc.status === 'VERIFIED' && (
                    <Button
                      size="md"
                      variant="danger"
                      leftIcon={<ShieldOff className="h-4 w-4" />}
                      onClick={() => handleAction(acc.id, 'suspend', 'Account Suspended')}
                      disabled={busy}
                    >
                      Suspend
                    </Button>
                  )}
                  {acc.status === 'SUSPENDED' && (
                    <Button
                      size="md"
                      onClick={() => handleAction(acc.id, 'reactivate', 'Account Reactivated')}
                      disabled={busy}
                    >
                      Reactivate
                    </Button>
                  )}
                  {acc.status !== 'REJECTED' && (
                    <Button
                      size="md"
                      variant="danger"
                      leftIcon={<XCircle className="h-4 w-4" />}
                      onClick={() => setRejectTarget(acc)}
                      disabled={busy}
                    >
                      Reject
                    </Button>
                  )}
                  <Button size="md" variant="secondary" onClick={() => setInfoTarget(acc)} disabled={busy}>
                    Request Info
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={`Reject ${rejectTarget?.fullName || ''}`}
        description="Provide a clear reason sent to the user via email and notification."
        confirmLabel="Confirm Reject"
        tone="danger"
        requireReason
        reasonLabel="Rejection Reason"
        loading={busy}
        onCancel={() => setRejectTarget(null)}
        onConfirm={async (reason) => {
          if (!rejectTarget) return;
          setBusy(true);
          try {
            await apiFetch(`/admin/verifications/${rejectTarget.id}/reject`, {
              method: 'POST',
              body: JSON.stringify({ reason }),
            });
            showToast({ title: 'Rejected', description: 'User notified.', tone: 'warning' });
            setRejectTarget(null);
            loadQueue();
          } finally {
            setBusy(false);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(infoTarget)}
        title={`Request Info from ${infoTarget?.fullName || ''}`}
        description="Ask the applicant to re-upload or clarify verification details."
        confirmLabel="Send Request"
        requireReason
        reasonLabel="Message to Applicant"
        loading={busy}
        onCancel={() => setInfoTarget(null)}
        onConfirm={async (note) => {
          if (!infoTarget) return;
          setBusy(true);
          try {
            await apiFetch(`/admin/verifications/${infoTarget.id}/request-info`, {
              method: 'POST',
              body: JSON.stringify({ note }),
            });
            showToast({ title: 'Sent', description: 'Applicant notified.', tone: 'success' });
            setInfoTarget(null);
            loadQueue();
          } finally {
            setBusy(false);
          }
        }}
      />

      <Modal
        open={Boolean(docsTarget)}
        onClose={() => setDocsTarget(null)}
        title={`Documents: ${docsTarget?.account.fullName || ''}`}
      >
        <div className="space-y-4">
          <div className="border border-neutral-200 bg-neutral-50 p-4 text-caption space-y-1">
            <p className="font-semibold text-neutral-900">Submitted Profile Checklist</p>
            {docsTarget?.account.partnerProfile ? (
              <>
                <p>ID Proof: {docsTarget.account.partnerProfile.idProofName || 'Pending'}</p>
                <p>Police Clearance: {docsTarget.account.partnerProfile.policeClearanceName || 'Pending'}</p>
              </>
            ) : (
              <p>Requester ID Proof: {docsTarget?.account.requesterProfile?.idProofName || 'Pending'}</p>
            )}
          </div>
          {docsTarget?.docs.length === 0 ? (
            <p className="text-body text-neutral-500">No uploaded binary files attached yet.</p>
          ) : (
            <div className="divide-y divide-neutral-200 border border-neutral-200">
              {docsTarget?.docs.map((d) => (
                <div key={d.id} className="p-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{d.title}</p>
                    <p className="text-caption text-neutral-500">
                      {d.type} · {d.fileName}
                      {d.expiresAt ? ` · Expires ${new Date(d.expiresAt).toLocaleDateString()}` : ''}
                    </p>
                  </div>
                  <a
                    href={d.signedUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[40px] items-center border border-primary-700 px-3 text-caption font-semibold text-primary-700 hover:bg-primary-50"
                  >
                    Open Signed View
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </AdminShell>
  );
}
