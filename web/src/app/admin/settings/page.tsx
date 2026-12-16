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
  gstEnabled: boolean;
  gstRatePct: number;
  retentionDays: number;
  breakEvenFamilies: number;
  cities: string[];
  companyProfile: {
    name: string;
    phone: string;
    email: string;
    emergencyPhone: string;
    domainCom: string;
    domainIn: string;
    address: string;
  };
}

interface AdminAccountRow {
  id: string;
  fullName: string;
  email: string;
  adminSubRole?: 'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'SUPERVISING_NURSE' | null;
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
  const [citiesInput, setCitiesInput] = useState('Thiruvananthapuram');
  const [admins, setAdmins] = useState<AdminAccountRow[]>([]);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminSubRole, setNewAdminSubRole] = useState<'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'SUPERVISING_NURSE'>('OPERATIONS_MANAGER');

  const load = useCallback(async () => {
    const [s, l, adm] = await Promise.all([
      apiFetch<PlatformSettings>('/admin/settings'),
      apiFetch<AuditLogRow[]>(
        actionFilter ? `/admin/audit-logs?action=${encodeURIComponent(actionFilter)}` : '/admin/audit-logs',
      ),
      apiFetch<AdminAccountRow[]>('/admin/users/admin').catch(() => []),
    ]);
    setSettings(s);
    setCitiesInput((s.cities || ['Thiruvananthapuram']).join(', '));
    setLogs(l);
    setAdmins(adm);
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
        body: JSON.stringify({
          geofenceRadiusMeters: settings.geofenceRadiusMeters,
          checkInOpenBeforeMinutes: settings.checkInOpenBeforeMinutes,
          checkInCloseAfterMinutes: settings.checkInCloseAfterMinutes,
          graceMinutes: settings.graceMinutes,
          maxClientsPerPartner: settings.maxClientsPerPartner,
          requireCheckInSelfie: settings.requireCheckInSelfie,
          billingEnabled: settings.billingEnabled,
          gstEnabled: settings.gstEnabled,
          gstRatePct: settings.gstRatePct,
          retentionDays: settings.retentionDays,
          breakEvenFamilies: settings.breakEvenFamilies,
          cities: citiesInput
            .split(',')
            .map((c) => c.trim())
            .filter(Boolean),
          companyProfile: settings.companyProfile,
        }),
      });
      showToast({ title: 'Settings Saved', description: 'Geofence, company contact, GST & retention rules updated.', tone: 'success' });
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
          adminSubRole: newAdminSubRole,
        }),
      });
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      showToast({ title: 'Staff Account Created', description: `Created with sub-role ${newAdminSubRole}.`, tone: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Restricted to Super Admin', tone: 'danger' });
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
              label="Max Active Clients Per Companion"
              type="number"
              value={String(settings.maxClientsPerPartner)}
              onChange={(e) => setSettings({ ...settings, maxClientsPerPartner: Number(e.target.value) })}
            />
            <Input
              label="GST Rate (%)"
              type="number"
              value={String(settings.gstRatePct ?? 18)}
              onChange={(e) => setSettings({ ...settings, gstRatePct: Number(e.target.value) })}
            />
            <Input
              label="Pilot Break-Even Target (Families)"
              type="number"
              value={String(settings.breakEvenFamilies ?? 23)}
              onChange={(e) => setSettings({ ...settings, breakEvenFamilies: Number(e.target.value) })}
            />
            <Input
              label="DPDP Data Retention (Days)"
              type="number"
              value={String(settings.retentionDays ?? 365)}
              onChange={(e) => setSettings({ ...settings, retentionDays: Number(e.target.value) })}
            />
            <Input
              label="Active Service Cities (comma-separated)"
              value={citiesInput}
              onChange={(e) => setCitiesInput(e.target.value)}
            />
          </div>
          <div className="border-t border-neutral-200 pt-4 space-y-3">
            <h3 className="font-semibold text-neutral-950">Public Company Contact &amp; Domain Settings</h3>
            <p className="text-caption text-neutral-500">
              Defaults show placeholders ([company phone], [company email]) across website &amp; email templates until updated here.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Input
                label="Company Phone"
                value={settings.companyProfile?.phone || '[company phone]'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, phone: e.target.value } })}
              />
              <Input
                label="Emergency / SOS Phone"
                value={settings.companyProfile?.emergencyPhone || '[company phone]'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, emergencyPhone: e.target.value } })}
              />
              <Input
                label="Company Email"
                value={settings.companyProfile?.email || '[company email]'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, email: e.target.value } })}
              />
              <Input
                label="Primary Domain (.com)"
                value={settings.companyProfile?.domainCom || 'sanidhyamcare.com'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, domainCom: e.target.value } })}
              />
              <Input
                label="Secondary Domain (.in)"
                value={settings.companyProfile?.domainIn || 'sanidhyamcare.in'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, domainIn: e.target.value } })}
              />
              <Input
                label="Pilot Office Address"
                value={settings.companyProfile?.address || 'Thiruvananthapuram, Kerala'}
                onChange={(e) => setSettings({ ...settings, companyProfile: { ...settings.companyProfile, address: e.target.value } })}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.billingEnabled}
                onChange={(e) => setSettings({ ...settings, billingEnabled: e.target.checked })}
                className="h-4 w-4 accent-primary-700"
              />
              <span>Enable Billing &amp; Invoices</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.gstEnabled}
                onChange={(e) => setSettings({ ...settings, gstEnabled: e.target.checked })}
                className="h-4 w-4 accent-primary-700"
              />
              <span>Charge GST Separately on Plans &amp; Add-Ons</span>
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

      <section className="border border-neutral-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-h5 font-semibold">Admin Staff &amp; Sub-Role Permissions Matrix</h2>
        <p className="text-caption text-neutral-600">
          <strong>Super Admin</strong>: full system access &amp; plan rates · <strong>Operations Manager</strong>: family pipeline, matching, circles &amp; confidential concerns · <strong>Supervising Nurse</strong>: companion clinical sign-off &amp; weekly reports.
        </p>
        <div className="divide-y divide-neutral-200">
          {admins.map((a) => (
            <div key={a.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-body-sm">
              <span><strong>{a.fullName}</strong> ({a.email})</span>
              <select
                aria-label={`Sub-role for ${a.fullName}`}
                value={a.adminSubRole || 'SUPER_ADMIN'}
                onChange={async (e) => {
                  await apiFetch(`/admin/users/admin/${a.id}/sub-role`, {
                    method: 'PATCH',
                    body: JSON.stringify({ adminSubRole: e.target.value }),
                  });
                  showToast({ title: 'Admin Sub-Role Updated', tone: 'success' });
                  load();
                }}
                className="min-h-[38px] border border-neutral-300 bg-white px-2 text-caption font-semibold"
              >
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="OPERATIONS_MANAGER">Operations Manager</option>
                <option value="SUPERVISING_NURSE">Supervising Nurse</option>
              </select>
            </div>
          ))}
        </div>
        <form onSubmit={createAdmin} className="space-y-4 pt-3 border-t border-neutral-200">
          <h3 className="font-semibold text-neutral-950">Add Staff Sub-Role Account</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <Input label="Full Name" value={newAdminName} onChange={(e) => setNewAdminName(e.target.value)} required />
            <Input label="Email" type="email" value={newAdminEmail} onChange={(e) => setNewAdminEmail(e.target.value)} required />
            <PasswordInput label="Password (min 8)" value={newAdminPassword} onChange={(e) => setNewAdminPassword(e.target.value)} required />
            <label className="block text-body font-medium">
              Sub-Role
              <select
                value={newAdminSubRole}
                onChange={(e) => setNewAdminSubRole(e.target.value as typeof newAdminSubRole)}
                className="mt-1.5 block w-full min-h-[48px] border border-neutral-300 bg-white px-3 text-body"
              >
                <option value="OPERATIONS_MANAGER">Operations Manager</option>
                <option value="SUPERVISING_NURSE">Supervising Nurse</option>
                <option value="SUPER_ADMIN">Super Admin</option>
              </select>
            </label>
          </div>
          <Button type="submit">Create Staff Account</Button>
        </form>
      </section>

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
