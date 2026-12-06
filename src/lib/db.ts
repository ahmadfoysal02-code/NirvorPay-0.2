import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Brand, Device, PaymentRequest, RawSms, VerificationResult, PaymentMethodType, Merchant } from './types';
import { parseIncomingSms } from './smsParser';
import { dispatchWebhook } from './webhook';
import { 
  syncPaymentCreatedToSupabase, 
  syncPaymentMethodToSupabase,
  syncPaymentVerifiedToSupabase, 
  syncRawSmsToSupabase, 
  syncDeviceToSupabase, 
  syncBrandToSupabase,
  syncMerchantToSupabase,
  deleteBrandFromSupabase
} from './supabaseSync';
import { supabase, isSupabaseConfigured } from './supabase';
import { hashPassword, verifyPassword } from './auth';

// Persistent storage JSON path in workspace
const dataFilePath = path.join(process.cwd(), 'nirvorpay-data.json');

interface DatabaseStore {
  merchants: any[];
  brands: Brand[];
  devices: Device[];
  payment_requests: PaymentRequest[];
  raw_sms: RawSms[];
}

// Initial empty database store (real merchants sign up dynamically)
const initialData: DatabaseStore = {
  merchants: [],
  brands: [],
  devices: [],
  payment_requests: [],
  raw_sms: []
};

// In-memory cache for fast, zero-crash execution across serverless & Cloudflare Workers
let memoryStore: DatabaseStore = JSON.parse(JSON.stringify(initialData));
let memoryLoaded = false;

// Safe thread-safe reader and atomic writer
function loadStore(): DatabaseStore {
  if (memoryLoaded) {
    return memoryStore;
  }

  try {
    if (fs.existsSync(dataFilePath)) {
      const content = fs.readFileSync(dataFilePath, 'utf-8');
      const parsed: DatabaseStore = JSON.parse(content);
      memoryStore = parsed;
      memoryLoaded = true;
      return memoryStore;
    }
  } catch (e) {
    // Ignore read errors
  }

  memoryLoaded = true;
  return memoryStore;
}

function saveStore(store: DatabaseStore): void {
  memoryStore = store;
  try {
    const tempPath = dataFilePath + '.tmp';
    fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tempPath, dataFilePath);
  } catch (e) {
    try {
      fs.writeFileSync(dataFilePath, JSON.stringify(store, null, 2), 'utf-8');
    } catch (writeErr) {
      // In read-only environments (e.g. Cloudflare Workers), filesystem writes fail safely without crashing
    }
  }
}

// ====================================================================
// MERCHANT AUTHENTICATION & MANAGEMENT
// ====================================================================

export function getMerchantById(id: string): Merchant | null {
  const store = loadStore();
  const m = store.merchants.find(x => x.id === id);
  if (!m) return null;
  const { password_hash, ...safeMerchant } = m;
  return safeMerchant as Merchant;
}

export async function getMerchantByIdAsync(id: string): Promise<Merchant | null> {
  const local = getMerchantById(id);
  if (local) return local;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.from('merchants').select('*').eq('id', id).limit(1);
      if (data && data.length > 0 && !error) {
        const merchantRow = data[0];
        const store = loadStore();
        if (!store.merchants.some(x => x.id === merchantRow.id)) {
          store.merchants.unshift(merchantRow);
          saveStore(store);
        }
        const { password_hash, ...safe } = merchantRow;
        return safe as Merchant;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export function getMerchantByEmail(email: string): any | null {
  const store = loadStore();
  const cleanEmail = email.trim().toLowerCase();
  return store.merchants.find(x => x.email.trim().toLowerCase() === cleanEmail) || null;
}

export async function getMerchantByEmailAsync(email: string): Promise<any | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('merchants')
        .select('*')
        .eq('email', cleanEmail)
        .limit(1);

      if (data && data.length > 0 && !error) {
        return data[0];
      }
    } catch {}
  }

  return getMerchantByEmail(cleanEmail);
}

export async function resetMerchantPasswordByEmailAsync(
  email: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanPassword = newPassword.trim();
  if (!cleanEmail || cleanPassword.length < 6) {
    return { success: false, message: 'ন্যূনতম ৬ অক্ষরের নতুন পাসওয়ার্ড দিন।' };
  }

  const newHash = hashPassword(cleanPassword);
  const nowIso = new Date().toISOString();
  let updated = false;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('merchants')
      .update({ password_hash: newHash, updated_at: nowIso })
      .eq('email', cleanEmail)
      .select('id');

    if (!error && data && data.length > 0) {
      updated = true;
    }
  }

  const store = loadStore();
  const idx = store.merchants.findIndex(x => x.email.trim().toLowerCase() === cleanEmail);
  if (idx >= 0) {
    store.merchants[idx].password_hash = newHash;
    store.merchants[idx].updated_at = nowIso;
    saveStore(store);
    updated = true;
  }

  if (!updated) {
    return { success: false, message: 'এই ইমেইল ঠিকানায় কোনো অ্যাকাউন্ট পাওয়া যায়নি।' };
  }

  return { success: true, message: 'পাসওয়ার্ড সফলভাবে রিসেট হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।' };
}

export function getAllMerchantsForAdmin() {
  const store = loadStore();
  const brands = store.brands;
  const payments = store.payment_requests;

  return store.merchants.map(m => {
    const merchantBrands = brands.filter(b => b.merchant_id === m.id);
    const brandIds = new Set(merchantBrands.map(b => b.id));
    const merchantPayments = payments.filter(p => brandIds.has(p.brand_id));
    const totalVolume = merchantPayments.filter(p => p.status === 'COMPLETED').reduce((acc, p) => acc + p.amount, 0);

    const now = new Date();
    const trialEnds = m.trial_ends_at ? new Date(m.trial_ends_at) : new Date(now.getTime() + 7 * 86400000);
    const trialDaysLeft = Math.max(0, Math.ceil((trialEnds.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    const { password_hash, ...safe } = m;
    return {
      ...safe,
      brands_count: merchantBrands.length,
      total_volume: totalVolume,
      total_orders: merchantPayments.length,
      trial_days_left: trialDaysLeft,
      subscription_plan: m.subscription_plan || 'starter',
      subscription_status: m.subscription_status || 'trial',
      billing_cycle: m.billing_cycle || 'monthly',
      trial_ends_at: m.trial_ends_at || trialEnds.toISOString(),
      subscription_renews_at: m.subscription_renews_at || trialEnds.toISOString(),
    };
  });
}

export function adminUpdateMerchantPlan(
  merchantId: string, 
  data: { 
    subscription_plan?: 'starter' | 'pro' | 'enterprise';
    subscription_status?: 'trial' | 'active' | 'expired';
    billing_cycle?: 'monthly' | 'yearly';
    extend_trial_days?: number;
  }
) {
  const store = loadStore();
  const idx = store.merchants.findIndex(m => m.id === merchantId);
  if (idx === -1) return null;

  if (data.subscription_plan) store.merchants[idx].subscription_plan = data.subscription_plan;
  if (data.subscription_status) store.merchants[idx].subscription_status = data.subscription_status;
  if (data.billing_cycle) store.merchants[idx].billing_cycle = data.billing_cycle;

  if (data.extend_trial_days) {
    const currentTrial = store.merchants[idx].trial_ends_at ? new Date(store.merchants[idx].trial_ends_at) : new Date();
    const baseTime = currentTrial.getTime() > Date.now() ? currentTrial.getTime() : Date.now();
    const newTrialEnds = new Date(baseTime + data.extend_trial_days * 86400000).toISOString();
    store.merchants[idx].trial_ends_at = newTrialEnds;
    store.merchants[idx].subscription_renews_at = newTrialEnds;
    store.merchants[idx].subscription_status = 'trial';
  }

  saveStore(store);
  syncMerchantToSupabase(store.merchants[idx]).catch(() => {});
  const { password_hash, ...safe } = store.merchants[idx];
  return safe;
}

export async function getAllMerchantsForAdminAsync() {
  if (!isSupabaseConfigured || !supabase) {
    return {
      merchants: getAllMerchantsForAdmin(),
      devices: getDevices(),
      brandsCount: loadStore().brands.length,
    };
  }

  try {
    const [mRes, bRes, dRes, pRes, sRes] = await Promise.all([
      supabase.from('merchants').select('id, email, name, phone, created_at, updated_at').order('created_at', { ascending: false }),
      supabase.from('brands').select('id, merchant_id, name, is_active'),
      supabase.from('devices').select('*').order('created_at', { ascending: false }),
      supabase.from('payment_requests').select('id, brand_id, amount, status'),
      supabase.from('site_settings').select('value').eq('key', 'merchant_subscriptions').maybeSingle(),
    ]);

    const merchantsList = mRes.data || [];
    const brandsList = bRes.data || [];
    const devicesList = ((dRes.data || []) as Device[])
      .filter((d) => Boolean(d.device_token))
      .map((d) => ({
        ...d,
        status: (d.last_heartbeat && (Date.now() - new Date(d.last_heartbeat).getTime()) < 240000
          ? 'online'
          : 'offline') as 'online' | 'offline',
      }));
    const paymentsList = pRes.data || [];
    const subOverrides: Record<string, any> = (sRes.data?.value as Record<string, any>) || {};

    const now = new Date();
    const mappedMerchants = merchantsList.map((m: any) => {
      const sub = subOverrides[m.id] || {};
      const mBrands = brandsList.filter((b: any) => b.merchant_id === m.id);
      const mBrandIds = new Set(mBrands.map((b: any) => b.id));
      const mPayments = paymentsList.filter((p: any) => mBrandIds.has(p.brand_id));
      const totalVolume = mPayments
        .filter((p: any) => p.status === 'COMPLETED')
        .reduce((acc: number, p: any) => acc + Number(p.amount || 0), 0);

      const defaultTrialEnds = new Date(new Date(m.created_at || now.toISOString()).getTime() + 7 * 86400000);
      const trialEnds = sub.trial_ends_at ? new Date(sub.trial_ends_at) : defaultTrialEnds;
      const trialDaysLeft = Math.max(0, Math.ceil((trialEnds.getTime() - now.getTime()) / 86400000));

      return {
        ...m,
        brands_count: mBrands.length,
        total_volume: totalVolume,
        total_orders: mPayments.length,
        trial_days_left: trialDaysLeft,
        subscription_plan: sub.subscription_plan || 'starter',
        subscription_status: sub.subscription_status || 'trial',
        billing_cycle: sub.billing_cycle || 'monthly',
        trial_ends_at: trialEnds.toISOString(),
        subscription_renews_at: sub.subscription_renews_at || trialEnds.toISOString(),
      };
    });

    return {
      merchants: mappedMerchants,
      devices: devicesList,
      brandsCount: brandsList.length,
    };
  } catch (err) {
    console.warn('[getAllMerchantsForAdminAsync fallback]:', err);
    return {
      merchants: getAllMerchantsForAdmin(),
      devices: getDevices(),
      brandsCount: loadStore().brands.length,
    };
  }
}

export async function adminUpdateMerchantPlanAsync(
  merchantId: string,
  data: {
    subscription_plan?: string;
    subscription_status?: 'trial' | 'active' | 'expired';
    billing_cycle?: 'monthly' | 'yearly';
    extend_trial_days?: number;
  }
) {
  const localUpdated = adminUpdateMerchantPlan(merchantId, {
    ...data,
    subscription_plan: (['starter', 'pro', 'enterprise'].includes(data.subscription_plan || '')
      ? data.subscription_plan
      : undefined) as any,
  });

  if (isSupabaseConfigured && supabase) {
    try {
      const [mRes, sRes] = await Promise.all([
        supabase.from('merchants').select('id, email, name, phone, created_at').eq('id', merchantId).maybeSingle(),
        supabase.from('site_settings').select('value').eq('key', 'merchant_subscriptions').maybeSingle(),
      ]);

      if (!mRes.data) return localUpdated;

      const subMap: Record<string, any> = { ...((sRes.data?.value as Record<string, any>) || {}) };
      const existingSub = subMap[merchantId] || {};

      const nextSub: Record<string, any> = {
        ...existingSub,
        ...(data.subscription_plan ? { subscription_plan: data.subscription_plan } : {}),
        ...(data.subscription_status ? { subscription_status: data.subscription_status } : {}),
        ...(data.billing_cycle ? { billing_cycle: data.billing_cycle } : {}),
      };

      if (data.extend_trial_days) {
        const curTrial = existingSub.trial_ends_at ? new Date(existingSub.trial_ends_at) : new Date();
        const baseTime = curTrial.getTime() > Date.now() ? curTrial.getTime() : Date.now();
        const newTrialEnds = new Date(baseTime + data.extend_trial_days * 86400000).toISOString();
        nextSub.trial_ends_at = newTrialEnds;
        nextSub.subscription_renews_at = newTrialEnds;
        nextSub.subscription_status = 'trial';
      } else if (data.subscription_status === 'active') {
        const days = (data.billing_cycle || existingSub.billing_cycle) === 'yearly' ? 365 : 30;
        nextSub.subscription_renews_at = new Date(Date.now() + days * 86400000).toISOString();
      }

      subMap[merchantId] = nextSub;

      await supabase.from('site_settings').upsert({
        key: 'merchant_subscriptions',
        value: subMap,
        updated_at: new Date().toISOString(),
      });

      return { ...mRes.data, ...nextSub };
    } catch (err) {
      console.error('[adminUpdateMerchantPlanAsync Supabase error]:', err);
    }
  }

  return localUpdated;
}

export async function registerMerchantAsync(data: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  store_name?: string;
}): Promise<{ success: boolean; merchant?: Merchant; message: string }> {
  const cleanEmail = data.email.trim().toLowerCase();
  const cleanPass = data.password.trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' };
  }
  if (!cleanPass || cleanPass.length < 6) {
    return { success: false, message: 'পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।' };
  }

  // 1. Check local store
  const store = loadStore();
  const existingLocal = store.merchants.find(m => m.email.trim().toLowerCase() === cleanEmail);
  if (existingLocal) {
    return { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' };
  }

  // 2. Check Supabase cloud store strictly (1 email = 1 account)
  if (isSupabaseConfigured && supabase) {
    const { data: supaMerchant, error: checkErr } = await supabase
      .from('merchants')
      .select('id, email')
      .eq('email', cleanEmail)
      .limit(1);

    if (checkErr) {
      console.error('[registerMerchantAsync supa check error]:', checkErr);
      return { success: false, message: 'সার্ভারের সাথে সংযোগ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' };
    }

    if (supaMerchant && supaMerchant.length > 0) {
      return { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' };
    }
  }

  const merchantId = 'm_' + crypto.randomBytes(6).toString('hex');
  const passwordHash = hashPassword(cleanPass);
  const now = new Date().toISOString();
  const trialEnds = new Date(Date.now() + 7 * 86400000).toISOString();

  const newMerchant = {
    id: merchantId,
    email: cleanEmail,
    name: data.name.trim(),
    phone: data.phone?.trim() || '',
    password_hash: passwordHash,
    subscription_plan: 'starter' as const,
    subscription_status: 'trial' as const,
    billing_cycle: 'monthly' as const,
    trial_ends_at: trialEnds,
    subscription_renews_at: trialEnds,
    created_at: now,
  };

  // CRUCIAL: Strictly persist to Supabase FIRST before accepting registration!
  const syncRes = await syncMerchantToSupabase(newMerchant);
  if (!syncRes.ok) {
    if (syncRes.duplicate) {
      return { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' };
    }
    return { success: false, message: 'অ্যাকাউন্ট ডাটাবেজে সংরক্ষণ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।' };
  }

  store.merchants.unshift(newMerchant);
  saveStore(store);

  // Automatically create and sync their first brand store
  try {
    const storeName = data.store_name?.trim() || `${data.name.trim()} এর শপ`;
    const brand = createBrand({
      merchant_id: merchantId,
      name: storeName,
      bkash_type: 'personal',
      nagad_type: 'personal',
    });
    await syncBrandToSupabase(brand);
  } catch (brandErr) {
    console.warn('[registerMerchantAsync createBrand non-fatal]:', brandErr);
  }

  const { password_hash, ...safeMerchant } = newMerchant;
  return {
    success: true,
    merchant: safeMerchant as Merchant,
    message: 'মার্চেন্ট রেজিস্ট্রেশন সফল হয়েছে! ৭ দিনের ফ্রি ট্রায়াল সক্রিয় হয়েছে।',
  };
}

export function registerMerchant(data: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  store_name?: string;
}): { success: boolean; merchant?: Merchant; message: string } {
  const cleanEmail = data.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, message: 'অনুগ্রহ করে সঠিক ইমেইল ঠিকানা দিন।' };
  }
  if (!data.password || data.password.length < 6) {
    return { success: false, message: 'পাসওয়ার্ড ন্যূনতম ৬ অক্ষরের হতে হবে।' };
  }

  const store = loadStore();
  const existing = store.merchants.find(m => m.email.trim().toLowerCase() === cleanEmail);
  if (existing) {
    return { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' };
  }

  const merchantId = 'm_' + crypto.randomBytes(6).toString('hex');
  const passwordHash = hashPassword(data.password.trim());
  const now = new Date().toISOString();
  const trialEnds = new Date(Date.now() + 7 * 86400000).toISOString();

  const newMerchant = {
    id: merchantId,
    email: cleanEmail,
    name: data.name.trim(),
    phone: data.phone?.trim() || '',
    password_hash: passwordHash,
    subscription_plan: 'starter' as const,
    subscription_status: 'trial' as const,
    billing_cycle: 'monthly' as const,
    trial_ends_at: trialEnds,
    subscription_renews_at: trialEnds,
    created_at: now,
  };

  store.merchants.unshift(newMerchant);
  saveStore(store);
  syncMerchantToSupabase(newMerchant).catch(() => {});

  // Automatically create their first default brand store
  try {
    const storeName = data.store_name?.trim() || `${data.name.trim()} এর শপ`;
    createBrand({
      merchant_id: merchantId,
      name: storeName,
      bkash_type: 'personal',
      nagad_type: 'personal',
    });
  } catch (brandErr) {
    console.warn('[registerMerchant createBrand non-fatal]:', brandErr);
  }

  const { password_hash, ...safeMerchant } = newMerchant;
  return {
    success: true,
    merchant: safeMerchant as Merchant,
    message: 'মার্চেন্ট রেজিস্ট্রেশন সফল হয়েছে! ৭ দিনের ফ্রি ট্রায়াল সক্রিয় হয়েছে।',
  };
}

export function normalizePhoneNumber(input: string): string {
  if (!input) return '';
  const digits = input.replace(/[^0-9]/g, '');
  if (digits.startsWith('880') && digits.length === 13) {
    return digits.slice(2);
  }
  return digits;
}

export function authenticateMerchant(identifier: string, password: string): { success: boolean; merchant?: Merchant; message: string } {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPassword = password.trim();
  const phoneOnly = normalizePhoneNumber(identifier);

  const store = loadStore();
  const matchingMerchants = store.merchants.filter(x => {
    if (x.email && x.email.trim().toLowerCase() === cleanId) return true;
    if (phoneOnly.length >= 10 && x.phone) {
      const merchantPhone = normalizePhoneNumber(x.phone);
      if (merchantPhone === phoneOnly) return true;
    }
    return false;
  });

  for (const m of matchingMerchants) {
    const isValid = verifyPassword(cleanPassword, m.password_hash || '');
    if (isValid) {
      const { password_hash, ...safeMerchant } = m;
      return {
        success: true,
        merchant: safeMerchant as Merchant,
        message: 'লগইন সফল হয়েছে!',
      };
    }
  }

  return { success: false, message: 'ইমেইল/মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।' };
}

export async function authenticateMerchantAsync(identifier: string, password: string): Promise<{ success: boolean; merchant?: Merchant; message: string }> {
  const cleanId = identifier.trim().toLowerCase();
  const cleanPassword = password.trim();
  const phoneOnly = normalizePhoneNumber(identifier);

  // 1. Always check Supabase cloud first when configured (authoritative persistent store)
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase.from('merchants').select('*');

      if (cleanId.includes('@')) {
        query = query.eq('email', cleanId);
      } else if (phoneOnly.length >= 10) {
        query = query.or(`phone.eq.${phoneOnly},phone.eq.+88${phoneOnly},phone.eq.88${phoneOnly},email.eq.${cleanId}`);
      } else {
        query = query.eq('email', cleanId);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(10);

      if (data && data.length > 0 && !error) {
        for (const merchantRow of data) {
          if (merchantRow.password_hash) {
            const isValid = verifyPassword(cleanPassword, merchantRow.password_hash);
            if (isValid) {
              const store = loadStore();
              const existingIdx = store.merchants.findIndex(x => x.id === merchantRow.id);
              if (existingIdx >= 0) {
                store.merchants[existingIdx] = merchantRow;
              } else {
                store.merchants.unshift(merchantRow);
              }
              saveStore(store);

              const { password_hash, ...safeMerchant } = merchantRow;
              return {
                success: true,
                merchant: safeMerchant as Merchant,
                message: 'লগইন সফল হয়েছে!',
              };
            }
          }
        }
      }
    } catch (err) {
      console.warn('[authenticateMerchantAsync Supabase error]:', err);
    }
  }

  // 2. Fallback to local cache
  return authenticateMerchant(cleanId, cleanPassword);
}

export function getMerchantSubscription(merchantId: string) {
  const store = loadStore();
  const m = store.merchants.find(x => x.id === merchantId);
  if (!m) return null;

  const now = new Date();
  const trialEnds = m.trial_ends_at ? new Date(m.trial_ends_at) : new Date(now.getTime() + 7 * 86400000);
  const isTrialActive = trialEnds.getTime() > now.getTime();
  const trialDaysLeft = Math.max(0, Math.ceil((trialEnds.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    plan: m.subscription_plan || 'starter',
    status: m.subscription_status || (isTrialActive ? 'trial' : 'expired'),
    billing_cycle: m.billing_cycle || 'monthly',
    trial_ends_at: m.trial_ends_at || trialEnds.toISOString(),
    subscription_renews_at: m.subscription_renews_at || trialEnds.toISOString(),
    is_trial_active: isTrialActive,
    trial_days_left: trialDaysLeft,
  };
}

export function updateMerchantSubscription(
  merchantId: string, 
  plan: 'starter' | 'pro' | 'enterprise', 
  cycle: 'monthly' | 'yearly', 
  status: 'trial' | 'active' | 'expired' = 'active'
) {
  const store = loadStore();
  const idx = store.merchants.findIndex(x => x.id === merchantId);
  if (idx === -1) return null;

  const renewDays = cycle === 'yearly' ? 365 : 30;
  const renewsAt = new Date(Date.now() + renewDays * 86400000).toISOString();

  store.merchants[idx].subscription_plan = plan;
  store.merchants[idx].billing_cycle = cycle;
  store.merchants[idx].subscription_status = status;
  store.merchants[idx].subscription_renews_at = renewsAt;

  saveStore(store);
  syncMerchantToSupabase(store.merchants[idx]).catch(() => {});

  const { password_hash, ...safeMerchant } = store.merchants[idx];
  return safeMerchant;
}

// ====================================================================
// BRAND OPERATIONS
// ====================================================================

export function getBrands(merchantId?: string): (Brand & { order_count?: number; total_volume?: number })[] {
  const store = loadStore();
  const brands = merchantId ? store.brands.filter(b => b.merchant_id === merchantId) : store.brands;

  // Attach metrics for each brand
  return brands.map(b => {
    const brandPayments = store.payment_requests.filter(p => p.brand_id === b.id);
    const completedPayments = brandPayments.filter(p => p.status === 'COMPLETED');
    const totalVolume = completedPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      ...b,
      order_count: brandPayments.length,
      total_volume: totalVolume,
    };
  });
}

export async function getBrandsAsync(merchantId: string): Promise<(Brand & { order_count?: number; total_volume?: number })[]> {
  if (isSupabaseConfigured && supabase && merchantId) {
    try {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('merchant_id', merchantId);
      if (data && !error) {
        const store = loadStore();
        for (const row of data) {
          const idx = store.brands.findIndex(b => b.id === row.id);
          if (idx >= 0) {
            store.brands[idx] = { ...store.brands[idx], ...(row as Brand) };
          } else {
            store.brands.push(row as Brand);
          }
        }
        saveStore(store);
      }
    } catch {
      // ignore
    }
  }
  return getBrands(merchantId);
}

export function getBrandById(brandId: string): Brand | null {
  const store = loadStore();
  return store.brands.find(b => b.id === brandId) || null;
}

export async function getBrandByIdAsync(brandId: string): Promise<Brand | null> {
  if (isSupabaseConfigured && supabase && brandId) {
    try {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('id', brandId)
        .limit(1);
      if (data && data.length > 0 && !error) {
        const brand = data[0] as Brand;
        const store = loadStore();
        const idx = store.brands.findIndex(b => b.id === brand.id);
        if (idx >= 0) {
          store.brands[idx] = { ...store.brands[idx], ...brand };
        } else {
          store.brands.push(brand);
        }
        saveStore(store);
        return brand;
      }
    } catch {
      // ignore
    }
  }
  return getBrandById(brandId);
}

export function getBrandByAppId(appId: string): Brand | null {
  const cleanAppId = appId.trim();
  const store = loadStore();
  return store.brands.find(b => b.app_id === cleanAppId) || null;
}

export async function getBrandByAppIdAsync(appId: string): Promise<Brand | null> {
  const cleanAppId = appId.trim();
  if (!cleanAppId) return null;

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('brands')
        .select('*')
        .eq('app_id', cleanAppId)
        .limit(1);
      if (data && data.length > 0 && !error) {
        const brand = data[0] as Brand;
        const store = loadStore();
        const idx = store.brands.findIndex(b => b.id === brand.id);
        if (idx >= 0) {
          store.brands[idx] = { ...store.brands[idx], ...brand };
        } else {
          store.brands.push(brand);
        }
        saveStore(store);
        return brand;
      }
    } catch {
      // fallback to local
    }
  }

  return getBrandByAppId(cleanAppId);
}

export function createBrand(data: {
  merchant_id?: string;
  name: string;
  webhook_url?: string;
  return_url?: string;
  cancel_url?: string;
  bkash_number?: string;
  bkash_type?: 'personal' | 'merchant';
  nagad_number?: string;
  nagad_type?: 'personal' | 'merchant';
  rocket_number?: string;
  upay_number?: string;
}): Brand {
  const store = loadStore();
  const id = 'brand_' + crypto.randomBytes(6).toString('hex');
  const appId = 'app_' + crypto.randomBytes(8).toString('hex');
  const secretKey = 'sec_' + crypto.randomBytes(16).toString('hex');
  const merchantId = data.merchant_id || '';

  // If phone numbers weren't provided, inherit from existing brand if available
  const existingBrand = store.brands.find(b => b.merchant_id === merchantId);

  const newBrand: Brand = {
    id,
    merchant_id: merchantId,
    name: data.name.trim(),
    app_id: appId,
    secret_key: secretKey,
    webhook_url: data.webhook_url || '',
    return_url: data.return_url || '',
    cancel_url: data.cancel_url || '',
    bkash_number: data.bkash_number || existingBrand?.bkash_number || '',
    bkash_type: data.bkash_type || existingBrand?.bkash_type || 'personal',
    nagad_number: data.nagad_number || existingBrand?.nagad_number || '',
    nagad_type: data.nagad_type || existingBrand?.nagad_type || 'personal',
    rocket_number: data.rocket_number || existingBrand?.rocket_number || '',
    upay_number: data.upay_number || existingBrand?.upay_number || '',
    is_active: true,
    created_at: new Date().toISOString(),
  };

  store.brands.unshift(newBrand);
  saveStore(store);
  syncBrandToSupabase(newBrand).catch(() => {});
  return newBrand;
}

export function updateBrand(id: string, data: Partial<Brand>): Brand | null {
  const store = loadStore();
  const idx = store.brands.findIndex(b => b.id === id);
  if (idx === -1) return null;

  store.brands[idx] = {
    ...store.brands[idx],
    ...data,
  };

  saveStore(store);
  return store.brands[idx];
}

export function deleteBrand(id: string): boolean {
  const store = loadStore();
  if (store.brands.length <= 1) {
    // Prevent deleting the last remaining brand
    return false;
  }
  const initialLength = store.brands.length;
  store.brands = store.brands.filter(b => b.id !== id);
  saveStore(store);
  return store.brands.length < initialLength;
}

export async function deleteBrandAsync(id: string, merchantId?: string): Promise<boolean> {
  if (merchantId) {
    const merchantBrands = await getBrandsAsync(merchantId);
    if (merchantBrands.length <= 1) {
      return false;
    }
  }
  const store = loadStore();
  store.brands = store.brands.filter(b => b.id !== id);
  saveStore(store);
  await deleteBrandFromSupabase(id);
  return true;
}

// ====================================================================
// DEVICE OPERATIONS (Shared across ALL brands of the merchant)
// ====================================================================

export function getDevices(brandId?: string, merchantId?: string): (Device & { all_brands_count?: number })[] {
  const store = loadStore();
  let list = [...store.devices];

  if (merchantId) {
    const merchantBrandIds = new Set(store.brands.filter(b => b.merchant_id === merchantId).map(b => b.id));
    list = list.filter(d => merchantBrandIds.has(d.brand_id));
  } else if (brandId) {
    list = list.filter(d => d.brand_id === brandId);
  }

  const merchantBrandsCount = merchantId 
    ? store.brands.filter(b => b.merchant_id === merchantId).length 
    : store.brands.length;

  return list.map(d => ({
    ...d,
    all_brands_count: merchantBrandsCount,
    // Status is online if heartbeat arrived in the last 4 minutes
    status: (d.last_heartbeat && (Date.now() - new Date(d.last_heartbeat).getTime()) < 240000) ? 'online' : 'offline'
  }));
}

export async function deleteDevicesByIdsAsync(ids: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return;

  const store = loadStore();
  const idSet = new Set(uniqueIds);
  store.devices = store.devices.filter((d) => !idSet.has(d.id));
  saveStore(store);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('raw_sms')
        .update({ device_id: null })
        .in('device_id', uniqueIds);
      await supabase.from('devices').delete().in('id', uniqueIds);
    } catch (err) {
      console.warn('[deleteDevicesByIdsAsync error]:', err);
    }
  }
}

export async function deleteDeviceAsync(deviceId: string, merchantId: string): Promise<boolean> {
  if (!deviceId || !merchantId) return false;
  const mBrands = await getBrandsAsync(merchantId);
  const brandIdSet = new Set(mBrands.map((b) => b.id));

  let target: Device | undefined = loadStore().devices.find((d) => d.id === deviceId);
  if (!target && isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from('devices')
        .select('*')
        .eq('id', deviceId)
        .limit(1);
      if (data && data.length > 0) target = data[0] as Device;
    } catch {}
  }

  if (!target || !brandIdSet.has(target.brand_id)) {
    return false;
  }

  await deleteDevicesByIdsAsync([deviceId]);
  return true;
}

export async function getDevicesAsync(brandId?: string, merchantId?: string): Promise<(Device & { all_brands_count?: number })[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      let brandIds: string[] = [];
      if (merchantId) {
        const mBrands = await getBrandsAsync(merchantId);
        brandIds = mBrands.map(b => b.id);
      } else if (brandId) {
        brandIds = [brandId];
      }

      if (brandIds.length > 0) {
        const { data, error } = await supabase
          .from('devices')
          .select('*')
          .in('brand_id', brandIds)
          .order('created_at', { ascending: false });

        if (data && !error) {
          const rows = data as Device[];
          // Deduplicate older rows sharing the same device_name, keeping the most recently active row
          const seenNames = new Map<string, Device>();
          const staleIds: string[] = [];
          const sorted = [...rows].sort((a, b) => {
            const ta = new Date(a.last_heartbeat || a.created_at || 0).getTime();
            const tb = new Date(b.last_heartbeat || b.created_at || 0).getTime();
            return tb - ta;
          });

          for (const dev of sorted) {
            // Clean up old unpaired placeholders (> 30 mins old)
            if (!dev.device_token) {
              const ageMs = Date.now() - new Date(dev.created_at || 0).getTime();
              if (ageMs > 30 * 60 * 1000) {
                staleIds.push(dev.id);
              }
              continue;
            }
            const normName = (dev.device_name || '').trim().toLowerCase();
            if (normName && seenNames.has(normName)) {
              staleIds.push(dev.id);
            } else if (normName) {
              seenNames.set(normName, dev);
            }
          }

          const staleSet = new Set(staleIds);
          const cleanRows = rows.filter((d) => !staleSet.has(d.id));

          const store = loadStore();
          const brandSet = new Set(brandIds);
          store.devices = [
            ...cleanRows,
            ...store.devices.filter((d) => !brandSet.has(d.brand_id) && !staleSet.has(d.id)),
          ];
          saveStore(store);

          if (staleIds.length > 0) {
            await deleteDevicesByIdsAsync(staleIds);
          }
        }
      }
    } catch {
      // ignore
    }
  }
  return getDevices(brandId, merchantId);
}

export async function generateDevicePairingCodeAsync(brandId?: string, merchantId?: string): Promise<string> {
  let targetBrandId = brandId;
  if (!targetBrandId && merchantId) {
    const mBrands = await getBrandsAsync(merchantId);
    if (mBrands.length > 0) targetBrandId = mBrands[0].id;
  }

  const store = loadStore();
  if (!targetBrandId) {
    targetBrandId = store.brands[0]?.id || '';
  }

  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const tempDeviceId = 'dev_' + crypto.randomBytes(6).toString('hex');

  const newDevice: Device = {
    id: tempDeviceId,
    brand_id: targetBrandId,
    device_name: 'নতুন অ্যান্ড্রয়েড ফোন (অপেক্ষমাণ)',
    pairing_code: code,
    battery_level: 100,
    is_charging: false,
    network_type: 'WIFI',
    status: 'offline',
    app_version: '2.0.0',
    created_at: new Date().toISOString(),
  };

  store.devices.unshift(newDevice);
  saveStore(store);
  await syncDeviceToSupabase(newDevice);
  return code;
}

export function generateDevicePairingCode(brandId?: string, merchantId?: string): string {
  const store = loadStore();
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const tempDeviceId = 'dev_' + crypto.randomBytes(6).toString('hex');

  let targetBrandId = brandId;
  if (!targetBrandId && merchantId) {
    const mBrands = store.brands.filter(b => b.merchant_id === merchantId);
    if (mBrands.length > 0) targetBrandId = mBrands[0].id;
  }
  if (!targetBrandId) {
    targetBrandId = store.brands[0]?.id || '';
  }

  const newDevice: Device = {
    id: tempDeviceId,
    brand_id: targetBrandId,
    device_name: 'নতুন অ্যান্ড্রয়েড ফোন (অপেক্ষমাণ)',
    pairing_code: code,
    battery_level: 100,
    is_charging: false,
    network_type: 'WIFI',
    status: 'offline',
    app_version: '2.0.0',
    created_at: new Date().toISOString(),
  };

  store.devices.unshift(newDevice);
  saveStore(store);
  syncDeviceToSupabase(newDevice).catch(() => {});
  return code;
}

export async function pairDeviceWithCodeAsync(pairingCode: string, deviceInfo: {
  device_name: string;
  sim_operator?: string;
  app_version?: string;
}): Promise<{ success: boolean; device_token?: string; brand?: Brand; all_brands_count?: number; message: string }> {
  const cleanCode = pairingCode.trim();
  const store = loadStore();
  let device = store.devices.find(d => d.pairing_code === cleanCode);

  if (!device && isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('devices')
        .select('*')
        .eq('pairing_code', cleanCode)
        .order('created_at', { ascending: false })
        .limit(1);
      if (data && data.length > 0 && !error) {
        device = data[0] as Device;
        const idx = store.devices.findIndex(d => d.id === device!.id);
        if (idx >= 0) {
          store.devices[idx] = device;
        } else {
          store.devices.unshift(device);
        }
      }
    } catch {
      // ignore
    }
  }

  if (!device) {
    return { success: false, message: 'ভুল পেয়ারিং কোড! অনুগ্রহ করে ড্যাশবোর্ড থেকে সঠিক কোডটি দিন।' };
  }

  const token = 'tok_dev_' + crypto.randomBytes(16).toString('hex');
  device.device_name = deviceInfo.device_name || 'Android Phone';
  device.device_token = token;
  device.pairing_code = undefined;
  device.sim_operator = deviceInfo.sim_operator || 'Dual SIM';
  device.app_version = deviceInfo.app_version || '2.0.0';
  device.status = 'online';
  device.last_heartbeat = new Date().toISOString();

  saveStore(store);
  await syncDeviceToSupabase(device);

  const brand = device.brand_id ? await getBrandByIdAsync(device.brand_id) : null;
  let brandsCount = 1;
  let merchantBrandIds: string[] = device.brand_id ? [device.brand_id] : [];
  if (brand?.merchant_id) {
    const mBrands = await getBrandsAsync(brand.merchant_id);
    brandsCount = Math.max(1, mBrands.length);
    merchantBrandIds = mBrands.map((b) => b.id);
  }

  // Remove any previous disconnected/duplicate records for the same device name or expired pairing codes
  const newNormName = (device.device_name || '').trim().toLowerCase();
  const duplicateIds: string[] = store.devices
    .filter(
      (d) =>
        d.id !== device!.id &&
        merchantBrandIds.includes(d.brand_id) &&
        (!d.device_token || (newNormName && (d.device_name || '').trim().toLowerCase() === newNormName))
    )
    .map((d) => d.id);

  if (isSupabaseConfigured && supabase && merchantBrandIds.length > 0) {
    try {
      const { data: existingRows } = await supabase
        .from('devices')
        .select('id, device_name, device_token')
        .in('brand_id', merchantBrandIds);
      for (const row of existingRows || []) {
        if (row.id === device.id) continue;
        const rowName = String(row.device_name || '').trim().toLowerCase();
        if (!row.device_token || (newNormName && rowName === newNormName)) {
          duplicateIds.push(row.id);
        }
      }
    } catch {}
  }

  if (duplicateIds.length > 0) {
    await deleteDevicesByIdsAsync(duplicateIds);
  }

  return {
    success: true,
    device_token: token,
    brand: brand || undefined,
    all_brands_count: brandsCount,
    message: `ডিভাইসটি সফলভাবে কানেক্ট হয়েছে! এই ১টি ফোন দিয়ে আপনার সকল (${brandsCount} টি) ব্র্যান্ডের পেমেন্ট ভেরিফাই হবে।`,
  };
}

export function pairDeviceWithCode(pairingCode: string, deviceInfo: {
  device_name: string;
  sim_operator?: string;
  app_version?: string;
}): { success: boolean; device_token?: string; brand?: Brand; all_brands_count?: number; message: string } {
  const store = loadStore();
  const device = store.devices.find(d => d.pairing_code === pairingCode.trim());
  if (!device) {
    return { success: false, message: 'ভুল পেয়ারিং কোড! অনুগ্রহ করে ড্যাশবোর্ড থেকে সঠিক কোডটি দিন।' };
  }

  const token = 'tok_dev_' + crypto.randomBytes(16).toString('hex');
  device.device_name = deviceInfo.device_name || 'Android Phone';
  device.device_token = token;
  device.pairing_code = undefined;
  device.sim_operator = deviceInfo.sim_operator || 'Dual SIM';
  device.app_version = deviceInfo.app_version || '2.0.0';
  device.status = 'online';
  device.last_heartbeat = new Date().toISOString();

  saveStore(store);
  syncDeviceToSupabase(device).catch(() => {});
  const brand = getBrandById(device.brand_id);
  return {
    success: true,
    device_token: token,
    brand: brand || undefined,
    all_brands_count: store.brands.length,
    message: `ডিভাইসটি সফলভাবে কানেক্ট হয়েছে! এই ১টি ফোন দিয়ে আপনার সকল (${store.brands.length} টি) ব্র্যান্ডের এসএমএস ভেরিফাই হবে।`,
  };
}

export async function recordDeviceHeartbeatAsync(token: string, data: {
  battery_level?: number;
  is_charging?: boolean;
  network_type?: string;
}): Promise<boolean> {
  const store = loadStore();
  let device = store.devices.find(d => d.device_token === token);

  if (!device && isSupabaseConfigured && supabase) {
    try {
      const { data: rows, error } = await supabase
        .from('devices')
        .select('*')
        .eq('device_token', token)
        .limit(1);
      if (rows && rows.length > 0 && !error) {
        device = rows[0] as Device;
        store.devices.unshift(device);
      }
    } catch {
      // ignore
    }
  }

  if (!device) return false;

  if (data.battery_level !== undefined) device.battery_level = data.battery_level;
  if (data.is_charging !== undefined) device.is_charging = data.is_charging;
  if (data.network_type) device.network_type = data.network_type;
  device.last_heartbeat = new Date().toISOString();
  device.status = 'online';

  saveStore(store);
  await syncDeviceToSupabase(device);
  return true;
}

export function recordDeviceHeartbeat(token: string, data: {
  battery_level?: number;
  is_charging?: boolean;
  network_type?: string;
}): boolean {
  const store = loadStore();
  const device = store.devices.find(d => d.device_token === token);
  if (!device) return false;

  if (data.battery_level !== undefined) device.battery_level = data.battery_level;
  if (data.is_charging !== undefined) device.is_charging = data.is_charging;
  if (data.network_type) device.network_type = data.network_type;
  device.last_heartbeat = new Date().toISOString();
  device.status = 'online';

  saveStore(store);
  return true;
}

// ====================================================================
// PAYMENT CHECKOUT OPERATIONS
// ====================================================================

export function createPaymentRequest(data: {
  brand_id: string;
  order_id: string;
  amount: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  redirect_url?: string;
  cancel_url?: string;
}): PaymentRequest {
  const store = loadStore();
  const id = 'pay_' + crypto.randomBytes(8).toString('hex');
  const expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();

  const payment: PaymentRequest = {
    id,
    brand_id: data.brand_id,
    order_id: data.order_id,
    amount: data.amount,
    currency: 'BDT',
    customer_name: data.customer_name || '',
    customer_phone: data.customer_phone || '',
    customer_email: data.customer_email || '',
    redirect_url: data.redirect_url || '',
    cancel_url: data.cancel_url || '',
    status: 'PENDING',
    webhook_delivered: false,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  };

  store.payment_requests.unshift(payment);
  saveStore(store);
  syncPaymentCreatedToSupabase(payment).catch(() => {});
  return getPaymentRequest(id)!;
}

export async function createPaymentRequestAsync(data: {
  brand_id: string;
  order_id: string;
  amount: number;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  redirect_url?: string;
  cancel_url?: string;
}): Promise<PaymentRequest> {
  const store = loadStore();
  const id = 'pay_' + crypto.randomBytes(8).toString('hex');
  const expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();

  const payment: PaymentRequest = {
    id,
    brand_id: data.brand_id,
    order_id: data.order_id,
    amount: data.amount,
    currency: 'BDT',
    customer_name: data.customer_name || '',
    customer_phone: data.customer_phone || '',
    customer_email: data.customer_email || '',
    redirect_url: data.redirect_url || '',
    cancel_url: data.cancel_url || '',
    status: 'PENDING',
    webhook_delivered: false,
    expires_at: expiresAt,
    created_at: new Date().toISOString(),
  };

  store.payment_requests.unshift(payment);
  saveStore(store);

  const syncRes = await syncPaymentCreatedToSupabase(payment);
  if (!syncRes.ok) {
    throw new Error(`পেমেন্ট ডেটাবেসে সংরক্ষণ করা যায়নি: ${syncRes.error}`);
  }

  const brand = await getBrandByIdAsync(data.brand_id);
  return {
    ...payment,
    brand: brand || undefined,
  };
}

export function getPaymentRequest(id: string): PaymentRequest | null {
  const store = loadStore();
  const payment = store.payment_requests.find(p => p.id === id);
  if (!payment) return null;
  const brand = getBrandById(payment.brand_id);
  return {
    ...payment,
    brand: brand || undefined,
  };
}

export async function getPaymentRequestAsync(id: string): Promise<PaymentRequest | null> {
  if (isSupabaseConfigured && supabase && id) {
    try {
      const { data, error } = await supabase
        .from('payment_requests')
        .select('*')
        .eq('id', id)
        .limit(1);
      if (data && data.length > 0 && !error) {
        const row = data[0] as PaymentRequest;
        const normalized: PaymentRequest = {
          ...row,
          amount: Number(row.amount),
        };
        const store = loadStore();
        const idx = store.payment_requests.findIndex(p => p.id === normalized.id);
        if (idx >= 0) {
          store.payment_requests[idx] = { ...store.payment_requests[idx], ...normalized };
        } else {
          store.payment_requests.unshift(normalized);
        }
        saveStore(store);

        const brand = await getBrandByIdAsync(normalized.brand_id);
        return {
          ...normalized,
          brand: brand || undefined,
        };
      }
    } catch {
      // fallback to local
    }
  }
  return getPaymentRequest(id);
}

export function updatePaymentMethodSelection(paymentId: string, method: PaymentMethodType, targetNumber: string) {
  const store = loadStore();
  const payment = store.payment_requests.find(p => p.id === paymentId);
  if (payment) {
    payment.payment_method = method;
    payment.target_number = targetNumber;
    saveStore(store);
  }
}

export async function updatePaymentMethodSelectionAsync(
  paymentId: string,
  method: PaymentMethodType,
  targetNumber: string
) {
  updatePaymentMethodSelection(paymentId, method, targetNumber);
  await syncPaymentMethodToSupabase(paymentId, method, targetNumber);
}

// ====================================================================
// SMS SYNC & MULTI-BRAND TRANSACTION VERIFICATION (1 PHONE FOR ALL BRANDS)
// ====================================================================

export async function recordIncomingSmsAsync(deviceToken: string, sender: string, rawMessage: string): Promise<{
  success: boolean;
  parsed: any;
  message: string;
}> {
  const store = loadStore();
  let device = store.devices.find(d => d.device_token === deviceToken);

  if (!device && isSupabaseConfigured && supabase) {
    try {
      const { data: rows, error } = await supabase
        .from('devices')
        .select('*')
        .eq('device_token', deviceToken)
        .limit(1);
      if (rows && rows.length > 0 && !error) {
        device = rows[0] as Device;
        store.devices.unshift(device);
      }
    } catch {
      // ignore
    }
  }

  if (!device) {
    return { success: false, parsed: null, message: 'Invalid device token. Device not authorized.' };
  }

  const parsed = parseIncomingSms(sender, rawMessage);
  const smsId = 'sms_' + crypto.randomBytes(8).toString('hex');

  const newSms: RawSms = {
    id: smsId,
    brand_id: device.brand_id,
    device_id: device.id,
    sender,
    raw_message: rawMessage,
    provider: parsed.provider,
    amount: parsed.amount || 0,
    trx_id: parsed.trxId || '',
    customer_phone: parsed.customerPhone || '',
    is_claimed: false,
    received_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  store.raw_sms.unshift(newSms);

  device.last_heartbeat = new Date().toISOString();
  device.status = 'online';

  saveStore(store);
  await syncRawSmsToSupabase(newSms);
  await syncDeviceToSupabase(device);

  return {
    success: true,
    parsed,
    message: 'SMS successfully recorded and queued for verification',
  };
}

export function recordIncomingSms(deviceToken: string, sender: string, rawMessage: string): {
  success: boolean;
  parsed: any;
  message: string;
} {
  const store = loadStore();
  const device = store.devices.find(d => d.device_token === deviceToken);
  if (!device) {
    return { success: false, parsed: null, message: 'Invalid device token. Device not authorized.' };
  }

  const parsed = parseIncomingSms(sender, rawMessage);
  const smsId = 'sms_' + crypto.randomBytes(8).toString('hex');

  const newSms: RawSms = {
    id: smsId,
    brand_id: device.brand_id,
    device_id: device.id,
    sender,
    raw_message: rawMessage,
    provider: parsed.provider,
    amount: parsed.amount || 0,
    trx_id: parsed.trxId || '',
    customer_phone: parsed.customerPhone || '',
    is_claimed: false,
    received_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };

  store.raw_sms.unshift(newSms);

  device.last_heartbeat = new Date().toISOString();
  device.status = 'online';

  saveStore(store);
  syncRawSmsToSupabase(newSms).catch(() => {});

  return {
    success: true,
    parsed,
    message: 'SMS successfully recorded and queued for verification',
  };
}

/**
 * Verifies TrxID for a specific payment request.
 * Multi-Brand Architecture:
 * The single phone receives SMS for ANY brand owned by the merchant.
 * The system matches against the shared SMS pool of the merchant,
 * ensuring seamless verification across all merchant websites!
 */
export async function verifyPaymentWithTrxIdAsync(
  paymentId: string,
  trxIdInput: string
): Promise<VerificationResult> {
  const cleanTrx = trxIdInput.trim().toUpperCase();
  if (!cleanTrx || cleanTrx.length < 5) {
    return { success: false, message: 'অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি (TrxID) দিন।' };
  }

  const payment = await getPaymentRequestAsync(paymentId);
  if (!payment) {
    return { success: false, message: 'পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি।' };
  }

  if (payment.status === 'COMPLETED') {
    return {
      success: true,
      status: 'COMPLETED',
      amount: Number(payment.amount),
      trxId: payment.trx_id,
      paidAt: payment.paid_at,
      message: 'পেমেন্ট ইতিমধ্যে সফলভাবে পরিশোধ করা হয়েছে।',
    };
  }

  if (new Date(payment.expires_at).getTime() < Date.now()) {
    return { success: false, message: 'পেমেন্টের নির্ধারিত সময় শেষ হয়ে গেছে। পুনরায় চেষ্টা করুন।' };
  }

  const currentBrand = payment.brand || (await getBrandByIdAsync(payment.brand_id));
  const merchantId = currentBrand?.merchant_id || '';
  const merchantBrands = merchantId ? await getBrandsAsync(merchantId) : [];
  const merchantBrandIds = new Set(merchantBrands.map(b => b.id));
  merchantBrandIds.add(payment.brand_id);
  const brandIdList = Array.from(merchantBrandIds);

  const store = loadStore();
  let matchedSms: RawSms | undefined;
  let alreadyClaimedSms: RawSms | undefined;

  if (isSupabaseConfigured && supabase && brandIdList.length > 0) {
    try {
      const { data: smsRows, error } = await supabase
        .from('raw_sms')
        .select('*')
        .in('brand_id', brandIdList)
        .ilike('trx_id', cleanTrx)
        .order('created_at', { ascending: false });

      if (smsRows && !error) {
        const normalizedRows = smsRows
          .map((row: any) => ({ ...row, amount: Number(row.amount || 0) } as RawSms))
          .filter(s => (s.trx_id || '').trim().toUpperCase() === cleanTrx);

        matchedSms = normalizedRows.find(s => !s.is_claimed);
        if (!matchedSms) {
          alreadyClaimedSms = normalizedRows.find(s => s.is_claimed);
        }
      }
    } catch (err) {
      console.warn('[verifyPaymentWithTrxIdAsync Supabase SMS lookup error]:', err);
    }
  }

  if (!matchedSms && !alreadyClaimedSms) {
    matchedSms = store.raw_sms.find(
      s =>
        merchantBrandIds.has(s.brand_id) &&
        s.trx_id.trim().toUpperCase() === cleanTrx &&
        !s.is_claimed
    );
    if (!matchedSms) {
      alreadyClaimedSms = store.raw_sms.find(
        s =>
          merchantBrandIds.has(s.brand_id) &&
          s.trx_id.trim().toUpperCase() === cleanTrx &&
          s.is_claimed
      );
    }
  }

  if (!matchedSms) {
    if (alreadyClaimedSms) {
      return { success: false, message: 'এই TrxID টি ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহার করা হয়েছে!' };
    }
    return {
      success: false,
      message:
        'TrxID টি এখনো সার্ভারে আসেনি। এসএমএস আসতে কয়েক সেকেন্ড লাগতে পারে, অনুগ্রহ করে ৩-৫ সেকেন্ড অপেক্ষা করে আবার "ভেরিফাই করুন" চাপুন।',
    };
  }

  const receivedAmount = Number(matchedSms.amount || 0);
  const requiredAmount = Number(payment.amount || 0);
  if (receivedAmount < requiredAmount) {
    return {
      success: false,
      message: `টাকার পরিমাণ মেলেনি! প্রয়োজনীয়: ৳${requiredAmount}, কিন্তু প্রাপ্ত: ৳${receivedAmount}`,
    };
  }

  const paidAt = new Date().toISOString();

  // Atomically claim SMS in Supabase first (prevents concurrent double-spend across isolates)
  if (isSupabaseConfigured && supabase) {
    const { data: claimedRows, error: claimErr } = await supabase
      .from('raw_sms')
      .update({
        is_claimed: true,
        claimed_by_payment_id: payment.id,
        brand_id: payment.brand_id,
      })
      .eq('id', matchedSms.id)
      .eq('is_claimed', false)
      .select('id');

    if (claimErr) {
      return { success: false, message: 'ভেরিফিকেশন আপডেট করা যায়নি, আবার চেষ্টা করুন।' };
    }
    if (!claimedRows || claimedRows.length === 0) {
      return { success: false, message: 'এই TrxID টি ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহার করা হয়েছে!' };
    }
  }

  // Mirror state locally
  const localSmsIdx = store.raw_sms.findIndex(s => s.id === matchedSms!.id);
  if (localSmsIdx >= 0) {
    store.raw_sms[localSmsIdx].is_claimed = true;
    store.raw_sms[localSmsIdx].claimed_by_payment_id = payment.id;
    store.raw_sms[localSmsIdx].brand_id = payment.brand_id;
  }

  const localPayIdx = store.payment_requests.findIndex(p => p.id === payment.id);
  if (localPayIdx >= 0) {
    store.payment_requests[localPayIdx].status = 'COMPLETED';
    store.payment_requests[localPayIdx].trx_id = cleanTrx;
    store.payment_requests[localPayIdx].paid_at = paidAt;
  }
  saveStore(store);

  // Dispatch webhook & await completion before Cloudflare Worker terminates the request
  let webhookDelivered = false;
  let webhookResponse = '';
  if (currentBrand?.webhook_url && currentBrand.secret_key) {
    let allowWebhook = true;
    if (currentBrand.merchant_id) {
      try {
        const { checkFeatureAccessForMerchant } = await import('./subscriptionLimits');
        const whAccess = await checkFeatureAccessForMerchant(currentBrand.merchant_id, 'realtime_webhook');
        allowWebhook = whAccess.allowed;
        if (!allowWebhook) {
          webhookResponse = whAccess.message || 'Skipped: realtime_webhook disabled on plan';
        }
      } catch {}
    }

    if (allowWebhook) {
      const webhookPayload = {
        event: 'payment.completed' as const,
        payment_id: payment.id,
        order_id: payment.order_id,
        amount: requiredAmount,
        currency: payment.currency || 'BDT',
        trx_id: cleanTrx,
        payment_method: payment.payment_method || matchedSms.provider,
        customer_phone: matchedSms.customer_phone || payment.customer_phone,
        paid_at: paidAt,
        brand_id: payment.brand_id,
      };

      const whRes = await dispatchWebhook(currentBrand.webhook_url, currentBrand.secret_key, webhookPayload);
      webhookDelivered = whRes.success;
      webhookResponse = whRes.response || '';
    }
  }

  await syncPaymentVerifiedToSupabase(payment.id, 'COMPLETED', cleanTrx, paidAt, {
    webhook_delivered: webhookDelivered,
    webhook_response: webhookResponse,
  });

  return {
    success: true,
    status: 'COMPLETED',
    amount: requiredAmount,
    trxId: cleanTrx,
    paidAt,
    message: 'অভিনন্দন! আপনার পেমেন্ট সফলভাবে ভেরিফাই হয়েছে।',
  };
}

export function verifyPaymentWithTrxId(paymentId: string, trxIdInput: string): VerificationResult {
  const cleanTrx = trxIdInput.trim().toUpperCase();
  if (!cleanTrx || cleanTrx.length < 5) {
    return { success: false, message: 'অনুগ্রহ করে সঠিক ট্রানজেকশন আইডি (TrxID) দিন।' };
  }

  const store = loadStore();
  const payment = store.payment_requests.find(p => p.id === paymentId);
  if (!payment) {
    return { success: false, message: 'পেমেন্ট রিকোয়েস্ট পাওয়া যায়নি।' };
  }

  if (payment.status === 'COMPLETED') {
    return {
      success: true,
      status: 'COMPLETED',
      amount: payment.amount,
      trxId: payment.trx_id,
      paidAt: payment.paid_at,
      message: 'পেমেন্ট ইতিমধ্যে সফলভাবে পরিশোধ করা হয়েছে।',
    };
  }

  if (new Date(payment.expires_at).getTime() < Date.now()) {
    return { success: false, message: 'পেমেন্টের নির্ধারিত সময় শেষ হয়ে গেছে। পুনরায় চেষ্টা করুন।' };
  }

  // Find all brands belonging to this merchant (Shared Phone Architecture)
  const currentBrand = getBrandById(payment.brand_id);
  const merchantId = currentBrand?.merchant_id || '';
  const merchantBrandIds = new Set(
    merchantId ? store.brands.filter(b => b.merchant_id === merchantId).map(b => b.id) : []
  );
  merchantBrandIds.add(payment.brand_id);

  // 1. Look for matching SMS from any device under this merchant's brands
  const matchedSms = store.raw_sms.find(
    s => merchantBrandIds.has(s.brand_id) &&
         s.trx_id.trim().toUpperCase() === cleanTrx &&
         !s.is_claimed
  );

  if (!matchedSms) {
    // Check if already claimed by another order across ANY of the merchant's brands (Double-spending protection)
    const alreadyClaimed = store.raw_sms.find(
      s => merchantBrandIds.has(s.brand_id) &&
           s.trx_id.trim().toUpperCase() === cleanTrx &&
           s.is_claimed
    );

    if (alreadyClaimed) {
      return { success: false, message: 'এই TrxID টি ইতিমধ্যে অন্য একটি অর্ডারে ব্যবহার করা হয়েছে!' };
    }

    return {
      success: false,
      message: 'TrxID টি এখনো সার্ভারে আসেনি। এসএমএস আসতে কয়েক সেকেন্ড লাগতে পারে, অনুগ্রহ করে ৩-৫ সেকেন্ড অপেক্ষা করে আবার "ভেরিফাই করুন" চাপুন।',
    };
  }

  // 2. Validate Amount
  if (matchedSms.amount < payment.amount) {
    return {
      success: false,
      message: `টাকার পরিমাণ মেলেনি! প্রয়োজনীয়: ৳${payment.amount}, কিন্তু প্রাপ্ত: ৳${matchedSms.amount}`,
    };
  }

  // 3. Atomic state update: Claim the SMS and attach to this brand & payment
  const paidAt = new Date().toISOString();
  matchedSms.is_claimed = true;
  matchedSms.claimed_by_payment_id = payment.id;
  matchedSms.brand_id = payment.brand_id; // Link to the specific brand that claimed it

  payment.status = 'COMPLETED';
  payment.trx_id = cleanTrx;
  payment.paid_at = paidAt;

  saveStore(store);
  syncPaymentVerifiedToSupabase(payment.id, payment.status, cleanTrx, paidAt).catch(() => {});

  // 4. Dispatch Webhook
  const brand = getBrandById(payment.brand_id);
  if (brand?.webhook_url && brand.secret_key) {
    const webhookPayload = {
      event: 'payment.completed' as const,
      payment_id: payment.id,
      order_id: payment.order_id,
      amount: payment.amount,
      currency: payment.currency,
      trx_id: cleanTrx,
      payment_method: payment.payment_method || matchedSms.provider,
      customer_phone: matchedSms.customer_phone || payment.customer_phone,
      paid_at: paidAt,
      brand_id: payment.brand_id,
    };

    dispatchWebhook(brand.webhook_url, brand.secret_key, webhookPayload).then((whRes) => {
      payment.webhook_delivered = whRes.success;
      payment.webhook_response = whRes.response || '';
      saveStore(store);
    });
  }

  return {
    success: true,
    status: 'COMPLETED',
    amount: payment.amount,
    trxId: cleanTrx,
    paidAt,
    message: 'অভিনন্দন! আপনার পেমেন্ট সফলভাবে ভেরিফাই হয়েছে।',
  };
}

export function manualVerifyPayment(paymentId: string, manualTrxId: string, note?: string): boolean {
  const cleanTrx = manualTrxId.trim().toUpperCase();
  const store = loadStore();
  const payment = store.payment_requests.find(p => p.id === paymentId);
  if (!payment) return false;

  payment.status = 'COMPLETED';
  payment.trx_id = cleanTrx;
  payment.paid_at = new Date().toISOString();

  saveStore(store);
  syncPaymentVerifiedToSupabase(payment.id, payment.status, cleanTrx, payment.paid_at).catch(() => {});
  return true;
}

export async function manualVerifyPaymentAsync(
  paymentId: string,
  manualTrxId: string,
  merchantId: string
): Promise<boolean> {
  const payment = await getPaymentRequestAsync(paymentId);
  if (!payment) return false;

  const brand = payment.brand || (await getBrandByIdAsync(payment.brand_id));
  if (brand && brand.merchant_id !== merchantId) {
    return false;
  }

  const cleanTrx = manualTrxId.trim().toUpperCase();
  const paidAt = new Date().toISOString();

  const store = loadStore();
  const idx = store.payment_requests.findIndex(p => p.id === paymentId);
  if (idx >= 0) {
    store.payment_requests[idx].status = 'COMPLETED';
    store.payment_requests[idx].trx_id = cleanTrx;
    store.payment_requests[idx].paid_at = paidAt;
    saveStore(store);
  }

  let webhookDelivered = false;
  let webhookResponse = '';
  if (brand?.webhook_url && brand.secret_key) {
    let allowWebhook = true;
    if (brand.merchant_id) {
      try {
        const { checkFeatureAccessForMerchant } = await import('./subscriptionLimits');
        const whAccess = await checkFeatureAccessForMerchant(brand.merchant_id, 'realtime_webhook');
        allowWebhook = whAccess.allowed;
        if (!allowWebhook) {
          webhookResponse = whAccess.message || 'Skipped: realtime_webhook disabled on plan';
        }
      } catch {}
    }

    if (allowWebhook) {
      const whRes = await dispatchWebhook(brand.webhook_url, brand.secret_key, {
        event: 'payment.completed',
        payment_id: payment.id,
        order_id: payment.order_id,
        amount: Number(payment.amount),
        currency: payment.currency || 'BDT',
        trx_id: cleanTrx,
        payment_method: payment.payment_method || 'manual',
        customer_phone: payment.customer_phone,
        paid_at: paidAt,
        brand_id: payment.brand_id,
      });
      webhookDelivered = whRes.success;
      webhookResponse = whRes.response || '';
    }
  }

  await syncPaymentVerifiedToSupabase(payment.id, 'COMPLETED', cleanTrx, paidAt, {
    webhook_delivered: webhookDelivered,
    webhook_response: webhookResponse,
  });
  return true;
}

// ====================================================================
// REPORTING & METRICS
// ====================================================================

export async function hydrateMerchantPaymentsAsync(merchantId: string): Promise<void> {
  const brands = await getBrandsAsync(merchantId);
  const brandIds = brands.map(b => b.id);
  if (brandIds.length === 0 || !isSupabaseConfigured || !supabase) return;

  try {
    const { data, error } = await supabase
      .from('payment_requests')
      .select('*')
      .in('brand_id', brandIds)
      .order('created_at', { ascending: false })
      .limit(200);
    if (data && !error) {
      const store = loadStore();
      for (const row of data) {
        const normalized: PaymentRequest = {
          ...(row as PaymentRequest),
          amount: Number((row as any).amount),
        };
        const idx = store.payment_requests.findIndex(p => p.id === normalized.id);
        if (idx >= 0) {
          store.payment_requests[idx] = { ...store.payment_requests[idx], ...normalized };
        } else {
          store.payment_requests.push(normalized);
        }
      }
      store.payment_requests.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      saveStore(store);
    }
  } catch {
    // fallback to local
  }
}

export async function getTransactionsAsync(options: {
  merchant_id: string;
  brand_id?: string;
  status?: string;
  limit?: number;
}): Promise<PaymentRequest[]> {
  await hydrateMerchantPaymentsAsync(options.merchant_id);
  return getTransactions(options);
}

export async function getDashboardMetricsAsync(merchantId: string) {
  await hydrateMerchantPaymentsAsync(merchantId);
  await getDevicesAsync(undefined, merchantId);
  return getDashboardMetrics(merchantId);
}

export function getTransactions(options?: {
  merchant_id?: string;
  brand_id?: string;
  status?: string;
  limit?: number;
}): PaymentRequest[] {
  const store = loadStore();
  let list = [...store.payment_requests];

  if (options?.merchant_id) {
    const merchantBrands = store.brands.filter(b => b.merchant_id === options.merchant_id);
    const merchantBrandIds = new Set(merchantBrands.map(b => b.id));
    list = list.filter(p => merchantBrandIds.has(p.brand_id));
  }

  if (options?.brand_id) {
    list = list.filter(p => p.brand_id === options.brand_id);
  }
  if (options?.status && options.status !== 'ALL') {
    list = list.filter(p => p.status === options.status);
  }

  const brandMap = new Map(store.brands.map(b => [b.id, b]));

  return list.slice(0, options?.limit || 50).map(p => ({
    ...p,
    brand: brandMap.get(p.brand_id),
  }));
}

export async function getRawSmsLogsAsync(merchantId: string, brandId?: string, limit: number = 30): Promise<(RawSms & { brand_name?: string })[]> {
  const mBrands = await getBrandsAsync(merchantId);
  const brandIds = brandId ? [brandId] : mBrands.map(b => b.id);
  const brandMap = new Map(mBrands.map(b => [b.id, b.name]));

  if (brandIds.length === 0) return [];

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('raw_sms')
        .select('*')
        .in('brand_id', brandIds)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (data && !error) {
        return data.map((s: any) => ({
          ...s,
          brand_name: brandMap.get(s.brand_id) || 'মার্চেন্ট ব্র্যান্ড',
        }));
      }
    } catch {
      // fallback to local
    }
  }

  const store = loadStore();
  const brandIdSet = new Set(brandIds);
  const list = store.raw_sms.filter(s => brandIdSet.has(s.brand_id));
  return list.slice(0, limit).map(s => ({
    ...s,
    brand_name: brandMap.get(s.brand_id) || 'মার্চেন্ট ব্র্যান্ড',
  }));
}

export function getRawSmsLogs(brandId?: string, limit: number = 30): (RawSms & { brand_name?: string })[] {
  const store = loadStore();
  let list = store.raw_sms;
  if (brandId) {
    list = list.filter(s => s.brand_id === brandId);
  }
  const brandMap = new Map(store.brands.map(b => [b.id, b.name]));

  return list.slice(0, limit).map(s => ({
    ...s,
    brand_name: brandMap.get(s.brand_id) || 'মার্চেন্ট ব্র্যান্ড'
  }));
}

export function getDashboardMetrics(merchantId?: string) {
  if (!merchantId) {
    return {
      totalVolume: 0,
      todayVolume: 0,
      totalTransactions: 0,
      todayTransactions: 0,
      pendingCount: 0,
      onlineDevicesCount: 0,
      brandsCount: 0,
    };
  }

  const store = loadStore();
  const brands = store.brands.filter(b => b.merchant_id === merchantId);
  const brandIds = new Set(brands.map(b => b.id));

  // If merchant has no brands or payments yet, return 0 for everything
  if (brands.length === 0) {
    return {
      totalVolume: 0,
      todayVolume: 0,
      totalTransactions: 0,
      todayTransactions: 0,
      pendingCount: 0,
      onlineDevicesCount: 0,
      brandsCount: 0,
    };
  }

  const relevantPayments = store.payment_requests.filter(p => brandIds.has(p.brand_id));

  const todayStr = new Date().toISOString().split('T')[0];

  let totalVolume = 0;
  let todayVolume = 0;
  let totalTransactions = 0;
  let todayTransactions = 0;
  let pendingCount = 0;

  for (const p of relevantPayments) {
    if (p.status === 'COMPLETED') {
      totalVolume += p.amount;
      totalTransactions += 1;

      if (p.paid_at && p.paid_at.startsWith(todayStr)) {
        todayVolume += p.amount;
        todayTransactions += 1;
      }
    } else if (p.status === 'PENDING') {
      pendingCount += 1;
    }
  }

  const devices = getDevices(undefined, merchantId);
  const onlineDevices = devices.filter(d => d.status === 'online').length;

  return {
    totalVolume,
    todayVolume,
    totalTransactions,
    todayTransactions,
    pendingCount,
    onlineDevicesCount: onlineDevices,
    brandsCount: brands.length,
  };
}
