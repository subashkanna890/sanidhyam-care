'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Calendar, Download, Users } from 'lucide-react';
import { RequesterShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface CircleRow {
  id: string;
  title: string;
  eventDate: string;
  venue: string;
  capacity: number;
  description: string;
  status: string;
  participants: { elderProfile: { id: string; name: string }; rsvpStatus: string }[];
}

interface MemoryPayload {
  elder: { id: string; name: string };
  allowMemoryBook: boolean;
  entries: { id: string; title: string; story: string; quoteFromElder?: string | null; entryDate: string }[];
}

export default function RequesterCirclesPage() {
  const { showToast } = useToast();
  const [circles, setCircles] = useState<CircleRow[]>([]);
  const [elders, setElders] = useState<{ id: string; name: string }[]>([]);
  const [selectedElderId, setSelectedElderId] = useState('');
  const [memoryBook, setMemoryBook] = useState<MemoryPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, els] = await Promise.all([
        apiFetch<CircleRow[]>('/circles'),
        apiFetch<{ id: string; name: string }[]>('/requester/elders'),
      ]);
      setCircles(c);
      setElders(els);
      const activeId = selectedElderId || els[0]?.id || '';
      if (activeId) {
        setSelectedElderId(activeId);
        setMemoryBook(await apiFetch<MemoryPayload>(`/memory-book/${activeId}`));
      }
    } finally {
      setLoading(false);
    }
  }, [selectedElderId]);

  useEffect(() => {
    load();
  }, [load]);

  const rsvp = async (circleId: string, transportNeeded: boolean) => {
    if (!selectedElderId) {
      showToast({ title: 'Add an elder profile first', tone: 'danger' });
      return;
    }
    try {
      await apiFetch(`/requester/circles/${circleId}/rsvp`, {
        method: 'POST',
        body: JSON.stringify({ elderProfileId: selectedElderId, rsvpStatus: 'CONFIRMED', transportNeeded }),
      });
      showToast({ title: 'RSVP Confirmed for Sanidhyam Circle', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Unable to RSVP', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <RequesterShell>
      <div>
        <h1 className="font-display text-h3 font-light">Sanidhyam Circle & Yearly Memory Book</h1>
        <p className="text-body text-neutral-600">
          RSVP for small 4–6 senior monthly gatherings in Thiruvananthapuram and browse your parent&apos;s Yearly Memory Book.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-700" /> Monthly Sanidhyam Circle Gatherings ({circles.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {circles.map((c) => (
                <div key={c.id} className="border border-neutral-200 bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-950">{c.title}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-caption text-neutral-600">
                    <Calendar className="inline h-3.5 w-3.5 mr-1" />
                    {new Date(c.eventDate).toLocaleString('en-IN')} · {c.venue} · Spots: {c.participants.length}/{c.capacity}
                  </p>
                  <p className="text-body-sm text-neutral-700">{c.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button size="md" onClick={() => rsvp(c.id, false)}>RSVP for Parent</Button>
                    <Button size="md" variant="secondary" onClick={() => rsvp(c.id, true)}>RSVP + Request Escort Help</Button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary-700" /> Yearly Memory Book
              </h2>
              <div className="flex items-center gap-3">
                <select value={selectedElderId} onChange={(e) => setSelectedElderId(e.target.value)} className="h-10 border border-neutral-300 bg-white px-3 text-caption">
                  {elders.map((el) => (
                    <option key={el.id} value={el.id}>{el.name}</option>
                  ))}
                </select>
                {selectedElderId && (
                  <a
                    href={`${API_BASE_URL}/memory-book/${selectedElderId}/pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 underline"
                  >
                    <Download className="h-4 w-4" /> Export Memory Book PDF
                  </a>
                )}
              </div>
            </div>
            {memoryBook && !memoryBook.allowMemoryBook ? (
              <p className="text-body-sm text-neutral-600">Memory Book sharing is disabled in this elder&apos;s DPDP Consent Preferences.</p>
            ) : (memoryBook?.entries.length || 0) === 0 ? (
              <p className="text-body-sm text-neutral-500">Approved stories and quotes from Sanidhyam visits will be collected here.</p>
            ) : (
              <div className="divide-y divide-neutral-200">
                {memoryBook?.entries.map((m) => (
                  <div key={m.id} className="py-3 space-y-1">
                    <p className="font-semibold text-neutral-950">{m.title} <span className="text-caption font-normal text-neutral-500">({new Date(m.entryDate).toLocaleDateString('en-IN')})</span></p>
                    <p className="text-body-sm text-neutral-700">{m.story}</p>
                    {m.quoteFromElder && <p className="text-caption italic text-primary-800">&ldquo;{m.quoteFromElder}&rdquo;</p>}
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
