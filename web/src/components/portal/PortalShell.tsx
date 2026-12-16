'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  User as UserIcon,
  X,
} from 'lucide-react';
import { io, type Socket } from 'socket.io-client';
import { useAuth } from '@/components/providers/AuthProvider';
import { Badge, Button, Logo, cn, useToast } from '@/components/ui';
import { UserRole, apiFetch, dashboardPathForRole } from '@/lib/api';
import { ConfirmDialog } from './ConfirmDialog';

export interface PortalNavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  link?: string | null;
  readAt?: string | null;
  createdAt: string;
}

interface SearchHit {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export function PortalShell({
  expectedRole,
  portalLabel,
  navItems,
  children,
}: {
  expectedRole: UserRole;
  portalLabel: string;
  navItems: PortalNavItem[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status, logout } = useAuth();
  const { showToast } = useToast();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);

  const [sosOpen, setSosOpen] = useState(false);
  const [sosBusy, setSosBusy] = useState(false);

  const socketRef = useRef<Socket | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await apiFetch<{ items: NotificationItem[]; unreadCount: number }>('/notifications');
      setNotifications(res.items);
      setUnreadCount(res.unreadCount);
    } catch {
      // Ignore transient errors in bell poller
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace(`/login?next=${encodeURIComponent(pathname || '/')}`);
      return;
    }
    if (status === 'authenticated' && user) {
      if (user.role !== expectedRole) {
        router.replace(dashboardPathForRole(user.role));
        return;
      }
      loadNotifications();
    }
  }, [expectedRole, loadNotifications, pathname, router, status, user]);

  // Realtime Socket.IO connection
  useEffect(() => {
    if (status !== 'authenticated' || !user) return;
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
        ? `http://${window.location.hostname}:4000`
        : window.location.origin);

    const sock = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });
    socketRef.current = sock;

    sock.on('notification:new', (notif: NotificationItem) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 40));
      setUnreadCount((c) => c + 1);
      showToast({ title: notif.title, description: notif.body, tone: notif.type === 'SOS' ? 'danger' : 'info' });
    });

    sock.on('sos:alert', (alert: { raisedBy?: { fullName?: string }; message?: string }) => {
      if (expectedRole === 'ADMIN') {
        showToast({
          title: `EMERGENCY SOS: ${alert.raisedBy?.fullName || 'Alert'}`,
          description: alert.message || 'Check SOS Alerts queue immediately.',
          tone: 'danger',
        });
        loadNotifications();
      }
    });

    return () => {
      sock.disconnect();
      socketRef.current = null;
    };
  }, [expectedRole, loadNotifications, showToast, status, user]);

  // Global search debounce
  useEffect(() => {
    if (status !== 'authenticated' || searchQuery.trim().length < 2) {
      setSearchHits([]);
      return;
    }
    const t = setTimeout(() => {
      apiFetch<{ results: SearchHit[] }>(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
        .then((res) => setSearchHits(res.results))
        .catch(() => setSearchHits([]));
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery, status]);

  const handleMarkRead = async (id: string, link?: string | null) => {
    await apiFetch(`/notifications/${id}/read`, { method: 'POST' }).catch(() => {});
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    setNotifOpen(false);
    if (link && link.startsWith('/')) {
      const target =
        link === '/messages' || link === '/incidents'
          ? `${expectedRole === 'ADMIN' ? '/admin' : expectedRole === 'CARE_PARTNER' ? '/partner' : '/requester'}${link}`
          : link;
      router.push(target);
    }
  };

  const handleMarkAllRead = async () => {
    await apiFetch('/notifications/read-all', { method: 'POST' }).catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })));
    setUnreadCount(0);
  };

  const handleTriggerSos = async (reason: string) => {
    setSosBusy(true);
    try {
      let coords: { latitude?: number; longitude?: number } = {};
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        coords = await new Promise((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
            () => resolve({}),
            { timeout: 3000 },
          );
        });
      }
      await apiFetch('/sos', {
        method: 'POST',
        body: JSON.stringify({
          message: reason || 'Emergency SOS triggered — immediate call needed.',
          ...coords,
        }),
      });
      setSosOpen(false);
      showToast({
        title: 'Emergency SOS Sent',
        description: 'Sanidhyam coordinators and emergency contacts have been alerted immediately.',
        tone: 'danger',
      });
    } catch (err) {
      showToast({
        title: 'SOS trigger failed',
        description: err instanceof Error ? err.message : 'Call emergency support directly.',
        tone: 'danger',
      });
    } finally {
      setSosBusy(false);
    }
  };

  if (status === 'loading' || !user || user.role !== expectedRole) {
    return (
      <div className="min-h-screen bg-neutral-50 text-neutral-950">
        <div className="border-b border-neutral-200 bg-white h-20" />
        <div className="mx-auto max-w-[1440px] px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 h-96 bg-white border border-neutral-200 animate-pulse" />
          <div className="lg:col-span-9 space-y-4">
            <div className="h-28 bg-white border border-neutral-200 animate-pulse" />
            <div className="h-64 bg-white border border-neutral-200 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  const basePrefix = dashboardPathForRole(expectedRole);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-950 flex flex-col">
      {/* Top Portal Bar */}
      <header className="sticky top-0 z-40 h-20 border-b border-neutral-200 bg-white">
        <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle portal menu"
              className="lg:hidden inline-flex h-11 w-11 items-center justify-center border border-neutral-200 hover:bg-neutral-100"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href={basePrefix} className="shrink-0">
              <Logo variant="full" theme="light" height={42} />
            </Link>
            <Badge tone="info" className="hidden sm:inline-flex shrink-0">
              {portalLabel}
            </Badge>
          </div>

          {/* Global Search */}
          <div className="relative hidden md:block flex-1 max-w-md">
            <div className="relative flex items-center">
              <Search className="absolute left-3 h-4 w-4 text-neutral-400 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search requests, people, shifts..."
                aria-label="Global portal search"
                className="w-full h-11 border border-neutral-200 bg-neutral-50 pl-10 pr-4 text-body placeholder:text-neutral-400 focus:border-primary-700 focus:bg-white focus:outline-none"
              />
            </div>
            {searchOpen && searchHits.length > 0 && (
              <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-50 border border-neutral-200 bg-white shadow-lg divide-y divide-neutral-100 max-h-80 overflow-auto">
                {searchHits.map((hit) => (
                  <button
                    key={`${hit.type}-${hit.id}`}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      router.push(hit.href);
                    }}
                    className="w-full px-4 py-3 text-left hover:bg-neutral-50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-body font-medium text-neutral-950">{hit.title}</p>
                      <p className="text-caption text-neutral-500">{hit.subtitle}</p>
                    </div>
                    <Badge tone="neutral">{hit.type}</Badge>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Actions: SOS, Bell, Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {expectedRole !== 'ADMIN' && (
              <Button
                variant="danger"
                size="md"
                leftIcon={<AlertTriangle className="h-4 w-4" />}
                onClick={() => setSosOpen(true)}
              >
                <span className="hidden sm:inline">SOS</span>
              </Button>
            )}

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative inline-flex h-11 w-11 items-center justify-center border border-neutral-200 bg-white hover:bg-neutral-100"
              >
                <Bell className="h-5 w-5 text-neutral-700" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 bg-danger-main text-white text-[11px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-80 sm:w-96 border border-neutral-200 bg-white shadow-xl">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200">
                    <span className="font-display text-h6 font-semibold">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-caption font-semibold text-primary-700 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100">
                    {notifications.length === 0 ? (
                      <p className="p-6 text-center text-caption text-neutral-500">No notifications yet.</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleMarkRead(n.id, n.link)}
                          className={cn(
                            'w-full px-4 py-3 text-left hover:bg-neutral-50 space-y-1',
                            !n.readAt && 'bg-primary-50/40',
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-caption font-semibold text-neutral-950">{n.title}</span>
                            {!n.readAt && <span className="h-2 w-2 bg-primary-700 shrink-0" />}
                          </div>
                          <p className="text-caption text-neutral-600 line-clamp-2">{n.body}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                className="inline-flex h-11 items-center gap-2 border border-neutral-200 bg-white px-3 hover:bg-neutral-100"
              >
                <UserIcon className="h-4 w-4 text-primary-700" />
                <span className="hidden md:inline text-caption font-semibold text-neutral-900 max-w-[140px] truncate">
                  {user.fullName}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 border border-neutral-200 bg-white shadow-xl divide-y divide-neutral-100">
                  <div className="px-4 py-3">
                    <p className="text-body font-semibold text-neutral-950 truncate">{user.fullName}</p>
                    <p className="text-caption text-neutral-500 truncate">{user.email}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      href={`${basePrefix}/settings`}
                      onClick={() => setProfileOpen(false)}
                      className="flex min-h-[42px] items-center gap-2 px-4 text-body hover:bg-neutral-50"
                    >
                      <Settings className="h-4 w-4 text-neutral-500" />
                      <span>Profile & Settings</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="w-full flex min-h-[42px] items-center gap-2 px-4 text-body text-danger-main hover:bg-danger-light/40"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Body Grid: Sidebar + Main */}
      <div className="flex-1 flex">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={cn(
            'hidden lg:flex flex-col border-r border-neutral-200 bg-white transition-all duration-200 shrink-0',
            collapsed ? 'w-20' : 'w-64',
          )}
        >
          <div className="p-3 border-b border-neutral-100 flex justify-end">
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="inline-flex h-9 w-9 items-center justify-center border border-neutral-200 hover:bg-neutral-100"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>
          <nav aria-label={`${portalLabel} navigation`} className="flex-1 p-2 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === basePrefix
                  ? pathname === basePrefix
                  : pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  title={item.label}
                  className={cn(
                    'flex min-h-[46px] items-center justify-between gap-3 px-3 py-2.5 text-body font-medium transition-colors',
                    active
                      ? 'bg-primary-700 text-white'
                      : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950',
                  )}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon className="h-5 w-5 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={cn(
                        'px-2 py-0.5 text-[11px] font-bold',
                        active ? 'bg-secondary-400 text-neutral-950' : 'bg-neutral-200 text-neutral-900',
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
            <nav className="relative z-10 w-72 bg-white h-full border-r border-neutral-200 p-3 space-y-1 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-neutral-200">
                <span className="font-display font-semibold">{portalLabel}</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close portal menu"
                  className="h-10 w-10 inline-flex items-center justify-center border border-neutral-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === basePrefix
                    ? pathname === basePrefix
                    : pathname === item.href || pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex min-h-[48px] items-center justify-between gap-3 px-3 py-2 text-body font-medium',
                      active ? 'bg-primary-700 text-white' : 'text-neutral-700 hover:bg-neutral-100',
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <Badge tone={active ? 'warning' : 'neutral'}>{item.badge}</Badge>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-[1320px] space-y-6">{children}</div>
        </main>
      </div>

      <ConfirmDialog
        open={sosOpen}
        title="Trigger Emergency SOS Alert"
        description="This immediately notifies Sanidhyam emergency coordinators and the family emergency contact with your live GPS location."
        confirmLabel="Send Emergency SOS"
        tone="danger"
        showReason
        reasonLabel="Situation Summary (optional)"
        reasonPlaceholder="e.g. Elder experienced dizziness or fall..."
        loading={sosBusy}
        onCancel={() => setSosOpen(false)}
        onConfirm={handleTriggerSos}
      />
    </div>
  );
}
