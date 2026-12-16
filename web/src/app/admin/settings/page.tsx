'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AccountSettingsView, AdminShell, StatusBadge } from '@/components/portal';
import { Button, Input, PasswordInput, useToast } from '@/components/ui';
import { apiFetch } from '@/lib/api';

interface PlatformSettings {
  geofenceRadiusMeters: number;
  checkInOpenBeforeMinutes: number;
  checkInCloseAfterMinutes: number;
  graceMinutes: number;
  maxClientsPerPartner: number;
  requireCheckInSelfie: boolean;
  billingEnabled: boolean;
}

interface AuditLogRow {
  id: string;
  action: string;
  targetType: string;
  createdAt: string;
  actorUser?: { fullName: string; role: string } | null;
}

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');

  const load = useCallback(async () => {
    const [s, l] = await Promise.all([
      apiFetch<PlatformSettings>('/admin/settings'),
      apiFetch<AuditLogRow[]>(
        actionFilter ? `/admin/audit-logs?action=${encodeURIComponent(actionFilter)}` : '/admin/audit-logs',
      ),
    ]);
    setSettings(s);
    setLogs(l);
  }, [actionFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      showToast({ title: 'Settings Saved', description: 'Geofence, shift window & billing rules updated.', tone: 'success' });
      load();
    } finally {
      setSaving(false);
    }
  };

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/admin/users/admin', {
        method: 'POST',
        body: JSON.stringify({
          fullName: newAdminName,
          email: newAdminEmail,
          password: newAdminPassword,
        }),
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      showToast({ title: 'Admin Created', description: 'New coordinator admin account is ready.', tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', tone: 'danger' });
    }
  };

  return (
    <AdminShell>
      <div>
        <h1 className="font-display text-h3 font-light">Platform Settings & Audit Log</h1>
        <p className="text-body text-neutral-600">
          Configure geofence radius, attendance windows, partner client caps, extra admins, security, and inspect audit logs.
        </p>
      </div>

      {settings && (
        <form onSubmit={saveSettings} className="border border-neutral-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-h5 font-semibold">Operational Rules & Geofence</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Input
              label="Geofence Radius (meters)"
              type="number"
              value={String(settings.geofenceRadiusMeters)}
              onChange={(e) => setSettings({ ...settings, geofenceRadiusMeters: Number(e.target.value) })}
            />
            <Input
              label="Check-in Opens Before Shift (min)"
              type="number"
              value={String(settings.checkInOpenBeforeMinutes)}
              onChange={(e) => setSettings({ ...settings, checkInOpenBeforeMinutes: Number(e.target.value) })}
            />
            <Input
              label="Check-in Closes After Shift Start (min)"
              type="number"
              value={String(settings.checkInCloseAfterMinutes)}
              onChange={(e) => setSettings({ ...settings, checkInCloseAfterMinutes: Number(e.target.value) })}
            />
            <Input
              label="Late Grace Period (min)"
              type="number"
              value={String(settings.graceMinutes)}
              onChange={(e) => setSettings({ ...settings, graceMinutes: Number(e.target.value) })}
            />
            <Input
              label="Max Active Clients Per Partner"
              type="number"
              value={String(settings.maxClientsPerPartner)}
              onChange={(e) => setSettings({ ...settings, maxClientsPerPartner: Number(e.target.value) })}
            />
          </div>
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.billingEnabled}
                onChange={(e) => setSettings({ ...settings, billingEnabled: e.target.checked })}
                className="h-4 w-4 accent-primary-700"
              />
              <span>Enable Optional Monthly Billing & Invoices</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.requireCheckInSelfie}
                onChange={(e) => setSettings({ ...settings, requireCheckInSelfie: e.target.checked })}
                className="h-4 w-4 accent-primary-700"
              />
              <span>Require Check-in Selfie Photo</span>
            </label>
          </div>
          <Button type="submit" loading={saving}>Save Platform Settings</Button>
        </form>
      )}

      <form onSubmit={createAdmin} className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h5 font-semibold">Add Coordinator Admin Account</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Input label="Full Name" value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} required />
          <Input label="Email" type="email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} required />
          <PasswordInput label="Password (min 8)" value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)} required />
        </div>
        <Button type="submit">Create Admin</Button>
      </form>

      <section className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-h5 font-semibold">Audit Log ({logs.length})</h2>
          <input
            type="search"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. ASSIGN, VERIFY)..."
            className="min-h-[40px] border border-neutral-300 px-3 text-body w-72"
          />
        </div>
        <div className="divide-y divide-neutral-100 max-h-96 overflow-y-auto">
          {logs.map((l) => (
            <div key={l.id} className="py-2.5 flex flex-wrap justify-between gap-2 text-caption">
              <div className="flex items-center gap-2">
                <StatusBadge status={l.targetType} />
                <span className="font-semibold">{l.action}</span>
                <span className="text-neutral-500">by {l.actorUser?.fullName || 'System'}</span>
              </div>
              <span className="text-neutral-500">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>

      <AccountSettingsView showSupportTickets={false} />
    </AdminShell>
  );
}
