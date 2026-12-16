import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'sanidhyam_access';
const REFRESH_COOKIE = 'sanidhyam_refresh';
const BACKEND_API_URL = (
  process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1'
).replace(/\/+$/, '');

type Role = 'ADMIN' | 'CARE_PARTNER' | 'CARE_REQUESTER';

function base64UrlToUint8Array(input: string): Uint8Array {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyJwtHS256(
  token: string,
  secret: string,
): Promise<{ sub?: string; role?: Role; status?: string; exp?: number } | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerB64, payloadB64, sigB64] = parts;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  );

  const signatureBytes = base64UrlToUint8Array(sigB64);
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    signatureBytes.buffer.slice(
      signatureBytes.byteOffset,
      signatureBytes.byteOffset + signatureBytes.byteLength,
    ) as ArrayBuffer,
    encoder.encode(`${headerB64}.${payloadB64}`),
  );
  if (!valid) return null;

  const json = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
  const payload = JSON.parse(json) as { sub?: string; role?: Role; status?: string; exp?: number };
  if (payload.exp && payload.exp * 1000 < Date.now()) return null;
  return payload;
}

function portalForRole(role?: Role): string {
  if (role === 'ADMIN') return '/admin';
  if (role === 'CARE_PARTNER') return '/partner';
  return '/requester';
}

function withNoStore(res: NextResponse): NextResponse {
  res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  return res;
}

function redirectToLogin(req: NextRequest, pathname: string, search: string, clearCookies = false): NextResponse {
  const loginUrl = new URL('/login', req.url);
  loginUrl.searchParams.set('next', `${pathname}${search}`);
  const res = NextResponse.redirect(loginUrl);
  if (clearCookies) {
    res.cookies.delete(ACCESS_COOKIE);
    res.cookies.delete(REFRESH_COOKIE);
  }
  return withNoStore(res);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  let requiredRole: Role | null = null;
  if (pathname.startsWith('/admin')) requiredRole = 'ADMIN';
  else if (pathname.startsWith('/partner')) requiredRole = 'CARE_PARTNER';
  else if (pathname.startsWith('/requester')) requiredRole = 'CARE_REQUESTER';

  if (!requiredRole) return NextResponse.next();

  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  const secret =
    process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars';

  if (accessToken) {
    const payload = await verifyJwtHS256(accessToken, secret).catch(() => null);
    if (payload && payload.status === 'VERIFIED') {
      if (payload.role !== requiredRole) {
        return withNoStore(NextResponse.redirect(new URL(portalForRole(payload.role), req.url)));
      }
      return withNoStore(NextResponse.next());
    }
  }

  // Access cookie missing or expired: check refresh cookie before redirecting
  if (!refreshToken) {
    return redirectToLogin(req, pathname, search);
  }

  // Skip rotating refresh tokens on background Next.js RSC prefetches
  if (
    req.nextUrl.searchParams.has('_rsc') ||
    req.headers.get('next-router-prefetch') ||
    req.headers.get('purpose') === 'prefetch'
  ) {
    return withNoStore(NextResponse.next());
  }

  try {
    const xfProto =
      req.headers.get('x-forwarded-proto') ||
      (req.nextUrl.protocol === 'https:' ? 'https' : 'http');

    const refreshRes = await fetch(`${BACKEND_API_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        cookie: `${REFRESH_COOKIE}=${refreshToken}`,
        'x-forwarded-proto': xfProto,
        'content-type': 'application/json',
      },
      body: '{}',
    });

    if (!refreshRes.ok) {
      return redirectToLogin(req, pathname, search, true);
    }

    const body = (await refreshRes.json().catch(() => null)) as {
      user?: { role?: Role; status?: string };
    } | null;
    const user = body?.user;

    if (!user || user.status !== 'VERIFIED') {
      return redirectToLogin(req, pathname, search, true);
    }

    const res =
      user.role !== requiredRole
        ? NextResponse.redirect(new URL(portalForRole(user.role), req.url))
        : NextResponse.next();

    const setCookies =
      typeof refreshRes.headers.getSetCookie === 'function'
        ? refreshRes.headers.getSetCookie()
        : [];
    for (const sc of setCookies) {
      res.headers.append('set-cookie', sc);
    }

    return withNoStore(res);
  } catch {
    // Allow page load so client AuthProvider can retry/restore session cleanly
    return withNoStore(NextResponse.next());
  }
}

export const config = {
  matcher: ['/admin/:path*', '/partner/:path*', '/requester/:path*'],
};
