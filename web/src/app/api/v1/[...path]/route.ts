import { NextRequest, NextResponse } from 'next/server';

const BACKEND_API_URL = (
  process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1'
).replace(/\/+$/, '');

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await context.params;
  const search = req.nextUrl.search || '';
  const targetUrl = `${BACKEND_API_URL}/${path.join('/')}${search}`;

  const forwardHeaders = new Headers();
  const contentType = req.headers.get('content-type');
  if (contentType) forwardHeaders.set('content-type', contentType);
  const accept = req.headers.get('accept');
  if (accept) forwardHeaders.set('accept', accept);
  const cookie = req.headers.get('cookie');
  if (cookie) forwardHeaders.set('cookie', cookie);
  const auth = req.headers.get('authorization');
  if (auth) forwardHeaders.set('authorization', auth);

  const xfProto =
    req.headers.get('x-forwarded-proto') ||
    (req.nextUrl.protocol === 'https:' ? 'https' : 'http');
  forwardHeaders.set('x-forwarded-proto', xfProto);
  const xfFor = req.headers.get('x-forwarded-for');
  if (xfFor) forwardHeaders.set('x-forwarded-for', xfFor);

  const method = req.method.toUpperCase();
  const body = method === 'GET' || method === 'HEAD' ? undefined : await req.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
    });
  } catch {
    return NextResponse.json(
      { code: 'BACKEND_UNREACHABLE', message: 'Cannot reach the authentication service.' },
      { status: 503 },
    );
  }

  const responseHeaders = new Headers();
  const resContentType = upstream.headers.get('content-type');
  if (resContentType) responseHeaders.set('content-type', resContentType);
  const cacheControl = upstream.headers.get('cache-control');
  if (cacheControl) responseHeaders.set('cache-control', cacheControl);

  const setCookies =
    typeof upstream.headers.getSetCookie === 'function'
      ? upstream.headers.getSetCookie()
      : [];
  for (const sc of setCookies) {
    responseHeaders.append('set-cookie', sc);
  }

  const resBody = method === 'HEAD' ? null : await upstream.arrayBuffer();
  return new NextResponse(resBody, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const dynamic = 'force-dynamic';
export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
export const OPTIONS = proxyRequest;
