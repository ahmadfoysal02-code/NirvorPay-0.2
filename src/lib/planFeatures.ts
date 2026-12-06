export type PlanTier = 'free' | 'starter' | 'pro' | 'enterprise';

export type SystemFeatureKey =
  | 'store_quota'
  | 'device_quota'
  | 'monthly_tx_quota'
  | 'bkash_nagad_auto'
  | 'rocket_upay'
  | 'qr_code_payment'
  | 'custom_checkout_branding'
  | 'realtime_webhook'
  | 'rest_api_access'
  | 'manual_trx_approval';

export type SystemFeatureCategory =
  | 'capacity'
  | 'payment'
  | 'branding'
  | 'automation'
  | 'operations';

export interface SystemFeatureItem {
  key: SystemFeatureKey;
  category: SystemFeatureCategory;
  categoryLabel: string;
  label: string;
  description: string;
  recommendedFor: PlanTier[];
  dynamicType?: 'store' | 'device' | 'monthly_tx';
  autoEnableOnUpdate?: boolean;
}

export interface PlanQuotaFields {
  store_limit: number;
  device_limit: number;
  monthly_tx_limit?: number;
}

export const PLAN_TIER_META: Record<
  PlanTier,
  {
    label: string;
    shortLabel: string;
    description: string;
    defaultMonthlyPrice: number;
    defaultYearlyPrice: number;
    defaultStoreLimit: number;
    defaultDeviceLimit: number;
    defaultMonthlyTxLimit: number;
  }
> = {
  free: {
    label: 'Free (ফ্রি)',
    shortLabel: 'Free',
    description: 'শুরু করার জন্য ফ্রি প্ল্যান (সীমিত স্টোর, ডিভাইস ও মাসিক অর্ডার)',
    defaultMonthlyPrice: 0,
    defaultYearlyPrice: 0,
    defaultStoreLimit: 1,
    defaultDeviceLimit: 1,
    defaultMonthlyTxLimit: 50,
  },
  starter: {
    label: 'Starter (স্টার্টার)',
    shortLabel: 'Starter',
    description: '১টি স্টোর ও আনলিমিটেড অর্ডারের স্টার্টার প্ল্যান',
    defaultMonthlyPrice: 499,
    defaultYearlyPrice: 4990,
    defaultStoreLimit: 1,
    defaultDeviceLimit: 1,
    defaultMonthlyTxLimit: 0,
  },
  pro: {
    label: 'Pro (প্রো)',
    shortLabel: 'Pro',
    description: 'মাল্টি-স্টোর, সব মোবাইল ব্যাংকিং মেথড, Webhook ও কাস্টম ব্র্যান্ডিং',
    defaultMonthlyPrice: 999,
    defaultYearlyPrice: 9990,
    defaultStoreLimit: 3,
    defaultDeviceLimit: 3,
    defaultMonthlyTxLimit: 0,
  },
  enterprise: {
    label: 'Enterprise (এন্টারপ্রাইজ)',
    shortLabel: 'Enterprise',
    description: 'আনলিমিটেড স্টোর, ডিভাইস, অর্ডার এবং সব ফিচার আনলক',
    defaultMonthlyPrice: 1999,
    defaultYearlyPrice: 19990,
    defaultStoreLimit: 999,
    defaultDeviceLimit: 999,
    defaultMonthlyTxLimit: 0,
  },
};

/**
 * Single source of truth for EVERY real, runtime-enforced feature in Nirvor Pay.
 * Any new real feature added here in future updates is automatically exposed to
 * Admin Plan Builder, Plan API responses, and tier recommendation auto-sync.
 */
export const SYSTEM_FEATURES: SystemFeatureItem[] = [
  {
    key: 'store_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'ওয়েবসাইট / ব্র্যান্ড সংখ্যা লিমিট',
    description: 'ব্র্যান্ড তৈরি API-তে মার্চেন্টের সর্বোচ্চ স্টোর সংখ্যা নিয়ন্ত্রণ করে',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'store',
    autoEnableOnUpdate: true,
  },
  {
    key: 'device_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'অ্যান্ড্রয়েড এসএমএস সিঙ্ক ডিভাইস লিমিট',
    description: 'অ্যান্ড্রয়েড ফোন পেয়ারিং ও কানেকশন সংখ্যা নিয়ন্ত্রণ করে',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'device',
    autoEnableOnUpdate: true,
  },
  {
    key: 'monthly_tx_quota',
    category: 'capacity',
    categoryLabel: 'স্টোর, ডিভাইস ও অর্ডার লিমিট',
    label: 'মাসিক অর্ডার / পেমেন্ট রিকোয়েস্ট লিমিট',
    description: 'প্রতি মাসে সর্বোচ্চ কতটি পেমেন্ট রিকোয়েস্ট তৈরি করা যাবে তা নিয়ন্ত্রণ করে',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    dynamicType: 'monthly_tx',
    autoEnableOnUpdate: true,
  },
  {
    key: 'bkash_nagad_auto',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও অটো ভেরিফিকেশন',
    label: 'বিকাশ ও নগদ অটোমেটিক SMS ভেরিফিকেশন',
    description: 'চেকআউটে বিকাশ/নগদ প্রদর্শন ও TrxID দিয়ে অটো-ম্যাচ ভেরিফিকেশন',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'rocket_upay',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও অটো ভেরিফিকেশন',
    label: 'রকেট ও উপায় (Rocket & Upay) পেমেন্ট মেথড',
    description: 'ব্র্যান্ড সেটিংসে রকেট ও উপায় নাম্বার যুক্ত করা ও চেকআউটে দেখানো',
    recommendedFor: ['pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'qr_code_payment',
    category: 'payment',
    categoryLabel: 'পেমেন্ট মেথড ও অটো ভেরিফিকেশন',
    label: 'প্রতিটি নাম্বারে QR কোড পেমেন্ট ডিসপ্লে',
    description: 'বিকাশ/নগদ/রকেট/উপায় নাম্বারের নিচে QR কোড আপলোড ও চেকআউটে দেখানো',
    recommendedFor: ['starter', 'pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'custom_checkout_branding',
    category: 'branding',
    categoryLabel: 'চেকআউট ব্র্যান্ডিং ও সাপোর্ট',
    label: 'কাস্টম চেকআউট লোগো, নাম ও সাপোর্ট নম্বর',
    description: 'চেকআউট পেজে নিজস্ব লোগো, ফোন, হোয়াটসঅ্যাপ ও সাপোর্ট ইমেইল প্রদর্শন',
    recommendedFor: ['starter', 'pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'realtime_webhook',
    category: 'automation',
    categoryLabel: 'অটোমেশন ও ডেভেলপার API',
    label: 'অটোমেটিক রিয়েল-টাইম Webhook নোটিফিকেশন',
    description: 'পেমেন্ট কনফার্ম হওয়ার সাথে সাথে মার্চেন্টের সার্ভার URL-এ Webhook পাঠানো',
    recommendedFor: ['pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'rest_api_access',
    category: 'automation',
    categoryLabel: 'অটোমেশন ও ডেভেলপার API',
    label: 'ডেভেলপার REST API ও WooCommerce ইন্টিগ্রেশন',
    description: 'x-app-id ও x-secret-key দিয়ে ওয়েবসাইট/অ্যাপ থেকে চেকআউট তৈরি করার সুবিধা',
    recommendedFor: ['free', 'starter', 'pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
  {
    key: 'manual_trx_approval',
    category: 'operations',
    categoryLabel: 'ট্রানজেকশন ম্যানেজমেন্ট',
    label: 'ড্যাশবোর্ড থেকে ম্যানুয়াল পেমেন্ট অ্যাপ্রুভাল',
    description: 'পেন্ডিং অর্ডারে TrxID বসিয়ে মার্চেন্ট ড্যাশবোর্ড থেকে ম্যানুয়াল অ্যাপ্রুভাল',
    recommendedFor: ['starter', 'pro', 'enterprise'],
    autoEnableOnUpdate: true,
  },
];

export const SYSTEM_FEATURE_KEYS: SystemFeatureKey[] = SYSTEM_FEATURES.map((f) => f.key);
const VALID_FEATURE_KEY_SET = new Set<string>(SYSTEM_FEATURE_KEYS);

export function sanitizeFeatureKeys(keys: unknown): SystemFeatureKey[] {
  if (!Array.isArray(keys)) return [];
  const seen = new Set<SystemFeatureKey>();
  const cleaned: SystemFeatureKey[] = [];
  for (const raw of keys) {
    const key = String(raw || '').trim() as SystemFeatureKey;
    if (VALID_FEATURE_KEY_SET.has(key) && !seen.has(key)) {
      seen.add(key);
      cleaned.push(key);
    }
  }
  return cleaned;
}

export function resolveSystemFeatureLabel(
  item: SystemFeatureItem,
  limits: PlanQuotaFields
): string {
  if (item.dynamicType === 'store') {
    const count = Number(limits.store_limit) || 1;
    return count >= 999
      ? 'আনলিমিটেড ওয়েবসাইট বা ব্র্যান্ড'
      : `সর্বোচ্চ ${count}টি ওয়েবসাইট বা ব্র্যান্ড`;
  }
  if (item.dynamicType === 'device') {
    const count = Number(limits.device_limit) || 1;
    return count >= 999
      ? 'আনলিমিটেড অ্যান্ড্রয়েড ডিভাইস সিঙ্ক'
      : `সর্বোচ্চ ${count}টি অ্যান্ড্রয়েড এসএমএস সিঙ্ক ডিভাইস`;
  }
  if (item.dynamicType === 'monthly_tx') {
    const limit = Number(limits.monthly_tx_limit) || 0;
    return limit <= 0
      ? 'আনলিমিটেড মাসিক অর্ডার ও ট্রানজেকশন'
      : `মাসে সর্বোচ্চ ${limit}টি পেমেন্ট রিকোয়েস্ট`;
  }
  return item.label;
}

export function buildFeatureLabelsFromKeys(
  featureKeys: string[],
  limits: PlanQuotaFields,
  catalog: SystemFeatureItem[] = SYSTEM_FEATURES
): string[] {
  const keySet = new Set(featureKeys);
  return catalog
    .filter((item) => keySet.has(item.key))
    .map((item) => resolveSystemFeatureLabel(item, limits));
}

export function inferPlanTier(plan: {
  id?: string;
  name?: string;
  monthly_price?: number;
  recommended_tier?: PlanTier;
}): PlanTier {
  if (
    plan.recommended_tier === 'free' ||
    plan.recommended_tier === 'starter' ||
    plan.recommended_tier === 'pro' ||
    plan.recommended_tier === 'enterprise'
  ) {
    return plan.recommended_tier;
  }
  const key = `${plan.id || ''} ${plan.name || ''}`.toLowerCase();
  if (key.includes('free') || Number(plan.monthly_price) === 0) return 'free';
  if (key.includes('enterprise')) return 'enterprise';
  if (key.includes('starter')) return 'starter';
  if (key.includes('pro')) return 'pro';
  const price = Number(plan.monthly_price) || 0;
  if (price === 0) return 'free';
  if (price <= 600) return 'starter';
  if (price <= 1500) return 'pro';
  return 'enterprise';
}

export function getRecommendedFeatureKeysForTier(
  tier: PlanTier,
  catalog: SystemFeatureItem[] = SYSTEM_FEATURES
): SystemFeatureKey[] {
  return catalog
    .filter((item) => item.recommendedFor.includes(tier))
    .map((item) => item.key);
}

export function inferLegacyFeatureKeys(plan: {
  id?: string;
  name?: string;
  monthly_price?: number;
  recommended_tier?: PlanTier;
  features?: string[];
}): SystemFeatureKey[] {
  const tier = inferPlanTier(plan);
  const text = Array.isArray(plan.features) ? plan.features.join(' ').toLowerCase() : '';
  if (!text) {
    return getRecommendedFeatureKeysForTier(tier);
  }

  // Known tier defaults preserve exact expected behavior for pre-migration plans
  if (plan.id === 'free' || plan.id === 'starter' || plan.id === 'pro' || plan.id === 'enterprise') {
    return getRecommendedFeatureKeysForTier(tier);
  }

  const keys = new Set<SystemFeatureKey>(['store_quota', 'device_quota', 'monthly_tx_quota', 'bkash_nagad_auto']);
  if (text.includes('রকেট') || text.includes('উপায়') || text.includes('rocket') || text.includes('upay')) {
    keys.add('rocket_upay');
  }
  if (text.includes('qr')) {
    keys.add('qr_code_payment');
  }
  if (text.includes('লোগো') || text.includes('ব্র্যান্ডিং') || text.includes('সাপোর্ট')) {
    keys.add('custom_checkout_branding');
  }
  if (text.includes('ওয়েবহুক') || text.includes('ওয়েব হুক') || text.includes('webhook')) {
    keys.add('realtime_webhook');
  }
  if (text.includes('api') || text.includes('woocommerce') || text.includes('প্লাগইন')) {
    keys.add('rest_api_access');
  }
  if (text.includes('ম্যানুয়াল') || text.includes('manual')) {
    keys.add('manual_trx_approval');
  }

  return SYSTEM_FEATURE_KEYS.filter((k) => keys.has(k));
}

export function normalizePlanFeatureConfig<
  T extends PlanQuotaFields & {
    id: string;
    name: string;
    monthly_price: number;
    recommended_tier?: PlanTier;
    feature_keys?: string[];
    known_feature_keys?: string[];
    features?: string[];
  }
>(plan: T): T & { feature_keys: SystemFeatureKey[]; known_feature_keys: SystemFeatureKey[]; features: string[] } {
  const tier = inferPlanTier(plan);
  const hasExplicitKeys = Array.isArray(plan.feature_keys);
  let activeKeys: SystemFeatureKey[] = hasExplicitKeys
    ? sanitizeFeatureKeys(plan.feature_keys)
    : inferLegacyFeatureKeys(plan);

  // Auto-discover any newly added SYSTEM_FEATURES in future updates without overriding
  // previously known features that the admin intentionally unchecked.
  if (Array.isArray(plan.known_feature_keys)) {
    const knownSet = new Set(plan.known_feature_keys);
    const activeSet = new Set<SystemFeatureKey>(activeKeys);
    for (const item of SYSTEM_FEATURES) {
      if (
        !knownSet.has(item.key) &&
        item.autoEnableOnUpdate !== false &&
        item.recommendedFor.includes(tier)
      ) {
        activeSet.add(item.key);
      }
    }
    activeKeys = SYSTEM_FEATURE_KEYS.filter((k) => activeSet.has(k));
  }

  return {
    ...plan,
    recommended_tier: plan.recommended_tier || tier,
    feature_keys: activeKeys,
    known_feature_keys: [...SYSTEM_FEATURE_KEYS],
    features: buildFeatureLabelsFromKeys(activeKeys, plan),
  };
}
