export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api/v1';

export type UserRole = 'ADMIN' | 'CARE_PARTNER' | 'CARE_REQUESTER';
export type AccountStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  status: AccountStatus;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  rejectionReason?: string | null;
  infoRequestNote?: string | null;
  payload?: Record<string, unknown>;

  constructor(status: number, message: string, payload?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = typeof payload?.code === 'string' ? payload.code : undefined;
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

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });

  if (
    res.status === 401 &&
    retryOn401 &&
    !path.includes('/auth/login') &&
    !path.includes('/auth/refresh') &&
    !path.includes('/auth/signup')
  ) {
    const refreshRes = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    });
    if (refreshRes.ok) {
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
