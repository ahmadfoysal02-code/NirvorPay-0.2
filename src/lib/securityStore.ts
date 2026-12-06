import { supabase, isSupabaseConfigured } from './supabase';

interface RateLimitEntry {
  count: number;
  firstAt: number;
  blockedUntil?: number;
}

interface SecurityStateDoc {
  limits: Record<string, RateLimitEntry>;
  used_nonces: Record<string, number>;
}

const memLimits = new Map<string, RateLimitEntry>();
const memNonces = new Map<string, number>();

const SECURITY_SETTINGS_KEY = 'security_state';
const MAX_STORED_ENTRIES = 400;

async function readSecurityState(): Promise<SecurityStateDoc> {
  if (!isSupabaseConfigured || !supabase) {
    return { limits: {}, used_nonces: {} };
  }
  try {
    const { data } = await supabase
      .from('site_settings')
      .select('value')
      .eq('key', SECURITY_SETTINGS_KEY)
      .maybeSingle();

    const raw = (data?.value || {}) as Partial<SecurityStateDoc>;
    return {
      limits: raw.limits && typeof raw.limits === 'object' ? { ...raw.limits } : {},
      used_nonces: raw.used_nonces && typeof raw.used_nonces === 'object' ? { ...raw.used_nonces } : {},
    };
  } catch {
    return { limits: {}, used_nonces: {} };
  }
}

async function writeSecurityState(doc: SecurityStateDoc): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const now = Date.now();

  // Prune stale limit entries (> 1 hour old and unblocked) and expired nonces
  const cleanLimits: Record<string, RateLimitEntry> = {};
  const limitKeys = Object.keys(doc.limits).slice(-MAX_STORED_ENTRIES);
  for (const k of limitKeys) {
    const entry = doc.limits[k];
    if (!entry) continue;
    const isBlocked = entry.blockedUntil && entry.blockedUntil > now;
    const isRecent = now - entry.firstAt < 60 * 60 * 1000;
    if (isBlocked || isRecent) {
      cleanLimits[k] = entry;
    }
  }

  const cleanNonces: Record<string, number> = {};
  const nonceKeys = Object.keys(doc.used_nonces).slice(-MAX_STORED_ENTRIES);
  for (const n of nonceKeys) {
    const exp = Number(doc.used_nonces[n] || 0);
    if (exp > now) {
      cleanNonces[n] = exp;
    }
  }

  try {
    await supabase.from('site_settings').upsert({
      key: SECURITY_SETTINGS_KEY,
      value: { limits: cleanLimits, used_nonces: cleanNonces },
      updated_at: new Date().toISOString(),
    });
  } catch {}
}

export async function checkRateLimitAsync(
  bucket: string,
  identifier: string,
  windowMs: number
): Promise<{ allowed: boolean; waitSeconds?: number; lastAt?: number }> {
  const compositeKey = `${bucket}:${identifier.trim().toLowerCase()}`;
  const now = Date.now();

  const mem = memLimits.get(compositeKey);
  if (mem?.blockedUntil && now < mem.blockedUntil) {
    return {
      allowed: false,
      waitSeconds: Math.ceil((mem.blockedUntil - now) / 1000),
      lastAt: mem.firstAt,
    };
  }

  if (isSupabaseConfigured && supabase) {
    const doc = await readSecurityState();
    const remote = doc.limits[compositeKey];
    if (remote) {
      if (remote.blockedUntil && now < remote.blockedUntil) {
        memLimits.set(compositeKey, remote);
        return {
          allowed: false,
          waitSeconds: Math.ceil((remote.blockedUntil - now) / 1000),
          lastAt: remote.firstAt,
        };
      }
      if (now - remote.firstAt < windowMs) {
        return { allowed: true, lastAt: remote.firstAt };
      }
    }
  }

  return { allowed: true, lastAt: mem?.firstAt };
}

export async function recordRateLimitHitAsync(
  bucket: string,
  identifier: string,
  options: { maxAttempts: number; windowMs: number; blockMs: number }
): Promise<{ blocked: boolean; waitSeconds?: number }> {
  const compositeKey = `${bucket}:${identifier.trim().toLowerCase()}`;
  const now = Date.now();

  const doc = await readSecurityState();
  const prev = doc.limits[compositeKey] || memLimits.get(compositeKey);

  const expiredWindow =
    !prev ||
    (prev.blockedUntil && now >= prev.blockedUntil) ||
    now - prev.firstAt > options.windowMs;

  const nextEntry: RateLimitEntry = expiredWindow
    ? { count: 1, firstAt: now }
    : { count: prev.count + 1, firstAt: prev.firstAt };

  if (nextEntry.count >= options.maxAttempts) {
    nextEntry.blockedUntil = now + options.blockMs;
  }

  memLimits.set(compositeKey, nextEntry);
  doc.limits[compositeKey] = nextEntry;
  await writeSecurityState(doc);

  if (nextEntry.blockedUntil && now < nextEntry.blockedUntil) {
    return {
      blocked: true,
      waitSeconds: Math.ceil((nextEntry.blockedUntil - now) / 1000),
    };
  }
  return { blocked: false };
}

export async function clearRateLimitAsync(bucket: string, identifier: string): Promise<void> {
  const compositeKey = `${bucket}:${identifier.trim().toLowerCase()}`;
  memLimits.delete(compositeKey);
  if (isSupabaseConfigured && supabase) {
    const doc = await readSecurityState();
    if (doc.limits[compositeKey]) {
      delete doc.limits[compositeKey];
      await writeSecurityState(doc);
    }
  }
}

export async function consumeOtpNonceOnceAsync(nonce: string, expMs: number): Promise<boolean> {
  const cleanNonce = nonce.trim();
  if (!cleanNonce) return false;
  if (memNonces.has(cleanNonce)) return false;

  if (isSupabaseConfigured && supabase) {
    const doc = await readSecurityState();
    if (doc.used_nonces[cleanNonce]) {
      memNonces.set(cleanNonce, Number(doc.used_nonces[cleanNonce]));
      return false;
    }
    doc.used_nonces[cleanNonce] = expMs;
    await writeSecurityState(doc);
  }

  memNonces.set(cleanNonce, expMs);
  return true;
}

export function extractClientIp(headers: Headers): string {
  return (
    headers.get('cf-connecting-ip') ||
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}
