'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, ShieldAlert } from 'lucide-react';
import { AdminShell, EmptyState, StatusBadge, TableSkeleton } from '@/components/portal';
import { Badge, Button, Input, Modal, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface EscalationRow {
  id: string;
  sourceType: string;
  severity: string;
  title: string;
  description: string;
  status: string;
  whoWasTold: { role: string; name?: string; toldAt: string; channel?: string }[];
  actionsTaken?: { note: string; at: string }[] | null;
  resolutionNote?: string | null;
  resolvedAt?: string | null;
  dueAt?: string | null;
  createdAt: string;
  raisedBy: { fullName: string; role: string };
}

interface SpotVisitRow {
  id: string;
  visitDate: string;
  scoreOutOf10: number;
  medicineRuleOk: boolean;
  punctualityOk: boolean;
  cleanlinessOk: boolean;
  elderComfortOk: boolean;
  findings: string;
  partner: { fullName: string };
  inspector: { fullName: string };
}

interface ConcernRow {
  id: string;
  category: string;
  subject: string;
  details: string;
  status: string;
  managerNote?: string | null;
  reporter: { fullName: string; role: string };
  againstUser?: { id: string; fullName: string; status: string } | null;
}

export default function AdminEscalationsPage() {
  const { showToast } = useToast();
  const [escalations, setEscalations] = useState<EscalationRow[]>([]);
  const [spotVisits, setSpotVisits] = useState<SpotVisitRow[]>([]);
  const [concerns, setConcerns] = useState<ConcernRow[]>([]);
  const [partners, setPartners] = useState<{ id: string; fullName: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [ackTarget, setAckTarget] = useState<EscalationRow | null>(null);
  const [toldName, setToldName] = useState('');
  const [toldRole, setToldRole] = useState('SUPERVISING_NURSE');
  const [channel, setChannel] = useState('PHONE_AND_APP');
  const [actionNote, setActionNote] = useState('');

  const [resTarget, setResTarget] = useState<EscalationRow | null>(null);
  const [resNote, setResNote] = useState('');

  const [spotPartnerId, setSpotPartnerId] = useState('');
  const [spotScore, setSpotScore] = useState('8');
  const [spotFindings, setSpotFindings] = useState('');
  const [spotMedOk, setSpotMedOk] = useState(true);
  const [escFilter, setEscFilter] = useState<'ALL' | 'OPEN' | 'OVERDUE'>('ALL');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [esc, sv, con, pts] = await Promise.all([
        apiFetch<EscalationRow[]>('/admin/escalations'),
        apiFetch<SpotVisitRow[]>('/admin/spot-visits'),
        apiFetch<ConcernRow[]>('/admin/concerns').catch(() => []),
        apiFetch<{ id: string; fullName: string }[]>('/admin/partners').catch(() => []),
      ]);
      setEscalations(esc);
      setSpotVisits(sv);
      setConcerns(con);
      setPartners(pts);
      if (pts[0] && !spotPartnerId) setSpotPartnerId(pts[0].id);
    } finally {
      setLoading(false);
    }
  }, [spotPartnerId]);

  useEffect(() => {
    load();
  }, [load]);

  const acknowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ackTarget) return;
    await apiFetch(`/admin/escalations/${ackTarget.id}/acknowledge`, {
      method: 'PATCH',
      body: JSON.stringify({ toldPersonName: toldName, toldRole, channel, actionNote }),
    });
    setAckTarget(null);
    setToldName('');
    setActionNote('');
    showToast({ title: 'Notification Record Logged ("Who was told & when")', tone: 'success' });
    load();
  };

  const resolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resTarget) return;
    await apiFetch(`/admin/escalations/${resTarget.id}/resolve`, {
      method: 'PATCH',
      body: JSON.stringify({ resolutionNote: resNote }),
    });
    setResTarget(null);
    setResNote('');
    showToast({ title: 'Escalation Marked Resolved', tone: 'success' });
    load();
  };

  const logSpotVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spotPartnerId) return;
    await apiFetch('/admin/spot-visits', {
      method: 'POST',
      body: JSON.stringify({
        partnerId: spotPartnerId,
        cleanlinessOk: true,
        punctualityOk: true,
        elderComfortOk: true,
        medicineRuleOk: spotMedOk,
        scoreOutOf10: Number(spotScore) || 8,
        findings: spotFindings,
      }),
    });
    setSpotFindings('');
    showToast({ title: 'Unannounced Spot Visit Recorded', tone: 'success' });
    load();
  };

  const handleConcern = async (id: string, suspendSubject: boolean) => {
    await apiFetch(`/admin/concerns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status: suspendSubject ? 'ACTION_TAKEN' : 'INVESTIGATING',
        suspendSubject,
        managerNote: suspendSubject ? 'Suspended immediately pending investigation' : 'Under review by Operations Manager',
      }),
    });
    showToast({ title: suspendSubject ? 'Subject Account Suspended Immediately' : 'Concern Marked Under Review', tone: suspendSubject ? 'danger' : 'info' });
    load();
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Escalation Log, Spot Visits & Confidential Concerns</h1>
        <p className="text-body text-neutral-600">
          Audit every escalation (who raised it, who was told and when, resolution time), log surprise home spot visits, and act on confidential concerns.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <div className="space-y-8">
          {(() => {
            const nowMs = Date.now();
            const isOverdue = (e: EscalationRow) => e.status !== 'RESOLVED' && Boolean(e.dueAt) && new Date(e.dueAt!).getTime() < nowMs;
            const openCount = escalations.filter((e) => e.status !== 'RESOLVED').length;
            const overdueCount = escalations.filter(isOverdue).length;
            const shownEsc = escalations.filter((e) =>
              escFilter === 'OPEN' ? e.status !== 'RESOLVED' : escFilter === 'OVERDUE' ? isOverdue(e) : true,
            );
            return (
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-danger-main" /> Unified Escalation Log ({escalations.length} · Open {openCount} · Overdue {overdueCount})
                  </h2>
                  <div className="flex gap-2 text-caption">
                    {(['ALL', 'OPEN', 'OVERDUE'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setEscFilter(f)}
                        className={`px-3 py-1.5 border font-semibold ${escFilter === f ? 'bg-primary-700 text-white border-primary-700' : 'bg-white border-neutral-300'}`}
                      >
                        {f === 'ALL' ? 'All' : f === 'OPEN' ? `Open (${openCount})` : `Overdue (${overdueCount})`}
                      </button>
                    ))}
                  </div>
                </div>
                {shownEsc.length === 0 ? (
                  <EmptyState title="No escalations in this filter" description="SOS, safety exits, late checkouts, low spot-visit scores, and 2-visit switches appear here." />
                ) : (
                  <div className="border border-neutral-200 bg-white divide-y divide-neutral-200">
                    {shownEsc.map((esc) => (
                      <div key={esc.id} className="p-5 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone={esc.severity === 'HIGH' || esc.severity === 'CRITICAL' ? 'danger' : 'warning'}>{esc.severity}</Badge>
                            <StatusBadge status={esc.status} />
                            {isOverdue(esc) && <Badge tone="danger">OVERDUE</Badge>}
                            <span className="font-semibold text-neutral-950">{esc.title}</span>
                          </div>
                          <div className="flex gap-2">
                            {esc.status !== 'RESOLVED' && (
                              <>
                                <Button size="md" variant="secondary" onClick={() => setAckTarget(esc)}>Log Who Was Told</Button>
                                <Button size="md" leftIcon={<CheckCircle2 className="h-4 w-4" />} onClick={() => setResTarget(esc)}>Resolve</Button>
                              </>
                            )}
                          </div>
                        </div>
                        <p className="text-body-sm text-neutral-700">{esc.description}</p>
                        <p className="text-caption text-neutral-500">
                          Raised by {esc.raisedBy.fullName} ({esc.raisedBy.role}) at {new Date(esc.createdAt).toLocaleString('en-IN')}
                          {esc.dueAt && esc.status !== 'RESOLVED' ? ` · Target SLA: ${new Date(esc.dueAt).toLocaleTimeString('en-IN')}` : ''}
                          {esc.resolvedAt ? ` · Resolved at ${new Date(esc.resolvedAt).toLocaleString('en-IN')}` : ''}
                        </p>
                        <div className="bg-neutral-50 border border-neutral-200 p-2.5 text-caption text-neutral-700">
                          <strong>Who was told & when:</strong>{' '}
                          {(Array.isArray(esc.whoWasTold) ? esc.whoWasTold : []).map((w, idx) => (
                            <span key={idx} className="inline-block mr-3">
                              {w.name ? `${w.name} (${w.role})` : w.role} via {w.channel || 'SYSTEM'} @ {new Date(w.toldAt).toLocaleTimeString('en-IN')}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            );
          })()}

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-danger-main" /> Confidential Private Concerns ({concerns.length})
            </h2>
            {concerns.length === 0 ? (
              <p className="text-body-sm text-neutral-500">No private concerns reported.</p>
            ) : (
              <div className="divide-y divide-neutral-200">
                {concerns.map((c) => (
                  <div key={c.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge tone="danger">{c.category}</Badge>
                        <StatusBadge status={c.status} />
                        <span className="font-semibold">{c.subject}</span>
                      </div>
                      <p className="text-body-sm text-neutral-700">{c.details}</p>
                      <p className="text-caption text-neutral-500">
                        From: {c.reporter.fullName} ({c.reporter.role})
                        {c.againstUser ? ` · Regarding: ${c.againstUser.fullName} (${c.againstUser.status})` : ''}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="md" variant="secondary" onClick={() => handleConcern(c.id, false)}>Mark Investigating</Button>
                      {c.againstUser && c.againstUser.status !== 'SUSPENDED' && (
                        <Button size="md" variant="danger" onClick={() => handleConcern(c.id, true)}>Suspend Subject Immediately</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-primary-700" /> Unannounced Spot-Visit Log ({spotVisits.length})
            </h2>
            <form onSubmit={logSpotVisit} className="grid grid-cols-1 md:grid-cols-4 gap-3 border-b border-neutral-200 pb-4">
              <select value={spotPartnerId} onChange={(e) => setSpotPartnerId(e.target.value)} className="h-11 border border-neutral-300 bg-white px-3 text-body-sm">
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName}</option>
                ))}
              </select>
              <Input label="Score (1–10)" type="number" min={1} max={10} value={spotScore} onChange={(e) => setSpotScore(e.target.value)} required />
              <div className="md:col-span-2">
                <Input label="Spot Check Findings" value={spotFindings} onChange={(e) => setSpotFindings(e.target.value)} required placeholder="Observations on companion presence, cleanliness, elder comfort" />
              </div>
              <label className="md:col-span-2 flex items-center gap-2 text-body-sm cursor-pointer">
                <input type="checkbox" checked={spotMedOk} onChange={(e) => setSpotMedOk(e.target.checked)} className="h-4 w-4 accent-primary-700" />
                <span>Medicine & Cash Handling Compliance Confirmed OK</span>
              </label>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit">Log Spot Visit</Button>
              </div>
            </form>
            <div className="divide-y divide-neutral-200">
              {spotVisits.map((sv) => (
                <div key={sv.id} className="py-3 text-body-sm">
                  <p className="font-semibold">{sv.partner.fullName} — Score {sv.scoreOutOf10}/10 (Inspector: {sv.inspector.fullName})</p>
                  <p className="text-caption text-neutral-600">{sv.findings} · Compliance OK: {sv.medicineRuleOk ? 'Yes' : 'Flagged'}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      <Modal open={Boolean(ackTarget)} onClose={() => setAckTarget(null)} title="Record Escalation Notification">
        <form onSubmit={acknowledge} className="space-y-4">
          <Input label="Person Notified (Name)" value={toldName} onChange={(e) => setToldName(e.target.value)} required />
          <Input label="Role / Title" value={toldRole} onChange={(e) => setToldRole(e.target.value)} required />
          <Input label="Channel" value={channel} onChange={(e) => setChannel(e.target.value)} required />
          <Textarea label="Immediate Action Taken" value={actionNote} onChange={(e) => setActionNote(e.target.value)} />
          <Button type="submit">Log Notification & Action</Button>
        </form>
      </Modal>

      <Modal open={Boolean(resTarget)} onClose={() => setResTarget(null)} title="Resolve Escalation">
        <form onSubmit={resolve} className="space-y-4">
          <Textarea label="Final Resolution Summary" value={resNote} onChange={(e) => setResNote(e.target.value)} required />
          <Button type="submit">Mark Resolved</Button>
        </form>
      </Modal>
    </AdminShell>
  );
}
