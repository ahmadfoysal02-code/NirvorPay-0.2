import { NextRequest, NextResponse } from 'next/server';

const SESSION_COOKIE_NAME = 'nirvor_session';
const ADMIN_COOKIE_NAME = 'nirvor_admin_session';

function base64UrlToUint8Array(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    arr[i] = raw.charCodeAt(i);
  }
  return arr;
}

function arrayBufferToBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decodeAndVerifyToken(token: string): Promise<any | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, signature] = parts;
    if (!payload || !signature) return null;

    const secret = process.env.SESSION_SECRET || 'nirvor_pay_secure_secret_key_bangladesh_2026';
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
    const expectedSig = arrayBufferToBase64Url(sigBuf);
    if (signature !== expectedSig) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToUint8Array(payload));
    const data = JSON.parse(jsonStr);
    if (!data?.exp || Date.now() > Number(data.exp)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

async function findValidTokenInRequest(
  req: NextRequest,
  cookieName: string,
  validator: (data: any) => boolean
): Promise<boolean> {
  const candidates: string[] = [];

  for (const c of req.cookies.getAll(cookieName)) {
    if (c?.value) candidates.push(c.value);
  }

  const rawCookie = req.headers.get('cookie') || '';
  if (rawCookie) {
    const regex = new RegExp(`(?:^|;\\s*)${cookieName}=([^;]+)`, 'g');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawCookie)) !== null) {
      if (match[1]) {
        try {
          candidates.push(decodeURIComponent(match[1]));
        } catch {
          candidates.push(match[1]);
        }
      }
    }
  }

  for (const token of new Set(candidates)) {
    const data = await decodeAndVerifyToken(token);
    if (data && validator(data)) {
      return true;
    }
  }
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
      return NextResponse.next();
    }
    const isAdminValid = await findValidTokenInRequest(
      req,
      ADMIN_COOKIE_NAME,
      (data) => data.role === 'super_admin' && Boolean(data.adminEmail)
    );
    if (!isAdminValid) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }
    const res = NextResponse.next();
    res.headers.set('Cache-Control', 'no-store, must-revalidate');
    return res;
  }

  const isMerchantValid = await findValidTokenInRequest(
    req,
    SESSION_COOKIE_NAME,
    (data) => Boolean(data.merchantId)
  );
  if (!isMerchantValid) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  const res = NextResponse.next();
  res.headers.set('Cache-Control', 'no-store, must-revalidate');
  return res;
}

export const config = {
  matcher: ['/dashboard', '/dashboard/:path*', '/admin', '/admin/:path*'],
};
