import {
  getSiteSettings,
  PricingPlan,
  defaultPricingPlans,
  SystemFeatureKey,
  SYSTEM_FEATURES,
  normalizePlanFeatureConfig,
} from '@/lib/siteSettings';
import { getBrandsAsync, getDevicesAsync, getMerchantByIdAsync, getMerchantSubscription } from '@/lib/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface EffectivePlanLimits {
  planId: string;
  planName: string;
  status: string;
  store_limit: number;
  device_limit: number;
  monthly_tx_limit: number; // 0 = unlimited
  feature_keys: SystemFeatureKey[];
}

export async function getMerchantEffectivePlanLimitsAsync(
  merchantId: string
): Promise<EffectivePlanLimits> {
  const [settings, merchant] = await Promise.all([
    getSiteSettings(true),
    getMerchantByIdAsync(merchantId),
  ]);

  const localSub = getMerchantSubscription(merchantId);
  let planId = (localSub?.plan || merchant?.subscription_plan || 'pro').toLowerCase();
  let status = (localSub?.status || merchant?.subscription_status || 'trial').toLowerCase();

  if (isSupabaseConfigured && supabase && merchantId) {
    try {
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'merchant_subscriptions')
        .maybeSingle();

      const override = (data?.value as Record<string, any>)?.[merchantId];
      if (override) {
        if (override.subscription_plan) planId = String(override.subscription_plan).toLowerCase();
        if (override.subscription_status) status = String(override.subscription_status).toLowerCase();
      }
    } catch {}
  }

  const allPlans: PricingPlan[] =
    Array.isArray(settings.pricing_plans) && settings.pricing_plans.length > 0
      ? settings.pricing_plans
      : defaultPricingPlans;

  // Expired accounts fall back to Free limits
  if (status === 'expired') {
    const freePlan = normalizePlanFeatureConfig(
      allPlans.find((p) => p.id.toLowerCase() === 'free') || defaultPricingPlans[0]
    );
    return {
      planId: 'free',
      planName: freePlan.name || 'Free',
      status,
      store_limit: freePlan.store_limit ?? 1,
      device_limit: freePlan.device_limit ?? 1,
      monthly_tx_limit: freePlan.monthly_tx_limit ?? 50,
      feature_keys: freePlan.feature_keys,
    };
  }

  const matched = normalizePlanFeatureConfig(
    allPlans.find((p) => p.id.toLowerCase() === planId) ||
      allPlans.find((p) => p.id.toLowerCase() === 'starter') ||
      defaultPricingPlans[0]
  );

  return {
    planId: matched.id,
    planName: matched.name,
    status,
    store_limit: Number(matched.store_limit || 1),
    device_limit: Number(matched.device_limit || 1),
    monthly_tx_limit: Number(matched.monthly_tx_limit || 0),
    feature_keys: matched.feature_keys,
  };
}

export async function checkFeatureAccessForMerchant(
  merchantId: string,
  featureKey: SystemFeatureKey
): Promise<{ allowed: boolean; planName: string; message?: string }> {
  if (!merchantId) {
    return { allowed: true, planName: '' };
  }
  const limits = await getMerchantEffectivePlanLimitsAsync(merchantId);
  const allowed = limits.feature_keys.includes(featureKey);
  if (allowed) {
    return { allowed: true, planName: limits.planName };
  }
  const featureMeta = SYSTEM_FEATURES.find((f) => f.key === featureKey);
  const label = featureMeta?.label || featureKey;
  return {
    allowed: false,
    planName: limits.planName,
    message: `আপনার "${limits.planName}" প্ল্যানে "${label}" সুবিধা চালু নেই। ব্যবহার করতে সাবস্ক্রিপশন ও বিলিং পেজ থেকে প্যাকেজ আপগ্রেড করুন।`,
  };
}

export async function checkStoreLimitForMerchant(
  merchantId: string
): Promise<{ allowed: boolean; message?: string }> {
  const [limits, brands] = await Promise.all([
    getMerchantEffectivePlanLimitsAsync(merchantId),
    getBrandsAsync(merchantId),
  ]);

  if (limits.store_limit < 999 && brands.length >= limits.store_limit) {
    return {
      allowed: false,
      message: `আপনার "${limits.planName}" প্ল্যানে সর্বোচ্চ ${limits.store_limit}টি স্টোর/ব্র্যান্ড তৈরি করা যাবে। আরও স্টোর যোগ করতে প্যাকেজ আপগ্রেড করুন।`,
    };
  }
  return { allowed: true };
}

export async function checkDeviceLimitForMerchant(
  merchantId: string
): Promise<{ allowed: boolean; message?: string }> {
  const [limits, devices] = await Promise.all([
    getMerchantEffectivePlanLimitsAsync(merchantId),
    getDevicesAsync(undefined, merchantId),
  ]);

  const activeDevices = devices.filter((d) => d.status === 'online');
  if (limits.device_limit < 999 && activeDevices.length >= limits.device_limit) {
    return {
      allowed: false,
      message: `আপনার "${limits.planName}" প্ল্যানে সর্বোচ্চ ${limits.device_limit}টি মোবাইল ফোন কানেক্ট করা যাবে। আরও ডিভাইস যুক্ত করতে প্যাকেজ আপগ্রেড করুন।`,
    };
  }
  return { allowed: true };
}

export async function checkMonthlyTxLimitForMerchant(
  merchantId: string
): Promise<{ allowed: boolean; message?: string }> {
  if (!merchantId) return { allowed: true };
  const limits = await getMerchantEffectivePlanLimitsAsync(merchantId);

  if (!limits.monthly_tx_limit || limits.monthly_tx_limit <= 0) {
    return { allowed: true };
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const mBrands = await getBrandsAsync(merchantId);
      const brandIds = mBrands.map((b) => b.id);
      if (brandIds.length === 0) return { allowed: true };

      const now = new Date();
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();

      const { count, error } = await supabase
        .from('payment_requests')
        .select('id', { count: 'exact', head: true })
        .in('brand_id', brandIds)
        .gte('created_at', monthStart);

      if (!error && typeof count === 'number' && count >= limits.monthly_tx_limit) {
        return {
          allowed: false,
          message: `আপনার "${limits.planName}" প্ল্যানের মাসিক অর্ডার লিমিট (${limits.monthly_tx_limit}টি) পূর্ণ হয়ে গেছে। আনলিমিটেড অর্ডার নিতে প্যাকেজ আপগ্রেড করুন।`,
        };
      }
    } catch {}
  }

  return { allowed: true };
}
