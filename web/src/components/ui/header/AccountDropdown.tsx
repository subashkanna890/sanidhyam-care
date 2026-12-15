'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LogOut } from 'lucide-react';
import { AuthUser, apiFetch, dashboardPathForRole } from '@/lib/api';

export interface AccountDropdownProps {
  open: boolean;
  onClose: () => void;
}

function formatRole(role: AuthUser['role']): string {
  if (role === 'ADMIN') return 'Administrator';
  if (role === 'CARE_PARTNER') return 'Care Partner';
  return 'Care Requester';
}

export function AccountDropdown({ open, onClose }: AccountDropdownProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setChecking(true);
    apiFetch<{ user: AuthUser }>('/auth/me', {}, false)
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      active = false;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleLogout = async () => {
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    onClose();
    router.replace('/login');
    router.refresh();
  };

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[55] bg-black/50 animate-[wacFadeIn_200ms_ease-out_both] motion-reduce:animate-none"
      />

      <div
        role="menu"
        aria-label="Account menu"
        className="absolute right-0 top-[calc(100%+12px)] z-[60] w-72 rounded-[4px] bg-white p-4 text-black shadow-[0_12px_40px_rgba(0,0,0,0.2)] animate-[wacPopIn_200ms_cubic-bezier(0.22,1,0.36,1)_both] motion-reduce:animate-none"
      >
        <span
          aria-hidden="true"
          className="absolute -top-1.5 right-3.5 h-3 w-3 rotate-45 bg-white"
        />

        {checking && !user ? (
          <div className="space-y-2 py-2 px-1">
            <div className="h-4 w-32 bg-neutral-100 animate-pulse" />
            <div className="h-3 w-24 bg-neutral-100 animate-pulse" />
          </div>
        ) : user ? (
          <div className="space-y-3">
            <div className="border-b border-black/10 pb-3 px-2">
              <p className="text-[15px] font-semibold text-black truncate">{user.fullName}</p>
              <p className="text-[12px] font-medium text-[#6B6B6B]">{formatRole(user.role)}</p>
            </div>
            <div className="space-y-1">
              <Link
                role="menuitem"
                href={dashboardPathForRole(user.role)}
                onClick={onClose}
                className="group flex min-h-[44px] items-center justify-between rounded-[4px] px-2 text-[15px] font-medium text-black transition-colors hover:bg-[#EAF3F1]"
              >
                <span>Go to dashboard</span>
                <ArrowRight
                  className="h-4 w-4 text-primary-700 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full min-h-[44px] items-center justify-between rounded-[4px] px-2 text-[15px] font-medium text-danger-main transition-colors hover:bg-danger-light/60"
              >
                <span>Log out</span>
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <Link
              role="menuitem"
              href="/login"
              onClick={onClose}
              className="group flex min-h-[46px] items-center justify-between rounded-[4px] px-3 text-[15px] font-medium text-black transition-colors hover:bg-[#EAF3F1]"
            >
              <span>Login</span>
              <ArrowRight
                className="h-4 w-4 text-primary-700 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
            <Link
              role="menuitem"
              href="/signup"
              onClick={onClose}
              className="group flex min-h-[46px] items-center justify-between rounded-[4px] px-3 text-[15px] font-medium text-black transition-colors hover:bg-[#EAF3F1]"
            >
              <span>Sign up</span>
              <ArrowRight
                className="h-4 w-4 text-primary-700 transition-transform duration-200 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
