import crypto from 'crypto';
import { supabase, isSupabaseConfigured } from './supabase';
import { verifyPassword } from './auth';

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function verifyCurrentSuperAdminPin(pin: string): Promise<boolean> {
  const cleanPin = pin.trim();
  if (!cleanPin) return false;

  // 1. Check custom hashed PIN stored in Supabase site_settings
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'super_admin_security')
        .maybeSingle();

      const pinHash = (data?.value as any)?.pin_hash;
      if (!error && typeof pinHash === 'string' && pinHash.includes(':')) {
        return verifyPassword(cleanPin, pinHash);
      }
    } catch (err) {
      console.warn('[verifyCurrentSuperAdminPin Supabase error]:', err);
    }
  }

  // 2. Fallback to configured environment secret SUPER_ADMIN_PIN
  const envPin = (process.env.SUPER_ADMIN_PIN || '').trim();
  if (!envPin) return false;
  return safeCompare(cleanPin, envPin);
}
