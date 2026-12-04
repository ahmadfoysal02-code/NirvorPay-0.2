import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { getMerchantById, getMerchantByIdAsync } from './db';
import { Merchant } from './types';

const SESSION_SECRET = process.env.SESSION_SECRET || 'nirvor_pay_secure_secret_key_bangladesh_2026';
export const SESSION_COOKIE_NAME = 'nirvor_session';

export function getSessionCookieOptions(req: NextRequest, maxAge: number = 30 * 24 * 60 * 60) {
  const isHttps = req.nextUrl.protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https';
  const host = (req.headers.get('host') || req.nextUrl.hostname || '').split(':')[0].toLowerCase();
  const domain = host === 'nirvorpay.xyz' || host.endsWith('.nirvorpay.xyz') ? '.nirvorpay.xyz' : undefined;
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    secure: isHttps,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
    ...(domain ? { domain } : {}),
  };
}

/**
 * Hash password securely with salt using PBKDF2
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

/**
 * Verify password against stored salt:hash
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false;
  }
  const [salt, originalHash] = storedHash.split(':');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  if (hash === originalHash) return true;

  // Also check trimmed version in case mobile keyboard auto-appended a trailing space
  if (password.trim() !== password) {
    const trimmedHash = crypto.pbkdf2Sync(password.trim(), salt, 10000, 64, 'sha512').toString('hex');
    if (trimmedHash === originalHash) return true;
  }
  return false;
}

/**
 * Generate HMAC-signed session token containing merchantId and expiration
 */
export function createSessionToken(merchantId: string, daysValid: number = 30): string {
  const expiresAt = Date.now() + daysValid * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(JSON.stringify({ merchantId, exp: expiresAt })).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

/**
 * Verify and decode session token
 */
export function verifySessionToken(token: string): { merchantId: string; exp: number } | null {
  try {
    const [payload, signature] = token.split('.');
    if (!payload || !signature) return null;

    const expectedSignature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (signature !== expectedSignature) return null;

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (Date.now() > data.exp) return null;

    return data;
  } catch {
    return null;
  }
}

/**
 * Extract and verify merchant session from NextRequest headers, cookies, or Bearer auth
 */
export function getSessionFromRequest(req: NextRequest): { merchantId: string; exp: number } | null {
  try {
    // 1. Check Authorization Bearer header
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7).trim();
      const session = verifySessionToken(token);
      if (session) return session;
    }

    // 2. Check NextRequest cookies
    const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookieToken) {
      const session = verifySessionToken(cookieToken);
      if (session) return session;
    }

    // 3. Fallback to raw Cookie header
    const rawCookie = req.headers.get('cookie') || '';
    const match = rawCookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`));
    if (match && match[1]) {
      const session = verifySessionToken(decodeURIComponent(match[1]));
      if (session) return session;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get current authenticated merchant from Next.js server context cookies
 */
export async function getSessionMerchant(): Promise<Merchant | null> {
  try {
    const cookieStore = cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME);
    if (!sessionCookie?.value) {
      return null;
    }

    const session = verifySessionToken(sessionCookie.value);
    if (!session) {
      return null;
    }

    const local = getMerchantById(session.merchantId);
    if (local) return local;
    return await getMerchantByIdAsync(session.merchantId);
  } catch {
    return null;
  }
}
