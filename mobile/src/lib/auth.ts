import * as SecureStore from 'expo-secure-store';

const REFRESH_TOKEN_KEY = 'sanidhyam_mobile_refresh_token';
const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') || 'http://localhost:4000/api/v1';

export type MobileRole = 'ADMIN' | 'CARE_PARTNER' | 'CARE_REQUESTER';

export interface MobileAuthUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  role: MobileRole;
  status: string;
}

interface MobileSessionResponse {
  user: MobileAuthUser;
  accessToken?: string;
  refreshToken?: string;
}

// Keep short-lived access token in memory only; persist refresh token exclusively in SecureStore
let memoryAccessToken: string | null = null;
let refreshLock: Promise<MobileAuthUser | null> | null = null;

async function saveRefreshToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch {
    // Web preview fallback only when SecureStore native module is unavailable
  }
}

async function readRefreshToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

async function deleteRefreshToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore cleanup errors
  }
}

export async function mobileRefreshLocked(): Promise<MobileAuthUser | null> {
  if (!refreshLock) {
    refreshLock = (async () => {
      const refreshToken = await readRefreshToken();
      if (!refreshToken) {
        memoryAccessToken = null;
        return null;
      }

      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-client-type': 'mobile',
          },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
          memoryAccessToken = null;
          await deleteRefreshToken();
          return null;
        }

        const data = (await res.json()) as MobileSessionResponse;
        if (data.accessToken) memoryAccessToken = data.accessToken;
        if (data.refreshToken) await saveRefreshToken(data.refreshToken);
        return data.user ?? null;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshLock = null;
    });
  }
  return refreshLock;
}

export async function restoreMobileSession(): Promise<MobileAuthUser | null> {
  if (memoryAccessToken) {
    try {
      const me = await mobileApiFetch<{ user: MobileAuthUser }>('/auth/me');
      return me.user;
    } catch {
      return null;
    }
  }
  return mobileRefreshLocked();
}

export async function mobileLogin(
  email: string,
  password: string,
  rememberMe = true,
): Promise<MobileAuthUser> {
  const res = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-client-type': 'mobile',
    },
    body: JSON.stringify({ email, password, rememberMe }),
  });

  const data = (await res.json().catch(() => ({}))) as Partial<MobileSessionResponse> & {
    message?: string;
  };

  if (!res.ok || !data.user) {
    throw new Error(data.message || 'Invalid email or password');
  }

  memoryAccessToken = data.accessToken ?? null;
  if (data.refreshToken) {
    await saveRefreshToken(data.refreshToken);
  }
  return data.user;
}

export async function mobileLogout(): Promise<void> {
  const refreshToken = await readRefreshToken();
  memoryAccessToken = null;
  await deleteRefreshToken();

  if (refreshToken) {
    await fetch(`${API_BASE_URL}/auth/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-type': 'mobile',
      },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => {});
  }
}

export async function mobileApiFetch<T>(
  path: string,
  init: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('x-client-type', 'mobile');
  if (memoryAccessToken) {
    headers.set('Authorization', `Bearer ${memoryAccessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (res.status === 401 && retryOn401 && !path.includes('/auth/login') && !path.includes('/auth/refresh')) {
    const restored = await mobileRefreshLocked();
    if (restored) {
      return mobileApiFetch<T>(path, init, false);
    }
  }

  const data = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) {
    throw new Error(data.message || `Request failed (${res.status})`);
  }
  return data as T;
}
