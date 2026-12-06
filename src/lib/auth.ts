import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import { getMerchantById, getMerchantByIdAsync } from './db';
import { Merchant } from './types';

const SESSION_SECRET = process.env.SESSION_SECRET || 'nirvor_pay_secure_secret_key_bangladesh_2026';
export const SESSION_COOKIE_NAME = 'nirvor_session';

export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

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
    if (!safeTimingEqual(signature, expectedSignature)) return null;

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (Date.now() > data.exp) return null;

    return data;
  } catch {
    return null;
  }
}

const otpAttemptTracker = new Map<string, number>();
const usedOtpNonces = new Set<string>();

/**
 * Create a stateless HMAC-signed OTP verification token
 */
export function createOtpToken(
  email: string,
  otpCode: string,
  ttlMs: number = 10 * 60 * 1000,
  purpose: 'signup' | 'reset' = 'signup'
): string {
  const cleanEmail = email.trim().toLowerCase();
  const cleanCode = otpCode.trim();
  const nonce = crypto.randomBytes(12).toString('hex');
  const exp = Date.now() + ttlMs;
  const codeHash = crypto
    .createHash('sha256')
    .update(`${nonce}:${purpose}:${cleanEmail}:${cleanCode}:${SESSION_SECRET}`)
    .digest('hex');

  const payload = Buffer.from(
    JSON.stringify({ email: cleanEmail, purpose, nonce, codeHash, exp })
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

/**
 * Verify OTP token against user-entered code, email, and purpose
 */
export function verifyOtpToken(
  token: string,
  email: string,
  otpCode: string,
  expectedPurpose: 'signup' | 'reset' = 'signup'
): { valid: boolean; nonce?: string; exp?: number; message?: string } {
  try {
    const [payload, signature] = (token || '').split('.');
    if (!payload || !signature) {
      return { valid: false, message: 'ভেরিফিকেশন টোকেন সঠিক নয়।' };
    }

    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (!safeTimingEqual(signature, expectedSig)) {
      return { valid: false, message: 'ভেরিফিকেশন টোকেন সঠিক নয়।' };
    }

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = otpCode.trim();

    if (!data?.nonce || !data?.codeHash || !data?.email || !data?.exp) {
      return { valid: false, message: 'ভেরিফিকেশন টোকেন অকার্যকর।' };
    }
    const tokenPurpose = data.purpose || 'signup';
    if (tokenPurpose !== expectedPurpose) {
      return { valid: false, message: 'ভেরিফিকেশন টোকেনের ধরন সঠিক নয়।' };
    }
    if (Date.now() > Number(data.exp)) {
      return { valid: false, message: 'কোডের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন কোড নিন।' };
    }
    if (data.email !== cleanEmail) {
      return { valid: false, message: 'ইমেইল ঠিকানা পরিবর্তন করা হয়েছে। পুনরায় কোড পাঠান।' };
    }
    if (usedOtpNonces.has(data.nonce)) {
      return { valid: false, message: 'এই কোডটি ইতিমধ্যে ব্যবহার করা হয়েছে। নতুন কোড নিন।' };
    }

    const attempts = otpAttemptTracker.get(data.nonce) || 0;
    if (attempts >= 5) {
      return { valid: false, message: 'অনেকবার ভুল কোড দেওয়া হয়েছে। অনুগ্রহ করে নতুন কোড পাঠান।' };
    }

    const expectedHash = crypto
      .createHash('sha256')
      .update(`${data.nonce}:${tokenPurpose}:${cleanEmail}:${cleanCode}:${SESSION_SECRET}`)
      .digest('hex');

    if (!safeTimingEqual(expectedHash, data.codeHash)) {
      otpAttemptTracker.set(data.nonce, attempts + 1);
      return { valid: false, message: 'প্রদত্ত ৬-সংখ্যার ভেরিফিকেশন কোডটি সঠিক নয়।' };
    }

    usedOtpNonces.add(data.nonce);
    otpAttemptTracker.delete(data.nonce);
    return { valid: true, nonce: String(data.nonce), exp: Number(data.exp) };
  } catch {
    return { valid: false, message: 'ভেরিফিকেশন যাচাই করতে সমস্যা হয়েছে।' };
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

    // 2. Check all matching cookies (handles host-only + domain cookies safely)
    for (const c of req.cookies.getAll(SESSION_COOKIE_NAME)) {
      if (c?.value) {
        const session = verifySessionToken(c.value);
        if (session) return session;
      }
    }

    // 3. Fallback to all matches in raw Cookie header
    const rawCookie = req.headers.get('cookie') || '';
    const regex = new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]+)`, 'g');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawCookie)) !== null) {
      if (match[1]) {
        try {
          const session = verifySessionToken(decodeURIComponent(match[1]));
          if (session) return session;
        } catch {}
      }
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

// ====================================================================
// SUPER ADMIN AUTHENTICATION HELPERS
// ====================================================================

export const ADMIN_COOKIE_NAME = 'nirvor_admin_session';

export function getSuperAdminEmail(): string {
  return (process.env.SUPER_ADMIN_EMAIL || 'ahmadfoysal02@outlook.com').trim().toLowerCase();
}

export function getAdminCookieOptions(req: NextRequest, maxAge: number = 7 * 24 * 60 * 60) {
  const base = getSessionCookieOptions(req, maxAge);
  return {
    ...base,
    name: ADMIN_COOKIE_NAME,
  };
}

export function createAdminSessionToken(email: string, daysValid: number = 7): string {
  const exp = Date.now() + daysValid * 24 * 60 * 60 * 1000;
  const payload = Buffer.from(
    JSON.stringify({ adminEmail: email.trim().toLowerCase(), role: 'super_admin', exp })
  ).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function verifyAdminSessionToken(token: string): { adminEmail: string; role: string; exp: number } | null {
  try {
    const [payload, signature] = (token || '').split('.');
    if (!payload || !signature) return null;

    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
    if (!safeTimingEqual(signature, expectedSig)) return null;

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (data?.role !== 'super_admin' || !data?.adminEmail || !data?.exp || Date.now() > Number(data.exp)) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export function getAdminSessionFromRequest(req: NextRequest): { adminEmail: string; role: string; exp: number } | null {
  try {
    for (const c of req.cookies.getAll(ADMIN_COOKIE_NAME)) {
      if (c?.value) {
        const parsed = verifyAdminSessionToken(c.value);
        if (parsed) return parsed;
      }
    }

    const rawCookie = req.headers.get('cookie') || '';
    const regex = new RegExp(`(?:^|;\\s*)${ADMIN_COOKIE_NAME}=([^;]+)`, 'g');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(rawCookie)) !== null) {
      if (match[1]) {
        try {
          const parsed = verifyAdminSessionToken(decodeURIComponent(match[1]));
          if (parsed) return parsed;
        } catch {}
      }
    }
    return null;
  } catch {
    return null;
  }
}
