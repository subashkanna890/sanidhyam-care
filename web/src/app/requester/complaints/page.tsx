'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { FileCheck2, FileText, Upload } from 'lucide-react';
import { EmptyState, ErrorState, RequesterShell, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface ComplaintsDocsPayload {
  complaints: {
    id: string;
    category: string;
    subject: string;
    description: string;
    status: string;
    resolutionNote?: string | null;
    createdAt: string;
    careRequest?: { title: string } | null;
  }[];
  billingEnabled: boolean;
  ownDocs: { id: string; type: string; title: string; fileName: string; signedUrl: string }[];
  partnerDocs: { id: string; type: string; title: string; fileName: string; signedUrl: string }[];
  invoices: {
    id: string;
    billingMonth: string;
    completedShifts: number;
    amountInr: number;
    status: string;
    careRequest: { title: string };
  }[];
}

interface CareRequestSummary {
  id: string;
  title: string;
}

export default function RequesterComplaintsDocsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<ComplaintsDocsPayload | null>(null);
  const [requests, setRequests] = useState<CareRequestSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState('SERVICE_QUALITY');
  const [careRequestId, setCareRequestId] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [docTitle, setDocTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [concernSubject, setConcernSubject] = useState('');
  const [concernDetails, setConcernDetails] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [payload, reqs] = await Promise.all([
        apiFetch<ComplaintsDocsPayload>('/requester/complaints-docs'),
        apiFetch<CareRequestSummary[]>('/requester/requests'),
      ]);
      setData(payload);
      setRequests(reqs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load complaints and documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      await apiFetch('/requester/complaints', {
        method: 'POST',
        body: JSON.stringify({
          careRequestId: careRequestId || undefined,
          category,
          subject: subject.trim(),
          description: description.trim(),
        }),
      });
      showToast({
        title: category === 'PARTNER_CHANGE' ? 'Partner change request submitted' : 'Complaint filed',
        tone: 'success',
      });
      setSubject('');
      setDescription('');
      await load();
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : 'Failed to submit',
        tone: 'danger',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !docTitle.trim()) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('type', 'MEDICAL_RECORD');
      form.append('title', docTitle.trim());
      const res = await fetch(`${API_BASE_URL}/uploads`, {
        method: 'POST',
        credentials: 'include',
        body: form,
      });
      if (!res.ok) throw new Error('Document upload failed.');
      showToast({ title: 'Document uploaded securely', tone: 'success' });
      setDocTitle('');
      setFile(null);
      await load();
    } catch (err) {
      showToast({
        title: err instanceof Error ? err.message : 'Upload failed',
        tone: 'danger',
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Complaints, Companion Change & Documents</h1>
        <p className="text-body text-neutral-600">
          Request a Sanidhyam Companion replacement, raise support complaints, and access verified documents.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : error || !data ? (
        <ErrorState message={error || 'Unable to load data.'} onRetry={load} />
      ) : (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleComplaintSubmit} className="border border-neutral-200 bg-white p-5 space-y-4">
              <h2 className="font-semibold text-neutral-900">File a Complaint or Partner Change Request</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-caption font-semibold text-neutral-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-11 w-full border border-neutral-300 bg-white px-3 text-body-sm"
                  >
                    <option value="SERVICE_QUALITY">Service Quality Issue</option>
                    <option value="PARTNER_CHANGE">Request Partner Change</option>
                    <option value="PUNCTUALITY">Punctuality / Attendance</option>
                    <option value="BILLING">Billing / Agreement</option>
                    <option value="OTHER">Other Issue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-caption font-semibold text-neutral-700 mb-1">Care Request (Optional)</label>
                  <select
                    value={careRequestId}
                    onChange={(e) => setCareRequestId(e.target.value)}
                    className="h-11 w-full border border-neutral-300 bg-white px-3 text-body-sm"
                  >
                    <option value="">General Account</option>
                    {requests.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <Input
                label="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
                placeholder="Brief summary of the issue or replacement reason"
              />
              <div>
                <label className="block text-caption font-semibold text-neutral-700 mb-1">Details</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  rows={3}
                  placeholder="Describe the situation so the coordinator team can act quickly..."
                  className="w-full border border-neutral-300 p-3 text-body-sm"
                />
              </div>
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Submit Ticket'}
              </Button>
            </form>

            <form onSubmit={handleUpload} className="border border-neutral-200 bg-white p-5 space-y-4">
              <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
                <Upload className="h-4 w-4 text-primary-700" /> Upload Elder Medical or ID Record
              </h2>
              <Input
                label="Document Title"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                required
                placeholder="e.g., Discharge Summary or Aadhaar Copy"
              />
              <div>
                <label className="block text-caption font-semibold text-neutral-700 mb-1">File (PDF, PNG, JPG)</label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  required
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="w-full border border-neutral-300 p-2 text-body-sm"
                />
              </div>
              <Button type="submit" disabled={uploading}>
                {uploading ? 'Uploading...' : 'Upload Document'}
              </Button>
            </form>
          </div>

          <div className="space-y-3">
            <h2 className="font-semibold text-neutral-900">Submitted Tickets ({data.complaints.length})</h2>
            {data.complaints.length === 0 ? (
              <EmptyState title="No tickets filed" description="Any complaints or Sanidhyam Companion change requests appear here." />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.complaints.map((c) => (
                  <div key={c.id} className="border border-neutral-200 bg-white p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="neutral">{c.category.replace(/_/g, ' ')}</Badge>
                      <Badge tone={c.status === 'RESOLVED' ? 'success' : c.status === 'DISMISSED' ? 'neutral' : 'warning'}>
                        {c.status}
                      </Badge>
                    </div>
                    <h3 className="font-semibold text-neutral-900">{c.subject}</h3>
                    <p className="text-body-sm text-neutral-700">{c.description}</p>
                    {c.resolutionNote && (
                      <p className="border-t border-neutral-100 pt-2 text-caption text-emerald-800">
                        Admin Note: {c.resolutionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="border border-neutral-200 bg-white p-5 space-y-3">
              <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary-700" /> Your Uploaded Documents ({data.ownDocs.length})
              </h2>
              {data.ownDocs.length === 0 ? (
                <p className="text-body-sm text-neutral-500">No documents uploaded yet.</p>
              ) : (
                data.ownDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between border-b border-neutral-100 pb-2 text-body-sm">
                    <div>
                      <p className="font-medium text-neutral-900">{d.title}</p>
                      <p className="text-caption text-neutral-500">{d.fileName}</p>
                    </div>
                    <a
                      href={`${API_BASE_URL}${d.signedUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-caption font-semibold text-primary-800 underline"
                    >
                      View
                    </a>
                  </div>
                ))
              )}
            </div>

            <div className="border border-neutral-200 bg-white p-5 space-y-3">
              <h2 className="font-semibold text-neutral-900 flex items-center gap-2">
                <FileCheck2 className="h-4 w-4 text-emerald-700" /> Assigned Companion Verified Docs ({data.partnerDocs.length})
              </h2>
              {data.partnerDocs.length === 0 ? (
                <p className="text-body-sm text-neutral-500">
                  Police clearance and training certificates unlock once your Sanidhyam Companion accepts the assignment.
                </p>
              ) : (
                data.partnerDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between border-b border-neutral-100 pb-2 text-body-sm">
                    <div>
                      <p className="font-medium text-neutral-900">{d.title}</p>
                      <p className="text-caption text-neutral-500">{d.type}</p>
                    </div>
                    <a
                      href={`${API_BASE_URL}${d.signedUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-caption font-semibold text-primary-800 underline"
                    >
                      View
                    </a>
                  </div>
                ))
              )}
            </div>
          </div>

          {data.billingEnabled && data.invoices.length > 0 && (
            <div className="border border-neutral-200 bg-white p-5 space-y-3">
              <h2 className="font-semibold text-neutral-900">Monthly Invoices</h2>
              <div className="divide-y divide-neutral-200 text-body-sm">
                {data.invoices.map((inv) => (
                  <div key={inv.id} className="py-2 flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{inv.careRequest.title}</p>
                      <p className="text-caption text-neutral-500">
                        Month: {inv.billingMonth} · {inv.completedShifts} shifts
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">₹{inv.amountInr}</p>
                      <Badge tone={inv.status === 'PAID' ? 'success' : 'warning'}>{inv.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/concerns', {
                method: 'POST',
                body: JSON.stringify({
                  careRequestId: careRequestId || undefined,
                  category: 'SAFETY',
                  subject: concernSubject,
                  details: concernDetails,
                }),
              });
              setConcernSubject('');
              setConcernDetails('');
              showToast({
                title: 'Confidential Concern Submitted',
                description: 'Sent directly to the Operations Manager (hidden from the companion).',
                tone: 'success',
              });
            }}
            className="border border-neutral-900 bg-neutral-50 p-5 space-y-3"
          >
            <h2 className="font-semibold text-neutral-950">Report a Private &amp; Confidential Concern (Operations Manager Only)</h2>
            <p className="text-caption text-neutral-600">
              Concerns submitted here go directly and confidentially to Sanidhyam&apos;s Operations Manager.
            </p>
            <Input label="Subject" value={concernSubject} onChange={(e) => setConcernSubject(e.target.value)} required />
            <textarea
              value={concernDetails}
              onChange={(e) => setConcernDetails(e.target.value)}
              rows={3}
              required
              placeholder="Private safety, boundary, or care quality concern..."
              className="w-full border border-neutral-300 bg-white p-3 text-body-sm"
            />
            <Button type="submit">Send Confidentially to Manager</Button>
          </form>
        </div>
      )}
    </RequesterShell>
  );
}
