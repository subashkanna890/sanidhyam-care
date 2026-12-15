import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'sanidhyam_access';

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

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  let requiredRole: Role | null = null;
  if (pathname.startsWith('/admin')) requiredRole = 'ADMIN';
  else if (pathname.startsWith('/partner')) requiredRole = 'CARE_PARTNER';
  else if (pathname.startsWith('/requester')) requiredRole = 'CARE_REQUESTER';

  if (!requiredRole) return NextResponse.next();

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!token) {
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  const secret =
    process.env.JWT_ACCESS_SECRET || 'sanidhyam-dev-access-secret-change-in-prod-32chars';
  const payload = await verifyJwtHS256(token, secret).catch(() => null);

  if (!payload || payload.status !== 'VERIFIED') {
    const loginUrl = new URL('/login', req.url);
    return NextResponse.redirect(loginUrl);
  }

  if (payload.role !== requiredRole) {
    return NextResponse.redirect(new URL(portalForRole(payload.role), req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/partner/:path*', '/requester/:path*'],
};
