'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AUTH_SYNC_CHANNEL,
  AUTH_SYNC_STORAGE_KEY,
  AuthUser,
  SessionPayload,
  apiFetch,
  broadcastAuthEvent,
  refreshSessionLocked,
} from '@/lib/api';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  expiresInSec: number;
  refreshAuth: () => Promise<AuthUser | null>;
  setAuthenticatedUser: (user: AuthUser, expiresInSec?: number) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const PROTECTED_PREFIXES = ['/admin', '/partner', '/requester'];

function isProtectedPath(pathname: string | null): boolean {
  if (!pathname) return false;
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [expiresInSec, setExpiresInSec] = useState<number>(900);
  const refreshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearRefreshTimer = useCallback(() => {
    if (refreshTimerRef.current) {
      clearTimeout(refreshTimerRef.current);
      refreshTimerRef.current = null;
    }
  }, []);

  const refreshAuth = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const sessionRes = await fetch('/api/auth/session', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (sessionRes.ok) {
        const res = (await sessionRes.json()) as {
          authenticated?: boolean;
          canRefresh?: boolean;
          user?: AuthUser | null;
          expiresInSec?: number;
        };
        if (res.authenticated && res.user) {
          setUser(res.user);
          setStatus('authenticated');
          if (typeof res.expiresInSec === 'number' && res.expiresInSec > 0) {
            setExpiresInSec(res.expiresInSec);
          }
          return res.user;
        }
        if (res.canRefresh) {
          const refreshed = await refreshSessionLocked();
          if (refreshed?.user) {
            setUser(refreshed.user);
            setStatus('authenticated');
            if (typeof refreshed.expiresInSec === 'number' && refreshed.expiresInSec > 0) {
              setExpiresInSec(refreshed.expiresInSec);
            }
            return refreshed.user;
          }
          // Retry /api/auth/session once in case a concurrent tab rotated the token first
          await new Promise((r) => setTimeout(r, 120));
          const retryRes = await fetch('/api/auth/session', {
            credentials: 'include',
            cache: 'no-store',
          }).catch(() => null);
          if (retryRes?.ok) {
            const retryData = (await retryRes.json()) as {
              authenticated?: boolean;
              user?: AuthUser | null;
              expiresInSec?: number;
            };
            if (retryData.authenticated && retryData.user) {
              setUser(retryData.user);
              setStatus('authenticated');
              if (typeof retryData.expiresInSec === 'number' && retryData.expiresInSec > 0) {
                setExpiresInSec(retryData.expiresInSec);
              }
              return retryData.user;
            }
          }
        }
        setUser(null);
        setStatus('unauthenticated');
        return null;
      }
      const fallback = await apiFetch<SessionPayload>('/auth/me');
      setUser(fallback.user);
      setStatus('authenticated');
      if (typeof fallback.expiresInSec === 'number' && fallback.expiresInSec > 0) {
        setExpiresInSec(fallback.expiresInSec);
      }
      return fallback.user;
    } catch {
      setUser(null);
      setStatus('unauthenticated');
      return null;
    }
  }, []);

  const setAuthenticatedUser = useCallback((nextUser: AuthUser, nextExpiresInSec = 900) => {
    setUser(nextUser);
    setStatus('authenticated');
    setExpiresInSec(nextExpiresInSec);
    broadcastAuthEvent('LOGIN');
  }, []);

  const logout = useCallback(async () => {
    clearRefreshTimer();
    await apiFetch('/auth/logout', { method: 'POST' }, false).catch(() => {});
    setUser(null);
    setStatus('unauthenticated');
    broadcastAuthEvent('LOGOUT');
    router.replace('/login');
    router.refresh();
  }, [clearRefreshTimer, router]);

  // Initial session restoration on mount
  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  // Proactive background refresh before access token expires
  useEffect(() => {
    clearRefreshTimer();
    if (status !== 'authenticated') return;

    const leadMs = expiresInSec >= 60 ? (expiresInSec - 45) * 1000 : Math.max(1500, expiresInSec * 650);
    refreshTimerRef.current = setTimeout(async () => {
      const refreshed = await refreshSessionLocked();
      if (refreshed) {
        setUser(refreshed.user);
        setStatus('authenticated');
        if (typeof refreshed.expiresInSec === 'number' && refreshed.expiresInSec > 0) {
          setExpiresInSec(refreshed.expiresInSec);
        }
      } else {
        // Re-verify /auth/me before logging out in case another tab already refreshed
        await refreshAuth();
      }
    }, leadMs);

    return clearRefreshTimer;
  }, [clearRefreshTimer, expiresInSec, refreshAuth, status, user?.id]);

  // Refresh session when tab becomes visible or restored from bfcache (back button)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshAuth();
      }
    };
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && isProtectedPath(pathname)) {
        refreshAuth().then((u) => {
          if (!u) {
            router.replace('/login');
          }
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [pathname, refreshAuth, router]);

  // Cross-tab logout & login synchronization
  useEffect(() => {
    const handleEvent = (type?: string) => {
      if (type === 'LOGOUT') {
        clearRefreshTimer();
        setUser(null);
        setStatus('unauthenticated');
        if (isProtectedPath(pathname)) {
          router.replace('/login');
          router.refresh();
        }
      } else if (type === 'LOGIN') {
        refreshAuth();
      }
    };

    let ch: BroadcastChannel | null = null;
    try {
      if ('BroadcastChannel' in window) {
        ch = new BroadcastChannel(AUTH_SYNC_CHANNEL);
        ch.onmessage = (evt) => handleEvent(evt.data?.type);
      }
    } catch {
      // Fallback to storage listener below
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === AUTH_SYNC_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as { type?: string };
          handleEvent(parsed.type);
        } catch {
          // Ignore malformed event
        }
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      ch?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [clearRefreshTimer, pathname, refreshAuth, router]);

  return (
    <AuthContext.Provider
      value={{ user, status, expiresInSec, refreshAuth, setAuthenticatedUser, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
