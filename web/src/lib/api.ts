export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || '/api/v1';

export type UserRole = 'ADMIN' | 'CARE_PARTNER' | 'CARE_REQUESTER';
export type AccountStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  adminSubRole?: 'SUPER_ADMIN' | 'OPERATIONS_MANAGER' | 'SUPERVISING_NURSE' | null;
  status: AccountStatus;
}

export interface SessionPayload {
  user: AuthUser;
  expiresInSec?: number;
}

export class NetworkError extends Error {
  constructor(message = 'Cannot reach the server. Please try again in a moment.') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  messages?: string[];
  rejectionReason?: string | null;
  infoRequestNote?: string | null;
  payload?: Record<string, unknown>;

  constructor(status: number, message: string, payload?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = typeof payload?.code === 'string' ? payload.code : undefined;
    this.messages = Array.isArray(payload?.message) ? payload.message.map(String) : undefined;
    this.rejectionReason =
      typeof payload?.rejectionReason === 'string' ? payload.rejectionReason : null;
    this.infoRequestNote =
      typeof payload?.infoRequestNote === 'string' ? payload.infoRequestNote : null;
    this.payload = payload;
  }
}

export function dashboardPathForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'CARE_PARTNER') return '/partner';
  return '/requester';
}

export const AUTH_SYNC_CHANNEL = 'sanidhyam-auth-sync';
export const AUTH_SYNC_STORAGE_KEY = 'sanidhyam-auth-event';

export function broadcastAuthEvent(type: 'LOGIN' | 'LOGOUT'): void {
  if (typeof window === 'undefined') return;
  const payload = { type, ts: Date.now() };
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(AUTH_SYNC_CHANNEL);
      ch.postMessage(payload);
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors
  }
  try {
    window.localStorage.setItem(AUTH_SYNC_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

// Single-flight lock so simultaneous 401 responses share one POST /auth/refresh
let inFlightRefresh: Promise<SessionPayload | null> | null = null;

export async function refreshSessionLocked(): Promise<SessionPayload | null> {
  if (!inFlightRefresh) {
    inFlightRefresh = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
        });
        if (!res.ok) return null;
        const data = (await res.json()) as SessionPayload;
        return data?.user ? data : null;
      } catch {
        return null;
      }
    })().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const url = path.startsWith('http')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch (err) {
    if (process.env.NODE_ENV !== 'production') {
      console.error(`[Sanidhyam API] Network failure calling ${url}:`, err);
    }
    throw new NetworkError();
  }

  if (
    res.status === 401 &&
    retryOn401 &&
    !path.includes('/auth/login') &&
    !path.includes('/auth/refresh') &&
    !path.includes('/auth/signup') &&
    !path.includes('/auth/logout')
  ) {
    const refreshed = await refreshSessionLocked();
    if (refreshed) {
      return apiFetch<T>(path, init, false);
    }
  }

  let data: Record<string, unknown> | undefined;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    const msg =
      typeof data?.message === 'string'
        ? data.message
        : Array.isArray(data?.message)
          ? String(data.message[0])
          : `Request failed with status ${res.status}`;
    throw new ApiError(res.status, msg, data);
  }

  return data as T;
}
