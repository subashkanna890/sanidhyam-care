'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Calendar, Download, Plus, Users } from 'lucide-react';
import { AdminShell, StatusBadge, TableSkeleton } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface CircleRow {
  id: string;
  title: string;
  eventDate: string;
  venue: string;
  capacity: number;
  status: string;
  participants: { id: string; rsvpStatus: string; elderProfile: { name: string } }[];
}

export default function AdminCirclesMemoryPage() {
  const { showToast } = useToast();
  const [circles, setCircles] = useState<CircleRow[]>([]);
  const [elders, setElders] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [venue, setVenue] = useState('Kowdiar Community Lounge, Thiruvananthapuram');
  const [capacity, setCapacity] = useState('6');
  const [description, setDescription] = useState('');

  const [memElderId, setMemElderId] = useState('');
  const [memTitle, setMemTitle] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memQuote, setMemQuote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [c, reqs] = await Promise.all([
        apiFetch<CircleRow[]>('/circles'),
        apiFetch<{ items: { elderProfile?: { id: string; name: string } | null }[] }>('/admin/care-requests?limit=100').catch(() => ({ items: [] })),
      ]);
      setCircles(c);
      const uniqueElders: { id: string; name: string }[] = [];
      for (const r of reqs.items || []) {
        if (r.elderProfile && !uniqueElders.some((e) => e.id === r.elderProfile!.id)) {
          uniqueElders.push(r.elderProfile);
        }
      }
      setElders(uniqueElders);
      if (uniqueElders[0] && !memElderId) setMemElderId(uniqueElders[0].id);
    } finally {
      setLoading(false);
    }
  }, [memElderId]);

  useEffect(() => {
    load();
  }, [load]);

  const createCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/admin/circles', {
      method: 'POST',
      body: JSON.stringify({ title, eventDate: new Date(eventDate).toISOString(), venue, capacity: Number(capacity) || 6, description }),
    });
    setTitle('');
    setDescription('');
    showToast({ title: 'Sanidhyam Circle Event Created', tone: 'success' });
    load();
  };

  const addMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memElderId) return;
    await apiFetch('/memory-book', {
      method: 'POST',
      body: JSON.stringify({ elderProfileId: memElderId, title: memTitle, story: memStory, quoteFromElder: memQuote, approvedByElder: true }),
    });
    setMemTitle('');
    setMemStory('');
    setMemQuote('');
    showToast({ title: 'Memory Book Entry Added', tone: 'success' });
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Sanidhyam Circle & Yearly Memory Book</h1>
        <p className="text-body text-neutral-600">
          Host small monthly gatherings for 4–6 seniors and curate approved stories for each elder&apos;s Yearly Memory Book PDF.
        </p>
      </div>

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <div className="space-y-8">
          <form onSubmit={createCircle} className="border border-neutral-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
              <Users className="h-5 w-5 text-primary-700" /> Schedule Monthly Sanidhyam Circle (4–6 Seniors)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input label="Event Title" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="e.g. January Tea & Classical Music Afternoon" />
              <Input label="Date & Time" type="datetime-local" value={eventDate} onChange={(e) => setEventDate(e.target.value)} required />
              <Input label="Capacity (Default 6)" type="number" min={2} max={10} value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
            </div>
            <Input label="Venue" value={venue} onChange={(e) => setVenue(e.target.value)} required />
            <Textarea label="Description & Activities" value={description} onChange={(e) => setDescription(e.target.value)} required />
            <Button type="submit" leftIcon={<Plus className="h-4 w-4" />}>Publish Circle Event</Button>
          </form>

          <section className="border border-neutral-200 bg-white divide-y divide-neutral-200">
            {circles.map((c) => (
              <div key={c.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-neutral-950">{c.title}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-caption text-neutral-600">
                    <Calendar className="inline h-3.5 w-3.5 mr-1" />
                    {new Date(c.eventDate).toLocaleString('en-IN')} · {c.venue} · {c.participants.length}/{c.capacity} Seniors
                  </p>
                </div>
              </div>
            ))}
          </section>

          <form onSubmit={addMemory} className="border border-neutral-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary-700" /> Add Yearly Memory Book Entry
              </h2>
              {memElderId && (
                <a
                  href={`${API_BASE_URL}/memory-book/${memElderId}/pdf`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-caption font-semibold text-primary-700 underline"
                >
                  <Download className="h-4 w-4" /> Download Memory Book PDF
                </a>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block text-body font-medium">
                Elder Profile
                <select value={memElderId} onChange={(e) => setMemElderId(e.target.value)} className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3">
                  {elders.map((el) => (
                    <option key={el.id} value={el.id}>{el.name}</option>
                  ))}
                </select>
              </label>
              <Input label="Moment Title" value={memTitle} onChange={(e) => setMemTitle(e.target.value)} required placeholder="e.g. Childhood stories from Palayam" />
            </div>
            <Textarea label="Story / Memory" value={memStory} onChange={(e) => setMemStory(e.target.value)} required />
            <Input label="Direct Quote from Elder (Optional)" value={memQuote} onChange={(e) => setMemQuote(e.target.value)} />
            <Button type="submit" disabled={!memElderId}>Save Memory Entry</Button>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
