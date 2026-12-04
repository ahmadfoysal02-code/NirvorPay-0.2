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

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
      return NextResponse.next();
    }
    const adminToken = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const data = adminToken ? await decodeAndVerifyToken(adminToken) : null;
    if (!data || data.role !== 'super_admin' || !data.adminEmail) {
      return NextResponse.redirect(new URL('/admin/login', req.url));
    }
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await decodeAndVerifyToken(token) : null;
  if (!session || !session.merchantId) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard', '/dashboard/:path*', '/admin', '/admin/:path*'],
};
