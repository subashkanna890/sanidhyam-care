'use client';

import React, { useMemo } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CalendarCheck,
  ClipboardList,
  FileText,
  LayoutDashboard,
  MailCheck,
  MessageSquare,
  Repeat,
  Settings,
  ShieldAlert,
  ShieldCheck,
  UmbrellaOff,
  UserCheck,
  Users,
} from 'lucide-react';
import { PortalNavItem, PortalShell } from './PortalShell';

export function AdminShell({ children }: { children: React.ReactNode }) {
  const navItems: PortalNavItem[] = useMemo(
    () => [
      { href: '/admin', label: 'Overview', icon: LayoutDashboard },
      { href: '/admin/verifications', label: 'Verification Queue', icon: ShieldCheck },
      { href: '/admin/care-requests', label: 'Care Requests', icon: ClipboardList },
      { href: '/admin/assignments', label: 'Assignments', icon: Repeat },
      { href: '/admin/enquiries', label: 'Enquiries', icon: MailCheck },
      { href: '/admin/partners', label: 'Care Partners', icon: UserCheck },
      { href: '/admin/requesters', label: 'Care Requesters', icon: Users },
      { href: '/admin/attendance', label: 'Attendance & Map', icon: CalendarCheck },
      { href: '/admin/leave', label: 'Leave Requests', icon: UmbrellaOff },
      { href: '/admin/reports', label: 'Care Logs & Incidents', icon: FileText },
      { href: '/admin/complaints', label: 'Complaints & Reviews', icon: ShieldAlert },
      { href: '/admin/sos', label: 'SOS Alerts', icon: AlertTriangle },
      { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
      { href: '/admin/analytics', label: 'Analytics & Billing', icon: BarChart3 },
      { href: '/admin/cms', label: 'Content CMS', icon: FileText },
      { href: '/admin/settings', label: 'Settings & Audit', icon: Settings },
    ],
    [],
  );

  return (
    <PortalShell expectedRole="ADMIN" portalLabel="Admin Portal" navItems={navItems}>
      {children}
    </PortalShell>
  );
}

export function PartnerShell({ children }: { children: React.ReactNode }) {
  const navItems: PortalNavItem[] = useMemo(
    () => [
      { href: '/partner', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/partner/offers', label: 'Assignment Offers', icon: ClipboardList },
      { href: '/partner/clients', label: 'My Clients', icon: Users },
      { href: '/partner/schedule', label: 'Shift Schedule', icon: CalendarCheck },
      { href: '/partner/check-in', label: 'Check-In / Out', icon: UserCheck },
      { href: '/partner/care-log', label: 'Care Log & Vitals', icon: FileText },
      { href: '/partner/attendance', label: 'Attendance History', icon: BarChart3 },
      { href: '/partner/leave', label: 'Leave Management', icon: UmbrellaOff },
      { href: '/partner/incidents', label: 'Incidents & Reviews', icon: AlertTriangle },
      { href: '/partner/messages', label: 'Messages', icon: MessageSquare },
      { href: '/partner/documents', label: 'Docs & Availability', icon: ShieldCheck },
      { href: '/partner/settings', label: 'Profile & Settings', icon: Settings },
    ],
    [],
  );

  return (
    <PortalShell expectedRole="CARE_PARTNER" portalLabel="Care Partner Portal" navItems={navItems}>
      {children}
    </PortalShell>
  );
}

export function RequesterShell({ children }: { children: React.ReactNode }) {
  const navItems: PortalNavItem[] = useMemo(
    () => [
      { href: '/requester', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/requester/elders', label: 'Elder Profiles', icon: Users },
      { href: '/requester/requests', label: 'Care Requests', icon: ClipboardList },
      { href: '/requester/reports', label: 'Care Reports & Vitals', icon: FileText },
      { href: '/requester/attendance', label: 'Shift Attendance', icon: CalendarCheck },
      { href: '/requester/incidents', label: 'Incidents & Reviews', icon: ShieldAlert },
      { href: '/requester/complaints', label: 'Complaints & Docs', icon: AlertTriangle },
      { href: '/requester/messages', label: 'Messages', icon: MessageSquare },
      { href: '/requester/settings', label: 'Profile & Settings', icon: Settings },
    ],
    [],
  );

  return (
    <PortalShell expectedRole="CARE_REQUESTER" portalLabel="Care Requester Portal" navItems={navItems}>
      {children}
    </PortalShell>
  );
}
