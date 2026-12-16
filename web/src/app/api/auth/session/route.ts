import { NextRequest, NextResponse } from 'next/server';

const ACCESS_COOKIE = 'sanidhyam_access';
const REFRESH_COOKIE = 'sanidhyam_refresh';
const BACKEND_API_URL = (
  process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1'
).replace(/\/+$/, '');

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  const refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const xfProto =
    req.headers.get('x-forwarded-proto') ||
    (req.nextUrl.protocol === 'https:' ? 'https' : 'http');

  if (accessToken) {
    try {
      const meRes = await fetch(`${BACKEND_API_URL}/auth/me`, {
        headers: {
          cookie: `${ACCESS_COOKIE}=${accessToken}`,
          'x-forwarded-proto': xfProto,
        },
        cache: 'no-store',
      });
      if (meRes.ok) {
        const data = (await meRes.json()) as { user: unknown; expiresInSec?: number };
        return NextResponse.json(
          { authenticated: true, user: data.user, expiresInSec: data.expiresInSec },
          { status: 200, headers: { 'Cache-Control': 'no-store' } },
        );
      }
    } catch {
      // Fall through to refresh check
    }
  }

  return NextResponse.json(
    { authenticated: false, user: null, canRefresh: Boolean(refreshToken) },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
