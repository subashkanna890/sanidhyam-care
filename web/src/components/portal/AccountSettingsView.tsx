'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, ShieldAlert, Sliders, Ticket } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import { useAccessibility } from '@/components/providers/ThemeAccessibilityProvider';
import { Badge, Button, Input, PasswordInput, Textarea, useToast } from '@/components/ui';
import { API_BASE_URL, apiFetch } from '@/lib/api';

interface SessionRow {
  id: string;
  createdAt: string;
  expiresAt: string;
}

interface TicketRow {
  id: string;
  subject: string;
  category: string;
  message: string;
  status: string;
  adminReply?: string | null;
  createdAt: string;
}

export function AccountSettingsView({ showSupportTickets = true }: { showSupportTickets?: boolean }) {
  const router = useRouter();
  const { user, refreshAuth } = useAuth();
  const { showToast } = useToast();
  const { theme, toggleTheme, largeText, toggleLargeText, highContrast, toggleHighContrast } =
    useAccessibility();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [notifEmail, setNotifEmail] = useState(true);
  const [notifPush, setNotifPush] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    apiFetch<SessionRow[]>('/auth/sessions').then(setSessions).catch(() => {});
    if (showSupportTickets) {
      apiFetch<TicketRow[]>('/tickets').then(setTickets).catch(() => {});
    }
  }, [showSupportTickets]);

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await apiFetch('/auth/preferences', {
        method: 'POST',
        body: JSON.stringify({ fullName, phone, notifEmail, notifPush }),
      });
      await refreshAuth();
      showToast({ title: 'Preferences saved', description: 'Profile and notification settings updated.', tone: 'success' });
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save settings.',
        tone: 'danger',
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      showToast({ title: 'Password updated', description: 'Your password has been changed cleanly.', tone: 'success' });
    } catch (err) {
      showToast({
        title: 'Password update failed',
        description: err instanceof Error ? err.message : 'Verify your current password.',
        tone: 'danger',
      });
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogoutEverywhere = async () => {
    await apiFetch('/auth/logout-everywhere', { method: 'POST' }).catch(() => {});
    router.replace('/login');
    router.refresh();
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setTicketBusy(true);
    try {
      const created = await apiFetch<TicketRow>('/tickets', {
        method: 'POST',
        body: JSON.stringify({ subject: ticketSubject, message: ticketMessage }),
      });
      setTickets((prev) => [created, ...prev]);
      setTicketSubject('');
      setTicketMessage('');
      showToast({ title: 'Support ticket submitted', description: 'Sanidhyam support will reply soon.', tone: 'success' });
    } catch (err) {
      showToast({
        title: 'Ticket failed',
        description: err instanceof Error ? err.message : 'Check fields.',
        tone: 'danger',
      });
    } finally {
      setTicketBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Display & Accessibility (moved cleanly into portal Settings) */}
      <section className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="h-5 w-5 text-primary-700" />
          <h2 className="font-display text-h4 font-normal">Display & Accessibility</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={toggleLargeText}
            className="min-h-[54px] border border-neutral-300 px-4 py-3 text-left flex items-center justify-between hover:bg-neutral-50"
          >
            <span className="font-medium">Large Text (A+)</span>
            <Badge tone={largeText ? 'success' : 'neutral'}>{largeText ? 'ON' : 'OFF'}</Badge>
          </button>
          <button
            type="button"
            onClick={toggleHighContrast}
            className="min-h-[54px] border border-neutral-300 px-4 py-3 text-left flex items-center justify-between hover:bg-neutral-50"
          >
            <span className="font-medium">High Contrast</span>
            <Badge tone={highContrast ? 'success' : 'neutral'}>{highContrast ? 'ON' : 'OFF'}</Badge>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[54px] border border-neutral-300 px-4 py-3 text-left flex items-center justify-between hover:bg-neutral-50"
          >
            <span className="font-medium">Color Mode</span>
            <Badge tone="info">{theme.toUpperCase()}</Badge>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSavePrefs} className="border border-neutral-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-h4 font-normal">Profile & Notifications</h2>
          <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Input label="Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label className="flex items-center gap-2.5 min-h-[42px] cursor-pointer">
            <input type="checkbox" checked={notifEmail} onChange={(e) => setNotifEmail(e.target.checked)} className="h-4 w-4 accent-primary-700" />
            <span className="text-body">Receive email notifications for shifts, logs & updates</span>
          </label>
          <label className="flex items-center gap-2.5 min-h-[42px] cursor-pointer">
            <input type="checkbox" checked={notifPush} onChange={(e) => setNotifPush(e.target.checked)} className="h-4 w-4 accent-primary-700" />
            <span className="text-body">Receive push alerts</span>
          </label>
          <Button type="submit" loading={savingPrefs}>
            Save Profile Preferences
          </Button>
        </form>

        <form onSubmit={handleChangePassword} className="border border-neutral-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary-700" />
            <h2 className="font-display text-h4 font-normal">Change Password</h2>
          </div>
          <PasswordInput
            label="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <PasswordInput
            label="New Password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Button type="submit" loading={changingPwd}>
            Update Password
          </Button>
        </form>
      </div>

      {/* Security Sessions */}
      <section className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-primary-700" />
            <h2 className="font-display text-h4 font-normal">Active Sessions ({sessions.length})</h2>
          </div>
          <Button variant="danger" onClick={handleLogoutEverywhere}>
            Log Out Everywhere
          </Button>
        </div>
          <div className="divide-y divide-neutral-200">
          {sessions.map((s) => (
            <div key={s.id} className="py-3 flex flex-wrap justify-between gap-2 text-caption text-neutral-600">
              <span>Session started: {new Date(s.createdAt).toLocaleString()}</span>
              <span>Expires: {new Date(s.expiresAt).toLocaleDateString()}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h4 font-normal">Personal Data Export &amp; Deletion (India DPDP Act)</h2>
        <p className="text-body-sm text-neutral-600">
          Download a complete JSON archive of your account and care history, or submit a formal data erasure request.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href={`${API_BASE_URL}/privacy/export`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[44px] items-center border border-primary-700 px-4 text-body-sm font-semibold text-primary-700 hover:bg-primary-50"
          >
            Download My Data (JSON)
          </a>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (deleteReason.trim().length < 5) return;
            setDeleteBusy(true);
            try {
              await apiFetch('/privacy/delete-request', {
                method: 'POST',
                body: JSON.stringify({ reason: deleteReason }),
              });
              setDeleteReason('');
              showToast({ title: 'Data Deletion Request Logged', description: 'Operations Manager will verify & process your DPDP erasure request.', tone: 'warning' });
            } finally {
              setDeleteBusy(false);
            }
          }}
          className="space-y-3 max-w-xl pt-2 border-t border-neutral-200"
        >
          <Textarea
            label="Request Personal Data Deletion"
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
            placeholder="Reason for data erasure request..."
          />
          <Button type="submit" variant="danger" loading={deleteBusy} disabled={deleteReason.trim().length < 5}>
            Submit DPDP Deletion Request
          </Button>
        </form>
      </section>

      {showSupportTickets && (
        <section className="border border-neutral-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Ticket className="h-5 w-5 text-primary-700" />
            <h2 className="font-display text-h4 font-normal">Help & Support Tickets</h2>
          </div>
          <form onSubmit={handleCreateTicket} className="space-y-3 max-w-xl">
            <Input
              label="Subject"
              placeholder="e.g. Need help updating shift schedule"
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              required
            />
            <Textarea
              label="Description"
              placeholder="Describe how our team can assist..."
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              required
            />
            <Button type="submit" loading={ticketBusy}>
              Submit Support Ticket
            </Button>
          </form>
          {tickets.length > 0 && (
            <div className="divide-y divide-neutral-200 pt-4">
              {tickets.map((t) => (
                <div key={t.id} className="py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{t.subject}</span>
                    <Badge tone={t.status === 'OPEN' ? 'warning' : 'success'}>{t.status}</Badge>
                  </div>
                  <p className="text-body text-neutral-600">{t.message}</p>
                  {t.adminReply && (
                    <p className="text-caption text-primary-700 font-medium">Admin Reply: {t.adminReply}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
