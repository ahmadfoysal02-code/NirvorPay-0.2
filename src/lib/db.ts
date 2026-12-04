import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Brand, Device, PaymentRequest, RawSms, VerificationResult, PaymentMethodType, Merchant } from './types';
import { parseIncomingSms } from './smsParser';
import { dispatchWebhook } from './webhook';
import { 
  syncPaymentCreatedToSupabase, 
  syncPaymentVerifiedToSupabase, 
  syncRawSmsToSupabase, 
  syncDeviceToSupabase, 
  syncBrandToSupabase,
  syncMerchantToSupabase 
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

// Initial seed data with multi-brand support
const initialData: DatabaseStore = {
  merchants: [
    {
      id: 'm_default_admin',
      email: 'admin@nirvorpaybd.com',
      name: 'হাসান আহমেদ (মার্চেন্ট)',
      phone: '01711223344',
      subscription_plan: 'pro',
      subscription_status: 'active',
      billing_cycle: 'monthly',
      subscription_renews_at: new Date(Date.now() + 30 * 86400000).toISOString(),
      trial_ends_at: new Date(Date.now() + 7 * 86400000).toISOString(),
      created_at: new Date().toISOString(),
    }
  ],
  brands: [
    {
      id: 'b_demo_store',
      merchant_id: 'm_default_admin',
      name: 'নুর ফ্যাশন (Noor Fashion)',
      app_id: 'brand_live_demo',
      secret_key: 'sec_live_nirvor123456789',
      webhook_url: 'https://example.com/api/webhook/nirvor',
      return_url: 'https://example.com/checkout/success',
      cancel_url: 'https://example.com/checkout/cancel',
      bkash_number: '01755123456',
      bkash_type: 'personal',
      nagad_number: '01812987654',
      nagad_type: 'personal',
      rocket_number: '01912345678',
      upay_number: '01612345678',
      is_active: true,
      created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
    },
    {
      id: 'b_demo_gadgets',
      merchant_id: 'm_default_admin',
      name: 'গ্যাজেট বাজ (Gadget Buzz BD)',
      app_id: 'brand_gadget_8892',
      secret_key: 'sec_live_gadget987654321',
      webhook_url: 'https://gadgetbuzz.com/api/webhook',
      return_url: 'https://gadgetbuzz.com/success',
      cancel_url: 'https://gadgetbuzz.com/cancel',
      bkash_number: '01755123456',
      bkash_type: 'personal',
      nagad_number: '01812987654',
      nagad_type: 'personal',
      rocket_number: '01912345678',
      upay_number: '01612345678',
      is_active: true,
      created_at: new Date(Date.now() - 86400000).toISOString(),
    }
  ],
  devices: [
    {
      id: 'dev_samsung_a54',
      brand_id: 'b_demo_store', // Primary paired brand, but services ALL merchant brands
      device_name: 'Samsung Galaxy A54 (বিকাশ ও নগদ সিম)',
      pairing_code: '849201',
      device_token: 'token_android_live_phone_99',
      battery_level: 92,
      is_charging: true,
      network_type: '4G (Grameenphone)',
      sim_operator: 'GP & Robi Dual SIM',
      last_heartbeat: new Date().toISOString(),
      status: 'online',
      app_version: '1.2.0',
      created_at: new Date().toISOString(),
    }
  ],
  payment_requests: [
    {
      id: 'pay_demo_101',
      brand_id: 'b_demo_store',
      order_id: 'ORD-9841',
      amount: 1250,
      currency: 'BDT',
      customer_name: 'রফিকুল ইসলাম',
      customer_phone: '01799887766',
      payment_method: 'bkash',
      target_number: '01755123456',
      trx_id: 'BKA876XYZ9',
      status: 'COMPLETED',
      webhook_delivered: true,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      paid_at: new Date(Date.now() - 3600000).toISOString(),
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'pay_demo_102',
      brand_id: 'b_demo_gadgets',
      order_id: 'GB-5520',
      amount: 2450,
      currency: 'BDT',
      customer_name: 'সাদিয়া আক্তার',
      customer_phone: '01822334455',
      payment_method: 'nagad',
      target_number: '01812987654',
      trx_id: '71AF902A3',
      status: 'COMPLETED',
      webhook_delivered: true,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      paid_at: new Date(Date.now() - 7200000).toISOString(),
      created_at: new Date(Date.now() - 7200000).toISOString(),
    }
  ],
  raw_sms: [
    {
      id: 'sms_sample_1',
      brand_id: 'b_demo_store',
      device_id: 'dev_samsung_a54',
      sender: 'bKash',
      raw_message: 'You have received Tk 1,250.00 from 01799887766. Fee Tk 0.00. Balance Tk 8,420.00. TrxID BKA876XYZ9 at 20/11/2026',
      provider: 'bkash',
      amount: 1250,
      trx_id: 'BKA876XYZ9',
      customer_phone: '01799887766',
      is_claimed: true,
      claimed_by_payment_id: 'pay_demo_101',
      received_at: new Date(Date.now() - 3600000).toISOString(),
      created_at: new Date(Date.now() - 3600000).toISOString(),
    },
    {
      id: 'sms_sample_2',
      brand_id: 'b_demo_gadgets',
      device_id: 'dev_samsung_a54',
      sender: '16167',
      raw_message: 'Money Received. Amount: Tk 2,450.00 Sender: 01822334455 TxnID: 71AF902A3 at 2026-11-20 11:30:00',
      provider: 'nagad',
      amount: 2450,
      trx_id: '71AF902A3',
      customer_phone: '01822334455',
      is_claimed: true,
      claimed_by_payment_id: 'pay_demo_102',
      received_at: new Date(Date.now() - 7200000).toISOString(),
      created_at: new Date(Date.now() - 7200000).toISOString(),
    }
  ]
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
      // Ensure both initial brands exist if store was previously created with 1
      if (parsed.brands && parsed.brands.length === 1 && parsed.brands[0].id === 'b_demo_store') {
        parsed.brands.push(initialData.brands[1]);
      }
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
      const { data, error } = await supabase.from('merchants').select('*').eq('id', id).single();
      if (data && !error) {
        const store = loadStore();
        if (!store.merchants.some(x => x.id === data.id)) {
          store.merchants.unshift(data);
          saveStore(store);
        }
        const { password_hash, ...safe } = data;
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

  // 2. Check Supabase cloud store to prevent cross-device duplicate signups
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: supaMerchant } = await supabase
        .from('merchants')
        .select('id, email')
        .ilike('email', cleanEmail)
        .limit(1);
      if (supaMerchant && supaMerchant.length > 0) {
        return { success: false, message: 'এই ইমেইল ঠিকানা দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে। লগইন করুন।' };
      }
    } catch (e) {
      console.warn('[registerMerchantAsync supa check non-fatal]:', e);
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

  store.merchants.unshift(newMerchant);
  saveStore(store);

  // CRUCIAL FOR CROSS-DEVICE & CLOUDFLARE WORKERS: Strictly await Supabase write!
  try {
    await syncMerchantToSupabase(newMerchant);
  } catch (syncErr) {
    console.error('[registerMerchantAsync syncMerchant error]:', syncErr);
  }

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

  // 1. Check local cache
  const localRes = authenticateMerchant(cleanId, cleanPassword);
  if (localRes.success) return localRes;

  // 2. Query Supabase cloud directly (support email or phone)
  if (isSupabaseConfigured && supabase) {
    try {
      let query = supabase.from('merchants').select('*');

      if (cleanId.includes('@')) {
        query = query.ilike('email', cleanId);
      } else if (phoneOnly.length >= 10) {
        query = query.or(`phone.eq.${phoneOnly},phone.eq.+88${phoneOnly},phone.eq.88${phoneOnly},email.ilike.${cleanId}`);
      } else {
        query = query.ilike('email', cleanId);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false })
        .limit(5);

      if (data && data.length > 0) {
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

  return { success: false, message: 'ইমেইল/মোবাইল নম্বর বা পাসওয়ার্ড সঠিক নয়।' };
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

export function getBrandById(brandId: string): Brand | null {
  const store = loadStore();
  return store.brands.find(b => b.id === brandId) || null;
}

export function getBrandByAppId(appId: string): Brand | null {
  const store = loadStore();
  return store.brands.find(b => b.app_id === appId) || null;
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
  const merchantId = data.merchant_id || 'm_default_admin';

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
    targetBrandId = store.brands[0]?.id || 'b_demo_store';
  }

  store.devices.unshift({
    id: tempDeviceId,
    brand_id: targetBrandId,
    device_name: 'নতুন অ্যান্ড্রয়েড ফোন (অপেক্ষমাণ)',
    pairing_code: code,
    battery_level: 100,
    is_charging: false,
    network_type: 'WIFI',
    status: 'offline',
    app_version: '1.2.0',
    created_at: new Date().toISOString(),
  });

  saveStore(store);
  return code;
}

export function pairDeviceWithCode(pairingCode: string, deviceInfo: {
  device_name: string;
  sim_operator?: string;
  app_version?: string;
}): { success: boolean; device_token?: string; brand?: Brand; all_brands_count?: number; message: string } {
  const store = loadStore();
  const device = store.devices.find(d => d.pairing_code === pairingCode);
  if (!device) {
    return { success: false, message: 'ভুল পেয়ারিং কোড! অনুগ্রহ করে ড্যাশবোর্ড থেকে সঠিক কোডটি দিন।' };
  }

  const token = 'tok_dev_' + crypto.randomBytes(16).toString('hex');
  device.device_name = deviceInfo.device_name || 'Android Phone';
  device.device_token = token;
  device.pairing_code = undefined;
  device.sim_operator = deviceInfo.sim_operator || 'Dual SIM';
  device.app_version = deviceInfo.app_version || '1.2.0';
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

export function updatePaymentMethodSelection(paymentId: string, method: PaymentMethodType, targetNumber: string) {
  const store = loadStore();
  const payment = store.payment_requests.find(p => p.id === paymentId);
  if (payment) {
    payment.payment_method = method;
    payment.target_number = targetNumber;
    saveStore(store);
  }
}

// ====================================================================
// SMS SYNC & MULTI-BRAND TRANSACTION VERIFICATION (1 PHONE FOR ALL BRANDS)
// ====================================================================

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
  const merchantId = currentBrand?.merchant_id || 'm_default_admin';
  const merchantBrandIds = new Set(
    store.brands.filter(b => b.merchant_id === merchantId).map(b => b.id)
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

// ====================================================================
// REPORTING & METRICS
// ====================================================================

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
