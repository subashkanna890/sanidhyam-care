'use client';

import React, { useState } from 'react';
import { Megaphone } from 'lucide-react';
import { AdminShell, MessagesView } from '@/components/portal';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

export default function AdminMessagesPage() {
  const { showToast } = useToast();
  const [targetRole, setTargetRole] = useState<'ALL' | 'CARE_PARTNER' | 'CARE_REQUESTER'>('ALL');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const sendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiFetch<{ sentCount: number }>('/admin/messages/broadcast', {
        method: 'POST',
        body: JSON.stringify({ targetRole, title, body }),
      });
      showToast({
        title: 'Announcement Broadcast',
        description: `Sent to ${res.sentCount} verified account(s).`,
        tone: 'success',
      });
      setTitle('');
      setBody('');
    } catch (err) {
      showToast({ title: 'Broadcast failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    } finally {
      setSending(false);
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Messages & Broadcasts</h1>
        <p className="text-body text-neutral-600">
          Direct coordinator inbox across families and Sanidhyam Companions, plus platform-wide announcements.
        </p>
      </div>

      <form onSubmit={sendBroadcast} className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h5 font-semibold flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-primary-700" /> Broadcast Announcement
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value as typeof targetRole)}
            aria-label="Target audience"
            className="min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
          >
            <option value="ALL">All Verified Users</option>
            <option value="CARE_PARTNER">All Sanidhyam Companions</option>
            <option value="CARE_REQUESTER">All Care Requesters</option>
          </select>
          <div className="sm:col-span-2">
            <Input
              placeholder="Announcement title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
        </div>
        <Textarea
          placeholder="Message to send via notification, email, and push..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
        />
        <Button type="submit" loading={sending}>
          Send Broadcast
        </Button>
      </form>

      <MessagesView />
    </AdminShell>
  );
}
