'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { CheckCircle2, ClipboardList, Heart, Mic } from 'lucide-react';
import { Footer, Navbar, Button, Input, Badge, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface InviteViewPayload {
  invite: { id: string; fullName: string; relationship: string; accessLevel: string };
  elder: { id: string; name: string; age: number };
  allowFamilySharing: boolean;
  checklistItems: { id: string; title: string; category: string; status: string; carryOverCount: number; partnerNote?: string | null }[];
  weeklyReports: {
    id: string;
    weekStart: string;
    weekEnd: string;
    summaryText: string;
    oneThingSheSaid?: string | null;
    vitalsSummary?: string | null;
    voiceNoteUrl?: string | null;
    authorNurse: { fullName: string };
  }[];
}

export default function OverseasFamilyAccessPage() {
  const { inviteId } = useParams<{ inviteId: string }>();
  const { showToast } = useToast();
  const [data, setData] = useState<InviteViewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newTask, setNewTask] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!inviteId) return;
    setLoading(true);
    setError(null);
    try {
      setData(await apiFetch<InviteViewPayload>(`/public/family-invite/${inviteId}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open family invite.');
    } finally {
      setLoading(false);
    }
  }, [inviteId]);

  useEffect(() => {
    load();
  }, [load]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim() || !inviteId) return;
    setBusy(true);
    try {
      await apiFetch(`/public/family-invite/${inviteId}/checklist`, {
        method: 'POST',
        body: JSON.stringify({ title: newTask.trim(), category: 'OVERSEAS_FAMILY' }),
      });
      setNewTask('');
      showToast({ title: 'Checklist request added for next visit', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Unable to add task', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 text-neutral-950">
      <Navbar variant="light" />
      <main className="flex-1 pt-[calc(var(--header-h)+48px)] pb-16">
        <div className="max-w-3xl mx-auto px-6 space-y-6">
          {loading ? (
            <div className="border border-neutral-200 bg-white p-8 text-center text-body">Loading overseas family portal...</div>
          ) : error || !data ? (
            <div className="border border-danger-main/30 bg-white p-8 space-y-2">
              <h1 className="font-display text-h4 font-normal text-danger-main">Family Invite Unavailable</h1>
              <p className="text-body text-neutral-600">{error || 'This link may have been revoked.'}</p>
            </div>
          ) : (
            <>
              <div className="border border-neutral-200 bg-white p-6 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="success">{data.invite.accessLevel.replace(/_/g, ' ')}</Badge>
                  <span className="text-caption text-neutral-500">{data.invite.relationship}</span>
                </div>
                <h1 className="font-display text-h3 font-light">
                  Family Care Updates for {data.elder.name} ({data.elder.age} yrs)
                </h1>
                <p className="text-body text-neutral-600">Welcome, {data.invite.fullName}.</p>
              </div>

              <section className="border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-primary-700" /> Family Visit Checklist ({data.checklistItems.length})
                </h2>
                {data.invite.accessLevel !== 'VIEW_ONLY' && (
                  <form onSubmit={addTask} className="flex flex-wrap gap-2">
                    <div className="flex-1 min-w-[240px]">
                      <Input
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                        placeholder="Add small request (e.g. Remind Amma about evening eye drops)"
                        required
                      />
                    </div>
                    <Button type="submit" loading={busy}>+ Add Request</Button>
                  </form>
                )}
                <div className="divide-y divide-neutral-200">
                  {data.checklistItems.map((c) => (
                    <div key={c.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-body-sm">
                      <span>{c.title}</span>
                      <span className={`text-caption font-semibold ${c.status === 'DONE' ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {c.status === 'DONE' ? <CheckCircle2 className="inline h-3.5 w-3.5 mr-1" /> : null}
                        {c.status}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="border border-neutral-200 bg-white p-6 space-y-4">
                <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary-700" /> Consented Weekly Nurse Reports ({data.weeklyReports.length})
                </h2>
                {!data.allowFamilySharing ? (
                  <p className="text-body-sm text-neutral-500">
                    Named family sharing is currently paused by the elder under India DPDP privacy controls.
                  </p>
                ) : data.weeklyReports.length === 0 ? (
                  <p className="text-body-sm text-neutral-500">No published weekly reports yet.</p>
                ) : (
                  <div className="space-y-4">
                    {data.weeklyReports.map((w) => (
                      <div key={w.id} className="border border-neutral-200 bg-neutral-50 p-4 space-y-2">
                        <p className="text-caption text-neutral-500">
                          {new Date(w.weekStart).toLocaleDateString('en-IN')} – {new Date(w.weekEnd).toLocaleDateString('en-IN')} · By {w.authorNurse.fullName}
                        </p>
                        <p className="text-body text-neutral-900">{w.summaryText}</p>
                        {w.oneThingSheSaid && (
                          <p className="text-body-sm italic text-primary-800">&ldquo;{w.oneThingSheSaid}&rdquo;</p>
                        )}
                        {w.voiceNoteUrl && (
                          <p className="text-caption text-primary-700 flex items-center gap-1">
                            <Mic className="h-3.5 w-3.5" /> Consented Voice Summary: <a href={w.voiceNoteUrl} target="_blank" rel="noreferrer" className="underline">Listen</a>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
